/**
 * 1.9 «Мелодичне відлуння» (melodic-echo) — V5 contract LESSONS/1_9.
 * Goal: reproduce the order of three sounds on the keys (C4–C5, white keys).
 * The first note is the anchor; from it the melody moves by steps or leaps.
 * The editor is the dictation editor of 5.6 (record kind): listen, place a
 * key per place, «Перевірити» only for the editable record, «Прослухати
 * різницю» after the check. The first check is the graded answer.
 *
 * The contract asks for the Ukrainian folk song «Іди, іди, дощику»; its tune
 * could not be checked against a published source, so the mission and the
 * final story use an authored teaching tune («Дощова лічилка»), labelled so,
 * and the song stays an open item of the V5 register.
 */
import {defineLesson} from '../define.js';
import {line, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'melodic-echo';
const C = 1;
const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];
const sign = d => (d > 0 ? 'up' : 'down');
const dirs = notes => notes.slice(1).map((m, i) => ({from: i, to: i + 1, dir: sign(m - notes[i])}));
const steps = n => (n === 1 ? 'крок' : n === 2 ? 'через одну' : `через ${n - 1}`);

/** Explanation after the check: names the error «right direction, wrong distance». */
function explainOf(target) {
  return (api, r) => {
    if (r.allRight) return `${target.map(m => nameOf(m)).join(' – ')}: запис збігається з мелодією.`;
    const mine = r.answer;
    const i = r.wrong[0];
    const want = target[i], got = mine[i], prev = target[i - 1];
    if (got != null && prev != null && Math.sign(got - prev) === Math.sign(want - prev)) {
      return `Звук ${i + 1}: напрям правильний, а відстань інша. Від ${nameOf(prev)} треба ${steps(Math.abs(WHITE.indexOf(want) - WHITE.indexOf(prev)))} ${want > prev ? 'вгору' : 'вниз'}.`;
    }
    return `Правильно ${r.right} із ${r.total}. Звук ${i + 1} іде ${want > prev ? 'вгору' : 'вниз'} від попереднього — послухай різницю й виправ запис.`;
  };
}

/* ---------------- authored tune: «Дощова лічилка» ---------------- */

/** Sol–mi–la chant shape typical of children's rain calls; authored for the lesson. */
const TUNE = [[67, 1], [67, 1], [64, 1], [64, 1], [67, 1], [67, 1], [64, 2], [69, 1], [69, 1], [67, 1], [64, 1], [62, 1], [64, 1], [60, 2]];
const tuneScore = (bpm = 84) => line(TUNE, {bpm});

/* ---------------- stories ---------------- */

function intro() {
  const cde = line([60, 62, [64, 2]]);
  const view = (f, o = {}) => picture({
    id: 'v5me', course: C, scene: 'desk', frame: f, events: cde.events,
    staff: {events: cde.events, meter: [4, 4], names: true, progressive: o.progressive, brackets: o.brackets ?? [], marks: o.marks ?? {}},
    keys: {low: 60, high: 72}
  });
  return story(ID, 'intro', [
    part('Три звуки: До, Ре, Мі.', cde, f => view(f, {progressive: true}), {length: 6}),
    part('Перша нота — *опора*. Від неї рахуємо шлях.', cde, f => view(f, {marks: {0: 'focus'}}), {length: 6}),
    part('Ре — крок угору, Мі — ще один крок.', cde, f => view(f, {brackets: [{a: 0, b: 1, label: 'крок'}, {a: 1, b: 2, label: 'крок'}]}), {length: 7}),
    part('Запам’ятай порядок і повтори його на *клавішах*.', null, () => view(null), {length: 5})
  ]);
}

function outro() {
  const score = tuneScore();
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Дощова лічилка', subtitle: AUTHORED,
    score, staff: {events: score.events, meter: [4, 4], fifths: 0},
    listen: 'Послухай лічилку цілком.',
    feature: {
      text: 'Вона стоїть на двох звуках — *Соль і Мі* — і лише наприкінці спускається до До.',
      staff: {marks: {13: 'focus'}, labels: i => (i < 7 ? nameOf(TUNE[i][0]) : i === 13 ? 'До' : '')},
      caption: 'Соль – Мі: стрибок через одну ноту'
    },
    again: 'Почуй ще раз і стеж за опорами.'
  });
}

