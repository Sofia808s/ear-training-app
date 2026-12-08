/**
 * Intervals for course 2 (V5): names, spelling, sound and the teaching picture.
 *
 * An interval is the distance between two concrete notes. The picture always
 * shows those two notes on the staff (spelled by letter distance: До–Мі♭ for a
 * minor third, never До–Ре♯), a bracket between exactly these noteheads and
 * the same two keys on the keyboard. Semitones are only an auxiliary caption,
 * never a counting task.
 */
import {makeScore, VELOCITY, tones, compare} from './music.js';
import {picture} from './picture.js';
import {pitch, ukName} from '../lesson-art/notation.js';

/** Interval by semitones: short label, full name and letter distance (steps on the staff). */
export const IV = {
  0: {short: 'ч.1', name: 'прима', steps: 0},
  1: {short: 'м.2', name: 'мала секунда', steps: 1},
  2: {short: 'в.2', name: 'велика секунда', steps: 1},
  3: {short: 'м.3', name: 'мала терція', steps: 2},
  4: {short: 'в.3', name: 'велика терція', steps: 2},
  5: {short: 'ч.4', name: 'чиста кварта', steps: 3},
  6: {short: 'тритон', name: 'тритон', steps: 3},
  7: {short: 'ч.5', name: 'чиста квінта', steps: 4},
  8: {short: 'м.6', name: 'мала секста', steps: 5},
  9: {short: 'в.6', name: 'велика секста', steps: 5},
  10: {short: 'м.7', name: 'мала септима', steps: 6},
  11: {short: 'в.7', name: 'велика септима', steps: 6},
  12: {short: 'ч.8', name: 'октава', steps: 7}
};

export const semis = (a, b) => Math.abs(a - b);
export const ivOf = (a, b) => IV[semis(a, b)];

const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];
const pcOf = m => ((m % 12) + 12) % 12;
export const isWhite = m => NAT.includes(pcOf(m));

/** Spelling of a lower note: a white key as itself, a black key as ♯ (or ♭ when `flat`). */
function lowSpell(m, flat) {
  const pc = pcOf(m), octave = Math.floor(m / 12) - 1;
  if (NAT.includes(pc)) return {li: NAT.indexOf(pc), acc: 0, octave};
  return flat ? {li: NAT.indexOf(pc + 1), acc: -1, octave} : {li: NAT.indexOf(pc - 1), acc: 1, octave};
}
const nameFrom = (li, acc, octave) => LET[li] + (acc === 1 ? '#' : acc === -1 ? 'b' : '') + octave;

/**
 * Spells two notes as the interval of `steps` letters (default: the usual
 * one for the distance; a tritone is an augmented fourth). Returns pitch names
 * in the order of the arguments, e.g. spellPair(60, 63) → ['C4', 'Eb4'].
 */
export function spellPair(a, b, steps) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  // A tritone is an augmented fourth (До–Фа♯) or, where that reads awkwardly, a diminished fifth (Сі–Фа).
  const tries = steps !== undefined ? [steps] : hi - lo === 6 ? [3, 4] : [ivOf(a, b).steps];
  let fallback = null;
  for (const st of tries) for (const flat of [false, true]) {
    const L = lowSpell(lo, flat);
    const s = L.octave * 7 + L.li + st;
    const li = ((s % 7) + 7) % 7, octave = Math.floor(s / 7);
    const acc = hi - (12 * (octave + 1) + NAT[li]);
    if (Math.abs(acc) > 1) continue;
    const names = [nameFrom(L.li, L.acc, L.octave), nameFrom(li, acc, octave)];
    const ordered = a <= b ? names : [names[1], names[0]];
    if (!names.some(n => ODD.test(n))) return ordered;
    fallback ??= ordered;
  }
  return fallback ?? [null, null];
}

