/**
 * Musical material of the five V4 pilot lessons (contract material/01_MUSIC_DATA).
 *
 * Every example is one list of events {at, duration, notes, velocity} in
 * seconds; the same list drives the sound and the drawing. Durations in the
 * contract are given in beats; `phrase()` converts them with the tempo and
 * applies the teaching gate (0.88) without moving any onset.
 */
import {validateScore} from '../core/score.js';

export const VELOCITY = {melody: 72 / 127, context: 58 / 127, click: 65 / 127};
export const GATE = 0.88;
export const CLICK_NOTE = 72;

export function makeScore(events, duration) {
  const sorted = [...events].sort((a, b) => a.at - b.at);
  const end = Math.max(0.1, ...sorted.map(e => e.at + e.duration));
  return validateScore({events: sorted, duration: duration ?? end + 0.2});
}

/** [[midi, beats], …] → events; `null` midi is a rest. */
export function phrase(pairs, {bpm = 72, gate = GATE, velocity = VELOCITY.melody, offsetBeats = 0} = {}) {
  const T = 60 / bpm;
  let beat = offsetBeats;
  const events = [];
  for (const [midi, beats] of pairs) {
    if (midi !== null) {
      const notes = Array.isArray(midi) ? midi : [midi];
      events.push({at: beat * T, duration: Math.max(0.05, beats * T * gate), notes, velocity});
    }
    beat += beats;
  }
  return {events, beats: beat - offsetBeats, T};
}

/** Notes one beat each, the last one `lastBeats` long. */
export function melody(notes, {bpm = 72, lastBeats = 2, ...rest} = {}) {
  return phrase(notes.map((n, i) => [n, i === notes.length - 1 ? lastBeats : 1]), {bpm, ...rest});
}

export function scoreOf(built, tailSeconds = 0.25) {
  return makeScore(built.events, built.beats * built.T + tailSeconds);
}

/** The same example started `seconds` later (the duration grows with it). */
export function shift(score, seconds) {
  return makeScore(score.events.map(e => ({...e, at: e.at + seconds})), score.duration + seconds);
}

/** Joins examples one after another with `gap` seconds of silence between them. */
export function join(scores, gap) {
  let at = 0;
  const events = [], marks = [];
  for (const sc of scores) {
    events.push(...sc.events.map(e => ({...e, at: e.at + at})));
    marks.push({start: at, end: at + sc.duration});
    at += sc.duration + gap;
  }
  return {score: makeScore(events, Math.max(0.1, at - gap)), marks};
}

export const transpose = (score, semitones) => ({...score, events: score.events.map(e => ({...e, notes: e.notes.map(n => n + semitones)}))});

/* ---------------- R: pulse ---------------- */

export const PULSE = {
  steady: [0, 1, 2, 3],
  irregular: [[0, 0.6, 2, 3], [0, 1.35, 2, 3], [0, 1, 1.55, 3]],
  // Rhythm lines over four beats (onset, duration in beats).
  rhythms: {
    'R-A': {notes: [60, 64, 67, 64, 60], onsets: [0, 1, 1.5, 2, 3], durations: [1, 0.5, 0.5, 1, 1]},
    'R-B': {notes: [64, 67, 65, 62, 60], onsets: [0, 0.5, 1.5, 2, 3], durations: [0.5, 1, 0.5, 1, 1]},
    'R-C': {notes: [67, 65, 64, 62, 60], onsets: [0, 1, 2, 2.5, 3], durations: [1, 1, 0.5, 0.5, 1]}
  }
};

const clickEvent = (at, T) => ({at, duration: Math.min(0.1, T * 0.2), notes: [CLICK_NOTE], velocity: VELOCITY.click, role: 'beat'});

/** Four (or more) clicks at the given beat onsets. */
export function clicks(onsets, bpm, {offsetBeats = 0} = {}) {
  const T = 60 / bpm;
  return onsets.map(b => clickEvent((b + offsetBeats) * T, T));
}

export function rhythmEvents(name, bpm, {offsetBeats = 0} = {}) {
  const T = 60 / bpm, r = PULSE.rhythms[name];
  return r.notes.map((n, i) => ({at: (r.onsets[i] + offsetBeats) * T, duration: r.durations[i] * T * GATE, notes: [n], velocity: VELOCITY.melody, role: 'rhythm'}));
}

/**
 * A tap-along run: four count-in clicks, then `count` target beats that are
 * clicked, silent, or carried by a rhythm line ('R-A', 'R-B', 'R-C').
 */
