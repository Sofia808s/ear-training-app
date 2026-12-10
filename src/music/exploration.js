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
 *
 * Package 02.A.3–03.B.1 (UA10, W06, W12, W03), still backward compatible:
 *  - template "B" (melody / accompaniment / harmony roles) runs on the same controller; its
 *    roles are layers of a runtime role projection (src/music/study-timeline.js).
 *  - timelineKind "derived" / "projection": the study timeline comes from an adapter, not from
 *    the full score; edition is compared by its first word on both sides.
 *  - voice.display: a short visible name; the score's own label stays for checks and aria.
 *  - comparisons: one or more claims; each window may name its own voice (canon entries).
 *  - step.cycles: a voice repeats a pattern of N beats inside the window (W06 bass) — verified.
 *  - step.attackGroups: groups of attacks per metric unit (W03 triplets) — verified, drawn.
 *  - step.chordLines: marks the common attacks of several voices (UA10 harmony).
 *  - step.context: an optional short context the user may start; it never counts as heard.
 *  - entryBeats may include the window's first attack (W06, W12); later entries must be named.
 *
 * Package 03.B–05.D (17 works from the V6 BCD specifications), still backward compatible:
 *  - windowEvidence {window: {noteIds: {voice: [id]}}}: the notes each voice sounds in each
 *    window, held notes included. Verified id for id; a stale specification is refused.
 *  - focusEvidence {name: [id]}: notes to highlight (never new sound); ids must exist.
 *  - scope.excludedSourceLayers: score layers left out of the study; each must be silent in
 *    every window and no voice may use it (UA06, UA07, UA12: track 3).
 *  - meterPolicy "unknown-no-measure-labels" / visualization.showMeasureLines false: the source
 *    has no reliable meter, so no measure lines or numbers are drawn.
 *  - harmonyCards [{window, pitchClasses, noteIds}]: the pitch classes of the notes that start
 *    in a window (W04). A set of pitch classes, not a claim of simultaneous sounding.
 *  - template "D" (motifs, phrases, local form): form.blocks, evidenceChecks, freeWindows and
 *    the relation of every A/B pair are checked by src/music/form.js. A/B rows share one beat
 *    and one pitch scale. In the free step a window is picked by chooseWindow(), without sound.
 *  - template "C" (pulse): config.rhythm is checked by src/music/pulse.js; action "pulse-tap"
 *    (pulseMode guided | independent) completes as "pulse-listened" after 85 % of the window was
 *    really heard. Taps are optional, recorded on the audio clock, never scored, never XP; a
 *    guided step starts with a one-bar count-in; the metronome is gain-only clicks of the shared
 *    transport. A step heard without taps is «прослухано», with taps «відстукано».
 */

import {resolveRhythm} from './pulse.js';
import {resolveForm} from './form.js';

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
function entriesOf(timeline, voices, window, {fromStart = false} = {}) {
  return voices.map(voice => {
    const first = notesIn(timeline, [voice.layerId], window.startBeat, window.endBeat)[0];
    return first && {key: voice.key, layerId: voice.layerId, label: voice.label, beat: first.startBeat, noteId: first.id};
  }).filter(entry => entry && (fromStart ? entry.beat >= window.startBeat - EPSILON : entry.beat > window.startBeat + EPSILON));
}

/** Attacks of one layer that start inside [startBeat, endBeat), in time order. */
function attacksIn(timeline, layerId, startBeat, endBeat) {
  return timeline.events
    .filter(e => e.layer === layerId && e.startBeat >= startBeat - EPSILON && e.startBeat < endBeat - EPSILON)
    .sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
}

/** The notes of one layer in a window as [relative start, pitch, duration] (beats). */
export function melodicShape(timeline, layerId, window) {
  return timeline.events
    .filter(e => e.layer === layerId && e.startBeat >= window.startBeat - EPSILON && e.startBeat < window.endBeat - EPSILON)
    .map(e => [Math.round((e.startBeat - window.startBeat) * 1000) / 1000, e.midi, Math.round((e.endBeat - e.startBeat) * 1000) / 1000]);
}

