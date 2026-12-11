/**
 * 1.11 «Музична лабораторія» (first-laboratory) — V5 contract LESSONS/1_11.
 * Goal: create and listen to one's own melody and rhythm: change one element
 * at a time and compare «Було / Стало» by ear.
 * The laboratory is the lesson: a music notebook (pitch) and a rhythm grid
 * (length). No independent practice: creativity is not part of accuracy.
 * Composition: a creative table with keys and a grid.
 *
 * The mission's phrase is kept in the lesson result (mission record) and is
 * shown in the profile. The final story pairs the idea with an authored
 * period (the K. 331 theme is not quoted, see the V5 register).
 */
import {defineLesson} from '../define.js';
import {line, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {sketchScore} from '../../pilots-v4/kinds/sketch.js';
import {period} from './question-answer.js';

const ID = 'first-laboratory';
const C = 1;
const SCENE = 'table';
const START = [[60, 1], [64, 1], [67, 1], [72, 1]];

/** Notebook: «Було» and «Стало» staves; the selected note is marked on «Стало». */
function notebook(before, after, {frame = null, sel = null, playing = null} = {}) {
  const b = sketchScore(before), a = sketchScore(after);
  const changed = Object.fromEntries(after.map((n, i) => [i, before[i] && before[i][0] === n[0] && before[i][1] === n[1] ? null : 'focus']).filter(x => x[1]));
  if (sel !== null) changed[sel] = 'focus';
  const meterOf = notes => [Math.max(4, Math.ceil(notes.reduce((s, n) => s + n[1], 0))), 4];
  return picture({
    id: 'v5fl', course: C, scene: SCENE, frame: playing === 'before' || playing === 'after' ? frame : null,
    minis: {items: [
      {label: 'Було', events: b.events, line: true, meter: meterOf(before)},
      {label: 'Стало', events: a.events, line: true, meter: meterOf(after), marks: changed}
    ]}
  });
}

const describeChange = (notes, start) => {
  const diffs = notes.map((n, i) => ({n, o: start[i], i})).filter(x => !x.o || x.o[0] !== x.n[0] || x.o[1] !== x.n[1]);
  if (!diffs.length) return 'Поки що «Стало» звучить так само, як «Було».';
  const last = diffs.at(-1);
  if (!last.o) return `Додано звук ${last.i + 1}: мелодія стала довшою.`;
  if (last.o[0] !== last.n[0]) return `Звук ${last.i + 1} тепер ${last.n[0] > last.o[0] ? 'вищий' : 'нижчий'}: ${nameOf(last.o[0])} → ${nameOf(last.n[0])}. Почуй, як змінився шлях.`;
  return `Звук ${last.i + 1} тепер ${last.n[1] > last.o[1] ? 'довший' : 'коротший'}: ритм змінився, висота — ні.`;
};

/* ---------------- stories ---------------- */

function intro() {
  const sc = line([60, 64, 67, 72]);
  const changedPitch = line([60, 64, 69, 72]);
  const changedLength = line([60, 64, [67, 2], 72]);
  const view = (s, f, o = {}) => picture({id: 'v5fl', course: C, scene: SCENE, frame: f, events: s.events, pencil: true,
    staff: {events: s.events, meter: [s.events.reduce((x, e) => x + e.qd, 0), 4], bars: 1, line: true, names: true, marks: o.marks ?? {}, progressive: o.progressive}, caption: o.caption ?? ''});
  return story(ID, 'intro', [
    part('Чотири звуки: До, Мі, Соль, До.', sc, f => view(sc, f, {progressive: true}), {length: 6}),
    part('Кожен — на одну долю, кожен вище за попередній.', sc, f => view(sc, f), {length: 6}),
    part('Зміни *висоту* одного звуку — зміниться шлях.', changedPitch, f => view(changedPitch, f, {marks: {2: 'focus'}, caption: 'Соль → Ля'}), {length: 7}),
    part('Зміни *тривалість* — зміниться ритм.', changedLength, f => view(changedLength, f, {marks: {2: 'focus'}, caption: 'Соль на дві долі'}), {length: 7}),
    part('Тут ти — композитор. Одна зміна за раз.', null, () => view(sc, null), {length: 4})
  ]);
}

function outro() {
  const score = period();
  const mel = score.events.filter(e => e.role !== 'accomp');
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Період із двох речень', subtitle: AUTHORED,
    score, staff: {events: mel, meter: [2, 4], fifths: 0},
    listen: 'Так композитори будують запитання й відповідь.',
    feature: {
      text: 'Початок однаковий — змінено лише *кінець* фрази.',
      staff: {marks: {4: 'focus', 5: 'focus', 6: 'focus', 11: 'focus', 12: 'focus', 13: 'focus'}}
    },
    again: 'Твоя фраза побудована так само: одна зміна — нове значення.'
  });
}

