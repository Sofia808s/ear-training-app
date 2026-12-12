// The festival stage: one live ensemble on ONE audio clock (V10).
//
// - Tracks hold events in beats ({beat, dur, midi, vel, kind}); a track can loop, enter late,
//   stop, be muted or brought back, and be swapped for another variant without stopping the music.
// - A tempo map ({beat, bpm} steps, built before playback) turns beats into seconds, so an
//   accelerando or a final ritardando is part of the score and graphics follow the same clock.
// - Every note goes through the app's piano samples (Salamander / VCSL, services.audio); nothing new
//   is loaded. Bells may be detuned by cents (AudioBufferSourceNode.detune) for the tuning concert.
//   The festival drum and jingles are short synthesised sounds (filtered noise and a sine thump).
// - Acoustic spaces are convolution reverbs with impulse responses computed here (no files).
// - stop() cancels every pending note and the scheduling timer (playback token): nothing sounds
//   after a concert is left.

const LOOKAHEAD = 0.3;
const TICK = 40;
const SAMPLE_VELOCITY = 0.6;

// ───────── tempo map ─────────

/**
 * Steps of a tempo map: [{beat, bpm}] sorted by beat (the first at beat 0).
 * `ramp(from, to, fromBeat, beats)` makes an accelerando or ritardando in one-beat steps.
 */
export function tempoRamp(fromBpm, toBpm, fromBeat, beats) {
  return Array.from({length: beats}, (_, i) => ({beat: fromBeat + i, bpm: fromBpm + (toBpm - fromBpm) * ((i + 1) / beats)}));
}
export function normaliseTempo(map) {
  const steps = (typeof map === 'number' ? [{beat: 0, bpm: map}] : [...map]).sort((a, b) => a.beat - b.beat);
  if (!steps.length || steps[0].beat > 0) steps.unshift({beat: 0, bpm: steps[0]?.bpm ?? 90});
  let seconds = 0;
  return steps.map((s, i) => {
    if (i) seconds += (s.beat - steps[i - 1].beat) * 60 / steps[i - 1].bpm;
    return {beat: s.beat, bpm: s.bpm, seconds};
  });
}
/** Seconds from beat 0 to `beat`. */
export function secondsAt(map, beat) {
  let s = map[0];
  for (const step of map) { if (step.beat <= beat) s = step; else break; }
  return s.seconds + (beat - s.beat) * 60 / s.bpm;
}
/** Beat at `seconds` from beat 0. */
export function beatAt(map, seconds) {
  let s = map[0];
  for (const step of map) { if (step.seconds <= seconds) s = step; else break; }
  return s.beat + (seconds - s.seconds) * s.bpm / 60;
}
export const bpmAt = (map, beat) => { let s = map[0]; for (const step of map) { if (step.beat <= beat) s = step; else break; } return s.bpm; };

// ───────── acoustic spaces ─────────

/** «Снігова площа», «Дерев'яна церква зі свічками», «Концертний зал». */
// seconds: length of the tail; damp: how bright the tail starts; darken: how fast it loses its highs; wet/dry: levels; tone: a low-pass
// over the whole space (open air keeps every partial, wood softens the highs).
//   square: open air in the snow, dry and close, a clear attack, almost no echo;
//   church: warm wood under a low vault, a medium velvet echo, softened highs;
//   hall:   a large hall, deep and festive, a long bright trail, the direct sound further away.
export const SPACES = Object.freeze({
  square: {seconds: 0.28, damp: 11000, darken: 3, wet: 0.05, dry: 1, predelay: 0.002, early: 1, tone: 18000},
  church: {seconds: 2.4, damp: 2300, darken: 1.6, wet: 0.5, dry: 0.72, predelay: 0.02, early: 6, tone: 3200},
  hall: {seconds: 4.2, damp: 7500, darken: 0.45, wet: 0.62, dry: 0.52, predelay: 0.048, early: 9, tone: 12000}
});