/** Spellings that read awkwardly for a learner: Мі♯, Сі♯, Фа♭, До♭. */
const ODD = /^(E#|B#|Fb|Cb)/;

/** Ukrainian name of a pitch name without octave: 'Eb4' → 'Мі♭'. */
export const uk = name => ukName(pitch(name), {octave: false});
/** «До–Мі♭» for two notes, spelled as their interval. */
export const pairName = (a, b, steps) => spellPair(a, b, steps).map(uk).join('–');

/**
 * Two notes one after another (melodic) or together (harmonic), spelled.
 * Melodic: 0.7 s each with a clear gap; harmonic: 1.4 s.
 */
export function ivScore(a, b, {harmonic = false, steps, length = 0.7, gap = 0.15} = {}) {
  const [na, nb] = spellPair(a, b, steps);
  if (harmonic) {
    const lowFirst = a <= b;
    return makeScore([{at: 0, duration: 1.4, notes: lowFirst ? [a, b] : [b, a], names: lowFirst ? [na, nb] : [nb, na], velocity: VELOCITY.melody, q: 0, qd: 2, index: 0}], 1.6);
  }
  const s = tones([a, b], {length, gap});
  return makeScore(s.events.map((e, i) => ({...e, names: [i ? nb : na]})), s.duration);
}

/** A keyboard window around the notes: from a C or F below to an E or B above, at least an octave. */
export function keyWindow(notes) {
  const low = Math.min(...notes), high = Math.max(...notes);
  let from = low;
  while (![0, 5].includes(pcOf(from))) from--;
  let to = Math.max(high + 1, from + 12);
  while (![4, 11].includes(pcOf(to))) to++;
  return {low: from, high: to};
}

/** Bass clef when both notes lie below middle C (the low register of the piano). */
export const clefFor = notes => (Math.max(...notes) <= 60 && Math.min(...notes) < 57 ? 'bass' : 'treble');

/**
 * The interval picture: the two notes on the staff, a bracket between them
 * (label or none), the same keys lit on the keyboard.
 * o: {frame, harmonic, label (bracket text; null hides the bracket), keys, names,
 *     course, scene, id, caption, title, steps, marked (extra keys), dim}
 */
export function ivView(a, b, o = {}) {
  const sc = o.score ?? ivScore(a, b, {harmonic: o.harmonic, steps: o.steps});
  const ev = sc.events;
  const last = ev.length - 1;
  return picture({
    id: o.id ?? 'v5iv', course: o.course ?? 2, scene: o.scene ?? 'desk', frame: o.frame ?? null, events: ev,
    title: o.title, subtitle: o.subtitle,
    staff: {events: ev, meter: [2, 4], bars: 1, showMeter: false, names: o.names ?? false, clef: o.clef ?? clefFor([a, b]),
      brackets: o.label == null ? [] : [{a: 0, b: last, label: o.label, below: false}]},
    keys: o.keys === false ? null : {...keyWindow([a, b]), marked: o.marked ?? [a, b], labelled: o.labelled ?? null},
    caption: o.caption
  });
}

/**
 * Several pairs on one staff, each with its own bracket — the A/B comparison
 * drawn from the very compare() score that sounds (events carry `part`).
 * o: {frame, labels: [bracket text per pair] (null = no brackets), keys, course, scene, id, caption, names}
 */
export function pairsView(cmp, o = {}) {
  const ev = cmp.score.events.map(e => ({...e, q: e.q + e.part * 3}));
  const parts = [...new Set(ev.map(e => e.part))];
  const brackets = o.labels ? parts.map(k => {
    const idx = ev.map((e, i) => (e.part === k ? i : -1)).filter(i => i >= 0);
    return {a: idx[0], b: idx.at(-1), label: o.labels[k], below: false};
  }) : [];
  const all = ev.flatMap(e => e.notes);
  return picture({
    id: o.id ?? 'v5ivp', course: o.course ?? 2, scene: o.scene ?? 'desk', frame: o.frame ?? null, events: ev,
    staff: {events: ev, meter: [parts.length * 3 - 1, 4], bars: 1, showMeter: false, names: o.names ?? false, clef: o.clef ?? clefFor(all), brackets},
    keys: o.keys ? {...keyWindow(all), marked: o.marked ?? all, labelled: null} : null,
    caption: o.caption
  });
}

/** compare() of interval pairs: [{label, a, b, harmonic}] → {score, marks} for split buttons. */
export function comparePairs(list) {
  return compare(list.map(p => ({label: p.label, score: ivScore(p.a, p.b, {harmonic: p.harmonic, steps: p.steps})})));
}

/**
 * A melody whose events carry spelled names (for phrases with ♯/♭).
 * items: [[name, quarters]] or 'C4' (a quarter); returns a score like line().
 */
export function spelled(items, {bpm = 72, from = 0, gate = 0.9, velocity = VELOCITY.melody} = {}) {
  const T = 60 / bpm;
  let q = from, index = 0;
  const events = [];
  for (const item of items) {
    const [name, quarters] = Array.isArray(item) ? item : [item, 1];
    if (name) {
      const names = Array.isArray(name) ? name : [name];
      events.push({at: q * T, duration: quarters * T * gate, notes: names.map(n => pitch(n).midi), names, velocity, q, qd: quarters, index: index++});
    }
    q += quarters;
  }
  return makeScore(events, q * T + 0.25);
}
