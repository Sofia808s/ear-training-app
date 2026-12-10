/**
 * V6.1 music transport: one synchronisation controller for every future music interactive
 * (templates A/B/C/D) and for the Explore → Music player.
 *
 * Shared infrastructure, no second engine:
 *  - sound goes through the app's LessonAudio: its AudioContext, output gain, instrument
 *    provider (Salamander / VCSL samples, loaded only for the pitches of this timeline) and
 *    voice registry (claimChannel / adoptVoice / ownsChannel in src/core/audio.js);
 *  - the only clock is AudioContext.currentTime; the visual position is derived from it with
 *    outputClock() (src/core/audio-timing.js), so pictures follow what is heard;
 *  - playback state goes to the shared audioStatus (src/core/playback-status.js).
 *
 * Time units, never mixed:
 *  - score seconds: seconds of the timeline at speed 1 (tempo map applied);
 *  - beats: quarter-note beats of the timeline (positionBeat);
 *  - context seconds: AudioContext time. contextTime = anchor.context + (score − anchor.score) / speed.
 *
 * Speed changes the schedule only; each sample keeps its playbackRate, so pitch never moves.
 *
 * Template C (rhythm and pulse) adds an optional pulse on the same schedule: short clicks of the
 * shared instrument provider (click: true, as the V5 pulse lessons) at given score beats, on
 * their own gain (switching them on or off is a gain move, like mute), and an optional count-in
 * of N pulses before the music starts. Clicks are voices of the epoch: pause, seek, a loop
 * change and exit cancel them with the music. No second clock, no second AudioContext.
 * Every scheduled voice belongs to an epoch. Pause, seek, loop changes, speed changes, a new
 * timeline and dispose start a new epoch and silence all voices of the old one.
 */
import {outputClock} from '../core/audio-timing.js';
import {audioStatus} from '../core/playback-status.js';

export const SPEEDS = Object.freeze([0.5, 0.75, 1, 1.25]);

const LEAD_SECONDS = 0.06;          // first note after a start or seek
const TICK_MS = 40;                 // scheduler wake-up
const LOOKAHEAD_SECONDS = 0.35;     // visible tab
const HIDDEN_LOOKAHEAD_SECONDS = 1.6; // background tabs throttle timers to ~1 s
const MIN_VOICE_SECONDS = 0.03;     // shorter remainders after a seek are not re-attacked
const MIX_RAMP_SECONDS = 0.02;      // mute / solo
const CLICK_SECONDS = 0.06;         // one pulse click
const EPSILON = 1e-6;

const defaultTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: id => clearTimeout(id)
};

function hiddenDocument() {
  try { return Boolean(globalThis.document?.hidden); } catch { return false; }
}