/* ---------------- laboratory and guided ---------------- */

const picture$ = (api, frame, o) => notebook(o.before, o.after, {frame, sel: o.sel, playing: o.playing});

const LAB = [
  {
    id: 'FL-L1', kind: 'sketch', mode: 'pitch', start: START, bpm: 80,
    title: 'Зміни висоту одного звуку.',
    lead: 'Обери звук, підніми чи опусти його, потім порівняй «Було» і «Стало».',
    prompt: 'Торкнися картки звуку, потім натисни «Вище» або «Нижче».',
    reaction: describeChange, picture: picture$
  },
  {
    id: 'FL-L2', kind: 'sketch', mode: 'rhythm', start: START, bpm: 80,
    title: 'Тепер зміни тривалість.',
    lead: 'Висота лишається. Зроби один звук коротшим або довшим.',
    prompt: 'Обери звук і задай йому ½, 1 або 2 долі.',
    reaction: describeChange, picture: picture$
  },
  {
    id: 'FL-L3', kind: 'sketch', mode: 'both', add: true, max: 6, start: START, bpm: 80,
    title: 'Додай звук.',
    lead: 'Новий звук з’являється в кінці. Потім можеш змінити його висоту.',
    prompt: 'Натисни «Додати звук» і послухай «Стало».',
    reaction: describeChange, picture: picture$
  }
];

const GUIDED = [
  {
    id: 'FL-G1', kind: 'sketch', mode: 'pitch', need: 2, start: [[67, 1], [65, 1], [64, 1], [62, 1], [60, 2]], bpm: 80,
    title: 'Зміни лише висоту: зроби, щоб мелодія піднялася.',
    lead: 'Мелодія спускається. Зміни два звуки по черзі — і щоразу послухай.',
    prompt: 'Почни з останнього звуку: підніми його.',
    reaction: (notes, start) => (notes.at(-1)[0] > notes.at(-2)[0] ? 'Кінець піднявся: мелодія тепер ніби запитує.' : describeChange(notes, start)),
    picture: picture$
  },
  {
    id: 'FL-G2', kind: 'sketch', mode: 'rhythm', need: 2, start: [[60, 1], [62, 1], [64, 1], [65, 1], [67, 1], [67, 1]], bpm: 80,
    title: 'Зміни лише ритм: зроби малюнок цікавішим.',
    lead: 'Усі звуки рівні. Зміни тривалість двох звуків, по одному.',
    prompt: 'Спробуй зробити два звуки по ½ долі.',
    reaction: describeChange, picture: picture$
  }
];

/* ---------------- mission: your own question and answer ---------------- */

const MISSION = [{
  id: 'FL-M1', kind: 'sketch', mode: 'both', need: 2,
  start: [[64, 1], [67, 1], [69, 1], [67, 1], [64, 1], [62, 1], [60, 1], [62, 1]], bpm: 80,
  title: 'Створи власне запитання і відповідь.',
  lead: 'Перші чотири звуки — запитання, наступні — відповідь. Зміни щонайменше два звуки.',
  prompt: 'Подумай, на якому звуці має спочити відповідь.',
  reaction: notes => {
    const end = notes.at(-1)[0];
    return end === 60 || end === 72
      ? 'Відповідь спочиває на До — фраза завершена. Фразу збережено в профілі.'
      : `Відповідь закінчується на ${nameOf(end)} і ще ніби питає. Можеш так залишити або спробувати До. Фразу збережено в профілі.`;
  },
  picture: picture$
}];

export default defineLesson({
  id: ID, course: C, skill: 'create', practiceLabel: 'власні мелодії',
  creativeLabel: 'Фразу створено', noIndependent: true,
  piece: {title: 'Період із двох речень', by: AUTHORED},
  lab: LAB, guided: GUIDED, independent: [], mission: MISSION, intro, outro,
  goals: {
    lab: 'Змінювати один елемент і порівнювати на слух.',
    guided: 'Змінювати лише висоту, потім лише ритм.',
    mission: 'Створити власну фразу «запитання → відповідь».',
    outro: 'Почути, як одна зміна створює відповідь.'
  },
  help: {default: 'Зміни тільки один звук і послухай ще раз.', lab: 'Натисни на один звук і зміни його висоту або тривалість, потім порівняй «До» і «Після».', mission: 'Тут немає правильної відповіді: зміни один звук, послухай і залиш варіант, який тобі подобається.'},
  advice: () => 'Повертайся сюди будь-коли: одна зміна за раз — найкоротший шлях до власної мелодії.'
});
