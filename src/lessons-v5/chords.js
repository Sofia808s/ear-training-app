/**
 * Chords for course 4. A chord is built from its root upwards in thirds by
 * note names (ред. 2 of the contract): C–E–G♯ is augmented, never C–E–A♭;
 * the semitone count only checks the spelling. Every chord carries its MIDI
 * notes, spelled names for the staff and Ukrainian names for the labels.
 */
import {makeScore, VELOCITY, chain} from './music.js';
import {uk, keyWindow, clefFor} from './intervals.js';
import {picture} from './picture.js';

const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};

export const QUALITY = {
  major: [0, 4, 7], minor: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
  dom7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], half7: [0, 3, 6, 10]
};
export const QUALITY_UK = {
  major: 'мажорний', minor: 'мінорний', dim: 'зменшений', aug: 'збільшений',
  dom7: 'домінантсептакорд', maj7: 'великий мажорний септакорд', min7: 'малий мінорний септакорд', half7: 'напівзменшений септакорд'
};
const GAP = {3: 'м.3', 4: 'в.3'};
const FRAME = {6: 'зм.5', 7: 'ч.5', 8: 'зб.5', 10: 'м.7', 11: 'в.7'};

/** Parse a root like 'Eb4', 'F#3', 'C4'. */
function parse(root) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(root);
  if (!m) throw new Error('chords: bad root ' + root);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return {letter: m[1], acc, octave: Number(m[3]), midi: 12 * (Number(m[3]) + 1) + NAT[m[1]] + acc};
}

/**
 * The chord on `root` (e.g. 'C4') of `quality`, spelled in thirds.
 * Returns {notes, names (C4, E4, G#4), uk (До, Мі, Соль♯), gaps, frame, quality, root}.
 * Throws when a tone would need a double sharp or flat (such chords are not used).
 */
export function chord(root, quality, {inversion = 0} = {}) {
  const r = parse(root);
  const li0 = LET.indexOf(r.letter);
  const tones = QUALITY[quality].map((semi, k) => {
    const li = li0 + 2 * k;
    const letter = LET[li % 7];
    const octave = r.octave + Math.floor(li / 7);
    const midi = r.midi + semi;
    const acc = midi - (12 * (octave + 1) + NAT[letter]);
    if (Math.abs(acc) > 1) throw new Error(`chords: ${root} ${quality} needs a double accidental`);
    return {midi, name: letter + (acc === 1 ? '#' : acc === -1 ? 'b' : '') + octave};
  });
  // Inversions move the lowest tones up an octave (names keep their letters).
  for (let k = 0; k < inversion; k++) {
    const t = tones.shift();
    tones.push({midi: t.midi + 12, name: t.name.replace(/-?\d$/, d => String(Number(d) + 1))});
  }
  const notes = tones.map(t => t.midi);
  return {
    notes, names: tones.map(t => t.name), uk: tones.map(t => uk(t.name)), quality, root,
    gaps: notes.slice(1).map((m, i) => GAP[m - notes[i]] ?? ''),
    frame: inversion ? '' : FRAME[notes.at(-1) - notes[0]] ?? ''
  };
}

/** Is the chord spellable without double accidentals? */
export function spellable(root, quality) {
  try { chord(root, quality); return true; } catch { return false; }
}

/** Ukrainian chord name: «мажорний тризвук від До», «домінантсептакорд від Соль». */
export function chordName(c) {
  const base = c.uk[0];
  if (c.quality.endsWith('7')) return `${QUALITY_UK[c.quality]} від ${base}`;
  return `${QUALITY_UK[c.quality]} тризвук від ${base}`;
}

/** Chords one after another (block), each `length` s with a short breath. */
export function blocks(list, {length = 1.5, gap = 0.35, velocity = VELOCITY.melody, arpeggio = false} = {}) {
  const events = [];
  let at = 0, q = 0;
  list.forEach((c, k) => {
    if (arpeggio) {
      c.notes.forEach((m, i) => {
        events.push({at: at + i * 0.42, duration: 0.42 * (c.notes.length - i) + 0.4, notes: [m], names: [c.names[i]], velocity, chord: k, q: q + i * 0.5, qd: 0.5});
      });
      at += c.notes.length * 0.42 + 0.9 + gap;
      q += c.notes.length * 0.5 + 0.5;
    } else {
      events.push({at, duration: length, notes: c.notes, names: c.names, velocity, chord: k, q, qd: 2});
      at += length + gap;
      q += 2;
    }
  });
  return makeScore(events, at - gap + 0.2);
}

/** Arpeggio first, then the same chord together (the lab's standard order). */
export function brokenThenBlock(c) {
  const broken = blocks([c], {arpeggio: true}), block = blocks([c], {length: 1.8});
  const q0 = Math.max(...broken.events.map(e => e.q + e.qd));
  // The block chord follows the arpeggio on the staff too (chain shifts time, not quarters).
  const sc = chain([broken, {...block, events: block.events.map(e => ({...e, q: e.q + q0}))}], 0.6);
  return sc;
}

/**
 * The chord picture: a staff with the chords, and stacks with the thirds.
 * o: {frame, stack (true | false), gaps (show third labels), frameLabel (outer interval), keys, caption, labels (under the stacks), states, hide, id, scene, course, title, subtitle, focus: [[i]]}
 */
export function chordView(sc, list, o = {}) {
  const all = list.flatMap(c => c.notes);
  const staffEvents = sc.events.filter(e => e.role !== 'context' && e.role !== 'accomp');
  const beats = Math.max(2, Math.ceil(Math.max(...staffEvents.map(e => e.q + e.qd))));
  return picture({
    id: o.id ?? 'v5ch', course: o.course ?? 4, scene: o.scene ?? 'stand', frame: o.frame ?? null, events: sc.events,
    title: o.title, subtitle: o.subtitle,
    staff: o.staffHidden ? null : {events: staffEvents, meter: [beats, 4], bars: 1, showMeter: false, clef: o.clef ?? clefFor(all), hide: o.hide, marks: o.marks ?? {}},
    stack: o.stack === false ? null : {chords: list.map((c, k) => ({
      notes: c.notes, names: o.names === false ? c.notes.map(() => '') : c.uk,
      gaps: o.gaps === false ? [] : c.gaps, frame: o.frameLabel ? c.frame : '',
      label: o.labels?.[k] ?? '', state: o.states?.[k] ?? null, focus: o.focus?.[k] ?? [], dim: o.dim?.[k] ?? []
    }))},
    keys: o.keys ? {...keyWindow(all), marked: all, labels: true} : null,
    caption: o.caption
  });
}

/** Roots (with octave) whose triads of every quality used are spellable and sit in C3–C5. */
export function rootsFor(qualities, {low = 'C4'} = {}) {
  const pool = ['C4', 'D4', 'E4', 'F4', 'G4', 'A3', 'B3', 'Bb3', 'Eb4', 'Ab3', 'F#3', 'C#4', 'Db4'];
  return pool.filter(r => qualities.every(q => spellable(r, q)) && parse(r).midi >= parse(low).midi - 7);
}
