// Explore → Experiments: the four workshops (V5 app/03 §3, EX11–EX16).
// Pure models: what a rhythm, a melody and a chord are, how they sound, how a chord is named,
// and what a saved work looks like. The screens are src/components/Workshops.jsx.
//
// Works are stored additively in the Explore store (`works[]`, see state.js):
//   {id, schema, type: 'rhythm' | 'melody' | 'chord', name, data, createdAt, updatedAt}
// The piano is a free instrument and saves nothing.

export const WORK_SCHEMA = 1;
export const WORK_TYPES = Object.freeze(['rhythm', 'melody', 'chord']);
export const MAX_WORKS = 60;
export const NAME_MAX = 40;

const NOTE_NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
const pc = midi => ((midi % 12) + 12) % 12;
/** «Соль4»: the octave number follows the app convention (До4 = MIDI 60). */
export const noteWithOctave = midi => `${NOTE_NAMES[pc(midi)]}${Math.floor(midi / 12) - 1}`;
export const noteName = midi => NOTE_NAMES[pc(midi)];

// ---------------------------------------------------------------- Piano (EX11)

export const PIANO_OCTAVES = Object.freeze([3, 4, 5]);
/** The first key of the one-octave keyboard: До of the chosen octave (До4 = 60). */
export const pianoBase = octave => (octave + 1) * 12;

// ---------------------------------------------------------------- Rhythm studio (EX12)

/** 8 steps = one bar of eighths in 4/4; 16 steps = two bars. A step is always an eighth. */
export const RHYTHM_STEPS = Object.freeze([8, 16]);
export const RHYTHM_TEMPO = Object.freeze({min: 60, max: 120, initial: 84});
export const RHYTHM_NOTE = 67;

export function newRhythm() {
  return {steps: 8, bpm: RHYTHM_TEMPO.initial, pulse: true, cells: [true, false, true, false, true, true, true, false]};
}

export function validRhythm(v) {
  return Boolean(v && RHYTHM_STEPS.includes(v.steps) && Number.isFinite(v.bpm) && v.bpm >= RHYTHM_TEMPO.min && v.bpm <= RHYTHM_TEMPO.max
    && typeof v.pulse === 'boolean' && Array.isArray(v.cells) && v.cells.length === v.steps && v.cells.every(c => typeof c === 'boolean'));
}

/** Changing 8 ↔ 16 keeps the first bar; the second bar starts as a copy of the first. */
export function resizeRhythm(v, steps) {
  if (!RHYTHM_STEPS.includes(steps) || steps === v.steps) return v;
  const cells = steps > v.steps ? [...v.cells, ...v.cells] : v.cells.slice(0, steps);
  return {...v, steps, cells};
}

/** Events carry `step` (a cell) or `beat` (a pulse click) so the screen can light them. */
export function rhythmScore(v) {
  if (!validRhythm(v)) throw Error('Некоректний ритм.');
  const eighth = 30 / v.bpm;
  const events = [];
  v.cells.forEach((on, step) => { if (on) events.push({at: step * eighth, duration: eighth * .8, notes: [RHYTHM_NOTE], velocity: step % 2 ? .55 : .7, step}); });
  if (v.pulse) for (let beat = 0; beat < v.steps / 2; beat++) events.push({at: beat * 2 * eighth, duration: .06, notes: [84], kind: 'click', gain: beat % 4 ? .28 : .4, beat});
  return {events: events.sort((a, b) => a.at - b.at), duration: v.steps * eighth};
}

// ---------------------------------------------------------------- Melody workshop (EX13–EX14)

export const MELODY_SLOTS = 8;
export const MELODY_KEYS = Object.freeze([60, 62, 64, 65, 67, 69, 71, 72]);
/** Durations in beats (quarter = 1): eighth, quarter, half. */
export const MELODY_DURATIONS = Object.freeze([.5, 1, 2]);
export const MELODY_BPM = 84;

export function newMelody() { return {notes: [], rhythm: [], bpm: MELODY_BPM}; }

export function validMelody(v) {
  return Boolean(v && Array.isArray(v.notes) && Array.isArray(v.rhythm) && v.notes.length === v.rhythm.length && v.notes.length <= MELODY_SLOTS
    && v.notes.every(n => Number.isInteger(n) && n >= 36 && n <= 96) && v.rhythm.every(d => Number.isFinite(d) && d >= .25 && d <= 4)
    && Number.isFinite(v.bpm) && v.bpm >= 40 && v.bpm <= 160);
}

