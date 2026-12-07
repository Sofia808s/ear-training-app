// Explore → Games: material generators and scoring for the four games.
// Pure functions only; the UI lives in src/components/ExploreGames.jsx.
//
// Shared rules (06_EXPLORE_AND_PRODUCT §3): no lives, no punishing timer, no course XP,
// resume keeps seed and answers, the approved piano only.

import {rng} from './random.js';

export const LEVELS = Object.freeze([
  {id: 'easy', label: 'Легко'},
  {id: 'middle', label: 'Середньо'},
  {id: 'hard', label: 'Складно'}
]);
const levelIndex = level => Math.max(0, LEVELS.findIndex(l => l.id === level));

/** Seconds-based score of single notes at a tempo (quarter = one beat). */
export function melodyScore(notes, {bpm = 100, length = .8} = {}) {
  const beat = 60 / bpm;
  return {
    events: notes.map((midi, i) => ({at: i * beat, duration: beat * length, notes: [midi], velocity: .6})),
    duration: notes.length * beat
  };
}

// ---------------------------------------------------------------- Звуковий маршрут

export const TRAIL_ROUNDS = 5;

/** A phrase whose every step is 1–5 semitones up/down, or a repeat, inside MIDI 55–79. */
export function trailRound(seed, level, round) {
  const r = rng(seed * 31 + round * 7 + 1);
  const length = 4 + levelIndex(level);
  const notes = [r.int(60, 72)];
  while (notes.length < length) {
    const dir = r.pick([1, -1, 1, -1, 0]);
    const step = dir === 0 ? 0 : dir * r.int(1, 5);
    const next = notes.at(-1) + step;
    if (next < 55 || next > 79) continue;
    notes.push(next);
  }
  return {notes, answer: notes.slice(1).map((n, i) => Math.sign(n - notes[i]))};
}

export function trailRounds(seed, level) {
  return Array.from({length: TRAIL_ROUNDS}, (_, i) => trailRound(seed, level, i));
}

/** Scores transitions and whole routes separately. */
export function scoreTrail(rounds, answers) {
  let transitions = 0, total = 0, routes = 0;
  rounds.forEach((round, i) => {
    const given = answers[i] || [];
    const hits = round.answer.filter((a, k) => given[k] === a).length;
    transitions += hits;
    total += round.answer.length;
    if (hits === round.answer.length) routes++;
  });
  return {transitions, total, routes, rounds: rounds.length};
}

// ---------------------------------------------------------------- Не загуби пульс

export const PULSE_TEMPI = {easy: [72, 80, 88], middle: [80, 88, 96], hard: [96, 104, 112]};
export const PULSE_PHASES = {countIn: 4, withClick: 4, silent: 8};

/**
 * Score of one pulse round: 4 count-in clicks, 4 clicks to tap along, then 8 beats with
 * no click under a syncopated accompaniment (the tapper keeps the pulse alone).
 * Returns the score, the beat period and the expected tap times for the 8 silent beats.
 */
export function pulseRound(seed, level) {
  const r = rng(seed + 11);
  const bpm = r.pick(PULSE_TEMPI[level] || PULSE_TEMPI.easy);
  const T = 60 / bpm, events = [];
  const clickBeats = PULSE_PHASES.countIn + PULSE_PHASES.withClick;
  for (let b = 0; b < clickBeats; b++)
    events.push({at: b * T, duration: .06, notes: [b % 4 === 0 ? 84 : 79], velocity: b < PULSE_PHASES.countIn ? .55 : .4, kind: 'click'});
  // Syncopated accompaniment: off-beat chords and a tied-over bass, never on every beat.
  const start = clickBeats * T;
  const root = r.pick([48, 50, 53, 55]);
  for (let bar = 0; bar < 2; bar++) {
    const b0 = start + bar * 4 * T;
    events.push({at: b0, duration: T * 1.4, notes: [root], velocity: .5});
    events.push({at: b0 + T * 1.5, duration: T * .45, notes: [root + 16, root + 19], velocity: .42});
    events.push({at: b0 + T * 2.5, duration: T * 1.3, notes: [root + 7], velocity: .45});
    events.push({at: b0 + T * 3.5, duration: T * .4, notes: [root + 16, root + 19], velocity: .38});
  }
  const silentStart = start;
  const expected = Array.from({length: PULSE_PHASES.silent}, (_, i) => silentStart + i * T);
  const duration = start + PULSE_PHASES.silent * T + .2;
  return {bpm, T, score: {events: events.sort((a, b) => a.at - b.at), duration}, expected, tapFrom: PULSE_PHASES.countIn * T - T / 2};
}

