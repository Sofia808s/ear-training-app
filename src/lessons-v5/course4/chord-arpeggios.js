/**
 * 4.9 «Акорд і арпеджіо» (chord-arpeggios) — V5 contract LESSONS/4_9.
 * Goal: hear whether the pitches of a chord and of its arpeggio coincide.
 * Explanation: breaking a chord does not change its set of notes.
 * S01: C E G together, then C E G E. Lab: one note of the arpeggio changes
 * (C F G) and the mismatch is heard; the order changes and nothing is wrong.
 * Typical error: thinking the order of notes changes the answer — so the
 * «same» arpeggios come in varied orders.
 * Composition: the broken chord on a ribbon — the chord stack beside the
 * arpeggio, each arpeggio note pointing to its tone in the stack.
 *
 * Close-up: Chopin's Étude op. 10 no. 1 is not available as a verified text
 * (Mutopia has no edition); the contract's alternative BWV 846 bars 1 and 5
 * is used (already verified for the 4.4 pilot), listed in the registry.
 */
import {defineLesson} from '../define.js';
import {picker, compare, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {chord, chordView} from '../chords.js';
import {degreeName} from '../harmony.js';
import {REPERTOIRE, preludeBar} from '../../lesson-art/repertoire.js';
import {pitch, ukName} from '../../lesson-art/notation.js';

const ID = 'chord-arpeggios';
const C = 4;
const SCENE = 'desk';
const OPTIONS = [{id: 'same', label: 'Той самий набір'}, {id: 'other', label: 'Є інший звук'}];

/* ---------------- material ---------------- */

const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMI = [0, 2, 4, 5, 7, 9, 11];

/** The note `degree` of the major scale on the chord's root, spelled, with octave and MIDI. */
function degreeNote(c, degree) {
  const root = c.names[0], letter = root.replace(/[#b]?-?\d+$/, ''), octave = Number(root.match(/-?\d+$/)[0]);
  const name = degreeName(root.replace(/-?\d+$/, ''), degree);
  const up = LET.indexOf(letter) + degree - 1 >= 7 ? 1 : 0;
  return {midi: c.notes[0] + SEMI[degree - 1], name: name + (octave + up)};
}

/**
 * A changed set: one tone of the triad replaced by a scale neighbour.
 * 'sus4' third → fourth (C F G), 'sixth' fifth → sixth (C E A), 'second' third → second (C D G).
 */
const CHANGES = {sus4: {tone: 1, degree: 4}, sixth: {tone: 2, degree: 6}, second: {tone: 1, degree: 2}};
function changed(c, kind) {
  const ch = CHANGES[kind], n = degreeNote(c, ch.degree);
  const notes = [...c.notes], names = [...c.names];
  notes[ch.tone] = n.midi;
  names[ch.tone] = n.name;
  return {notes, names, uk: names.map(x => ukName(pitch(x), {octave: false})), tone: ch.tone};
}

/** An arpeggio pattern: indices into [root, third, fifth, octave-root]. */
const PATTERNS = {up: [0, 1, 2, 1], wave: [0, 2, 1, 2], down: [2, 1, 0, 1], spread: [0, 2, 3, 1]};
const PATTERN_UK = {up: 'знизу вгору', wave: 'хвилею', down: 'згори вниз', spread: 'з октавою'};

/** Tones with octave root: [root, third, fifth, root + 12] as {midi, name}. */
function toneList(set) {
  const list = set.notes.map((m, i) => ({midi: m, name: set.names[i]}));
  const r = list[0];
  list.push({midi: r.midi + 12, name: r.name.replace(/-?\d+$/, d => String(Number(d) + 1))});
  return list;
}

function blockScore(c) {
  return makeScore([{at: 0, duration: 1.7, notes: c.notes, names: c.names, velocity: VELOCITY.melody, q: 0, qd: 2, index: 0, chord: 0}], 1.9);
}

function arpScore(set, pattern, {step = 0.42} = {}) {
  const tones = toneList(set);
  const events = PATTERNS[pattern].map((k, i) => ({at: i * step, duration: step * 0.94, notes: [tones[k].midi], names: [tones[k].name], velocity: VELOCITY.melody, q: i * 0.5, qd: 0.5, index: i, tone: k % 3}));
  const last = events.at(-1);
  last.duration = 0.9;
  return makeScore(events, last.at + 1.0);
}

/** Chord stack + arpeggio staff; `odd` marks the tone that is not in the chord. */
function pairView(c, set, pattern, o = {}) {
  const arp = arpScore(set, pattern), block = blockScore(c);
  const marks = {};
  if (o.reveal && set.tone !== undefined) PATTERNS[pattern].forEach((k, i) => { if (k === set.tone) marks[i] = 'wrong'; });
  return picture({
    id: o.id ?? 'v5ca', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: o.events ?? arp.events, title: o.title,
    minis: {followFrame: false, items: [
      {label: 'Акорд', events: block.events, meter: [2, 4], bars: 1, line: false, hide: o.hideChord, frame: o.part === 0 ? o.frame : null},
      {label: 'Арпеджіо', events: arp.events, meter: [2, 4], bars: 1, line: true, hide: o.hideArp, marks, frame: o.part === 1 ? o.frame : null}
    ]},
    stack: o.stack === false ? null : {chords: [{notes: c.notes, names: c.uk, gaps: [], label: o.stackLabel ?? 'склад акорду', state: o.state ?? null}]},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

const CMAJ = () => chord('C4', 'major');

function intro() {
  const c = CMAJ();
  const block = blockScore(c), arp = arpScore(c, 'up');
  return story(ID, 'intro', [
    part('До, Мі, Соль — разом. Це акорд.', block, f => pairView(c, c, 'up', {frame: f, events: block.events, part: 0, hideArp: true}), {length: 6}),
    part('Ті самі звуки по черзі: До — Мі — Соль — Мі. Це арпеджіо.', arp, f => pairView(c, c, 'up', {frame: f, part: 1}), {length: 6}),
    part('Розклад не змінює складу: у ньому ті самі три звуки.', arp, f => pairView(c, c, 'up', {frame: f, part: 1, caption: 'Набір той самий: До · Мі · Соль'}), {length: 7})
  ]);
}

/** BWV 846, bars 1 and 5: the right-hand figure and the left-hand notes, with spelled names. */
const NAMES = {60: 'C4', 64: 'E4', 67: 'G4', 69: 'A4', 72: 'C5', 76: 'E5', 81: 'A5'};
function preludeScore() {
  const k = 60 / 66;
  const events = [];
  [1, 5].forEach((bar, b) => {
    const {upper, lower} = preludeBar(bar);
    for (const e of upper) events.push({at: (e.at + b * 4) * k, duration: e.duration * k * 0.95, notes: e.notes, names: e.notes.map(m => NAMES[m]), velocity: VELOCITY.melody, q: e.at + b * 4, qd: e.duration, staff: 'upper', bar});
    for (const e of lower) events.push({at: (e.at + b * 4) * k, duration: e.duration * k * 0.95, notes: e.notes, names: e.notes.map(m => NAMES[m]), velocity: VELOCITY.melody * 0.8, q: e.at + b * 4, qd: e.duration, staff: 'lower', bar});
  });
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, Math.max(...events.map(e => e.at + e.duration)) + 0.5);
}

function outro() {
  const sc = preludeScore(), meta = REPERTOIRE.prelude;
  const base = {id: 'v5oca', course: C, scene: 'stand', title: meta.title, subtitle: 'Й. С. Бах, BWV 846'};
  const up = sc.events.filter(e => e.staff === 'upper'), low = sc.events.filter(e => e.staff === 'lower');
  const minis = (frame, marked) => ({followFrame: true, items: [
    {label: 'Права рука', events: up, meter: [8, 4], bars: 2, line: marked, frame},
    {label: 'Ліва рука', events: low, meter: [8, 4], bars: 2, clef: 'bass', line: false, frame}
  ]});
  const cmaj = CMAJ(), amin = chord('A3', 'minor');
  return story(ID, 'outro', [
    part('Бах, Прелюдія до мажор: такти 1 і 5. Послухай фігурацію.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis(f, false)}), {length: 11, tail: 1.6}),
    part('Кожен такт — один акорд, розкладений на звуки: До мажор, потім ля мінор над До.', null, () => picture({...base, events: [], minis: minis(null, true),
      stack: {chords: [{notes: cmaj.notes, names: cmaj.uk, label: 'такт 1: До–Мі–Соль'}, {notes: amin.notes, names: amin.uk, label: 'такт 5: Ля–До–Мі'}]}}), {length: 9}),
    part('Почуй ще раз: фігура та сама, а набір звуків змінюється разом з акордом.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis(f, true)}), {length: 11, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const L1 = {
  up: {label: 'До–Мі–Соль–Мі', pattern: 'up', after: 'Розклад знизу вгору: ті самі звуки, що в акорді.'},
  down: {label: 'Соль–Мі–До–Мі', pattern: 'down', after: 'Порядок інший, а набір той самий. Порядок не змінює акорду.'},
  wave: {label: 'До–Соль–Мі–Соль', pattern: 'wave', after: 'Хвиля: знову До, Мі, Соль. Жодного нового звуку.'}
};
const L2 = {
  sus4: {label: 'Заміни Мі на Фа', kind: 'sus4', after: 'До–Фа–Соль: з’явилося Фа, якого в акорді немає. Розклад уже не збігається.'},
  sixth: {label: 'Заміни Соль на Ля', kind: 'sixth', after: 'До–Мі–Ля: Ля немає в До–Мі–Соль. Чути, що набір інший.'}
};

const LAB = [
  {
    id: 'CA-L1', kind: 'explore', need: 3,
    title: 'Розклади акорд по-різному.',
    lead: 'Акорд До–Мі–Соль, три різні порядки.',
    prompt: 'Обери порядок нот.',
    options: Object.entries(L1).map(([id, o]) => ({id, label: o.label, build: () => compare([{label: 'Акорд', score: blockScore(CMAJ())}, {label: 'Арпеджіо', score: arpScore(CMAJ(), o.pattern)}]).score, after: o.after})),
    picture: (api, frame, {choice}) => pairView(CMAJ(), CMAJ(), L1[choice ?? 'up'].pattern, {hideArp: !choice, state: choice ? 'right' : null})
  },
  {
    id: 'CA-L2', kind: 'explore', need: 2,
    title: 'Зміни одну ноту арпеджіо.',
    lead: 'Акорд той самий. В арпеджіо один звук інший.',
    prompt: 'Обери, яку ноту замінити.',
    options: Object.entries(L2).map(([id, o]) => ({id, label: o.label, after: o.after,
      build: () => compare([{label: 'Акорд', score: blockScore(CMAJ())}, {label: 'Арпеджіо', score: arpScore(changed(CMAJ(), o.kind), 'up')}]).score})),
    picture: (api, frame, {choice}) => {
      const set = choice ? changed(CMAJ(), L2[choice].kind) : CMAJ();
      return pairView(CMAJ(), set, 'up', {hideArp: !choice, reveal: Boolean(choice), state: choice ? 'wrong' : null, stackLabel: 'в акорді: До · Мі · Соль'});
    }
  },
  {
    id: 'CA-L3', kind: 'choice', neutral: true,
    title: 'Порядок інший. А набір?',
    lead: 'Послухай акорд і арпеджіо окремо.',
    listen: {label: 'Послухати', build: () => compare([{label: 'Акорд', score: blockScore(chord('F4', 'major'))}, {label: 'Арпеджіо', score: arpScore(chord('F4', 'major'), 'spread')}]), split: true},
    options: OPTIONS, answer: 'same',
    explain: () => 'Фа–До–Фа–Ля: порядок незвичний, але звуки ті самі — Фа, Ля, До.',
    art: (api, frame, {answered}) => (answered ? pairView(chord('F4', 'major'), chord('F4', 'major'), 'spread', {state: 'right'})
      : picture({id: 'v5can', course: C, scene: SCENE, frame, neutral: 'Акорд і арпеджіо'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Видно і акорд, і арпеджіо з нотами.', show: 'both'},
  {lead: 'Видно лише склад акорду. Арпеджіо — на слух.', show: 'chord'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', show: null}
];

function matchItem(id, it, {graded, mode: m}) {
  const c = chord(it.root, it.quality);
  const set = it.change ? changed(c, it.change) : c;
  const answer = it.change ? 'other' : 'same';
  const odd = it.change ? set.uk[set.tone] : null;
  return {
    id, kind: 'choice', graded, title: 'Арпеджіо з тих самих звуків?',
    lead: graded ? 'Нові висоти. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => compare([{label: 'Акорд', score: blockScore(c)}, {label: 'Арпеджіо', score: arpScore(set, it.pattern)}]), split: true},
    options: OPTIONS, answer,
    explain: () => (it.change
      ? `В арпеджіо з’явилося ${odd}, якого немає в акорді ${c.uk.join('–')}.`
      : `Арпеджіо ${PATTERN_UK[it.pattern]}: ті самі звуки ${c.uk.join(', ')}. Порядок не змінює набору.`),
    art: (api, frame, {answered}) => {
      if (answered) return pairView(c, set, it.pattern, {reveal: true, state: it.change ? 'wrong' : 'right'});
      if (!graded && m.show === 'both') return pairView(c, set, it.pattern, {});
      if (!graded && m.show === 'chord') return pairView(c, set, it.pattern, {hideArp: true});
      return picture({id: 'v5can', course: C, scene: SCENE, frame, neutral: 'Акорд і арпеджіо'});
    }
  };
}

const guided = p => p.guided.map((it, i) => matchItem('CA-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => matchItem('CA-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the chord hidden in a figuration ---------------- */

/** A longer figuration over two bars: the triad with an octave, in a pattern (Alberti or wide). */
const FIGURES = {alberti: [0, 2, 1, 2, 0, 2, 1, 2], wide: [0, 1, 2, 3, 2, 1, 0, 1], climb: [0, 1, 2, 3, 1, 2, 3, 2]};
function figuration(c, figure) {
  const tones = toneList(c);
  const step = 0.3;
  const events = FIGURES[figure].map((k, i) => ({at: i * step, duration: step * 0.95, notes: [tones[k].midi], names: [tones[k].name], velocity: VELOCITY.melody, q: i * 0.5, qd: 0.5, index: i}));
  events.at(-1).duration = 0.9;
  return makeScore(events, events.at(-1).at + 1.0);
}

/** Three candidate chords: the hidden one, one with a changed tone, one on a neighbouring root sharing two tones. */
function candidates(it) {
  const real = chord(it.root, it.quality);
  const near = changed(real, it.change);
  const other = chord(it.other, it.otherQuality);
  const list = [{id: 'real', set: real}, {id: 'near', set: {...near, quality: real.quality}}, {id: 'other', set: other}];
  return it.order.map(k => list[k]);
}

function mission(p) {
  return p.mission.map((it, n) => {
    const real = chord(it.root, it.quality);
    const fig = figuration(real, it.figure);
    const cands = candidates(it);
    const answer = cands.findIndex(x => x.id === 'real') + 1;
    return {
      id: `CA-M${n + 1}`, kind: 'choice', graded: true, layout: 'positions',
      title: 'Який акорд схований у фігурації?',
      lead: 'Послухай фігурацію, потім кожен акорд окремо.',
      listen: {label: 'Послухати', build: () => compare([{label: 'Фігурація', score: fig}, ...cands.map((x, i) => ({label: `Акорд ${i + 1}`, score: blockScore(x.set)}))]), split: true},
      options: cands.map((_, i) => ({id: i + 1, label: `Акорд ${i + 1}`})), answer,
      explain: () => `Акорд ${answer}: ${real.uk.join('–')}. Усі звуки фігурації — з нього.`,
      art: (api, frame, {answered}) => {
        if (!answered) return picture({id: 'v5cam', course: C, scene: 'table', frame, neutral: 'Фігурація і три акорди'});
        return picture({id: 'v5cam', course: C, scene: 'table', events: fig.events, title: 'Фігурація',
          staff: {events: fig.events, meter: [4, 4], bars: 1, showMeter: false},
          stack: {chords: cands.map((x, i) => ({notes: x.set.notes, names: x.set.uk, label: `Акорд ${i + 1}`, state: x.id === 'real' ? 'right' : null}))}});
      }
    };
  });
}

/* ---------------- plan ---------------- */

const ROOTS = ['D4', 'E4', 'F4', 'G4', 'A3', 'Bb3', 'Eb4', 'C4'];
const MISSIONS = [
  {root: 'G3', quality: 'major', change: 'sus4', other: 'E3', otherQuality: 'minor'},
  {root: 'A3', quality: 'minor', change: 'sus4', other: 'F3', otherQuality: 'major'},
  {root: 'F3', quality: 'major', change: 'sus4', other: 'D3', otherQuality: 'minor'},
  {root: 'D4', quality: 'minor', change: 'second', other: 'Bb3', otherQuality: 'major'}
];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x49c);
  const roots = shuffle(ROOTS);
  const kinds = shuffle([null, null, null, 'sus4', 'sixth', 'second']);
  const items = kinds.map((change, i) => {
    const quality = change === 'sixth' ? 'major' : pick(['major', 'minor']);
    return {root: roots[i], quality, change, pattern: pick(Object.keys(PATTERNS))};
  });
  const g = shuffle([null, 'sus4']);
  return {
    items,
    guided: [
      {root: 'G4', quality: 'major', change: 'sixth', pattern: 'up'},
      {root: 'D4', quality: 'minor', change: g[0], pattern: 'down'},
      {root: 'A3', quality: 'minor', change: g[1], pattern: 'wave'}
    ],
    mission: shuffle(MISSIONS).slice(0, 3).map(m => ({...m, figure: pick(Object.keys(FIGURES)), order: shuffle([0, 1, 2])}))
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'chords', practiceLabel: 'акорд і арпеджіо', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Прелюдія до мажор, такти 1 і 5', by: 'Й. С. Бах, BWV 846'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Розкласти акорд у різному порядку й почути заміну однієї ноти.',
    guided: 'Чути збіг і незбіг складу, коли ноти зникають.',
    independent: 'Шість пар акорд — арпеджіо на нових висотах. Зараховується перша відповідь.',
    mission: 'Знайти акорд, схований у фігурації.',
    outro: 'Почути, як у Баха кожен такт розкладає один акорд.'
  },
  help: {
    default: 'Чи з’явився звук, якого не було в акорді? Порядок нот значення не має.',
    mission: 'Заспівай найнижчий звук фігурації й порівняй, у якому акорді він є разом з іншими.'
  },
  adviceWeak: 'Порада: після акорду заспівай його звуки, потім слухай арпеджіо й шукай чужий звук.'
});