/** Puts a note into a slot: replaces the chosen slot or appends after the last one. */
export function placeNote(v, slot, midi, beats) {
  const notes = [...v.notes], rhythm = [...v.rhythm];
  if (slot !== null && slot < notes.length) { notes[slot] = midi; rhythm[slot] = beats; }
  else if (notes.length < MELODY_SLOTS) { notes.push(midi); rhythm.push(beats); }
  else return v;
  return {...v, notes, rhythm};
}

export function removeNote(v, slot) {
  if (slot === null || slot >= v.notes.length) return v;
  return {...v, notes: v.notes.filter((_, i) => i !== slot), rhythm: v.rhythm.filter((_, i) => i !== slot)};
}

export function melodyScore(v, bpm = v.bpm || MELODY_BPM) {
  const beat = 60 / bpm;
  let at = 0;
  const events = v.notes.map((midi, i) => { const e = {at, duration: v.rhythm[i] * beat * .9, notes: [midi], velocity: .62, slot: i}; at += v.rhythm[i] * beat; return e; });
  return {events, duration: at};
}

/** Two phrases one after another with the standard 0.8 s A/B pause. */
export function pairScore(a, b, gap = .8) {
  const first = melodyScore(a), second = melodyScore(b);
  const shift = first.duration + gap;
  return {
    events: [...first.events.map(e => ({...e, part: 0})), ...second.events.map(e => ({...e, at: e.at + shift, part: 1}))],
    duration: shift + second.duration
  };
}

/** A transformation result is usable when it stays playable and readable. */
export function transformFits(v) {
  return v.notes.every(n => n >= 48 && n <= 84) && v.rhythm.every(d => d >= .25 && d <= 4);
}

// ---------------------------------------------------------------- Chord builder (EX15)

/** Two octaves: До4–Сі5 plus До6 (25 keys). */
export const CHORD_RANGE = Object.freeze({low: 60, high: 84});
export const CHORD_SIZE = 3;

const TRIADS = [
  {id: 'major', name: 'мажорний', steps: [4, 7]},
  {id: 'minor', name: 'мінорний', steps: [3, 7]},
  {id: 'diminished', name: 'зменшений', steps: [3, 6]},
  {id: 'augmented', name: 'збільшений', steps: [4, 8]}
];
const POSITIONS = ['основний вигляд', 'секстакорд', 'квартсекстакорд'];

/**
 * Names three sounds by their pitch classes. The root is found from the stacked thirds; the bass
 * is the real lowest sound, which gives the position (root position / sixth / six-four chord).
 * Returns {kind: 'triad', type, root, bass, position} or {kind: 'other'} («Співзвуччя»).
 * An augmented triad is symmetric: it is named without a root or position, with its bass.
 */
export function nameChord(notes) {
  const sorted = [...new Set(notes)].sort((a, b) => a - b);
  const classes = [...new Set(sorted.map(pc))];
  if (sorted.length !== 3 || classes.length !== 3) return {kind: 'other', bass: sorted[0] ?? null};
  const bass = sorted[0];
  const candidates = [];
  for (const root of classes) {
    const set = new Set(classes.map(c => (c - root + 12) % 12));
    for (const triad of TRIADS) if (triad.steps.every(s => set.has(s))) candidates.push({root, triad});
  }
  if (!candidates.length) return {kind: 'other', bass};
  // An augmented triad divides the octave into equal thirds: without notated or tonal context
  // its root cannot be told from the sound, so no root and no inversion are named (owner, OC-24).
  if (candidates[0].triad.id === 'augmented') return {kind: 'triad', type: 'augmented', typeName: 'збільшений', root: null, rootName: null, bass, bassName: noteName(bass), position: null, positionName: null};
  const chosen = candidates.find(c => c.root === pc(bass)) || candidates[0];
  const third = (chosen.root + chosen.triad.steps[0]) % 12;
  const position = pc(bass) === chosen.root ? 0 : pc(bass) === third ? 1 : 2;
  return {kind: 'triad', type: chosen.triad.id, typeName: chosen.triad.name, root: chosen.root, rootName: NOTE_NAMES[chosen.root], bass, bassName: noteName(bass), position, positionName: POSITIONS[position]};
}

/** Toggles a key; a fourth sound is refused (returns the same list) so the choice stays explicit. */
export function toggleChordNote(notes, midi) {
  if (notes.includes(midi)) return notes.filter(n => n !== midi);
  if (notes.length >= CHORD_SIZE) return notes;
  return [...notes, midi].sort((a, b) => a - b);
}