export function tapRun({bpm, count = 4, mode = 'clicks', rhythm = null, countIn = 4}) {
  const T = 60 / bpm;
  const events = clicks(Array.from({length: countIn}, (_, i) => i), bpm);
  if (mode === 'clicks' || mode === 'clicks+rhythm') events.push(...clicks(Array.from({length: count}, (_, i) => countIn + i), bpm));
  if (rhythm) for (let bar = 0; bar < Math.ceil(count / 4); bar++) events.push(...rhythmEvents(rhythm, bpm, {offsetBeats: countIn + bar * 4}));
  const targets = Array.from({length: count}, (_, i) => (countIn + i) * T);
  // Extras are accepted until one beat after the last target; the run ends half a beat later.
  return {score: makeScore(events, (countIn + count + 0.5) * T), T, countIn, targets};
}

/** The learner's own rhythm (mission): 8 positions on four beats, one percussion sound. */
export function patternEvents(pattern, bpm, {offsetBeats = 0} = {}) {
  const T = 60 / bpm;
  return pattern.flatMap((on, i) => on ? [{at: (offsetBeats + i / 2) * T, duration: 0.42 * T, notes: [60], velocity: VELOCITY.click, role: 'pattern', cell: i}] : []);
}

/* ---------------- T: thirds ---------------- */

export const THIRDS = {
  pairSeconds: 0.65, pairGap: 0.15, harmonicSeconds: 1.3,
  roots: [60, 62, 64, 65, 55, 57, 59, 53, 67, 69],
  missions: {
    'T-M1': {notes: [60, 62, 65, 67, 65], target: 2, size: 3},
    'T-M2': {notes: [67, 65, 69, 71, 72], target: 2, size: 4},
    'T-M3': {notes: [60, 64, 62, 60, 62], target: 1, size: 4},
    'T-M4': {notes: [64, 65, 67, 65, 62], target: 4, size: 3},
    'T-M5': {notes: [60, 62, 64, 67, 65], target: 3, size: 3}
  }
};

/** Two notes one after another (0.65 + 0.15 + 0.65 s) or together (1.3 s). */
export function interval(a, b, harmonic = false) {
  const v = VELOCITY.melody, d = THIRDS.pairSeconds;
  if (harmonic) return makeScore([{at: 0, duration: THIRDS.harmonicSeconds, notes: [a, b], velocity: v}], THIRDS.harmonicSeconds + 0.2);
  return makeScore([
    {at: 0, duration: d, notes: [a], velocity: v},
    {at: d + THIRDS.pairGap, duration: d, notes: [b], velocity: v}
  ], 2 * d + THIRDS.pairGap + 0.2);
}

export function thirdsMission(name) {
  const m = THIRDS.missions[name];
  return {...m, name, score: scoreOf(melody(m.notes, {bpm: 88, lastBeats: 2}))};
}

/* ---------------- K: tonic ---------------- */

export const TONIC = {
  bpm: 96,
  contexts: {
    'K-C1': [[48, 52, 55], [43, 47, 50, 53], [48, 52, 55]],
    'K-C2': [[48, 55, 64], [53, 57, 60], [43, 50, 59], [48, 55, 64]],
    'K-C3': [[48, 55, 60], [50, 53, 57], [43, 47, 50], [48, 52, 55]]
  },
  phrases: {
    'K-A': {open: [[60, 1], [64, 1], [67, 1], [65, 1], [62, 1]], close: [[60, 2]], context: 'K-C1', key: 0},
    'K-B': {open: [[67, 1], [64, 0.5], [65, 0.5], [62, 1]], endings: [[[60, 2]], [[64, 2]]], context: 'K-C2', key: 0},
    'K-D': {open: [[74, 0.5], [71, 0.5], [69, 1], [72, 1], [69, 1]], close: [[67, 2]], context: 'K-C3', contextShift: 7, key: 7},
    'K-E': {open: [[69, 1], [67, 0.5], [65, 0.5], [72, 1], [70, 1]], endings: [[[69, 2]], [[65, 2]]], context: 'K-C2', contextShift: 5, key: 5},
    'K-F': {open: [[64, 0.5], [65, 0.5], [67, 1], [72, 1], [71, 1], [67, 1]], context: 'K-C3', key: 0},
    'K-M': {open: [[65, 1], [69, 1], [72, 1], [70, 1], [69, 1], [67, 1]], context: 'K-C2', contextShift: 5, key: 5}
  },
  missionKeys: [65, 67, 69, 72]
};

/**
 * A tonal example: context chords (one per beat, quieter), 0.25 beat of
 * silence, then the melody. `shiftBy` transposes the whole example.
 */