/**
 * Visual marks of a step, each checked against the timeline:
 *  - cycles {voice, lengthBeats}: the voice repeats the same notes every lengthBeats (W06 bass);
 *  - attackGroups {voice, unitBeats, size}: each metric unit holds `size` attacks (W03 triplets);
 *  - chordLines {voices}: beats where at least two of these voices attack together (UA10).
 */
function resolveMarks(step, window, timeline, layerOf, fail) {
  const out = {spans: [], chordBeats: [], chordLayers: []};
  if (step.cycles) {
    const {voice, lengthBeats} = step.cycles;
    const layerId = layerOf(voice);
    const count = Math.round((window.endBeat - window.startBeat) / lengthBeats);
    if (!layerId || !(lengthBeats > 0) || Math.abs(count * lengthBeats - (window.endBeat - window.startBeat)) > EPSILON || count < 2) {
      fail(`крок ${step.id}: цикли ${voice} по ${lengthBeats}`);
    } else {
      const shapes = Array.from({length: count}, (_, i) => {
        const from = window.startBeat + i * lengthBeats;
        return melodicShape(timeline, layerId, {startBeat: from, endBeat: from + lengthBeats});
      });
      if (!shapes[0].length || shapes.some(shape => JSON.stringify(shape) !== JSON.stringify(shapes[0]))) fail(`крок ${step.id}: голос ${voice} не повторює цикл`);
      else {
        out.cycle = {voice, layerId, lengthBeats, count, notes: shapes[0].length};
        out.spans.push(...shapes.map((_, i) => ({layerId, startBeat: window.startBeat + i * lengthBeats, endBeat: window.startBeat + (i + 1) * lengthBeats, index: i + 1, kind: 'cycle'})));
      }
    }
  }
  if (step.attackGroups) {
    const {voice, unitBeats, size} = step.attackGroups;
    const layerId = layerOf(voice);
    if (!layerId || !(unitBeats > 0) || !(size > 0)) fail(`крок ${step.id}: групи ${voice}`);
    else {
      const groups = [];
      for (let from = window.startBeat; from < window.endBeat - EPSILON; from += unitBeats) {
        const attacks = attacksIn(timeline, layerId, from, from + unitBeats);
        if (attacks.length !== size) fail(`крок ${step.id}: на долі ${from} ${attacks.length} звуки, а не ${size}`);
        groups.push({layerId, startBeat: from, endBeat: from + unitBeats, index: groups.length + 1, kind: 'group', noteIds: attacks.map(e => e.id)});
      }
      out.attackGroup = {voice, layerId, unitBeats, size, count: groups.length};
      out.spans.push(...groups);
    }
  }
  if (step.chordLines) {
    const layerIds = (step.chordLines.voices || []).map(layerOf);
    if (layerIds.length < 2 || layerIds.some(id => !id)) fail(`крок ${step.id}: chordLines`);
    else {
      const counts = new Map();
      for (const id of layerIds) {
        for (const beat of new Set(attacksIn(timeline, id, window.startBeat, window.endBeat).map(e => e.startBeat))) counts.set(beat, (counts.get(beat) || 0) + 1);
      }
      out.chordBeats = [...counts].filter(([, n]) => n >= 2).map(([beat]) => beat).sort((a, b) => a - b);
      out.chordLayers = layerIds;
      if (!out.chordBeats.length) fail(`крок ${step.id}: спільних ударів немає`);
    }
  }
  return out;
}

const NO_METER = 'unknown-no-measure-labels';
const sameSet = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');

/**
 * Evidence written into a specification, checked against the timeline actually loaded:
 * window notes, highlighted notes, the layers left out and the pitch-class cards.
 */