export function createMusicTransport(audio, {timers = defaultTimers, now = () => performance.now()} = {}) {
  const listeners = new Set();

  // Loaded material.
  let timeline = null;
  let workId = null;
  let kind = null;
  let maxNoteSeconds = 0;

  // Transport state.
  let status = 'idle';
  let error = '';
  let speed = 1;
  let loop = null;               // {start, end, repeat} in score seconds of the loaded timeline;
                                 // repeat=false plays the range once and ends at its end
  let position = 0;              // score seconds while not playing
  const voices = new Map();      // layer id -> {muted, solo}

  // Playback internals.
  let epoch = 0;
  let ticket = null;             // {context, version} from audio.claimChannel()
  let anchors = [];              // [{context, score}] in context-time order, one per segment
  let cursor = 0;                // score seconds scheduled so far in the current segment
  let nextEvent = 0;             // index into timeline.events
  let segmentEnd = 0;            // score seconds where the current segment stops
  let segmentLoops = false;      // the current segment wraps to loop.start at segmentEnd
  let endContextTime = null;     // context time of the end (no loop)
  let timer = null;
  let provider = null;
  let providerKey = null;
  let providerContext = null;
  let buses = null;              // {context, music, layers: Map}
  let scheduled = [];            // [{node, at}] voices of this epoch that may still start
  let pulse = null;              // {beats: [score beat], accents: Set(beat), audible} (template C)
  let pulseCursor = 0;           // index into pulse.seconds for the current segment
  let countIn = null;            // {times: [context time], total} of the count-in now playing
  let disposed = false;

  // ------------------------------------------------------------------ state

  function snapshot() {
    const frame = frameAt(currentPosition());
    return {
      workId,
      kind,
      status,
      positionSeconds: frame.positionSeconds,
      positionBeat: frame.positionBeat,
      duration: timeline?.duration ?? 0,
      durationBeat: timeline?.durationBeat ?? 0,
      speed,
      activeNoteIds: frame.activeNoteIds,
      activeLayerIds: frame.activeLayerIds,
      currentMeasure: frame.currentMeasure,
      loopRange: loop ? {...loop, startBeat: toBeat(loop.start), endBeat: toBeat(loop.end)} : null,
      voices: voiceState(),
      pulse: pulse ? {audible: pulse.audible, count: pulse.beats.length} : null,
      error
    };
  }

  function notify() {
    const state = snapshot();
    for (const listener of [...listeners]) {
      try { listener(state); } catch { /* a broken view must not stop music */ }
    }
  }

  function setStatus(next, message = '') {
    status = next;
    error = message;
    if (next === 'playing') audioStatus.emit('playing');
    else if (next === 'preparing') audioStatus.emit('preparing');
    notify();
  }

  function toBeat(seconds) {
    return timeline ? timeline.map.secondsToBeat(seconds) : 0;
  }

  function voiceState() {
    const anySolo = [...voices.values()].some(v => v.solo);
    return Object.fromEntries([...voices].map(([id, v]) => [id, {muted: v.muted, solo: v.solo, audible: anySolo ? v.solo : !v.muted}]));
  }

  function audible(layer) {
    const anySolo = [...voices.values()].some(v => v.solo);
    const v = voices.get(layer);
    if (!v) return true;
    return anySolo ? v.solo : !v.muted;
  }

  // ------------------------------------------------------------------ position

  /** The context time that is being heard now (output latency removed). */
  function audibleContextTime() {
    const context = ticket?.context;
    if (!context) return null;
    const clock = outputClock(context, now());
    return clock.contextTime + (now() - clock.performanceTime) / 1000;
  }

  function scoreAt(contextTime) {
    let anchor = anchors[0];
    for (const a of anchors) if (a.context <= contextTime + EPSILON) anchor = a;
    if (!anchor) return position;
    const elapsed = Math.max(0, contextTime - anchor.context) * speed;
    let score = anchor.score + elapsed;
    if (loop && anchor.score >= loop.start - EPSILON && anchor.score < loop.end && score > loop.end) score = loop.end;
    return Math.min(score, timeline?.duration ?? score);
  }

  function currentPosition() {
    if (status !== 'playing') return position;
    const t = audibleContextTime();
    if (t === null) return position;
    // Before the first scheduled note the picture waits at the start position.
    if (anchors.length && t < anchors[0].context) return anchors[0].score;
    return scoreAt(t);
  }

  /** Everything a picture needs for one frame, from the audio clock. Call from rAF. */
  function frameAt(seconds) {
    if (!timeline) return {positionSeconds: 0, positionBeat: 0, activeNoteIds: [], activeLayerIds: [], currentMeasure: null};
    const active = status === 'playing' ? activeEvents(seconds) : [];
    return {
      positionSeconds: seconds,
      positionBeat: timeline.map.secondsToBeat(seconds),
      activeNoteIds: active.map(e => e.id),
      activeLayerIds: [...new Set(active.filter(e => audible(e.layer)).map(e => e.layer))],
      currentMeasure: timeline.map.measureAt(timeline.map.secondsToBeat(seconds))
    };
  }

  /** Notes sounding at a score position. Same-pitch notes are separate entries. */
  function activeEvents(seconds) {
    const events = timeline.events;
    let low = 0;
    let high = events.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (events[middle].start <= seconds) low = middle + 1;
      else high = middle;
    }
    const result = [];
    for (let i = low - 1; i >= 0; i--) {
      const e = events[i];
      if (e.start < seconds - maxNoteSeconds - EPSILON) break;
      if (e.end > seconds) result.push(e);
    }
    return result.reverse();
  }

  // ------------------------------------------------------------------ mixing

  function ensureBuses(context) {
    if (buses?.context === context) return buses;
    disconnectBuses();
    const music = context.createGain();
    // Mix level for this texture; the samples keep their own velocity curve.
    music.gain.value = 1;
    const limiter = context.createDynamicsCompressor?.();
    if (limiter) {
      limiter.threshold.value = -9;
      limiter.knee.value = 6;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      music.connect(limiter);
      limiter.connect(audio.output);
    } else {
      music.connect(audio.output);
    }
    // Pulse clicks: their own gain, so the metronome is switched by gain only.
    const click = context.createGain();
    click.gain.value = pulse?.audible ? 1 : 0;
    click.connect(music);
    const layers = new Map();
    for (const layer of timeline.layers) {
      const gain = context.createGain();
      gain.gain.value = audible(layer.id) ? 1 : 0;
      gain.connect(music);
      layers.set(layer.id, gain);
    }
    buses = {context, music, limiter, layers, click};
    return buses;
  }

  function disconnectBuses() {
    if (!buses) return;
    try { buses.music.disconnect(); } catch { /* already gone */ }
    try { buses.limiter?.disconnect(); } catch { /* already gone */ }
    try { buses.click?.disconnect(); } catch { /* already gone */ }
    for (const gain of buses.layers.values()) try { gain.disconnect(); } catch { /* already gone */ }
    buses = null;
  }

  function applyMix() {
    if (!buses) return;
    const context = buses.context;
    const t = context.currentTime;
    for (const [id, gain] of buses.layers) {
      const target = audible(id) ? 1 : 0;
      const param = gain.gain;
      if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
      else { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); }
      param.linearRampToValueAtTime(target, t + MIX_RAMP_SECONDS);
    }
    if (buses.click) rampTo(buses.click.gain, pulse?.audible ? 1 : 0, t);
  }

  function rampTo(param, target, t) {
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
    else { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); }
    param.linearRampToValueAtTime(target, t + MIX_RAMP_SECONDS);
  }

  /** One short click of the shared provider at context time `at` (accent: a little louder). */
  function startClick(at, accent, output) {
    const node = provider({context: ticket.context, output, midi: accent ? 84 : 79, start: at, duration: CLICK_SECONDS,
      peak: accent ? 0.42 : 0.26, velocity: 0.8, click: true});
    node.noteId = null;
    audio.adoptVoice(node);
    scheduled.push({node, at});
  }

  /** Index of the first pulse at or after score second `seconds`. */
  function firstPulseFrom(seconds) {
    if (!pulse) return 0;
    const index = pulse.seconds.findIndex(t => t >= seconds - EPSILON);
    return index < 0 ? pulse.seconds.length : index;
  }

  // ------------------------------------------------------------------ scheduling

  function peakFor() {
    // V5 divides by polyphony for short scores; long textures would become too quiet, so the
    // square root is used here and the bus limiter guards the peaks.
    return 0.6 / Math.sqrt(Math.max(1, timeline.polyphony));
  }

  function startVoice(event, contextTime, scoreStart, scoreEnd) {
    const duration = (scoreEnd - scoreStart) / speed;
    if (duration < MIN_VOICE_SECONDS) return;
    const offset = Math.max(0, (scoreStart - event.start) / speed);
    const node = provider({
      context: ticket.context,
      output: buses.layers.get(event.layer) || buses.music,
      midi: event.midi,
      start: contextTime,
      duration,
      peak: peakFor(),
      velocity: event.velocity,
      offset
    });
    node.noteId = event.id;
    audio.adoptVoice(node);
    const past = ticket.context.currentTime - 1;
    if (scheduled.length > 256) scheduled = scheduled.filter(v => v.at >= past);
    scheduled.push({node, at: contextTime});
  }

  /** Voices that were scheduled to start at or after `contextTime` never sound. */
  function cancelVoicesFrom(contextTime) {
    for (const voice of scheduled) {
      if (voice.at < contextTime - EPSILON) continue;
      try { voice.node.osc.stop(0); } catch { /* already stopped */ }
    }
    scheduled = scheduled.filter(v => v.at < contextTime - EPSILON);
  }

  /** Index of the first event that starts at or after `seconds`. */
  function firstEventFrom(seconds) {
    const events = timeline.events;
    let low = 0;
    let high = events.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (events[middle].start < seconds - EPSILON) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /**
   * Starts a segment at score time `from`, heard at context time `at`. Notes already sounding
   * at `from` (a held note after seek, resume or loop wrap) start at once with their remaining
   * length and the matching sample offset.
   */
  function beginSegment(from, at) {
    anchors.push({context: at, score: from});
    // Old anchors are not needed once the newer one is in the past.
    while (anchors.length > 2 && anchors[1].context <= (ticket.context.currentTime - 1)) anchors.shift();
    const inRange = Boolean(loop) && from >= loop.start - EPSILON && from < loop.end;
    segmentLoops = inRange && loop.repeat;
    segmentEnd = inRange ? loop.end : timeline.duration;
    for (const event of activeEvents(from)) {
      if (event.start < from - EPSILON) startVoice(event, at, from, Math.min(event.end, segmentEnd));
    }
    cursor = from;
    nextEvent = firstEventFrom(from);
    pulseCursor = firstPulseFrom(from);
    endContextTime = segmentLoops ? null : at + (segmentEnd - from) / speed;
  }

  function scheduleAhead(myEpoch) {
    if (myEpoch !== epoch || !ticket) return;
    if (!audio.ownsChannel(ticket.version)) {
      // Another playback (or a route change) stopped the shared engine.
      halt(currentPositionFromLastAnchor());
      return;
    }
    const context = ticket.context;
    const lookahead = hiddenDocument() ? HIDDEN_LOOKAHEAD_SECONDS : LOOKAHEAD_SECONDS;
    const horizon = context.currentTime + lookahead;
    // Several loop wraps may fall inside one horizon when the loop is short.
    for (let guard = 0; guard < 8; guard++) {
      const anchor = anchors.at(-1);
      const horizonScore = anchor.score + (horizon - anchor.context) * speed;
      const until = Math.min(horizonScore, segmentEnd);
      const events = timeline.events;
      while (nextEvent < events.length && events[nextEvent].start < until - EPSILON) {
        const event = events[nextEvent++];
        if (event.start < cursor - EPSILON) continue;
        const at = anchor.context + (event.start - anchor.score) / speed;
        startVoice(event, at, event.start, Math.min(event.end, segmentEnd));
      }
      while (pulse && pulseCursor < pulse.seconds.length && pulse.seconds[pulseCursor] < until - EPSILON) {
        const at = anchor.context + (pulse.seconds[pulseCursor] - anchor.score) / speed;
        if (at >= context.currentTime - EPSILON) startClick(at, pulse.accents.has(pulse.beats[pulseCursor]), buses.click);
        pulseCursor++;
      }
      cursor = Math.max(cursor, until);
      if (horizonScore < segmentEnd) break;
      if (segmentLoops) {
        const wrapAt = anchor.context + (loop.end - anchor.score) / speed;
        beginSegment(loop.start, wrapAt);
        continue;
      }
      break;
    }
    if (endContextTime !== null && context.currentTime >= endContextTime + 0.05) {
      finish();
      return;
    }
    timer = timers.set(() => scheduleAhead(myEpoch), TICK_MS);
  }

  function currentPositionFromLastAnchor() {
    if (!ticket) return position;
    return scoreAt(ticket.context.currentTime);
  }

  function clearTimer() {
    if (timer !== null) timers.clear(timer);
    timer = null;
  }

  /** Ends the current epoch: no more scheduling, the shared engine silences our voices. */
  function silence() {
    epoch++;
    clearTimer();
    if (ticket && audio.ownsChannel(ticket.version)) audio.stop();
    ticket = null;
    anchors = [];
    scheduled = [];
    endContextTime = null;
    countIn = null;
  }

  function halt(at) {
    position = clamp(at);
    silence();
    setStatus('paused');
  }

  function finish() {
    position = segmentEnd;
    silence();
    setStatus('ended');
  }

  function clamp(seconds) {
    const value = Number(seconds);
    if (!timeline || !Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(timeline.duration, value));
  }

  async function prepareProvider(context) {
    const key = `${workId}:${kind}`;
    if (provider && providerKey === key && providerContext === context) return provider;
    const requests = [...new Map(timeline.events.map(e => [`${e.midi}:${e.velocity}`, {midi: e.midi, velocity: e.velocity}])).values()];
    provider = await audio.prepareInstrument(context, requests);
    providerKey = key;
    providerContext = context;
    return provider;
  }

  // ------------------------------------------------------------------ public API

  /**
   * Loads one timeline (prepared by src/music/timeline.js). Never starts sound.
   * Changing the timeline stops the previous one and resets position, loop and voices.
   */
  function load({workId: id, kind: part, timeline: prepared}) {
    if (disposed) throw Error('Плеєр уже закрито.');
    if (!prepared?.events?.length) throw Error('Некоректна партитура.');
    silence();
    disconnectBuses();
    timeline = prepared;
    workId = id ?? prepared.id;
    kind = part ?? prepared.kind;
    maxNoteSeconds = Math.max(...prepared.events.map(e => e.end - e.start));
    provider = null;
    providerKey = null;
    position = 0;
    loop = null;
    pulse = null;
    voices.clear();
    for (const layer of prepared.layers) voices.set(layer.id, {muted: false, solo: false});
    setStatus('ready');
    return snapshot();
  }

  /**
   * options.countIn {pulses, pulseBeat, accentFirst}: that many clicks (always audible, the
   * count-in is support the learner asked for by pressing Play) before the music, one pulse
   * apart at the current speed. The picture waits at the start meanwhile.
   */
  async function play(options = {}) {
    if (disposed || !timeline) return false;
    if (status === 'playing' || status === 'preparing') return true;
    if (position >= timeline.duration - EPSILON && !loop) position = 0;
    if (loop && !loop.repeat && position >= loop.end - EPSILON) position = loop.start;
    const myEpoch = ++epoch;
    clearTimer();
    setStatus('preparing');
    let claimed;
    try {
      claimed = await audio.claimChannel();
      if (!claimed || myEpoch !== epoch) return false;
      ticket = claimed;
      ensureBuses(claimed.context);
      await prepareProvider(claimed.context);
      if (myEpoch !== epoch || !audio.ownsChannel(claimed.version)) return false;
    } catch (failure) {
      if (myEpoch !== epoch) return false;
      ticket = null;
      setStatus('error', failure?.message || 'Не вдалося відтворити запис.');
      return false;
    }
    const context = ticket.context;
    let startAt = Math.max(context.currentTime + LEAD_SECONDS, (audio.stopUntil || 0) + 0.003);
    let from = position;
    if (loop && (from < loop.start - EPSILON || from >= loop.end - EPSILON)) from = loop.start;
    const count = options.countIn;
    if (count?.pulses > 0 && count.pulseBeat > 0) {
      // One pulse in seconds at this point of the score, through the tempo map and the speed.
      const beat = timeline.map.secondsToBeat(from);
      const pulseSeconds = (timeline.map.beatToSeconds(beat + count.pulseBeat) - from) / speed;
      const times = Array.from({length: count.pulses}, (_, i) => startAt + i * pulseSeconds);
      for (const [i, at] of times.entries()) startClick(at, i === 0 && count.accentFirst !== false, buses.music);
      countIn = {times, total: count.pulses};
      startAt += count.pulses * pulseSeconds;
    }
    anchors = [];
    beginSegment(from, startAt);
    setStatus('playing');
    scheduleAhead(myEpoch);
    return true;
  }

  function pause() {
    if (status !== 'playing' && status !== 'preparing') return;
    halt(currentPosition());
  }

  function toggle() {
    return status === 'playing' || status === 'preparing' ? (pause(), Promise.resolve(false)) : play();
  }

  /** Stops and returns to the start (or to the loop start). */
  function stop() {
    const wasActive = status === 'playing' || status === 'preparing' || status === 'paused' || status === 'ended';
    silence();
    position = loop ? loop.start : 0;
    if (timeline) setStatus(wasActive ? 'paused' : 'ready');
  }

  function restart() {
    stop();
    return play();
  }

  /** Seeks in score seconds. Keeps playing if it was playing; notes held across the point resume. */
  function seek(seconds) {
    if (!timeline) return Promise.resolve(false);
    const resume = status === 'playing' || status === 'preparing';
    silence();
    position = clamp(seconds);
    if (resume) {
      status = 'paused';
      return play();
    }
    if (status === 'ended') status = 'paused';
    notify();
    return Promise.resolve(false);
  }

  function seekBeat(beat) {
    return timeline ? seek(timeline.map.beatToSeconds(beat)) : Promise.resolve(false);
  }

  function setSpeed(value) {
    if (!SPEEDS.includes(value)) throw Error('Некоректна швидкість.');
    if (value === speed) return Promise.resolve(true);
    const resume = status === 'playing' || status === 'preparing';
    const at = currentPosition();
    speed = value;
    if (resume) {
      silence();
      position = clamp(at);
      status = 'paused';
      return play();
    }
    notify();
    return Promise.resolve(true);
  }

  /**
   * Range [start, end) in score seconds of the loaded timeline, or null to clear.
   * repeat=true (default) loops it; repeat=false plays it once and ends at `end`
   * (a detail window: listen, then return to the whole).
   * While playing it re-anchors at once so no stale event of the old range is heard.
   */
  function setLoop(range) {
    if (!timeline) return Promise.resolve(false);
    if (range === null) {
      loop = null;
    } else {
      const start = clamp(range.start);
      const end = clamp(range.end);
      if (!(end - start >= 0.05)) throw Error('Некоректний фрагмент повтору.');
      loop = {start, end, repeat: range.repeat !== false};
    }
    const resume = status === 'playing' || status === 'preparing';
    if (!resume) {
      if (loop && (position < loop.start || position >= loop.end)) position = loop.start;
      notify();
      return Promise.resolve(true);
    }
    const at = currentPosition();
    silence();
    position = loop && (at < loop.start || at >= loop.end) ? loop.start : clamp(at);
    status = 'paused';
    return play();
  }

  /**
   * A repeating range finishes at its next end instead of wrapping again. Nothing is
   * re-anchored, so the music heard now continues untouched. A wrap that the scheduler has
   * already prepared inside its lookahead (not yet heard) is cancelled, so the range ends at
   * the boundary that is coming, not one pass later.
   */
  function endLoopAtBoundary() {
    if (!loop || !loop.repeat) return false;
    loop = {...loop, repeat: false};
    if (status === 'playing' && ticket && anchors.length) {
      const context = ticket.context;
      const last = anchors.at(-1);
      const wrapPending = anchors.length > 1 && last.context > context.currentTime + EPSILON && Math.abs(last.score - loop.start) < EPSILON;
      if (wrapPending) {
        cancelVoicesFrom(last.context);
        anchors.pop();
        endContextTime = last.context;
        nextEvent = timeline.events.length;
        cursor = loop.end;
      } else {
        endContextTime = last.context + (loop.end - last.score) / speed;
      }
      segmentLoops = false;
      segmentEnd = loop.end;
    }
    notify();
    return true;
  }

  /** Loop over a study window of the loaded timeline (beats → seconds through the tempo map). */
  function setLoopWindow(windowId, {repeat = true} = {}) {
    const window = timeline?.windows.find(w => w.id === windowId);
    if (!window) throw Error('Такого навчального вікна немає.');
    return setLoop({start: window.start, end: window.end, repeat});
  }

  /** Mute and solo never touch the position or the schedule: only the layer gains move. */
  /**
   * Template C pulse: clicks at these score beats while the music plays (scheduled with it).
   * {beats, accents, audible} or null. Changing it while playing re-anchors like a loop change.
   */
  function setPulse(spec) {
    if (!timeline) return false;
    if (!spec) pulse = null;
    else {
      const beats = [...new Set(spec.beats)].filter(Number.isFinite).sort((a, b) => a - b);
      pulse = {beats, seconds: beats.map(b => timeline.map.beatToSeconds(b)), accents: new Set(spec.accents || []), audible: Boolean(spec.audible)};
    }
    if (status === 'playing' && ticket) {
      const at = currentPosition();
      silence();
      position = clamp(at);
      status = 'paused';
      play();
    } else applyMix();
    notify();
    return true;
  }

  /** The metronome on or off: gain only, nothing is rescheduled. */
  function setPulseAudible(on) {
    if (!pulse) return false;
    pulse = {...pulse, audible: Boolean(on)};
    applyMix();
    notify();
    return true;
  }

  /** The count-in heard now: {index (0-based), total} or null once the music has begun. */
  function countInState() {
    if (!countIn || status !== 'playing') return null;
    const t = audibleContextTime();
    if (t === null) return null;
    const {times, total} = countIn;
    if (t < times[0] - EPSILON) return {index: -1, total};
    const begins = anchors[0]?.context ?? Infinity;
    if (t >= begins - EPSILON) return null;
    let index = 0;
    for (let i = 0; i < times.length; i++) if (t >= times[i] - EPSILON) index = i;
    return {index, total};
  }

  /** Score beat heard now (for taps): the audio clock, not the event time of the click. */
  function beatNow() {
    return timeline ? timeline.map.secondsToBeat(currentPosition()) : 0;
  }

  function setMuted(layer, muted) {
    const v = voices.get(String(layer));
    if (!v) throw Error('Такого голосу немає.');
    v.muted = Boolean(muted);
    applyMix();
    notify();
  }

  function setSolo(layer, solo) {
    const v = voices.get(String(layer));
    if (!v) throw Error('Такого голосу немає.');
    v.solo = Boolean(solo);
    applyMix();
    notify();
  }

  function clearVoices() {
    for (const v of voices.values()) { v.muted = false; v.solo = false; }
    applyMix();
    notify();
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(snapshot());
    return () => listeners.delete(listener);
  }

  function dispose() {
    if (disposed) return;
    silence();
    disconnectBuses();
    disposed = true;
    status = 'idle';
    listeners.clear();
    timeline = null;
    provider = null;
  }

  return {
    load,
    play,
    pause,
    toggle,
    stop,
    restart,
    seek,
    seekBeat,
    setSpeed,
    setLoop,
    setLoopWindow,
    endLoopAtBoundary,
    setMuted,
    setSolo,
    setPulse,
    setPulseAudible,
    countIn: countInState,
    beatNow,
    clearVoices,
    subscribe,
    getState: snapshot,
    frame: () => frameAt(currentPosition()),
    dispose
  };
}
