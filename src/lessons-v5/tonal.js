/**
 * Tonality for course 3 (V5): keys, scale degrees, the cadence that sets the
 * tonic, and melodies written in degrees.
 *
 * A degree is the place of a sound counted from the tonic (1̂ … 7̂); the
 * learner never needs absolute pitch: every example first states the key by
 * a short cadence I–IV–V–I (minor: harmonic V), quieter than the melody.
 * Events of a melody carry `degree` so the ladder lights the sounding step.
 */
import {makeScore, VELOCITY, line, chain} from './music.js';
import {UK_LETTER} from '../lesson-art/notation.js';
import {picture} from './picture.js';

export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const MINOR = [0, 2, 3, 5, 7, 8, 10];
const scaleOf = mode => (mode === 'minor' ? MINOR : MAJOR);
const pcOf = m => ((m % 12) + 12) % 12;

/** MIDI of a degree (1-based, may go below 1 or above 7) from a tonic MIDI. */
export function degreeMidi(tonic, degree, mode = 'major') {
  const d = degree - 1, oct = Math.floor(d / 7), i = ((d % 7) + 7) % 7;
  return tonic + oct * 12 + scaleOf(mode)[i];
}

/** Key signature (fifths) of a key: major by tonic, minor by tonic. */
const FIFTHS = {
  major: {0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 5: -1, 10: -2, 3: -3},
  minor: {9: 0, 4: 1, 11: 2, 2: -1, 7: -2, 0: -3, 5: -4}
};
export const fifthsOf = (tonic, mode = 'major') => FIFTHS[mode][pcOf(tonic)] ?? 0;

/** Spelled tonic letter for the key (Сі♭ in B♭ major, not Ля♯). */
const TONIC_NAME = {
  major: {0: 'C', 7: 'G', 2: 'D', 9: 'A', 4: 'E', 5: 'F', 10: 'Bb', 3: 'Eb'},
  minor: {9: 'A', 4: 'E', 11: 'B', 2: 'D', 7: 'G', 0: 'C', 5: 'F'}
};
export function keyName(tonic, mode = 'major') {
  const n = TONIC_NAME[mode][pcOf(tonic)];
  if (!n) throw new Error(`tonal: key without spelling ${tonic} ${mode}`);
  return UK_LETTER[n[0]] + (n[1] === 'b' ? '♭' : '') + (mode === 'minor' ? ' мінор' : ' мажор');
}
export const tonicName = (tonic, mode = 'major') => keyName(tonic, mode).split(' ')[0];

/** Voicings of I–IV–V–I around middle C, transposed to the key's tonic (within ±6 semitones). */
const CADENCE = {
  major: [[48, 55, 60, 64], [53, 57, 60, 65], [43, 55, 59, 62], [48, 55, 60, 64]],
  minor: [[48, 55, 60, 63], [53, 56, 60, 65], [43, 55, 59, 62], [48, 55, 60, 63]]
};
const nearShift = tonic => ((pcOf(tonic) + 6) % 12) - 6;

/** The cadence that sets the key (quiet, one chord per beat at `bpm`). */
export function cadence(tonic, mode = 'major', {bpm = 84, chords = 4} = {}) {
  const T = 60 / bpm, s = nearShift(tonic);
  const list = CADENCE[mode].slice(4 - chords);
  const events = list.map((notes, i) => ({at: i * T, duration: T * (i === list.length - 1 ? 1.6 : 0.92), notes: notes.map(n => n + s), velocity: VELOCITY.context, role: 'context', q: i, qd: 1}));
  return makeScore(events, (list.length - 1) * T + T * 1.6 + 0.1);
}