function resolveEvidence(config, timeline, windows, layerOf, fail) {
  for (const [name, evidence] of Object.entries(config.windowEvidence || {})) {
    const range = windows[name];
    if (!range) { fail(`windowEvidence: вікна ${name} немає`); continue; }
    for (const [key, ids] of Object.entries(evidence?.noteIds || {})) {
      const layerId = layerOf.get(key);
      if (!layerId) { fail(`windowEvidence ${name}: невідомий голос ${key}`); continue; }
      const real = notesIn(timeline, [layerId], range.startBeat, range.endBeat).map(e => e.id);
      if (!sameSet(real, ids)) fail(`windowEvidence ${name}.${key}: у партитурі ${real.length} нот, у специфікації ${ids.length}`);
    }
  }

  const focus = {};
  for (const [name, ids] of Object.entries(config.focusEvidence || {})) {
    const missing = (ids || []).filter(id => !timeline.byId?.get(id));
    if (!ids?.length || missing.length) fail(`focusEvidence ${name}: немає нот ${missing.join(', ')}`);
    else focus[name] = [...ids];
  }

  const excluded = (config.scope?.excludedSourceLayers || []).map(String);
  const used = new Set(layerOf.values());
  for (const layerId of excluded) {
    if (!timeline.layers.some(layer => layer.id === layerId)) fail(`scope: шару ${layerId} немає`);
    if (used.has(layerId)) fail(`scope: шар ${layerId} виключено, але він є голосом`);
    for (const range of Object.values(windows)) {
      if (notesIn(timeline, [layerId], range.startBeat, range.endBeat).length) fail(`scope: шар ${layerId} звучить у вікні ${range.id}`);
    }
  }

  // Pitch classes of the notes that start in a window: what the card shows is what sounds.
  const harmonyCards = (config.harmonyCards || []).map(card => {
    const range = windows[card.window];
    if (!range) { fail(`harmonyCards: вікна ${card.window} немає`); return null; }
    const starting = timeline.events.filter(e => e.startBeat >= range.startBeat - EPSILON && e.startBeat < range.endBeat - EPSILON);
    const classes = [...new Set(starting.map(e => e.midi % 12))].sort((x, y) => x - y);
    const declared = [...new Set(card.pitchClasses || [])].sort((x, y) => x - y);
    if (!sameSet(starting.map(e => e.id), card.noteIds || [])) fail(`harmonyCards ${card.window}: ноти не збігаються`);
    if (classes.join() !== declared.join()) fail(`harmonyCards ${card.window}: класи висот ${classes.join(',')}, а не ${declared.join(',')}`);
    // The page names white-key classes only; another class would need a spelling decision.
    if (classes.some(pc => ![0, 2, 4, 5, 7, 9, 11].includes(pc))) fail(`harmonyCards ${card.window}: альтеровані класи висот не підтримано`);
    return {window: card.window, pitchClasses: classes, noteIds: starting.map(e => e.id)};
  }).filter(Boolean);

  const showMeasures = config.meterPolicy !== NO_METER && config.visualization?.showMeasureLines !== false;
  return {focus, focusIds: [...new Set(Object.values(focus).flat())], scope: {excludedSourceLayers: excluded}, harmonyCards, showMeasures};
}

