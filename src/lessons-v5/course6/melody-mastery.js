/**
 * 6.5 «Мелодична пам'ять» (melody-mastery) — V5 contract LESSONS/6_5.
 * Goal: remember long phrases (7 sounds). Explanation: group them into
 * motifs — 3 + 4 is two short memories instead of one long one.
 * S01: До Ре Мі Соль Фа Мі Ре, the first note given.
 * Lab: hear the phrase split 3 + 4; write two motifs that share a note;
 * then the whole seven.
 * Guided: group slots (the first note of each motif given, a barline between
 * the motifs, the motifs as separate buttons) → the motif buttons only → none.
 * Independent: three new phrases of seven, the first note given.
 * Typical error: the middle is lost — the help «Запам'ятай перші три звуки як
 * окремий мотив», and the motif buttons stay available after the first listening.
 * Mission: restore a whole line of the lullaby «Ой ходить сон коло вікон»
 * (repertoire data, flagged for the owner's check), then a new authored line;
 * the learner chooses which part to repeat.
 * Close-up: the same lullaby, heard as two motifs.
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire, AUTHORED} from '../pieces.js';

const ID = 'melody-mastery';
const C = 6;
const SCENE = 'shelf';
const BPM = 80;

/** Seven sounds: motif 3 (♩ ♩ 𝅗𝅥) + motif 4 (♩ ♩ ♩ ♩) — two bars of 4/4. */
const BEATS7 = [1, 1, 2, 1, 1, 1, 1];
const S01 = [60, 62, 64, 67, 65, 64, 62];

const PHRASES = [
  [64, 65, 67, 72, 71, 69, 67],
  [72, 71, 69, 67, 69, 71, 72],
  [60, 64, 67, 65, 64, 62, 60],
  [67, 69, 71, 72, 67, 64, 60],
  [65, 64, 62, 67, 65, 64, 60],
  [62, 64, 65, 64, 67, 65, 64],
  [69, 67, 65, 67, 64, 62, 60],
  [60, 62, 64, 69, 67, 65, 64],
  [67, 64, 60, 62, 64, 65, 67],
  [71, 72, 67, 69, 65, 64, 62]
];

const PARTS = [{label: 'Мотив 1', from: 0, to: 2}, {label: 'Мотив 2', from: 3, to: 6}];
const MOTIFS = () => [{a: 0, b: 2, label: 'мотив 1'}, {a: 3, b: 6, label: 'мотив 2'}];

/** A phrase on the staff with motif brackets (optional). */
function view(notes, beats, o = {}) {
  const sc = line(notes.map((m, i) => [m, beats[i]]), {bpm: BPM});
  const total = beats.reduce((a, b) => a + b, 0);
  return picture({
    id: o.id ?? 'v5mm', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    staff: {events: sc.events, meter: o.meter ?? [4, 4], bars: o.bars ?? Math.ceil(total / 4), progressive: o.progressive, brackets: o.brackets ?? []},
    caption: o.caption
  });
}
const scoreOf = (notes, beats) => line(notes.map((m, i) => [m, beats[i]]), {bpm: BPM});

/* ---------------- stories ---------------- */

function intro() {
  const sc = scoreOf(S01, BEATS7);
  const m1 = scoreOf(S01.slice(0, 3), BEATS7.slice(0, 3)), m2 = line(S01.slice(3).map(m => [m, 1]), {bpm: BPM});
  return story(ID, 'intro', [
    part('Сім звуків поспіль. Послухай: чи легко втримати всі?', sc, f => view(S01, BEATS7, {frame: f, progressive: true}), {length: 8, tail: 1.2}),
    part('Перший мотив — три звуки: До, Ре, Мі.', m1, f => view(S01.slice(0, 3), BEATS7.slice(0, 3), {frame: f, bars: 1, brackets: [{a: 0, b: 2, label: 'мотив 1'}]}), {length: 5, tail: 0.8}),
    part('Другий — чотири, униз від Соль. Два коротші спогади замість одного довгого.', m2, f => view(S01.slice(3), [1, 1, 1, 1], {frame: f, bars: 1, brackets: [{a: 0, b: 3, label: 'мотив 2'}]}), {length: 6, tail: 1.2})
  ]);
}