/** Hits inside ±0.20 T, extra taps, mean absolute error of hits (ms). */
export function scorePulse(taps, expected, T) {
  const window = .2 * T, used = new Set();
  let hits = 0, errorSum = 0;
  for (const target of expected) {
    let best = -1, bestErr = Infinity;
    taps.forEach((t, i) => { const err = Math.abs(t - target); if (!used.has(i) && err < bestErr) { best = i; bestErr = err; } });
    if (best >= 0 && bestErr <= window) { used.add(best); hits++; errorSum += bestErr; }
  }
  const lastExpected = expected.at(-1) + window, firstExpected = expected[0] - window;
  const extra = taps.filter((t, i) => !used.has(i) && t >= firstExpected && t <= lastExpected).length;
  return {hits, of: expected.length, extra, meanErrorMs: hits ? Math.round(errorSum / hits * 1000) : null};
}

// ---------------------------------------------------------------- Звукове меморі

export const MEMORY_SIZES = {easy: 6, middle: 8, hard: 12};

/** Distinct motifs of 3–4 notes; each appears on two cards (identical MIDI and rhythm). */
export function memoryDeck(seed, level) {
  const r = rng(seed + 23);
  const pairs = (MEMORY_SIZES[level] || 6) / 2;
  const motifs = [], keys = new Set();
  const rhythms = [[1, 1, 1], [.5, .5, 1], [1, .5, .5], [.5, .5, .5, .5], [1, 1, .5, .5]];
  while (motifs.length < pairs) {
    const rhythm = r.pick(rhythms), notes = [r.int(60, 69)];
    while (notes.length < rhythm.length) notes.push(Math.max(55, Math.min(79, notes.at(-1) + r.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]))));
    const key = notes.join(',') + '|' + rhythm.join(',');
    if (keys.has(key)) continue;
    keys.add(key);
    motifs.push({notes, rhythm});
  }
  const cards = r.shuffle(motifs.flatMap((m, i) => [{pair: i, ...m}, {pair: i, ...m}]));
  return cards.map((c, i) => ({...c, id: i}));
}

export function motifScore({notes, rhythm}, bpm = 96) {
  const beat = 60 / bpm;
  let at = 0;
  const events = notes.map((midi, i) => { const e = {at, duration: rhythm[i] * beat * .9, notes: [midi], velocity: .62}; at += rhythm[i] * beat; return e; });
  return {events, duration: at};
}

// ---------------------------------------------------------------- Музичний детектив

export const DETECTIVE_ROUNDS = 5;

/** Melody A, and B with one note (never the first, the anchor) moved by 1–3 semitones. */
export function detectiveRound(seed, level, round) {
  const r = rng(seed * 17 + round * 13 + 5);
  const length = 4 + levelIndex(level);
  const a = [r.int(60, 67)];
  while (a.length < length) a.push(Math.max(55, Math.min(79, a.at(-1) + r.pick([-3, -2, -1, 1, 2, 3, 4]))));
  const changed = r.int(1, length - 1);
  const b = [...a];
  let shift = r.pick([1, 2, 3]) * r.pick([1, -1]);
  if (b[changed] + shift === b[changed - 1]) shift = -shift;
  b[changed] += shift;
  return {a, b, changed, shift};
}

export function detectiveRounds(seed, level) {
  return Array.from({length: DETECTIVE_ROUNDS}, (_, i) => detectiveRound(seed, level, i));
}

/** A then B with a short gap; `marks` gives the onset of every note of B for the position buttons. */
export function detectiveScore({a, b}, bpm = 96) {
  const beat = 60 / bpm, gap = beat * 2;
  const first = a.map((m, i) => ({at: i * beat, duration: beat * .85, notes: [m], velocity: .62}));
  const offset = a.length * beat + gap;
  const second = b.map((m, i) => ({at: offset + i * beat, duration: beat * .85, notes: [m], velocity: .62}));
  return {score: {events: [...first, ...second], duration: offset + b.length * beat}, offset, beat};
}