/** A melody in degrees: items [degree, quarters] or a bare degree (a quarter); null = rest. */
export function degrees(items, tonic, mode = 'major', {bpm = 72, from = 0} = {}) {
  const list = items.map(it => (Array.isArray(it) ? it : [it, 1]));
  const sc = line(list.map(([d, q]) => [d === null ? null : degreeMidi(tonic, d, mode), q]), {bpm, from});
  const degs = list.filter(([d]) => d !== null).map(([d]) => d);
  return makeScore(sc.events.map((e, i) => ({...e, degree: degs[i]})), sc.duration);
}

/** The key, then the melody (a clear 0.6 s breath between them): one example. */
export function inKey(melody, tonic, mode = 'major', {bpm = 84} = {}) {
  return chain([cadence(tonic, mode, {bpm}), melody], 0.6);
}

/** Degree names in plain words (used under the ladder). */
export const DEGREE_WORD = {1: 'тоніка', 3: 'III', 5: 'V', 7: 'вступний'};
export const STABLE = [1, 3, 5, 8];
export const isStable = d => STABLE.includes(((d - 1) % 7 + 7) % 7 + 1) || d === 8;

/** The scale from tonic to tonic (8 steps, the last one longer). */
export const scaleScore = (tonic, mode = 'major', {bpm = 96} = {}) => degrees([1, 2, 3, 4, 5, 6, 7, [8, 2]], tonic, mode, {bpm});

/** The tonic triad as one chord (1.6 s), events carry degree 1 (for the ladder). */
export function triadScore(tonic, mode = 'major') {
  const notes = [1, 3, 5].map(d => degreeMidi(tonic, d, mode));
  return makeScore([{at: 0, duration: 1.6, notes, velocity: VELOCITY.melody, q: 0, qd: 2, index: 0, degree: 1}], 1.8);
}

/** The tonic triad melodically: 1 – 3 – 5 (events carry degrees). */
export const brokenTriad = (tonic, mode = 'major', {bpm = 80} = {}) => degrees([1, 3, [5, 2]], tonic, mode, {bpm});

/** Ladder marks of a mode: the degrees that differ from major (III, VI, VII in natural minor). */
export const MINOR_MARKS = {3: 'focus', 6: 'focus', 7: 'focus'};

/**
 * The tonal picture: the melody on a staff with the key signature, and under
 * it the ladder of degrees (the sounding step glows).
 * o: {frame, marks, numbers, staff (false hides it), caption, id, scene, course, names, title, subtitle,
 *     count (ladder steps, 8), pulls [{from, to}], degreeLabels (true: degree numbers under the notes; or a map), labels (ladder step labels), hide (staff notes hidden)}
 */
/** A degree as printed under a note: arabic by default, or from a map {degree: text}. */
const degreeLabel = (d, how) => (typeof how === 'object' ? how[d] ?? '' : String(((d - 1) % 7 + 7) % 7 + 1));

export function tonalView(sc, tonic, mode = 'major', o = {}) {
  const mel = sc.events.filter(e => e.degree !== undefined);
  const end = mel.length ? Math.max(...mel.map(e => e.q + e.qd)) : 4;
  const beats = Math.max(4, Math.ceil(end));
  return picture({
    id: o.id ?? 'v5tn', course: o.course ?? 3, scene: o.scene ?? 'window', frame: o.frame ?? null, events: sc.events,
    title: o.title, subtitle: o.subtitle,
    staff: o.staff === false || !mel.length ? null : {events: mel, meter: [beats > 8 ? 4 : beats, 4], bars: beats > 8 ? Math.ceil(beats / 4) : 1, showMeter: false, fifths: fifthsOf(tonic, mode),
      hide: o.hide, labels: o.degreeLabels ? i => degreeLabel(mel[i].degree, o.degreeLabels) : undefined},
    ladder: o.ladder === false ? null : {count: o.count ?? 8, from: o.ladderFrom ?? 1, pulls: o.pulls, marks: o.marks ?? {}, hideNumbers: o.numbers === false, labels: o.labels, names: o.names ?? {1: tonicName(tonic, mode)}},
    caption: o.caption
  });
}
