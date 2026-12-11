// Explore → Games: material generators and scoring for the four games.
// Pure functions only; the UI lives in src/components/ExploreGames.jsx.
//
// Rules: V5 app/03 §1 and PACKAGE 06 §5. No lives, no punishing timer, no course XP.
// Every game is rebuilt from its seed, so a resumed session continues with the same material.
// GAME_SCHEMA marks sessions and records made under these rules: sessions from the earlier
// generators are closed (not resumed with different material), their records stay visible.

import {rng} from './random.js';
import {scoreTaps} from '../core/tap-scoring.js';

export const GAME_SCHEMA = 2;

export const LEVELS = Object.freeze([
  {id: 'easy', label: 'Легко'},
  {id: 'middle', label: 'Середньо'},
  {id: 'hard', label: 'Складно'}
]);
const levelOf = level => (LEVELS.some(l => l.id === level) ? level : 'easy');

const NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
/** A note name with its octave in the app's convention (До4 = MIDI 60). */
export const noteLabel = midi => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;

/** Seconds-based score of single notes at a tempo (quarter = one beat). */
export function melodyScore(notes, {bpm = 100, length = .8} = {}) {
  const beat = 60 / bpm;
  return {
    events: notes.map((midi, i) => ({at: i * beat, duration: beat * length, notes: [midi], velocity: .6})),
    duration: notes.length * beat
  };
}

// ---------------------------------------------------------------- Звуковий маршрут

/** 5 rounds; 3 / 4 / 6 transitions; smaller steps on harder levels; repeats allowed. */
export const TRAIL = Object.freeze({
  rounds: 5,
  transitions: {easy: 3, middle: 4, hard: 6},
  steps: {easy: [2, 5], middle: [1, 5], hard: [1, 4]},
  range: [55, 79]
});

/**
 * Directions of one phrase: at least two different directions, ascending and descending
 * balanced (their counts differ by at most one), at most one repeat on easy and middle.
 */
function trailDirections(r, count, level) {
  for (;;) {
    const maxSame = level === 'hard' ? 2 : 1;
    const dirs = Array.from({length: count}, () => r.pick([1, -1, 1, -1, 0]));
    const up = dirs.filter(d => d > 0).length, down = dirs.filter(d => d < 0).length, same = count - up - down;
    if (new Set(dirs).size >= 2 && Math.abs(up - down) <= 1 && same <= maxSame && up && down) return dirs;
  }
}

export function trailRound(seed, level, round) {
  level = levelOf(level);
  const r = rng(seed * 31 + round * 7 + 1);
  const [lo, hi] = TRAIL.steps[level], [min, max] = TRAIL.range;
  for (;;) {
    const answer = trailDirections(r, TRAIL.transitions[level], level);
    const notes = [r.int(60, 72)];
    for (const dir of answer) notes.push(notes.at(-1) + dir * (dir ? r.int(lo, hi) : 0));
    if (notes.every(n => n >= min && n <= max)) return {notes, answer};
  }
}

export function trailRounds(seed, level) {
  return Array.from({length: TRAIL.rounds}, (_, i) => trailRound(seed, level, i));
}

/** Scores transitions and whole routes separately; also lists the wrong steps of each round. */
export function scoreTrail(rounds, answers) {
  let transitions = 0, total = 0, routes = 0;
  const wrong = {up: 0, down: 0, same: 0};
  rounds.forEach((round, i) => {
    const given = answers[i] || [];
    round.answer.forEach((a, k) => {
      total++;
      if (given[k] === a) transitions++;
      else wrong[a > 0 ? 'up' : a < 0 ? 'down' : 'same']++;
    });
    if (round.answer.every((a, k) => given[k] === a)) routes++;
  });
  return {transitions, total, routes, rounds: rounds.length, wrong};
}

// ---------------------------------------------------------------- Не загуби пульс

/**
 * 3 rounds. Count-in 4 (not scored) → 4 beats with the click (tap along, shown but not in the
 * record) → 8 beats alone (scored). The level changes the tempo range and the support in the
 * alone part: easy keeps soft chords on beats 1 and 3, middle an off-beat accompaniment that
 * never marks the beat, hard is silent. Only one of these changes per level step.
 */
export const PULSE = Object.freeze({
  rounds: 3,
  tempi: {easy: [64, 72, 80], middle: [72, 84, 96], hard: [88, 100, 112]},
  countIn: 4,
  guided: 4,
  alone: 8,
  support: {easy: 'beats', middle: 'offbeat', hard: 'none'}
});