/** «Перенести нижній звук на октаву вгору»: null when it would leave the keyboard or double a sound. */
export function raiseBass(notes) {
  if (!notes.length) return null;
  const sorted = [...notes].sort((a, b) => a - b);
  const moved = sorted[0] + 12;
  if (moved > CHORD_RANGE.high || sorted.includes(moved)) return null;
  return [...sorted.slice(1), moved].sort((a, b) => a - b);
}

export function chordScore(notes, arpeggio = false) {
  const sorted = [...notes].sort((a, b) => a - b);
  if (!arpeggio) return {events: [{at: 0, duration: 1.8, notes: sorted, velocity: .6}], duration: 1.9};
  const events = sorted.map((midi, i) => ({at: i * .45, duration: 1.8 - i * .45 + .2, notes: [midi], velocity: .6, index: i}));
  return {events, duration: sorted.length * .45 + 1.4};
}

// ---------------------------------------------------------------- Works (EX16)

export function validWork(w) {
  if (!w || typeof w.id !== 'string' || w.schema !== WORK_SCHEMA || !WORK_TYPES.includes(w.type) || typeof w.name !== 'string') return false;
  if (w.type === 'rhythm') return validRhythm(w.data);
  if (w.type === 'melody') return validMelody(w.data);
  return Array.isArray(w.data?.notes) && w.data.notes.length >= 1 && w.data.notes.length <= CHORD_SIZE
    && w.data.notes.every(n => Number.isInteger(n) && n >= CHORD_RANGE.low && n <= CHORD_RANGE.high);
}

export function cleanName(name, fallback) {
  const value = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  return value || fallback;
}

export function newWorkId(now = Date.now(), random = Math.random) {
  return `w${now.toString(36)}${Math.floor(random() * 1e6).toString(36)}`;
}

/** How a work sounds, whatever its type. */
export function workScore(work) {
  if (work.type === 'rhythm') return rhythmScore(work.data);
  if (work.type === 'melody') return melodyScore(work.data);
  return chordScore(work.data.notes, false);
}

/** A short description for lists: «8 кроків · 84 уд./хв», «5 звуків», «До-мажорний · секстакорд». */
export function workSummary(work) {
  if (work.type === 'rhythm') return {key: 'rhythm', values: {steps: work.data.steps, bpm: work.data.bpm}};
  if (work.type === 'melody') return {key: 'melody', values: {n: work.data.notes.length, notes: work.data.notes.map(noteWithOctave).join(' · ')}};
  const name = nameChord(work.data.notes);
  if (name.kind === 'triad' && name.root === null) return {key: 'chordAugmented', values: {bass: noteWithOctave(name.bass)}};
  return name.kind === 'triad'
    ? {key: 'chord', values: {root: name.rootName, type: name.typeName, position: name.positionName}}
    : {key: 'chordOther', values: {notes: work.data.notes.map(noteWithOctave).join(' · ')}};
}

// ---------------------------------------------------------------- Drafts of the earlier Laboratory

/**
 * The earlier Laboratory kept one rhythm and one melody draft in the main store
 * (`creations.drafts`). They are never deleted. A draft opens in the new workshop when it fits
 * its model; otherwise the reason is returned and the draft stays where it is.
 *   rhythm: {beats, subdivision, bpm, reference, loop, pattern[]}
 *   melody: {name, bpm, notes: [{midi, beats}]}
 */
export function legacyDraft(type, draft) {
  if (type === 'rhythm') {
    if (!draft || !Array.isArray(draft.pattern)) return {ok: false, reason: 'invalid'};
    if (draft.subdivision !== 2 || ![4, 8].includes(draft.beats)) return {ok: false, reason: 'grid'};
    const value = {steps: draft.beats * 2, bpm: Math.min(RHYTHM_TEMPO.max, Math.max(RHYTHM_TEMPO.min, Number(draft.bpm) || RHYTHM_TEMPO.initial)), pulse: draft.reference !== false, cells: draft.pattern.map(Boolean)};
    if (!value.cells.some(Boolean)) return {ok: false, reason: 'empty'};
    return validRhythm(value) ? {ok: true, value} : {ok: false, reason: 'invalid'};
  }
  if (type === 'melody') {
    const notes = Array.isArray(draft?.notes) ? draft.notes : [];
    if (!notes.length) return {ok: false, reason: 'empty'};
    if (notes.length > MELODY_SLOTS) return {ok: false, reason: 'long'};
    const value = {notes: notes.map(n => n.midi), rhythm: notes.map(n => n.beats), bpm: Number(draft.bpm) || MELODY_BPM};
    return validMelody(value) ? {ok: true, value, name: typeof draft.name === 'string' ? draft.name : null} : {ok: false, reason: 'invalid'};
  }
  return {ok: false, reason: 'invalid'};
}
