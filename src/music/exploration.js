/**
 * Template A — guided voice exploration of one work (V6.2, pilot UA02 «Дударик»).
 *
 * A config (src/music/explorations/<id>.json, schema eartraining.music.exploration.v1) names
 * semantic voices (soprano/alto/tenor/bass), groups of them, windows in quarter beats of the
 * FULL score and a few steps. This module:
 *  - validates the config against the real prepared timeline (edition, layers, windows, notes);
 *  - runs the steps on the shared V6.1 music transport (no second player, no own clock).
 *
 * It is a discovery, not a test: no XP, no score, no required answer. A step counts as heard
 * only from audio-clock time actually played; pressing Play, skipping or seeking does not.
 * Windows are half-open [start, end) in beats; seconds come from the timeline's tempo map.
 *
 * Optional, backward-compatible extensions (Package 02.A.2, UA01 / UA03):
 *  - step.entryBeats: voices that enter later inside the window; checked against the real first
 *    attacks and drawn on the lanes. A voice only has to have notes somewhere in its window.
 *  - action "compare" + step.compare.windows: separate A/B fragments of one voice group, each
 *    started by its own button, never one after the other automatically.
 *  - config.comparison: a claim that two windows of one voice have the same notes (relative
 *    start, pitch, duration). It is verified against the timeline or the config is refused.
 * Listening time counts only while an audible voice really has a sounding note.
 */

export const EXPLORATION_SCHEMA = 'eartraining.music.exploration.v1';

// A step that plays its window once counts as heard after this share of the window.
const HEARD_SHARE = 0.85;
// Larger jumps between two frames are a seek or a loop wrap, not listening.
const MAX_FRAME_JUMP = 0.5;
const EPSILON = 1e-6;

export const STEP_STATUS = Object.freeze({pending: 'pending', completed: 'completed', skipped: 'skipped'});

// ------------------------------------------------------------------ validation

/** Notes of the given layers that sound inside [startBeat, endBeat). */
function notesIn(timeline, layerIds, startBeat, endBeat) {
  const layers = new Set(layerIds);
  return timeline.events.filter(e => layers.has(e.layer) && e.startBeat < endBeat - EPSILON && e.endBeat > startBeat + EPSILON);
}

/** Score seconds inside the window where at least one of the layers has a sounding note. */
function soundingSeconds(timeline, layerIds, window) {
  const spans = notesIn(timeline, layerIds, window.startBeat, window.endBeat)
    .map(e => [Math.max(e.start, window.start), Math.min(e.end, window.end)])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  let total = 0;
  let open = null;
  for (const [a, b] of spans) {
    if (!open || a > open[1]) {
      if (open) total += open[1] - open[0];
      open = [a, b];
    } else open[1] = Math.max(open[1], b);
  }
  return open ? total + open[1] - open[0] : 0;
}

/** First sounding note of each voice in the window; a voice that is silent at the start "enters". */
function entriesOf(timeline, voices, window) {
  return voices.map(voice => {
    const first = notesIn(timeline, [voice.layerId], window.startBeat, window.endBeat)[0];
    return first && {key: voice.key, layerId: voice.layerId, label: voice.label, beat: first.startBeat, noteId: first.id};
  }).filter(entry => entry && entry.beat > window.startBeat + EPSILON);
}

/** The notes of one layer in a window as [relative start, pitch, duration] (beats). */
export function melodicShape(timeline, layerId, window) {
  return timeline.events
    .filter(e => e.layer === layerId && e.startBeat >= window.startBeat - EPSILON && e.startBeat < window.endBeat - EPSILON)
    .map(e => [Math.round((e.startBeat - window.startBeat) * 1000) / 1000, e.midi, Math.round((e.endBeat - e.startBeat) * 1000) / 1000]);
}