/** A stereo impulse response: early reflections, then a decaying, darkening noise tail. */
export function impulse(ctx, space) {
  const rate = ctx.sampleRate, length = Math.max(1, Math.floor(rate * (space.seconds + space.predelay)));
  const buffer = ctx.createBuffer(2, length, rate);
  let seed = 12345;
  const random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const start = Math.floor(space.predelay * rate);
    let low = 0;
    // One-pole low-pass whose cut-off falls with time: walls absorb the high partials first.
    for (let i = start; i < length; i++) {
      const t = (i - start) / rate;
      const decay = Math.exp(-6.9 * t / space.seconds);
      const cutoff = space.damp * Math.exp(-t * (space.darken ?? 1.4)) + 400;
      const a = Math.exp(-2 * Math.PI * cutoff / rate);
      low = (1 - a) * random() + a * low;
      data[i] = low * decay * 0.55;
    }
    for (let k = 0; k < space.early; k++) {
      const at = start + Math.floor(rate * (0.007 + k * 0.011 + (ch ? 0.003 : 0)));
      if (at < length) data[at] += (k % 2 ? -1 : 1) * 0.5 * Math.exp(-k * 0.35);
    }
  }
  return buffer;
}

// ───────── synthesised percussion ─────────

let noiseBuffer = null;
function noise(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  let s = 7;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 2 - 1; }
  return noiseBuffer;
}
/** Festive frame drum (бубон): a soft low thump with a short skin noise; `kind: 'drum'`. */
function drum(ctx, output, at, vel) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118, at);
  osc.frequency.exponentialRampToValueAtTime(52, at + 0.16);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.5 * vel, at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.42);
  osc.connect(gain); gain.connect(output);
  osc.start(at); osc.stop(at + 0.45);
  return {osc, gain};
}
/** Jingles of the drum (дзвіночки бубна): three quick bright noise grains; `kind: 'jingle'`. */
function jingle(ctx, output, at, vel) {
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = noise(ctx);
  band.type = 'bandpass'; band.frequency.value = 7600; band.Q.value = 2.2;
  gain.gain.setValueAtTime(0, at);
  [0, 0.035, 0.07].forEach((d, i) => {
    gain.gain.linearRampToValueAtTime(0.32 * vel * (1 - i * 0.22), at + d + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.004, at + d + 0.03);
  });
  gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.26);
  src.connect(band); band.connect(gain); gain.connect(output);
  src.start(at, Math.random() * 0.5); src.stop(at + 0.28);
  return {osc: src, gain};
}

// ───────── the stage ─────────

/**
 * Track spec: {id, events, loop = 0 (beats), from = 0 (beat it starts at), until = null,
 *              gain = 1, detune = 0 (cents for every note of the track)}.
 */
