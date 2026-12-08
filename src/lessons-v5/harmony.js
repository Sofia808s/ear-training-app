/**
 * Harmonic functions for course 4 (4.7 gravity, 4.8 progressions, 4.10 map).
 * A key gives its three main triads — T (I), S (IV), D (V) — spelled in
 * thirds by chords.js. Voicings are four-part: the bass is the root in the
 * C3–B3 octave (lower when it would touch the upper voices), the upper three
 * voices are close chord tones under a chosen top note, so the top line is a
 * real melody and the learner can hear the same melody under different
 * harmony (the 4.8 trap: listening only to the melody).
 */
import {chord} from './chords.js';
import {makeScore, VELOCITY} from './music.js';
import {picture} from './picture.js';
import {pitch, ukName} from '../lesson-art/notation.js';

const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** The note `degree` (1–7) of the major key on `tonic` ('C', 'Bb', 'F#'): its letter name. */
export function degreeName(tonic, degree) {
  const li = LET.indexOf(tonic[0]);
  const acc0 = tonic.includes('#') ? 1 : tonic.includes('b') ? -1 : 0;
  const letter = LET[(li + degree - 1) % 7];
  const pc = (NAT[tonic[0]] + acc0 + SCALE[degree - 1]) % 12;
  let acc = (pc - NAT[letter] + 12) % 12;
  if (acc > 6) acc -= 12;
  return letter + (acc === 1 ? '#' : acc === -1 ? 'b' : '');
}

/** Ukrainian key name: «До мажор», «Сі♭ мажор». */
export const keyTitle = tonic => `${ukName(pitch(tonic + '4'), {octave: false})} мажор`;

/** The three main triads of a major key, roots in octave 4 (names only matter). */
export function functionsOf(tonic) {
  return {
    T: chord(tonic + '4', 'major'),
    S: chord(degreeName(tonic, 4) + '4', 'major'),
    D: chord(degreeName(tonic, 5) + '4', 'major')
  };
}

const letterOf = name => name.replace(/-?\d+$/, '');
const spell = (letterAcc, midi) => {
  const acc = letterAcc.includes('#') ? 1 : letterAcc.includes('b') ? -1 : 0;
  const octave = Math.round((midi - NAT[letterAcc[0]] - acc) / 12) - 1;
  return letterAcc + octave;
};

/**
 * A four-part voicing of chord `c` with its tone `topTone` (0 root, 1 third,
 * 2 fifth; null = the tone nearest `near`) on top, the top placed nearest
 * `near` within E4–F5 (around B♭4 when no `near`). Returns {bass, upper (low → high)} as {midi, name}.
 */
export function voice(c, topTone, near = null) {
  const pcs = c.notes.map(m => m % 12), letters = c.names.map(letterOf);
  const target = near ?? 70;
  const best = tone => {
    const cands = [];
    for (let m = 64; m <= 77; m++) if (m % 12 === pcs[tone]) cands.push(m);
    return cands.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
  };
  // No tone given: the chord tone nearest the previous top (smooth upper line).
  if (topTone === null || topTone === undefined) topTone = [0, 1, 2].reduce((a, b) => (Math.abs(best(b) - target) < Math.abs(best(a) - target) ? b : a));
  const top = best(topTone);
  const upper = [{midi: top, name: spell(letters[topTone], top)}];
  let m = top;
  for (let k = 1; k <= 2; k++) {
    const tone = (topTone - k + 3) % 3;
    m -= 1;
    while (m % 12 !== pcs[tone]) m--;
    upper.unshift({midi: m, name: spell(letters[tone], m)});
  }
  let b = 48 + ((pcs[0] - 48 % 12 + 12) % 12);
  if (b >= upper[0].midi - 2) b -= 12;
  return {bass: {midi: b, name: spell(letters[0], b)}, upper};
}

/**
 * A voicing with any bass tone and any set of upper tones (sevenths, inversions):
 * `upper` lists tone indices of `c` for the three upper voices, `bassTone` the
 * tone in the bass; the top is the upper tone nearest `near` (E4–F5).
 */