/** Throws an Error listing every problem; returns the config resolved against the timeline. */
export function resolveExploration(config, timeline) {
  const problems = [];
  const fail = message => problems.push(message);
  if (config?.schema !== EXPLORATION_SCHEMA) fail(`schema: очікується ${EXPLORATION_SCHEMA}`);
  if (!['A', 'B', 'C', 'D'].includes(config?.template)) fail('template: очікується A, B, C або D');
  if (config?.graded !== false || config?.xp !== false) fail('дослідження не оцінюється й не дає XP');
  if (!timeline?.events?.length) fail('немає партитури');
  if (problems.length) throw Error(problems.join('; '));

  if (timeline.kind !== config.timelineKind) fail(`timelineKind ${config.timelineKind}, а завантажено ${timeline.kind}`);
  if (timeline.id !== config.workId) fail(`твір ${timeline.id}, а конфіг для ${config.workId}`);
  const firstWord = text => String(text || '').trim().split(/\s/)[0];
  const edition = firstWord(timeline.edition);
  if (edition !== firstWord(config.edition)) fail(`редакція ${edition || '—'}, а конфіг для ${config.edition}`);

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
    const label = layer?.label || voice?.label || key;
    return {key, layerId: String(voice?.layer), label: voice?.display || label, fullLabel: label, color};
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
    if (step.action === 'pulse-tap') {
      if (config.template !== 'C' || !config.rhythm) fail(`крок ${step.id}: pulse-tap лише в шаблоні C`);
      if (!['guided', 'independent'].includes(step.pulseMode)) fail(`крок ${step.id}: pulseMode`);
      if (step.completion !== 'pulse-listened') fail(`крок ${step.id}: completion pulse-listened`);
    }
    if (config.template === 'C' && !config.rhythm?.pulsePositionsByWindow?.[step.window]) fail(`крок ${step.id}: немає пульсу для вікна ${step.window}`);
    const audibleLayers = audibleKeys.map(key => layerOf.get(key));
    // Every audible voice must have notes in the window (not necessarily from its first beat).
    const silentIn = (range, keys) => keys.filter(key => !notesIn(timeline, [layerOf.get(key)], range.startBeat, range.endBeat).length);
    if (window) for (const key of silentIn(window, audibleKeys)) fail(`крок ${step.id}: голос ${key} мовчить у вікні ${step.window}`);
    if (window && step.action === 'enable-voice-group') {
      for (const key of silentIn(window, groups[step.actionGroup] || [])) fail(`крок ${step.id}: голос ${key} мовчить у вікні ${step.window}`);
    }

    // Entries inside the window: every declared beat is a real first attack of an audible
    // voice, and every voice that starts after the first one is declared. The opening voice may
    // be named too (W06, W12: the first entry is part of the canon) or not (UA01).
    let entries = [];
    if (window && step.entryBeats) {
      const firsts = entriesOf(timeline, audibleKeys.map(key => voiceByKey.get(key)), window, {fromStart: true});
      const opening = Math.min(...firsts.map(e => e.beat));
      const declared = [...step.entryBeats].sort((a, b) => a - b);
      const later = [...new Set(firsts.filter(e => e.beat > opening + EPSILON).map(e => e.beat))].sort((a, b) => a - b);
      const known = new Set(firsts.map(e => e.beat));
      const named = declared.filter(beat => beat > opening + EPSILON);
      if (declared.some(beat => !known.has(beat)) || named.join() !== later.join()) {
        const real = declared.includes(opening) ? [opening, ...later] : later;
        fail(`крок ${step.id}: вступи ${declared.join(', ')}, а в партитурі ${real.join(', ') || '—'}`);
      }
      entries = firsts.filter(e => declared.includes(e.beat));
    }

    const marks = window ? resolveMarks(step, window, timeline, keyName => layerOf.get(keyName), fail) : {};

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

    // Optional short context (W03 step 2): started only by its own button, never counted.
    let context = null;
    if (step.context) {
      const range = windows[step.context.window];
      const keys = [...new Set((step.context.groups || []).flatMap(g => groups[g] || []))];
      if (!range) fail(`крок ${step.id}: вікна контексту ${step.context.window} немає`);
      else if (!keys.length) fail(`крок ${step.id}: контекст без голосів`);
      else {
        for (const key of silentIn(range, keys)) fail(`крок ${step.id}: голос ${key} мовчить у контексті`);
        context = {range, keys, label: step.context.label || step.context.window};
      }
    }

    return {
      ...step,
      index,
      windowRange: window,
      audibleKeys,
      actionKeys: groups[step.actionGroup] || [],
      entries,
      ...marks,
      context,
      fragments,
      soundingSeconds: window ? soundingSeconds(timeline, audibleLayers, window) : 0
    };
  });
  if (!steps.length) fail('немає кроків');

  // Claims that windows have the same notes must hold in the timeline. Each window may name
  // its own voice: a canon entry is the same tune in another voice, later.
  const claims = [config.comparison, ...(config.comparisons || [])].filter(Boolean);
  const comparisons = claims.map(claim => {
    const {windows: ids = [], voice, voices: perWindow, match} = claim;
    const keys = ids.map((_, i) => perWindow?.[i] ?? voice);
    const layerIds = keys.map(key => layerOf.get(key));
    keys.forEach((key, i) => { if (!layerIds[i]) fail(`порівняння: невідомий голос ${key}`); });
    if (match !== 'relative-start-pitch-duration') fail(`порівняння: невідомий спосіб ${match}`);
    const shapes = ids.map((id, i) => windows[id] && layerIds[i] ? melodicShape(timeline, layerIds[i], windows[id]) : (windows[id] || fail(`порівняння: вікна ${id} немає`), null));
    if (shapes.length < 2 || !shapes.every(Boolean)) return null;
    if (!shapes[0].length) fail('порівняння: у вікні немає нот');
    else if (shapes.some(shape => shape.flat().some(value => !Number.isFinite(value)))) fail('порівняння: неповні дані нот');
    else if (!shapes.every(shape => JSON.stringify(shape) === JSON.stringify(shapes[0]))) fail(`порівняння: ${keys.join('/')} у вікнах ${ids.join(' і ')} не збігається`);
    else return {windows: ids, voice: keys[0], voices: keys, layerId: layerIds[0], layerIds, notes: shapes[0].length};
    return null;
  }).filter(Boolean);

  const evidence = resolveEvidence(config, timeline, windows, layerOf, fail);
  const rhythm = resolveRhythm(config, timeline, windows, fail);
  if (config.template === 'C' && !rhythm) fail('шаблон C без rhythm');
  const form = resolveForm(config, timeline, windows, steps, layerOf, evidence.focus, comparisons, fail);
  for (const step of steps) if (form.relations[step.id]) step.relation = form.relations[step.id];

  if (problems.length) throw Error(problems.join('; '));
  return Object.freeze({
    config, timeline, voices, groups, windows, steps, layerOf, ...evidence, rhythm,
    form: form.form, evidenceChecks: form.evidenceChecks, freeChoices: form.freeChoices,
    // `comparison` keeps its 02.A.2 shape (one voice); `comparisons` carries every claim.
    comparison: comparisons[0] ? {windows: comparisons[0].windows, voice: comparisons[0].voice, layerId: comparisons[0].layerId, notes: comparisons[0].notes} : null,
    comparisons});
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
  // Template C: pulse steps the learner also tapped along (else they were «прослухано»).
  const tapped = {...(saved?.tapped || {})};
  const rhythm = resolved.rhythm || null;
  let generation = 0;
  let disposed = false;

  // One listening run of the current step.
  let run = freshRun();
  function freshRun() {
    return {heard: 0, combined: 0, combinedOn: false, discovered: false, lastPosition: null, soloKey: null, notice: '', started: false, fragment: null, fragmentHeard: {}, context: false,
      taps: [], lastTapMs: -Infinity, metronome: false, freeWindow: null};
  }

  const current = () => steps[stepIndex];
  const isFree = step => step.action === 'free-exploration';
  const isCompare = step => step.action === 'compare';
  const isPulse = step => step.action === 'pulse-tap';
  const fragmentOf = (step, id) => step.fragments.find(f => f.id === id) || null;
  const fragmentDone = fragment => (run.fragmentHeard[fragment.id] || 0) >= fragment.soundingSeconds * HEARD_SHARE;
  const layerIds = keys => keys.map(key => resolved.layerOf.get(key));

  function persist() {
    store?.write?.({step: stepIndex, steps: {...statuses}, finished, ...(rhythm ? {tapped: {...tapped}} : {})});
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
      context: run.context,
      taps: [...run.taps],
      metronome: run.metronome,
      countIn: rhythm ? transport.countIn?.() ?? null : null,
      tapped: {...tapped},
      // Template D free step: the picked window (null: the step's own window).
      freeWindow: run.freeWindow,
      // Independent pulse: the grid is shown only after the step was really heard.
      pulseShown: Boolean(rhythm) && !(isPulse(step) && step.pulseMode === 'independent' && statuses[step.id] !== STEP_STATUS.completed),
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
    if (rhythm) {
      // The pulse of this window rides on the same schedule; guided steps start with it audible.
      const grid = rhythm.byWindow[step.window];
      run.metronome = isPulse(step) && step.pulseMode === 'guided';
      transport.setPulse({beats: grid.beats, accents: grid.accents, audible: run.metronome});
    }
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
    if (run.context) await leaveContext();
    if (run.discovered && !isFree(step)) return false;
    const t = transport.getState();
    if (t.status === 'playing' || t.status === 'preparing') return true;
    const fromStart = Math.abs(t.positionSeconds - step.windowRange.start) < 0.02;
    run.started = true;
    run.lastPosition = null;
    notify();
    // A guided pulse step counts one bar in before the music, only after this explicit Play.
    if (rhythm && isPulse(step) && step.pulseMode === 'guided' && fromStart) {
      return transport.play({countIn: {pulses: rhythm.countInPulses, pulseBeat: rhythm.pulseBeat}});
    }
    return transport.play();
  }

  /**
   * One tap (Space, the tap field). Recorded at the beat heard now, from the audio clock; not
   * during the count-in, not outside the window, never scored. Returns true when recorded.
   */
  function tap(atMs = globalThis.performance?.now?.() ?? Date.now()) {
    const step = current();
    if (!rhythm || transport.getState().status !== 'playing' || transport.countIn?.()) return false;
    if (atMs - run.lastTapMs < 70) return false; // one press, one tap
    const beat = transport.beatNow();
    const range = run.context && step.context ? step.context.range : step.windowRange;
    if (beat < range.startBeat - 1e-6 || beat > range.endBeat + 1e-6) return false;
    run.lastTapMs = atMs;
    // A new pass of a repeated window starts a fresh row of taps.
    if (run.taps.length && beat < run.taps.at(-1) - rhythm.pulseBeat) run.taps = [];
    run.taps.push(Math.round(beat * 1000) / 1000);
    notify();
    return true;
  }

  /**
   * Free step of template D: listen to one block or window. Never starts sound: playback stops
   * and the position goes to the start of the picked window.
   */
  async function chooseWindow(id) {
    const step = current();
    const choice = resolved.freeChoices?.find(c => c.id === id);
    if (!isFree(step) || !choice) return false;
    const myGeneration = ++generation;
    transport.pause();
    const range = resolved.windows[id];
    run.freeWindow = id === step.window ? null : id;
    run.lastPosition = null;
    await transport.setLoop({start: range.start, end: range.end, repeat: true});
    if (myGeneration !== generation) return false;
    await transport.seek(range.start);
    notify();
    return true;
  }

  /** The audible pulse (metronome) on or off: gain only. */
  function setMetronome(on) {
    if (!rhythm) return false;
    run.metronome = Boolean(on);
    transport.setPulseAudible(run.metronome);
    notify();
    return true;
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

  /**
   * The step's optional context (W03: the melody entering over the accompaniment). Only an
   * explicit press starts it; it plays once with its own voices and never counts as heard.
   */
  async function playContext() {
    const step = current();
    if (!step.context) return false;
    const myGeneration = ++generation;
    transport.pause();
    transport.clearVoices();
    const keys = new Set(step.context.keys);
    for (const v of voices) if (!keys.has(v.key)) transport.setMuted(v.layerId, true);
    run.context = true;
    run.soloKey = null;
    run.lastPosition = null;
    run.notice = '';
    await transport.setLoop({start: step.context.range.start, end: step.context.range.end, repeat: false});
    if (myGeneration !== generation) return false;
    transport.stop();
    notify();
    return transport.play();
  }

  /** Back from the context to the step's own window and voices, silently. */
  async function leaveContext() {
    const step = current();
    const myGeneration = ++generation;
    transport.pause();
    run.context = false;
    run.lastPosition = null;
    applyStepVoices(step);
    await transport.setLoop({start: step.windowRange.start, end: step.windowRange.end, repeat: step.playbackMode === 'loop'});
    if (myGeneration !== generation) return;
    transport.stop();
    notify();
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
        if (['window-ended', 'pulse-listened'].includes(step.completion) && run.heard >= step.soundingSeconds * HEARD_SHARE) complete(step);
        if (isCompare(step) && step.fragments.every(fragmentDone)) complete(step);
        // A free step that plays once (UA10 ending) may show its observation after a real pass.
        if (isFree(step) && step.discovery && !run.context && run.heard >= step.soundingSeconds * HEARD_SHARE) {
          run.discovered = true;
          notify();
        }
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
    // The optional context is extra listening, never the step's own window.
    if (run.context) return;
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
    if (isPulse(step) && run.taps.length) tapped[step.id] = true;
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
    for (const key of Object.keys(tapped)) delete tapped[key];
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

  async function setRepeat(repeat) {
    const step = current();
    if (!isFree(step)) return false;
    if (run.context) await leaveContext();
    const range = run.freeWindow ? resolved.windows[run.freeWindow] : step.windowRange;
    return transport.setLoop({start: range.start, end: range.end, repeat: Boolean(repeat)});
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
    tap,
    setMetronome,
    chooseWindow,
    playFragment,
    playContext,
    leaveContext,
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
