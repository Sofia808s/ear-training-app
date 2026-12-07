/**
 * Music data for the 54 lessons (V5). One event list serves the sound and
 * the picture: every event carries seconds for the audio engine (`at`,
 * `duration`) and quarter-note values for the engraver (`q`, `qd`).
 *
 * Tempo rules (V5 §1): new melodic material 60–80 BPM, 72 by default; a
 * single note 600–850 ms; compared fragments are separate buttons, never
 * chained automatically; rhythm is never slowed down inside a graded try.
 */
import {makeScore, VELOCITY, GATE, CLICK_NOTE, rng, shuffle} from '../pilots-v4/music.js';

export {makeScore, VELOCITY, rng, shuffle, CLICK_NOTE};
export const BPM = 72;

/**
 * A melody from items: a number is a quarter note, [midi, quarters] a note of
 * that length, [null, quarters] a rest, [[a, b], quarters] notes together.
 * Returns a score whose events also carry q/qd (quarters) and `index` (the
 * note's place in the melody, rests excluded).
 */
export function line(items, {bpm = BPM, gate = GATE, velocity = VELOCITY.melody, from = 0, role = 'melody', velocities = null, tail = 0.25} = {}) {
  const T = 60 / bpm;
  const events = [];
  let q = from, index = 0;
  items.forEach((item, k) => {
    const [pitch, quarters] = Array.isArray(item) ? item : [item, 1];
    if (pitch !== null) {
      const notes = Array.isArray(pitch) ? pitch : [pitch];
      events.push({at: q * T, duration: quarters * T * gate, notes, velocity: velocities?.[k] ?? velocity, role, q, qd: quarters, index: index++});
    }
    q += quarters;
  });
  return makeScore(events, q * T + tail);
}

/** Single notes of equal length (a lab example): 0.7 s each with a clear gap. */
export function tones(list, {length = 0.7, gap = 0.18, velocity = VELOCITY.melody} = {}) {
  const bpm = 60 / (length + gap);
  return line(list, {bpm, gate: length / (length + gap), velocity});
}

/** Two notes one after another (a melodic interval) or together. */
export function pair(a, b, together = false) {
  if (together) return makeScore([{at: 0, duration: 1.3, notes: [a, b], velocity: VELOCITY.melody, q: 0, qd: 2, index: 0}], 1.5);
  return tones([a, b], {length: 0.65, gap: 0.15});
}

/** A block chord (1.4 s) or its arpeggio. */
export function chordScore(notes, {arpeggio = false, length = 1.4} = {}) {
  if (arpeggio) return tones(notes, {length: 0.6, gap: 0.12});
  return makeScore([{at: 0, duration: length, notes, velocity: VELOCITY.melody, q: 0, qd: 2, index: 0}], length + 0.2);
}

/** Metronome clicks on given beats; an accented beat sounds louder (velocity only). */
export function clickTrack(beats, bpm, {accents = [], offset = 0, low = CLICK_NOTE, accentNote = CLICK_NOTE} = {}) {
  const T = 60 / bpm;
  return beats.map((b, i) => ({at: (b + offset) * T, duration: Math.min(0.09, T * 0.4), notes: [accents.includes(i) ? accentNote : low], velocity: accents.includes(i) ? 0.92 : 0.42, role: 'click', q: b + offset, qd: 0.25, index: i}));
}

/** Concatenates scores with a pause (used inside one example, never for A/B). */
export function chain(scores, gap = 0.35) {
  let at = 0;
  const events = [];
  for (const s of scores) {
    events.push(...s.events.map(e => ({...e, at: e.at + at})));
    at += s.duration + gap;
  }
  return makeScore(events, Math.max(0.1, at - gap));
}

/** Parts compared by ear: {label, score} → the marked score that the choice kind splits into buttons. */
export function compare(parts, gap = 0.8) {
  let at = 0;
  const events = [], marks = [];
  for (const part of parts) {
    events.push(...part.score.events.map(e => ({...e, at: e.at + at, part: marks.length})));
    marks.push({label: part.label, start: at, end: at + part.score.duration});
    at += part.score.duration + gap;
  }
  return {score: makeScore(events, Math.max(0.1, at - gap)), marks};
}

/** A rhythm from onsets in beats (all the same pitch), with optional count-in clicks. */
export function rhythm(onsets, {bpm = 80, lengths = null, midi = 67, countIn = 0, pulse = false, beats = null} = {}) {
  const T = 60 / bpm;
  const events = [];
  if (countIn) events.push(...clickTrack(Array.from({length: countIn}, (_, i) => i), bpm, {accents: [0]}));
  onsets.forEach((b, i) => {
    const len = lengths?.[i] ?? Math.max(0.25, (onsets[i + 1] ?? (beats ?? b + 1)) - b);
    events.push({at: (b + countIn) * T, duration: Math.min(len * T * 0.85, 0.9), notes: [midi], velocity: VELOCITY.melody, role: 'rhythm', q: b, qd: len, index: i});
  });
  const total = beats ?? Math.ceil(Math.max(...onsets) + 1);
  if (pulse) events.push(...clickTrack(Array.from({length: total}, (_, i) => i), bpm, {offset: countIn}));
  return makeScore(events, (total + countIn) * T + 0.3);
}

/** Note names used in texts (Ukrainian, with octave on request). */
const LETTERS = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
export function nameOf(midi, {octave = false} = {}) {
  const pc = ((midi % 12) + 12) % 12;
  return LETTERS[pc] + (octave ? String(Math.floor(midi / 12) - 1) : '');
}

/** Deterministic pick helpers for a seed. */
export function picker(seed, salt = 0) {
  const r = rng((seed ^ salt) >>> 0);
  return {
    r,
    pick: list => list[Math.floor(r() * list.length)],
    shuffle: list => shuffle([...list], r),
    bool: () => r() < 0.5
  };
}

/** n balanced booleans (half true) in a seeded order. */
export function balanced(seed, n, salt = 0x51ed) {
  const {shuffle: mix} = picker(seed, salt);
  return mix(Array.from({length: n}, (_, i) => i % 2 === 0));
}
