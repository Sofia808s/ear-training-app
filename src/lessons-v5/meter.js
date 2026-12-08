/**
 * Meter tools for course 3 (3.8 «2/4 і 3/4», 3.9 «4/4», 3.10 passport).
 *
 * The meter is heard from the grouping, not from a loud melody: the melody
 * here has an even velocity and the grouping comes from the accompaniment
 * (bass on the first beat, softer chords on the others), from long notes on
 * strong beats and from the harmonic rhythm (one chord per bar).
 */
import {makeScore, VELOCITY} from './music.js';
import {degreeMidi} from './tonal.js';

/** Chords by function; in minor I and IV are minor, V stays major (harmonic minor), vi is the major VI. */
const ROOT = {major: {I: 0, ii: 2, IV: 5, V: 7, vi: 9}, minor: {I: 0, ii: 2, IV: 5, V: 7, vi: 8}};
const QUALITY = {
  major: {I: [0, 4, 7], ii: [0, 3, 7], IV: [0, 4, 7], V: [0, 4, 7], vi: [0, 3, 7]},
  minor: {I: [0, 3, 7], ii: [0, 3, 6], IV: [0, 3, 7], V: [0, 4, 7], vi: [0, 4, 7]}
};
const pcOf = m => ((m % 12) + 12) % 12;

/** Bass note of a chord (41–52) and its upper voices (53–64). */
export function voicing(tonic, chord, mode = 'major') {
  const pc = pcOf(tonic + ROOT[mode][chord]);
  let bass = 48 + pc;
  if (bass > 52) bass -= 12;
  const upper = QUALITY[mode][chord].map(iv => {
    let m = 53 + pcOf(pc + iv - 53);
    if (m > 64) m -= 12;
    return m;
  }).sort((a, b) => a - b);
  return {bass, upper};
}

/** Accent pattern of the accompaniment per meter: [bass?, velocity] for each beat. */
const PATTERN = {
  2: [['bass', 0.66], ['chord', 0.3]],
  3: [['bass', 0.66], ['chord', 0.28], ['chord', 0.28]],
  4: [['bass', 0.66], ['chord', 0.28], ['fifth', 0.5], ['chord', 0.28]]
};

/**
 * A melody with accompaniment.
 * bars: [{notes: [[degree, quarters] | degree | [null, q]], chord: 'I'|'IV'|'V'|...}]
 * o: {beats (2|3|4), bpm, tonic, mode ('major'), accomp (true), accents: velocities of melody notes on beats (optional, for traps)}
 * Melody events carry q/qd (quarters), degree and bar; accompaniment events role 'accomp'.
 */
export function accompanied(bars, {beats, bpm = 84, tonic = 60, mode = 'major', accomp = true, loudEvery = 0} = {}) {
  const T = 60 / bpm, events = [];
  bars.forEach((bar, b) => {
    let q = b * beats;
    for (const raw of bar.notes) {
      const [d, len] = Array.isArray(raw) ? raw : [raw, 1];
      if (d !== null) {
        const loud = loudEvery && Math.abs(q % loudEvery) < 1e-6;
        events.push({at: q * T, duration: len * T * 0.9, notes: [degreeMidi(tonic, d, mode)], velocity: loud ? 0.92 : VELOCITY.melody * 0.9, role: 'melody', degree: d, q, qd: len, bar: b});
      }
      q += len;
    }
    if (!accomp) return;
    const v = voicing(tonic, bar.chord ?? 'I', mode);
    PATTERN[beats].forEach(([kind, vel], k) => {
      const notes = kind === 'bass' ? [v.bass] : kind === 'fifth' ? [v.bass + 7 > 55 ? v.bass - 5 : v.bass + 7] : v.upper;
      events.push({at: (b * beats + k) * T, duration: T * (kind === 'chord' ? 0.55 : 0.85), notes, velocity: vel, role: 'accomp'});
    });
  });
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, bars.length * beats * T + 0.4);
}

export const melodyOf = sc => sc.events.filter(e => e.role === 'melody');

/** Indices (in the melody list) of the notes on the first beat of a bar. */
export function downbeatMarks(sc, beats, from = 0) {
  return Object.fromEntries(melodyOf(sc).map((e, i) => [i, Math.abs(e.q % beats) < 1e-6 && e.q >= from * beats ? 'focus' : null]).filter(x => x[1]));
}

/** Times (s) of bar starts from bar `from` on, for tapping the downbeats. */
export function downbeatTimes(nBars, beats, bpm, from = 2) {
  const T = 60 / bpm;
  return Array.from({length: nBars - from}, (_, b) => (b + from) * beats * T);
}

/**
 * A generated melody in a meter (for practice): `nBars` bars; long notes land
 * on strong beats; the last bar holds `end` (the tonic, or II/V for an open ending).
 * The last chord is I, or V when the ending is open (end 2, 5 or 7). r: random function.
 */
const BAR_RHYTHMS = {
  2: [[1, 1], [2], [1, 1], [1.5, 0.5]],
  3: [[1, 1, 1], [2, 1], [1, 1, 1], [3]],
  4: [[1, 1, 1, 1], [2, 1, 1], [2, 2], [1, 1, 2]]
};
const CHORDS = ['I', 'IV', 'V', 'I', 'vi', 'IV', 'V', 'I'];
const TONES = {I: [1, 3, 5], IV: [4, 6, 8], V: [5, 7, 2], vi: [6, 8, 3], ii: [2, 4, 6]};

export function generated(r, beats, nBars = 6, {mode = 'major', end = 1} = {}) {
  const bars = [];
  for (let b = 0; b < nBars; b++) {
    const last = b === nBars - 1;
    // A new chord in every bar: the harmonic rhythm marks the bar (no ambiguous repeats).
    const prev = bars.at(-1)?.chord;
    const open = end !== 1 && end !== 8;
    let chord = last ? (open ? 'V' : 'I') : b === nBars - 2 ? (open ? 'IV' : 'V') : CHORDS[Math.floor(r() * CHORDS.length)];
    const clash = c => c === prev || (b === nBars - 3 && c === (open ? 'IV' : 'V'));
    for (let k = 0; clash(chord) && k < 8; k++) chord = CHORDS[Math.floor(r() * CHORDS.length)];
    if (clash(chord)) chord = prev === 'IV' ? 'I' : 'IV';
    const rhythm = last ? [beats] : BAR_RHYTHMS[beats][Math.floor(r() * BAR_RHYTHMS[beats].length)];
    const tones = TONES[chord];
    const notes = rhythm.map((len, k) => {
      // Chord tones on the downbeat, a step-wise neighbour elsewhere.
      let d = last ? end : k === 0 ? tones[Math.floor(r() * 3)] : tones[Math.floor(r() * 3)] + (r() < 0.3 ? 1 : 0);
      // Natural VII would clash with the major V chord of minor: the melody avoids it.
      if (mode === 'minor' && (d === 7 || d === 0)) d = chord === 'V' ? 5 : 8;
      return [Math.min(d, 8), len];
    });
    bars.push({notes, chord});
  }
  return bars;
}