export function createStage(audio) {
  let spaceNow = SPACES.square;
  let ctx = null, provider = null, master = null, tone = null, dry = null, wet = null, convolver = null;
  let origin = 0, map = normaliseTempo(90), timer = null, token = 0, spaceId = 'square';
  const tracks = new Map();
  const voices = new Set();
  const listeners = new Set();
  const ready = new Set();
  /** Loads samples a later track or key needs; the instrument keeps the earlier ones. */
  async function ensure(midis) {
    const missing = [...new Set(midis)].filter(m => Number.isInteger(m) && m >= 21 && m <= 108 && !ready.has(m));
    if (!missing.length || !ctx) return true;
    const own = token;
    provider = await audio.prepareInstrument(ctx, [...ready, ...missing].map(midi => ({midi, velocity: SAMPLE_VELOCITY})));
    missing.forEach(m => ready.add(m));
    return own === token;
  }

  const timeOf = beat => origin + secondsAt(map, beat);
  const beatNow = () => (ctx && timer !== null ? beatAt(map, ctx.currentTime - origin) : -1);

  function sound(e, at, dur, output, detune = 0) {
    try {
      let node;
      if (e.kind === 'drum') node = drum(ctx, output, at, e.vel);
      else if (e.kind === 'jingle') node = jingle(ctx, output, at, e.vel);
      else {
        node = provider({context: ctx, output, midi: e.midi, start: at, duration: Math.max(0.08, dur), peak: 0.2 * e.vel, velocity: SAMPLE_VELOCITY});
        const cents = detune + (e.detune ?? 0);
        if (cents && node.osc?.detune) node.osc.detune.setValueAtTime(cents, at);
      }
      node.track = e.track; node.midi = e.midi; node.at = at;
      voices.add(node);
      node.osc.onended = () => { voices.delete(node); try { node.osc.disconnect(); node.gain.disconnect(); } catch { /* gone */ } };
      listeners.forEach(fn => fn({...e, at}));
    } catch { /* a missing sample must not stop the ensemble */ }
  }

  function schedule(own) {
    if (own !== token || !ctx) return;
    const horizon = ctx.currentTime + LOOKAHEAD;
    for (const t of tracks.values()) {
      for (;;) {
        const e = t.peek();
        if (!e) break;
        const at = timeOf(e.beat);
        if (at > horizon) break;
        t.advance();
        if (t.until != null && e.beat >= t.until - 1e-6) continue;
        if (at >= ctx.currentTime - 0.02) {
          const end = timeOf(e.beat + e.dur);
          sound({...e, track: t.id}, Math.max(at, ctx.currentTime + 0.005), end - at, t.bus, t.detune);
        }
      }
    }
  }

  function makeTrack(spec) {
    const bus = ctx.createGain();
    bus.gain.value = spec.gain ?? 1;
    bus.connect(master);
    const events = [...spec.events].sort((a, b) => a.beat - b.beat);
    const from = spec.from ?? 0, loop = spec.loop || 0;
    let i = 0, cycle = 0;
    const now = Math.max(0, beatNow());
    if (loop && now > from) cycle = Math.floor((now - from) / loop);
    const track = {
      id: spec.id, bus, until: spec.until ?? null, gainValue: spec.gain ?? 1, detune: spec.detune ?? 0,
      peek() {
        if (!events.length) return null;
        if (i >= events.length) { if (!loop) return null; i = 0; cycle++; }
        const e = events[i];
        return {...e, beat: from + cycle * loop + e.beat};
      },
      advance() { i++; }
    };
    // A track that enters late skips what already lies in the past.
    for (let guard = 0; guard < 5000; guard++) {
      const e = track.peek();
      if (!e || e.beat >= now - 0.01) break;
      track.advance();
    }
    return track;
  }

  function buildSpace(id) {
    const s = SPACES[id] ?? SPACES.square;
    spaceNow = s;
    const next = ctx.createConvolver();
    next.buffer = impulse(ctx, s);
    next.connect(wet);
    const now = ctx.currentTime;
    tone.connect(next);
    if (convolver) {
      const old = convolver, from = tone;
      setTimeout(() => { try { from?.disconnect(old); old.disconnect(); } catch { /* gone */ } }, 120);
    }
    tone.frequency.cancelScheduledValues(now);
    tone.frequency.setValueAtTime(tone.frequency.value, now);
    tone.frequency.exponentialRampToValueAtTime(s.tone, now + 0.2);
    convolver = next;
    wet.gain.cancelScheduledValues(now);
    wet.gain.setValueAtTime(wet.gain.value, now);
    wet.gain.linearRampToValueAtTime(s.wet, now + 0.25);
    dry.gain.cancelScheduledValues(now);
    dry.gain.setValueAtTime(dry.gain.value, now);
    dry.gain.linearRampToValueAtTime(s.dry, now + 0.25);
    spaceId = id;
  }

  return {
    get running() { return timer !== null; },
    get space() { return spaceId; },
    beatNow,
    /** The audio clock (seconds); a note's `at` is on this clock. */
    now: () => (ctx ? ctx.currentTime : 0),
    /** Seconds of one beat at a beat (follows the tempo map). */
    secondsPerBeat: (beat = beatNow()) => 60 / bpmAt(map, Math.max(0, beat)),
    bpmAt: beat => bpmAt(map, beat),
    /** Every note as it is scheduled: graphics light the matching key or lane. Returns an unsubscribe. */
    onNote(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Starts a new ensemble (stops any earlier one). `tempo` is a bpm or a tempo map. */
    async start({tempo, tracks: specs = [], keys = [], lead = 0.3, space = 'square'}) {
      this.stop();
      const own = ++token;
      audio.stop?.();
      ctx = await audio.prepare();
      const midis = new Set(keys);
      specs.forEach(s => s.events.forEach(e => { if (!e.kind && Number.isInteger(e.midi) && e.midi >= 21) midis.add(e.midi); }));
      provider = await audio.prepareInstrument(ctx, [...midis].map(midi => ({midi, velocity: SAMPLE_VELOCITY})));
      if (own !== token) return false;
      ready.clear(); midis.forEach(m => ready.add(m));
      master = ctx.createGain(); dry = ctx.createGain(); wet = ctx.createGain();
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.5; tone.frequency.value = (SPACES[space] ?? SPACES.square).tone;
      master.gain.value = 1; dry.gain.value = 1; wet.gain.value = 0;
      master.connect(tone); tone.connect(dry);
      const out = audio.output ?? ctx.destination;
      dry.connect(out); wet.connect(out);
      convolver = null;
      buildSpace(space);
      map = normaliseTempo(tempo);
      origin = ctx.currentTime + lead;
      timer = setInterval(() => schedule(own), TICK);
      tracks.clear();
      specs.forEach(s => tracks.set(s.id, makeTrack(s)));
      schedule(own);
      return true;
    },
    /** Adds (or replaces) a track without stopping the others. */
    add(spec) {
      if (!ctx || timer === null) return;
      const need = spec.events.filter(e => !e.kind).map(e => e.midi).filter(m => Number.isInteger(m) && m >= 21 && !ready.has(m));
      if (need.length) { const own = token; ensure(need).then(ok => { if (ok && own === token) this.add(spec); }); return; }
      const old = tracks.get(spec.id);
      if (old) { const bus = old.bus; bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => { try { bus.disconnect(); } catch { /* gone */ } }, 400); }
      tracks.set(spec.id, makeTrack(spec));
      schedule(token);
    },
    /** Ends a track at a beat (default now). */
    end(id, beat = beatNow()) { const t = tracks.get(id); if (t) t.until = beat; },
    has: id => tracks.has(id),
    /** Mutes (0) or brings back (1) a track smoothly on the running clock. */
    setGain(id, value, ramp = 0.3) {
      const t = tracks.get(id);
      if (!t || !ctx) return;
      const g = t.bus.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(value, now + ramp);
      t.gainValue = value;
    },
    gainOf: id => tracks.get(id)?.gainValue ?? 0,
    /** Retunes a track live: notes already sounding glide to the new pitch. */
    setDetune(id, cents) {
      const t = tracks.get(id);
      if (!t || !ctx) return;
      t.detune = cents;
      for (const v of voices) if (v.track === id && v.osc?.detune) v.osc.detune.setTargetAtTime(cents, ctx.currentTime, 0.03);
    },
    /**
     * Ends the music properly: every track stops at the next bar line (after `bars` more bars), the
     * ending (beats from 0) sounds there, and the stage stops when it has rung out. Resolves true
     * when the ending has sounded, false if something else stopped the stage first.
     */
    finish(ending, {bar = 4, bars = 0, ring = null} = {}) {
      if (!ctx || timer === null) return Promise.resolve(false);
      const now = beatNow();
      const at = Math.ceil((Math.max(0, now) + 0.25) / bar) * bar + bars * bar;
      for (const t of tracks.values()) t.until = Math.min(t.until ?? Infinity, at);
      this.add({id: 'ending', events: ending.events, from: at});
      const own = token, end = at + ending.length;
      return new Promise(resolve => {
        const id = setInterval(() => {
          if (own !== token) { clearInterval(id); resolve(false); return; }
          if (beatNow() >= end) {
            clearInterval(id);
            // The last chord rings out in the hall before the clock stops.
            const wait = ring ?? Math.max(1.4, spaceNow.seconds * 0.9);
            setTimeout(() => { if (own === token) this.stop(); resolve(true); }, wait * 1000);
          }
        }, 40);
      });
    },
    /** Moves the whole ensemble into another hall, while it plays. */
    setSpace(id) { if (ctx && master) buildSpace(id); },
    /** The visitor's note: now, or at the next grid point (beats). Returns its beat. */
    play(midi, {grid = 0, dur = 0.9, vel = 0.72, kind, detune = 0} = {}) {
      if (!ctx || !provider || timer === null) return null;
      if (Number.isInteger(midi) && !kind && midi >= 21 && !ready.has(midi)) { ensure([midi]).then(ok => { if (ok) this.play(midi, {grid, dur, vel, kind, detune}); }); return beatNow(); }
      const now = beatNow();
      const beat = grid ? Math.ceil((now - 0.02) / grid) * grid : now;
      const at = Math.max(ctx.currentTime + 0.005, timeOf(beat));
      sound({beat, dur, midi, vel, kind, track: 'visitor', detune}, at, timeOf(beat + dur) - timeOf(beat), master);
      return beat;
    },
    stop() {
      token++;
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (ctx) {
        const now = ctx.currentTime;
        for (const v of voices) {
          try { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.04); v.osc.stop(now + 0.25); } catch { /* already stopped */ }
        }
      }
      voices.clear();
      const buses = [...tracks.values()].map(t => t.bus);
      const nodes = [master, tone, dry, wet, convolver];
      setTimeout(() => { for (const n of [...buses, ...nodes]) { try { n?.disconnect(); } catch { /* gone */ } } }, 400);
      tracks.clear();
      master = tone = dry = wet = convolver = null;
    }
  };
}