export function pulseRound(seed, level, round = 0) {
  level = levelOf(level);
  const r = rng(seed * 19 + round * 5 + 11);
  const bpm = PULSE.tempi[level][round % PULSE.tempi[level].length];
  const T = 60 / bpm, events = [];
  const clicks = PULSE.countIn + PULSE.guided;
  for (let b = 0; b < clicks; b++)
    events.push({at: b * T, duration: .06, notes: [b % 4 === 0 ? 84 : 79], velocity: b < PULSE.countIn ? .55 : .42, kind: 'click'});
  const start = clicks * T, root = r.pick([48, 50, 53, 55]), support = PULSE.support[level];
  for (let bar = 0; bar < PULSE.alone / 4; bar++) {
    const b0 = start + bar * 4 * T;
    if (support === 'beats') {
      events.push({at: b0, duration: T * 1.6, notes: [root, root + 7], velocity: .4});
      events.push({at: b0 + 2 * T, duration: T * 1.6, notes: [root + 4 + 12, root + 7 + 12], velocity: .32});
    } else if (support === 'offbeat') {
      events.push({at: b0 + T * .5, duration: T * .4, notes: [root + 16, root + 19], velocity: .36});
      events.push({at: b0 + T * 1.5, duration: T * .4, notes: [root + 16, root + 19], velocity: .34});
      events.push({at: b0 + T * 2.5, duration: T * .4, notes: [root + 14, root + 17], velocity: .36});
      events.push({at: b0 + T * 3.5, duration: T * .4, notes: [root + 14, root + 17], velocity: .34});
    }
  }
  const guided = Array.from({length: PULSE.guided}, (_, i) => (PULSE.countIn + i) * T);
  const expected = Array.from({length: PULSE.alone}, (_, i) => start + i * T);
  const duration = start + PULSE.alone * T + T * .5;
  return {bpm, T, support, score: {events: events.sort((a, b) => a.at - b.at), duration}, guided, expected,
    tapFrom: PULSE.countIn * T - T / 2};
}

/** Precision band inside the ±0.20 T window: closer than 0.08 T counts as «точно». */
const ON_TIME = .08;

/**
 * Scores the taps of one round with the shared tap scorer (1:1 matching, ±0.20 T, ±0.25 T
 * intervals). Only taps near the alone beats are scored; the guided beats are reported apart.
 */
export function scorePulseRound(taps, round) {
  const {T, expected, guided} = round;
  const inside = (list, t) => t >= list[0] - T / 2 && t <= list.at(-1) + T / 2;
  const alone = scoreTaps(taps.filter(t => inside(expected, t)), expected, T);
  const along = scoreTaps(taps.filter(t => inside(guided, t)), guided, T);
  let onTime = 0, early = 0, late = 0;
  for (const m of alone.matched) {
    const d = (m.tap - m.expected) / T;
    if (Math.abs(d) <= ON_TIME) onTime++;
    else if (d < 0) early++;
    else late++;
  }
  return {
    matched: alone.matched.length, of: expected.length, missed: alone.missed, extra: alone.extras,
    onTime, early, late, tempo: alone.tempo, uneven: alone.uneven, steady: alone.evenIntervals && !alone.tempo && !alone.uneven && !alone.missed && !alone.extras,
    verdict: alone.verdict, along: along.matched.length,
    offsets: alone.matched.map(m => Math.round((m.tap - m.expected) / T * 100) / 100)
  };
}

/** Sum of the rounds; the record compares matched beats minus extra taps. */
export function scorePulse(results) {
  const sum = key => results.reduce((s, r) => s + (r[key] || 0), 0);
  const matched = sum('matched'), extra = sum('extra');
  return {matched, of: sum('of'), missed: sum('missed'), extra, onTime: sum('onTime'), early: sum('early'), late: sum('late'),
    steadyRounds: results.filter(r => r.steady).length, rounds: results.length, points: Math.max(0, matched - extra),
    slow: results.filter(r => r.tempo === 'slow').length, fast: results.filter(r => r.tempo === 'fast').length};
}

// ---------------------------------------------------------------- Звукове меморі

/** 4 / 6 / 8 pairs; motifs of 3–4 notes. */
export const MEMORY = Object.freeze({pairs: {easy: 4, middle: 6, hard: 8}, closeAfterMs: 650});