/** Throws an Error listing every problem; returns the config resolved against the timeline. */
export function resolveExploration(config, timeline) {
  const problems = [];
  const fail = message => problems.push(message);
  if (config?.schema !== EXPLORATION_SCHEMA) fail(`schema: очікується ${EXPLORATION_SCHEMA}`);
  if (config?.template !== 'A') fail('template: очікується A');
  if (config?.graded !== false || config?.xp !== false) fail('дослідження не оцінюється й не дає XP');
  if (!timeline?.events?.length) fail('немає партитури');
  if (problems.length) throw Error(problems.join('; '));

  if (timeline.kind !== config.timelineKind) fail(`timelineKind ${config.timelineKind}, а завантажено ${timeline.kind}`);
  if (timeline.id !== config.workId) fail(`твір ${timeline.id}, а конфіг для ${config.workId}`);
  const edition = String(timeline.edition || '').split(/\s/)[0];
  if (edition !== config.edition) fail(`редакція ${edition || '—'}, а конфіг для ${config.edition}`);

  // Semantic voices → real layers, checked by id and by the label in the score.
  const layers = new Map(timeline.layers.map(layer => [layer.id, layer]));
  const order = config.visualization?.voiceOrder || Object.keys(config.voices || {});
  const voices = order.map(key => {
    const voice = config.voices?.[key];
    const layer = voice && layers.get(String(voice.layer));
    if (!voice) fail(`голос ${key} не описано`);
    else if (!layer) fail(`голос ${key}: шару ${voice.layer} немає в партитурі`);
    else if (voice.label && layer.label !== voice.label) fail(`голос ${key}: у партитурі «${layer.label}», а не «${voice.label}»`);
    const color = config.visualization?.voiceColors?.[key];
    if (!/^#[0-9a-f]{6}$/i.test(color || '')) fail(`голос ${key}: колір`);
    return {key, layerId: String(voice?.layer), label: layer?.label || voice?.label || key, color};
  });
  const layerOf = new Map(voices.map(v => [v.key, v.layerId]));

  const groups = {};
  for (const [name, members] of Object.entries(config.voiceGroups || {})) {
    if (!Array.isArray(members) || !members.length) fail(`група ${name} порожня`);
    for (const key of members || []) if (!layerOf.has(key)) fail(`група ${name}: невідомий голос ${key}`);
    groups[name] = (members || []).filter(key => layerOf.has(key));
  }

  const windows = {};
  for (const [name, w] of Object.entries(config.windows || {})) {
    const {startBeat, endBeat} = w || {};
    if (!(Number.isFinite(startBeat) && Number.isFinite(endBeat) && startBeat >= 0 && endBeat > startBeat && endBeat <= timeline.durationBeat + EPSILON)) {
      fail(`вікно ${name}: межі ${startBeat}–${endBeat}`);
      continue;
    }
    windows[name] = {
      id: name,
      startBeat,
      endBeat,
      start: timeline.map.beatToSeconds(startBeat),
      end: timeline.map.beatToSeconds(endBeat),
      // Notes sounding inside [start, end): a held note that began earlier belongs too.
      noteIds: timeline.events.filter(e => e.startBeat < endBeat - EPSILON && e.endBeat > startBeat + EPSILON).map(e => e.id)
    };
  }

  const voiceByKey = new Map(voices.map(v => [v.key, v]));
  const steps = (config.steps || []).map((step, index) => {
    const window = windows[step.window];
    if (!window) fail(`крок ${step.id}: вікна ${step.window} немає`);
    const audibleKeys = [...new Set((step.audibleGroups || []).flatMap(g => {
      if (!groups[g]) fail(`крок ${step.id}: групи ${g} немає`);
      return groups[g] || [];
    }))];
    if (!audibleKeys.length) fail(`крок ${step.id}: жоден голос не звучить`);
    if (!['once', 'loop'].includes(step.playbackMode)) fail(`крок ${step.id}: playbackMode`);
    if (step.action === 'enable-voice-group' && !groups[step.actionGroup]) fail(`крок ${step.id}: actionGroup`);
    const audibleLayers = audibleKeys.map(key => layerOf.get(key));
    // Every audible voice must have notes in the window (not necessarily from its first beat).
    const silentIn = (range, keys) => keys.filter(key => !notesIn(timeline, [layerOf.get(key)], range.startBeat, range.endBeat).length);
    if (window) for (const key of silentIn(window, audibleKeys)) fail(`крок ${step.id}: голос ${key} мовчить у вікні ${step.window}`);
    if (window && step.action === 'enable-voice-group') {
      for (const key of silentIn(window, groups[step.actionGroup] || [])) fail(`крок ${step.id}: голос ${key} мовчить у вікні ${step.window}`);
    }

    // Later entries inside the window (UA01): declared beats must be the real first attacks.
    const entries = window && step.entryBeats ? entriesOf(timeline, audibleKeys.map(key => voiceByKey.get(key)), window) : [];
    if (window && step.entryBeats) {
      const real = [...new Set(entries.map(e => e.beat))].sort((a, b) => a - b);
      const declared = [...step.entryBeats].sort((a, b) => a - b);
      if (real.join() !== declared.join()) fail(`крок ${step.id}: вступи ${declared.join(', ')}, а в партитурі ${real.join(', ') || '—'}`);
    }

    // A/B fragments (UA03): each window is played by its own button, once.
    let fragments = [];
    if (step.action === 'compare') {
      const ids = step.compare?.windows || [];
      if (ids.length < 2) fail(`крок ${step.id}: для порівняння потрібні два вікна`);
      fragments = ids.map((id, i) => {
        const range = windows[id];
        if (!range) { fail(`крок ${step.id}: вікна ${id} немає`); return null; }
        for (const key of silentIn(range, audibleKeys)) fail(`крок ${step.id}: голос ${key} мовчить у вікні ${id}`);
        return {id, label: step.compare.labels?.[i] || id, range, soundingSeconds: soundingSeconds(timeline, audibleLayers, range)};
      }).filter(Boolean);
      if (step.completion !== 'compare-heard') fail(`крок ${step.id}: completion compare-heard`);
    }

    return {
      ...step,
      index,
      windowRange: window,
      audibleKeys,
      actionKeys: groups[step.actionGroup] || [],
      entries,
      fragments,
      soundingSeconds: window ? soundingSeconds(timeline, audibleLayers, window) : 0
    };
  });
  if (!steps.length) fail('немає кроків');

  // A claim that two windows of one voice have the same notes must hold in the timeline.
  let comparison = null;
  if (config.comparison) {
    const {windows: ids = [], voice, match} = config.comparison;
    const layerId = layerOf.get(voice);
    if (!layerId) fail(`порівняння: невідомий голос ${voice}`);
    if (match !== 'relative-start-pitch-duration') fail(`порівняння: невідомий спосіб ${match}`);
    const shapes = ids.map(id => windows[id] ? melodicShape(timeline, layerId, windows[id]) : (fail(`порівняння: вікна ${id} немає`), null));
    if (layerId && shapes.length >= 2 && shapes.every(Boolean)) {
      const same = shapes.every(shape => JSON.stringify(shape) === JSON.stringify(shapes[0]));
      if (!shapes[0].length) fail('порівняння: у вікні немає нот');
      else if (shapes.some(shape => shape.flat().some(value => !Number.isFinite(value)))) fail('порівняння: неповні дані нот');
      else if (!same) fail(`порівняння: голос ${voice} у вікнах ${ids.join(' і ')} не збігається`);
      else comparison = {windows: ids, voice, layerId, notes: shapes[0].length};
    }
  }

  if (problems.length) throw Error(problems.join('; '));
  return Object.freeze({config, voices, groups, windows, steps, layerOf, comparison});
}

/**
 * Musical facts of one voice in a window, from the timeline only (used by tests and the
 * report): attacks inside the window and the longest sounding note.
 */
export function voiceFacts(timeline, layerId, window) {
  const notes = timeline.events.filter(e => e.layer === layerId && e.startBeat < window.endBeat - EPSILON && e.endBeat > window.startBeat + EPSILON);
  const attacks = notes.filter(e => e.startBeat >= window.startBeat - EPSILON);
  const longest = notes.reduce((best, e) => Math.max(best, Math.min(e.endBeat, window.endBeat) - Math.max(e.startBeat, window.startBeat)), 0);
  return {notes: notes.length, attacks: attacks.length, longestBeats: longest, pitches: [...new Set(notes.map(e => e.midi))]};
}

// ------------------------------------------------------------------ controller

/**
 * store: {read() → saved | null, write(saved)} for this exploration (Explore store).
 * Nothing here starts sound except listen(), again() and explicit transport actions.
 */
export function createVoiceExploration({transport, resolved, store = null}) {
  const {voices, groups, steps} = resolved;
  const listeners = new Set();
  const saved = store?.read?.() || null;

  let stepIndex = Math.min(Math.max(0, saved?.step ?? 0), steps.length - 1);
  const statuses = Object.fromEntries(steps.map(s => [s.id, saved?.steps?.[s.id] === STEP_STATUS.completed ? STEP_STATUS.completed : saved?.steps?.[s.id] === STEP_STATUS.skipped ? STEP_STATUS.skipped : STEP_STATUS.pending]));
  let finished = Boolean(saved?.finished);
  let generation = 0;
  let disposed = false;

  // One listening run of the current step.
  let run = freshRun();
  function freshRun() {
    return {heard: 0, combined: 0, combinedOn: false, discovered: false, lastPosition: null, soloKey: null, notice: '', started: false, fragment: null, fragmentHeard: {}};
  }

  const current = () => steps[stepIndex];
  const isFree = step => step.action === 'free-exploration';
  const isCompare = step => step.action === 'compare';
  const fragmentOf = (step, id) => step.fragments.find(f => f.id === id) || null;
  const fragmentDone = fragment => (run.fragmentHeard[fragment.id] || 0) >= fragment.soundingSeconds * HEARD_SHARE;
  const layerIds = keys => keys.map(key => resolved.layerOf.get(key));

  function persist() {
    store?.write?.({step: stepIndex, steps: {...statuses}, finished});
  }

  function snapshot() {
    const step = current();
    const t = transport.getState();
    let phase;
    if (t.status === 'error') phase = 'error';
    else if (finished && isFree(step)) phase = 'completed';
    else if (run.discovered) phase = 'discovery';
    else if (t.status === 'preparing') phase = 'preparing';
    else if (t.status === 'playing') phase = isFree(step) ? 'free' : 'playing';
    else if (isFree(step)) phase = 'free';
    else if (t.status === 'paused' && run.started) phase = 'paused';
    else phase = 'ready';
    return {
      stepIndex,
      stepId: step.id,
      stepCount: steps.length,
      phase,
      statuses: {...statuses},
      finished,
      heardSeconds: run.heard,
      combinedSeconds: run.combined,
      combined: run.combinedOn,
      soloKey: run.soloKey,
      notice: run.notice,
      fragment: run.fragment,
      fragments: step.fragments.map(f => ({id: f.id, label: f.label, heard: fragmentDone(f), share: Math.min(1, (run.fragmentHeard[f.id] || 0) / (f.soundingSeconds || 1))})),
      voices: voices.map(v => ({...v, audible: Boolean(t.voices?.[v.layerId]?.audible)})),
      transport: t
    };
  }

  function notify() {
    if (disposed) return;
    const state = snapshot();
    for (const listener of [...listeners]) {
      try { listener(state); } catch { /* a broken view must not stop music */ }
    }
  }

  const unsubscribe = transport.subscribe(() => notify());

  /** Sets voices for the current step: only its audible groups sound. */
  function applyStepVoices(step) {
    transport.clearVoices();
    const audible = new Set(layerIds(step.audibleKeys));
    for (const v of voices) if (!audible.has(v.layerId)) transport.setMuted(v.layerId, true);
  }

  /** Shows a step without sound: window, voices and position at the window start. */
  async function show(index) {
    const myGeneration = ++generation;
    stepIndex = Math.min(Math.max(0, index), steps.length - 1);
    run = freshRun();
    const step = current();
    transport.pause();
    applyStepVoices(step);
    const range = isCompare(step) ? step.fragments[0].range : step.windowRange;
    run.fragment = isCompare(step) ? step.fragments[0].id : null;
    await transport.setLoop({start: range.start, end: range.end, repeat: step.playbackMode === 'loop' && !isCompare(step)});
    if (myGeneration !== generation) return;
    transport.stop();
    persist();
    notify();
  }

  /** The step's main listening action (explicit user action). */
  async function listen() {
    const step = current();
    if (isCompare(step)) {
      const next = step.fragments.find(f => !fragmentDone(f)) || fragmentOf(step, run.fragment) || step.fragments[0];
      return playFragment(next.id);
    }
    if (run.discovered && !isFree(step)) return false;
    const t = transport.getState();
    if (t.status === 'playing' || t.status === 'preparing') return true;
    run.started = true;
    run.lastPosition = null;
    notify();
    return transport.play();
  }

  /** Replays the step window from its start with the step's own voices. */
  async function again() {
    await show(stepIndex);
    return listen();
  }

  /**
   * A/B step: plays one fragment once, from its start, with the step's voices. The other
   * fragment never follows by itself; each has its own button.
   */
  async function playFragment(id) {
    const step = current();
    const fragment = isCompare(step) && fragmentOf(step, id);
    if (!fragment) return false;
    const myGeneration = ++generation;
    transport.pause();
    run.fragment = id;
    run.started = true;
    run.lastPosition = null;
    await transport.setLoop({start: fragment.range.start, end: fragment.range.end, repeat: false});
    if (myGeneration !== generation) return false;
    transport.stop();
    notify();
    return transport.play();
  }

  function pause() {
    transport.pause();
    run.lastPosition = null;
    notify();
  }

  /** Step 3: the lower group comes back by gain only; position, loop and schedule stay. */
  function combine() {
    const step = current();
    if (step.action !== 'enable-voice-group') return false;
    if (transport.getState().status !== 'playing') {
      run.notice = 'start-first';
      notify();
      return false;
    }
    for (const layerId of layerIds(step.actionKeys)) transport.setMuted(layerId, false);
    run.combinedOn = true;
    run.notice = '';
    notify();
    return true;
  }

  /**
   * Called from requestAnimationFrame. Counts only audio-clock time that was played:
   * paused, preparing, seeks and loop wraps add nothing.
   */
  function tick() {
    if (disposed) return;
    const step = current();
    const t = transport.getState();
    if (t.status !== 'playing') {
      run.lastPosition = null;
      if (t.status === 'ended' && !run.discovered) {
        if (step.completion === 'window-ended' && run.heard >= step.soundingSeconds * HEARD_SHARE) complete(step);
        if (isCompare(step) && step.fragments.every(fragmentDone)) complete(step);
      }
      return;
    }
    const frame = transport.frame();
    const position = frame.positionSeconds;
    const previous = run.lastPosition;
    run.lastPosition = position;
    if (previous === null) return;
    const delta = position - previous;
    if (!(delta > 0 && delta < MAX_FRAME_JUMP)) return;
    // Listening is sound, not a switched-on gain: some audible voice must have a note now.
    const sounding = new Set(frame.activeLayerIds);
    if (!sounding.size) return;
    run.heard += delta;
    if (isCompare(step) && run.fragment) {
      const fragment = fragmentOf(step, run.fragment);
      if (fragment && position > fragment.range.start && position <= fragment.range.end + EPSILON) {
        run.fragmentHeard[fragment.id] = (run.fragmentHeard[fragment.id] || 0) + delta;
        notify();
      }
    }
    if (step.completion === 'hear-combined-voices' && run.combinedOn && !run.discovered) {
      const base = layerIds(step.audibleKeys);
      const added = layerIds(step.actionKeys);
      const allOn = [...base, ...added].every(id => t.voices?.[id]?.audible);
      // Both the running voices and the added ones must really sound at this moment.
      const together = base.some(id => sounding.has(id)) && added.some(id => sounding.has(id));
      if (allOn && together) run.combined += delta / t.speed; // real seconds of sound
      if (run.combined >= (step.minimumCombinedListeningSeconds ?? 2)) {
        complete(step);
        // The guided loop is not endless: it finishes at the end of the current pass.
        transport.endLoopAtBoundary();
      }
    }
  }

  function complete(step) {
    run.discovered = true;
    statuses[step.id] = STEP_STATUS.completed;
    persist();
    notify();
  }

  async function next() {
    const step = current();
    if (statuses[step.id] !== STEP_STATUS.completed && !step.optional) statuses[step.id] = STEP_STATUS.skipped;
    if (stepIndex < steps.length - 1) return show(stepIndex + 1);
    persist();
    notify();
  }

  /** Skipping never marks a step as heard. */
  const skip = next;

  async function back() {
    if (stepIndex > 0) return show(stepIndex - 1);
  }

  async function goTo(index) {
    return show(index);
  }

  /** Free step only: the user decides when the exploration is finished. */
  function finish() {
    const step = current();
    if (!isFree(step)) return;
    transport.pause();
    statuses[step.id] = STEP_STATUS.completed;
    finished = true;
    persist();
    notify();
  }

  async function restartExploration() {
    finished = false;
    for (const s of steps) statuses[s.id] = STEP_STATUS.pending;
    return show(0);
  }

  // ---------------------------------------------------------------- voices (free step)

  function audibleKeys() {
    const t = transport.getState();
    return voices.filter(v => t.voices?.[v.layerId]?.audible).map(v => v.key);
  }

  /** Mute or unmute one voice; the last sounding voice cannot be switched off. */
  function toggleVoice(key) {
    const layerId = resolved.layerOf.get(key);
    if (!layerId) return false;
    const sounding = audibleKeys();
    const on = sounding.includes(key);
    if (on && sounding.length <= 1) {
      run.notice = 'last-voice';
      notify();
      return false;
    }
    run.soloKey = null;
    run.notice = '';
    transport.setMuted(layerId, on);
    return true;
  }

  /** Solo clears every earlier state: only this voice sounds. Again → all voices. */
  function soloVoice(key) {
    if (!resolved.layerOf.has(key)) return false;
    if (run.soloKey === key) return allVoices();
    transport.clearVoices();
    for (const v of voices) if (v.key !== key) transport.setMuted(v.layerId, true);
    run.soloKey = key;
    run.notice = '';
    notify();
    return true;
  }

  function allVoices() {
    transport.clearVoices();
    run.soloKey = null;
    run.notice = '';
    notify();
    return true;
  }

  function setRepeat(repeat) {
    const step = current();
    if (!isFree(step)) return Promise.resolve(false);
    return transport.setLoop({start: step.windowRange.start, end: step.windowRange.end, repeat: Boolean(repeat)});
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(snapshot());
    return () => listeners.delete(listener);
  }

  function dispose() {
    if (disposed) return;
    generation++;
    transport.pause();
    unsubscribe();
    listeners.clear();
    disposed = true;
  }

  return {
    enter: () => show(stepIndex),
    listen,
    playFragment,
    again,
    pause,
    combine,
    tick,
    next,
    skip,
    back,
    goTo,
    finish,
    restartExploration,
    toggleVoice,
    soloVoice,
    allVoices,
    setRepeat,
    subscribe,
    getState: snapshot,
    dispose,
    groups,
    steps,
    voices
  };
}