export function tonal({context, contextShift = 0, melodyPairs, shiftBy = 0, bpm = TONIC.bpm}) {
  const T = 60 / bpm, chords = TONIC.contexts[context];
  const ctx = chords.map((notes, i) => ({at: i * T, duration: T * 0.92, notes: notes.map(n => n + contextShift + shiftBy), velocity: VELOCITY.context, role: 'context'}));
  const start = chords.length + 0.25;
  const mel = phrase(melodyPairs.map(([n, b]) => [n === null ? null : (Array.isArray(n) ? n.map(x => x + shiftBy) : n + shiftBy), b]), {bpm, offsetBeats: start});
  const events = [...ctx, ...mel.events.map((e, i) => ({...e, role: 'melody', index: i}))];
  return {score: makeScore(events, (start + mel.beats) * T + 0.3), melodyStart: start * T, T};
}

/* ---------------- H: inversions ---------------- */

export const INVERSIONS = {
  arpeggio: {onsets: [0, 0.48, 0.96], durations: [0.43, 0.43, 0.7]},
  chordSeconds: 1.35,
  majorOffsets: [[0, 4, 7], [0, 3, 8], [0, 5, 9]],
  minorOffsets: [[0, 3, 7], [0, 4, 9], [0, 5, 8]],
  mission: {
    root: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
    choices: [null, [[65, 69, 72], [60, 65, 69]], [[67, 71, 74], [59, 62, 67]], null],
    bpm: 84
  }
};

export function arpeggio(notes) {
  const a = INVERSIONS.arpeggio, v = VELOCITY.melody;
  return makeScore(notes.map((n, i) => ({at: a.onsets[i], duration: a.durations[i], notes: [n], velocity: v})), a.onsets[2] + a.durations[2] + 0.2);
}

export function blockChord(notes) {
  return makeScore([{at: 0, duration: INVERSIONS.chordSeconds, notes: [...notes], velocity: VELOCITY.melody}], INVERSIONS.chordSeconds + 0.2);
}

/** Close-position triad from its bass: kind 0 root, 1 first, 2 second inversion. */
export function triadFromBass(bass, kind, minor = false) {
  const offsets = (minor ? INVERSIONS.minorOffsets : INVERSIONS.majorOffsets)[kind];
  return offsets.map(o => bass + o);
}

export function triadRoot(notes, kind) {
  const bass = notes[0];
  return kind === 0 ? bass : kind === 1 ? notes[2] : notes[1];
}

export function chordChain(chords, {bpm = INVERSIONS.mission.bpm, bassOnly = false} = {}) {
  const T = 60 / bpm;
  return makeScore(chords.map((c, i) => ({at: i * 2 * T, duration: 2 * T * 0.92, notes: bassOnly ? [Math.min(...c)] : [...c], velocity: VELOCITY.melody, role: 'chord', index: i})), chords.length * 2 * T + 0.2);
}

/* ---------------- D: dictation ---------------- */

export const DICTATION = {
  bpm: 72, slowBpm: 54,
  keys: [60, 62, 64, 65, 67, 69, 71, 72],
  'D-A': [60, 64, 67, 64, 62],
  'D-A-wrong': [60, 64, 65, 64, 62],
  'D-B': [62, 64, 65, 64],
  'D-C': [60, 64, 62, 65, 64, 60],
  'D-D': [64, 67, 65, 64],
  'D-E': [62, 65, 64, 62],
  four: [[60, 62, 65, 64], [62, 65, 67, 64], [64, 67, 65, 64], [65, 64, 62, 60]],
  fiveA: [[60, 62, 64, 67, 65], [62, 65, 64, 62, 60], [64, 65, 67, 64, 62], [65, 67, 69, 67, 65]],
  fiveB: [[60, 64, 62, 65, 64], [67, 65, 64, 62, 60], [62, 64, 67, 65, 62], [64, 67, 69, 67, 64]],
  mission: [[60, 1], [62, 1], [64, 1], [67, 1], [65, 1], [64, 0.5], [62, 0.5], [60, 2]]
};

export function dictationScore(notes, {slow = false, lastBeats = 2} = {}) {
  return scoreOf(melody(notes, {bpm: slow ? DICTATION.slowBpm : DICTATION.bpm, lastBeats}));
}

/* ---------------- names ---------------- */

const NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
const FLAT_NAMES = ['До', 'Ре♭', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Соль♭', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];

export function noteName(midi, {octave = true, flats = true} = {}) {
  const pc = ((midi % 12) + 12) % 12;
  const name = (flats ? FLAT_NAMES : NAMES)[pc];
  return octave ? name + (Math.floor(midi / 12) - 1) : name;
}

/* ---------------- seeded randomness ---------------- */

export function rng(seed) {
  let v = seed >>> 0;
  return () => {
    v += 0x6D2B79F5;
    let t = v;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