function lullaby() {
  const {score, meta} = fromRepertoire('lullaby', {bpm: 72});
  return {score, meta, notes: score.events.map(e => e.notes[0]), beats: score.events.map(e => e.qd)};
}

function outro() {
  const L = lullaby();
  const brackets = [{a: 0, b: 2, label: 'мотив 1'}, {a: 3, b: L.notes.length - 1, label: 'мотив 2'}];
  const pic = (f, o = {}) => picture({id: 'v5omm', course: C, scene: 'stand', frame: f ?? null, events: L.score.events, title: L.meta.title, subtitle: L.meta.composer,
    staff: {events: L.score.events, meter: L.meta.meter, bars: 3, progressive: o.progressive, brackets: o.brackets ?? []}, caption: o.caption});
  return story(ID, 'outro', [
    part('Українська колискова. Послухай початок цілком.', L.score, f => pic(f, {progressive: true}), {length: 7, tail: 1.6}),
    part('Мі-Мі-Соль — перший мотив. Далі мелодія піднімається до Сі й повертається.', null, () => pic(null, {brackets, caption: 'Два мотиви — один рядок'}), {length: 8}),
    part('Почуй ще раз: два мотиви, один спогад.', L.score, f => pic(f, {brackets}), {length: 7, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const SPLIT = {
  whole: {label: 'Усі сім', after: 'Сім звуків одним рядком — середина легко губиться.', notes: S01, beats: BEATS7, brackets: []},
  first: {label: 'Мотив 1', after: 'До — Ре — Мі: три звуки вгору. Це перша опора.', notes: S01.slice(0, 3), beats: BEATS7.slice(0, 3), brackets: [{a: 0, b: 2, label: 'мотив 1'}]},
  second: {label: 'Мотив 2', after: 'Соль — Фа — Мі — Ре: стрибок і спуск кроками.', notes: S01.slice(3), beats: [1, 1, 1, 1], brackets: [{a: 0, b: 3, label: 'мотив 2'}]}
};

const record = (id, target, o) => ({
  id, kind: 'record', target, given: [0], beats: BEATS7, barAfter: 2, bpm: BPM, parts: PARTS,
  spans: () => MOTIFS(),
  hint: 'Запам’ятай перші три звуки як окремий мотив, потім другий.',
  explain: (api, r) => (r.allRight ? 'Записано повністю: два мотиви — сім звуків.' : 'Не все збіглося. Послухай мотив, де помилка, окремо й порівняй.'),
  ...o
});

const LAB = [
  {
    id: 'MM-L1', kind: 'explore', need: 3,
    title: 'Розбий сім звуків на мотиви.',
    lead: 'Послухай фразу цілком, а потім кожен мотив окремо.',
    prompt: 'Почни з усієї фрази.',
    options: Object.entries(SPLIT).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => scoreOf(o.notes, o.beats)})),
    picture: (api, frame, {choice}) => {
      if (!choice) return view(S01, BEATS7, {caption: 'Сім звуків', brackets: []});
      const o = SPLIT[choice];
      return view(o.notes, o.beats, {frame, bars: choice === 'whole' ? 2 : 1, brackets: choice === 'whole' ? MOTIFS() : o.brackets});
    }
  },
  {
    id: 'MM-L2', kind: 'record',
    title: 'Два мотиви зі спільним звуком.',
    lead: 'До — Ре — Мі, а потім від того ж Мі угору. Мі звучить двічі — це шов між мотивами.',
    target: [60, 62, 64, 64, 65, 67], given: [0], beats: [1, 1, 2, 1, 1, 2], barAfter: 2, bpm: BPM,
    parts: [{label: 'Мотив 1', from: 0, to: 2}, {label: 'Мотив 2', from: 3, to: 5}],
    spans: () => [{a: 0, b: 2, label: 'мотив 1'}, {a: 3, b: 5, label: 'мотив 2'}],
    hint: 'Другий мотив починається з того самого звука, яким закінчився перший.',
    explain: (api, r) => (r.allRight ? 'Так: Мі закінчує перший мотив і починає другий.' : 'Другий мотив починається з Мі — з того самого звука.')
  },
  record('MM-L3', S01, {
    title: 'Тепер усі сім.',
    lead: 'До — Ре — Мі — … Запиши мотив за мотивом. Мотиви можна слухати окремо.'
  })
];

/* ---------------- practice ---------------- */

const guided = p => p.guided.map((t, i) => record('MM-G' + (i + 1), t, {
  title: 'Запиши сім звуків.',
  lead: ['Дано перший звук кожного мотиву. Кнопки мотивів — для повторення.', 'Дано перший звук. Мотиви можна слухати окремо.', 'Дано перший звук. Тримай два мотиви в пам’яті.'][i],
  given: i === 0 ? [0, 3] : [0],
  parts: i === 2 ? undefined : PARTS,
  barAfter: i === 2 ? -1 : 2
}));

const independent = p => p.items.map((t, i) => ({
  ...record('MM-I0' + (i + 1), t, {title: 'Нова фраза: сім звуків.', lead: 'Дано перший звук. Зараховується перша перевірка.', parts: undefined, barAfter: -1}),
  graded: true
}));

/* ---------------- mission ---------------- */

/** New authored lines (eight sounds, 2/4, a repeat at the start). */
const LINES = [
  {notes: [67, 67, 64, 65, 67, 69, 67, 64], beats: [0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 1]},
  {notes: [64, 64, 62, 64, 65, 67, 65, 64], beats: [0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 1]},
  {notes: [69, 69, 67, 65, 64, 65, 67, 64], beats: [0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 1]}
];

function mission(p) {
  const L = lullaby();
  const line2 = LINES[p.line];
  return [
    {
      id: 'MM-M1', kind: 'record', graded: true,
      title: 'Рядок колискової: запиши цілком.',
      lead: '«Ой ходить сон коло вікон». Дано перший звук і ритм. Повторюй ту частину, яку обереш.',
      target: L.notes, given: [0], beats: L.beats, barAfter: 2, bpm: 72,
      parts: [{label: 'Мотив 1', from: 0, to: 2}, {label: 'Мотив 2', from: 3, to: L.notes.length - 1}],
      spans: () => [{a: 0, b: 2, label: 'мотив 1'}, {a: 3, b: L.notes.length - 1, label: 'мотив 2'}],
      hint: 'Запам’ятай перші три звуки як окремий мотив.',
      explain: (api, r) => (r.allRight ? 'Рядок записано повністю.' : 'Порівняй рядки: де запис відходить від мелодії? Мотив можна послухати окремо.')
    },
    {
      id: 'MM-M2', kind: 'record', graded: true,
      title: 'Новий рядок: восьмеро звуків.',
      lead: `${AUTHORED}. Дано перший звук і ритм. Повтори будь-яку половину, скільки потрібно.`,
      target: line2.notes, given: [0], beats: line2.beats, barAfter: 2, bpm: 72,
      parts: [{label: 'Початок', from: 0, to: 2}, {label: 'Продовження', from: 3, to: 7}],
      spans: () => [{a: 0, b: 2, label: 'мотив 1'}, {a: 3, b: 7, label: 'мотив 2'}],
      hint: 'Спершу перші три звуки, потім решта.',
      explain: (api, r) => (r.allRight ? 'Новий рядок записано повністю.' : 'Не все збіглося. Почни з мотиву, де помилка.')
    }
  ];
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle, pick} = picker(seed, 0x65a);
  const list = shuffle(PHRASES);
  return {guided: list.slice(0, 3), items: list.slice(3, 6), line: pick([0, 1, 2])};
}

export default defineLesson({
  id: ID, course: C, skill: 'memory', practiceLabel: 'фрази із семи звуків', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ой ходить сон коло вікон', by: 'українська народна колискова'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Розбити сім звуків на два мотиви й записати їх.',
    guided: 'Записувати фразу, коли опори груп зникають.',
    independent: 'Три нові фрази із семи звуків.',
    mission: 'Відновити цілий рядок пісні й новий рядок.',
    outro: 'Почути колискову як два мотиви.'
  },
  help: {
    default: 'Запам’ятай перші три звуки як окремий мотив, а решту — як другий.',
    mission: 'Запам’ятай перші три звуки як окремий мотив. Повтори ту частину, де вагаєшся.'
  },
  adviceWeak: 'Порада: співай мотиви окремо, а потім разом; середину фрази слухай окремою кнопкою.'
});