/* ---------------- steps ---------------- */

const record = (id, target, o = {}) => ({
  id, kind: 'record', target, given: [0], explain: explainOf(target), ...o
});

const LAB = [
  record('ME-L1', [60, 62, 64], {
    title: 'Повтори три звуки. Стрілки підказують напрям.',
    lead: 'До задано. Послухай і натисни дві наступні клавіші.',
    direction: dirs([60, 62, 64])
  }),
  record('ME-L2', [60, 64, 62], {
    title: 'А тепер без стрілок.',
    lead: 'До задано. Куди йде другий звук, а куди третій?',
    mineFirst: true
  })
];

function guided(p) {
  return p.guided.map((t, i) => record('ME-G' + (i + 1), t, {
    title: 'Відтвори три звуки.',
    lead: i === 0 ? 'Стрілки показують обидва напрями.' : i === 1 ? 'Стрілка лише для першого переходу.' : 'Без стрілок. Контур покаже перевірка.',
    direction: i === 0 ? dirs(t) : i === 1 ? dirs(t).slice(0, 1) : null
  }));
}

function independent(p) {
  return p.items.map((t, i) => record('ME-I0' + (i + 1), t, {
    graded: true, title: 'Послухай і відтвори мелодію.',
    lead: `Перший звук задано: ${nameOf(t[0])}. Зараховується перша перевірка.`
  }));
}

function mission() {
  const target = TUNE.slice(7, 13).map(([m]) => m).concat([60]);
  return [record('ME-M1', target, {
    graded: true, beats: [1, 1, 1, 1, 1, 1, 2],
    title: 'Запиши кінець лічилки.',
    lead: 'Перший звук — Ля — задано. Запиши решту й порівняй після перевірки.',
    parts: [{label: 'Звуки 1–4', from: 0, to: 3}, {label: 'Звуки 4–7', from: 3, to: 6}]
  })];
}

/* ---------------- plan ---------------- */

/** Three-sound motifs in C major: moves of a step to a fifth, no tritone, no repeated sound. */
function motif(r) {
  for (;;) {
    const a = WHITE[Math.floor(r() * 6)];
    const out = [a];
    while (out.length < 3) {
      const k = WHITE.indexOf(out.at(-1));
      const opts = WHITE.map((m, i) => i).filter(i => i !== k && Math.abs(i - k) <= 4 && Math.abs(WHITE[i] - out.at(-1)) !== 6);
      out.push(WHITE[opts[Math.floor(r() * opts.length)]]);
    }
    if (out[2] !== out[0] || r() < 0.3) return out;
  }
}

export function plan(seed) {
  const {r} = picker(seed, 0x19a);
  const seen = new Set(['60,62,64', '60,64,62']);
  const items = [];
  while (items.length < 3) {
    const m = motif(r);
    if (!seen.has(m.join())) { seen.add(m.join()); items.push(m); }
  }
  return {items, guided: [[62, 64, 67], [67, 65, 64], [64, 60, 62]]};
}

export default defineLesson({
  id: ID, course: C, skill: 'echo', practiceLabel: 'відтворення мелодії', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Дощова лічилка', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Повторити три звуки на клавішах і порівняти із зразком.',
    guided: 'Відтворювати мелодію, коли стрілки напряму зникають.',
    independent: 'Три мелодії. Зараховується перша перевірка.',
    mission: 'Записати кінець лічилки.',
    outro: 'Почути, як мелодія тримається своїх опор.'
  },
  help: {
    default: 'Перша клавіша вже правильна. Куди йде другий звук — вгору чи вниз, кроком чи стрибком?',
    mission: 'Слухай частинами: спершу звуки 1–4, потім 4–7.'
  },
  adviceWeak: 'Порада: спершу визнач напрям кожного переходу, а потім — крок це чи стрибок.'
});