export function voiceFull(c, {upper = [0, 1, 2], bassTone = 0, near = 70} = {}) {
  const letters = c.names.map(letterOf), pcs = c.notes.map(m => m % 12);
  const place = (tone, lo, hi, target) => {
    let best = null;
    for (let m = lo; m <= hi; m++) if (m % 12 === pcs[tone] && (best === null || Math.abs(m - target) < Math.abs(best - target))) best = m;
    return best;
  };
  const topTone = upper.reduce((a, b) => (Math.abs(place(b, 64, 77, near) - near) < Math.abs(place(a, 64, 77, near) - near) ? b : a));
  let m = place(topTone, 64, 77, near);
  const voices = [{midi: m, name: spell(letters[topTone], m)}];
  // The other upper tones in close position below the top, in the order of `upper` read downwards.
  const rest = upper.filter(t => t !== topTone);
  const below = [];
  for (const t of rest) {
    let x = m - 1;
    while (x % 12 !== pcs[t]) x--;
    below.push({tone: t, midi: x});
  }
  below.sort((a, b) => b.midi - a.midi);
  // Re-stack so the voices stay within an octave under the top.
  for (const b of below) voices.unshift({midi: b.midi, name: spell(letters[b.tone], b.midi)});
  voices.sort((a, b) => a.midi - b.midi);
  let bass = 48 + pcs[bassTone];
  if (bass >= voices[0].midi - 2) bass -= 12;
  return {bass: {midi: bass, name: spell(letters[bassTone], bass)}, upper: voices};
}

/**
 * Plays chords one after another: [{c, fn, top, velocity}] → score whose events
 * carry `chord` (the index), `role` (bass | upper) and spelled names.
 * The top note of each chord follows the previous one (nearest), unless the
 * item fixes `top` (a tone index) and `near` (a MIDI height).
 */
export function progression(items, {length = 1.35, gap = 0.22, velocity = VELOCITY.melody, last = 1.9} = {}) {
  const events = [];
  let at = 0, prev = null;
  const voicings = items.map(it => {
    const v = voice(it.c, it.top ?? (prev === null ? 0 : null), it.near ?? prev);
    prev = v.upper.at(-1).midi;
    return v;
  });
  items.forEach((it, k) => {
    const v = voicings[k], len = k === items.length - 1 ? last : length, vel = it.velocity ?? velocity;
    events.push({at, duration: len, notes: [v.bass.midi], names: [v.bass.name], velocity: Math.min(1, vel * 1.05), role: 'bass', chord: k, q: k * 2, qd: 2});
    events.push({at, duration: len, notes: v.upper.map(x => x.midi), names: v.upper.map(x => x.name), velocity: vel, role: 'upper', chord: k, q: k * 2, qd: 2});
    at += len + gap;
  });
  events.forEach((e, i) => { e.index = i; });
  return Object.assign(makeScore(events, at - gap + 0.2), {voicings});
}

/** The chords of a key from function letters: ['T','S','D'] → [{c, fn}]. */
export const fromFunctions = (tonic, fns, tops = null) => {
  const F = functionsOf(tonic);
  return fns.map((fn, i) => ({c: F[fn], fn, top: tops?.[i] ?? undefined}));
};

/** Ukrainian chord root name for a card: «До», «Фа», «Соль». */
export const rootUk = c => c.uk[0];

/**
 * The harmony picture: upper voices and bass on two staves, the function
 * cards under them.
 * o: {frame, fns ([letter | '?' | ''] per chord), names (bool), states, pull, hideStaff, hideNotes, title, subtitle, caption, id, scene, marks}
 */
export function harmonyView(sc, items, o = {}) {
  const up = sc.events.filter(e => e.role === 'upper'), bass = sc.events.filter(e => e.role === 'bass');
  const beats = Math.max(2, items.length * 2);
  const fns = o.fns ?? items.map(it => it.fn);
  return picture({
    id: o.id ?? 'v5hm', course: 4, scene: o.scene ?? 'stand', frame: o.frame ?? null, events: sc.events,
    title: o.title, subtitle: o.subtitle,
    minis: o.hideStaff ? null : {followFrame: true, items: [
      {label: 'Верхні голоси', events: up, meter: [beats, 4], bars: 1, line: false, hide: o.hideNotes, marks: o.marks?.upper ?? {}},
      {label: 'Бас', events: bass, meter: [beats, 4], bars: 1, clef: 'bass', line: false, hide: o.hideNotes, marks: o.marks?.bass ?? {}}
    ]},
    functions: {
      chords: items.map((it, k) => ({fn: fns[k] ?? '', name: o.names === false || fns[k] === '?' || fns[k] === '' ? '' : rootUk(it.c), state: o.states?.[k] ?? null})),
      pull: o.pull ?? null
    },
    caption: o.caption
  });
}