const RHYTHMS = [[1, 1, 1], [.5, .5, 1], [1, .5, .5], [.5, .5, .5, .5], [1, 1, .5, .5], [.5, .5, 1, 1], [1, .5, .5, 1]];
const contour = notes => notes.slice(1).map((n, i) => Math.sign(n - notes[i])).join('');

/**
 * Distinct motifs; each appears on exactly two cards with identical notes and rhythm.
 * Two different motifs never share both rhythm and melodic contour, so a pair is found by
 * what is heard, not by a small detail. Card positions are shuffled; ids follow positions.
 */
export function memoryDeck(seed, level) {
  const r = rng(seed + 23);
  const pairs = MEMORY.pairs[levelOf(level)];
  const motifs = [], shapes = new Set();
  while (motifs.length < pairs) {
    const rhythm = r.pick(RHYTHMS), notes = [r.int(60, 69)];
    while (notes.length < rhythm.length) notes.push(Math.max(55, Math.min(79, notes.at(-1) + r.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]))));
    const shape = contour(notes) + '|' + rhythm.join(',');
    if (shapes.has(shape)) continue;
    shapes.add(shape);
    motifs.push({notes, rhythm});
  }
  const cards = r.shuffle(motifs.flatMap((m, i) => [{pair: i, ...m}, {pair: i, ...m}]));
  return cards.map((c, i) => ({...c, id: i}));
}

/** Two cards match only if their sounding material is identical. */
export const sameSound = (a, b) => a.notes.join() === b.notes.join() && a.rhythm.join() === b.rhythm.join();

export function motifScore({notes, rhythm}, bpm = 96) {
  const beat = 60 / bpm;
  let at = 0;
  const events = notes.map((midi, i) => { const e = {at, duration: rhythm[i] * beat * .9, notes: [midi], velocity: .62}; at += rhythm[i] * beat; return e; });
  return {events, duration: at};
}

// ---------------------------------------------------------------- Музичний детектив

/** 5 rounds; 4 / 5 / 7 notes; the change is larger on easy (3–4 semitones) and smaller on hard (1–2). */
export const DETECTIVE = Object.freeze({
  rounds: 5,
  length: {easy: 4, middle: 5, hard: 7},
  shift: {easy: [3, 4], middle: [2, 3], hard: [1, 2]},
  range: [55, 79]
});

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];
const diatonic = midi => C_MAJOR.includes(((midi % 12) + 12) % 12);

/**
 * Melody A moves through C major by steps and small leaps; B is A with exactly one note
 * moved (never the first, the anchor). The moved note differs from both neighbours, so the
 * change is a new sound, not a repeated one. Rhythm, timbre and loudness are identical.
 */
export function detectiveRound(seed, level, round) {
  level = levelOf(level);
  const r = rng(seed * 17 + round * 13 + 5);
  const length = DETECTIVE.length[level], [min, max] = DETECTIVE.range;
  for (;;) {
    const a = [r.pick([60, 62, 64, 65, 67])];
    while (a.length < length) {
      const next = a.at(-1) + r.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]);
      if (diatonic(next) && next >= min && next <= max && next !== a.at(-1)) a.push(next);
    }
    const changed = r.int(1, length - 1);
    const size = r.int(...DETECTIVE.shift[level]) * r.pick([1, -1]);
    const moved = a[changed] + size;
    if (moved < min || moved > max || moved === a[changed - 1] || moved === a[changed + 1]) continue;
    const b = [...a];
    b[changed] = moved;
    return {a, b, changed, shift: size};
  }
}

export function detectiveRounds(seed, level) {
  return Array.from({length: DETECTIVE.rounds}, (_, i) => detectiveRound(seed, level, i));
}

/** A and B are separate scores: each plays only by its own button, never one after the other. */
export function detectiveScores({a, b}, bpm = 96) {
  return {a: melodyScore(a, {bpm, length: .85}), b: melodyScore(b, {bpm, length: .85})};
}

/** The changed note alone, as it sounds in A and then in B, for the explanation after the answer. */
export function detectiveDifference({a, b, changed}, bpm = 80) {
  return melodyScore([a[changed], b[changed]], {bpm, length: .8});
}

/** «Змінився 3-й звук: Соль4 → Ля4». */
export function detectiveExplanation({a, b, changed}) {
  return {n: changed + 1, from: noteLabel(a[changed]), to: noteLabel(b[changed]), up: b[changed] > a[changed]};
}
