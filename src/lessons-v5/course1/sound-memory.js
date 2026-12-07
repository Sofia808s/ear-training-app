/**
 * 1.6 «Звукова пам'ять» (sound-memory) — V5 contract LESSONS/1_6.
 * Goal: notice the change of one sound in a short sequence.
 * Memory holds the order and the direction; one changed sound changes the contour.
 * Composition: a notebook with two lines «Було» / «Стало» on the desk.
 *
 * The two versions are always separate buttons («▶ Було», «▶ Стало»), never
 * chained; answers unlock after both were heard. The position of the change
 * is balanced and includes the middle and the end, not only the beginning.
 */
import {defineLesson} from '../define.js';
import {line, compare, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'sound-memory';
const C = 1;
const SCENE = 'atlas';
const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];

const melody = notes => line(notes);
const pairOf = (was, now) => compare([{label: 'Було', score: melody(was)}, {label: 'Стало', score: melody(now)}]);
const changedAt = (was, now) => was.findIndex((m, i) => m !== now[i]);
const how = (a, b) => {
  const d = b - a, size = Math.abs(d) === 1 ? ' на півтон' : Math.abs(d) === 2 ? ' на тон' : '';
  return d > 0 ? `вищим${size}` : `нижчим${size}`;
};

/** «Було / Стало» as two notebook staves; the changed note is marked once revealed. */
function notebook(was, now, {frame = null, reveal = true, hideNow = false, hideBoth = false} = {}) {
  const at = changedAt(was, now);
  const item = (label, notes, hidden) => ({
    label, events: melody(notes).events.map(e => (hidden ? {...e} : e)), line: true,
    marks: reveal && !hidden ? {[at]: 'focus'} : {},
    hidden
  });
  const items = [item('Було', was, hideBoth), item('Стало', now, hideNow || hideBoth)];
  if (items.some(i => i.hidden)) {
    // Hidden rows show numbered slots only: the place, not the notes.
    return picture({id: 'v5sm', course: C, scene: SCENE, frame,
      minis: {items: items.filter(i => !i.hidden).map(i => ({...i, marks: {}}))},
      contour: {points: now, hide: true, numbers: true},
      caption: hideBoth ? 'Чотири місця — на якому звук інший?' : 'Рядок «Стало» схований'});
  }
  return picture({id: 'v5sm', course: C, scene: SCENE, frame, minis: {items}});
}

/* ---------------- stories ---------------- */

const WAS = [60, 62, 64, 67], NOW = [60, 62, 65, 67];

function intro() {
  const a = melody(WAS), b = melody(NOW);
  const dots = (sc, notes, f, caption = '') => picture({id: 'v5sm', course: C, scene: SCENE, frame: f, events: sc.events, contour: {points: notes, numbers: true}, caption});
  return story(ID, 'intro', [
    part('Послухай чотири звуки.', a, f => dots(a, WAS, f), {length: 6}),
    part('А тепер — *майже* те саме.', b, f => dots(b, NOW, f), {length: 6}),
    part('Змінився лише третій звук: він став вищим.', b, f => notebook(WAS, NOW, {frame: f}), {length: 7}),
    part('Пам’ять тримає *порядок* і напрям звуків.', a, f => notebook(WAS, NOW, {frame: f}), {length: 6}),
    part('Порівнюй звук за звуком: де шлях пішов інакше?', null, () => notebook(WAS, NOW), {length: 4})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('twinkle', {bpm: 80});
  const ev = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Тема варіацій K. 265', subtitle: 'В. А. Моцарт',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему, яку Моцарт узяв для варіацій.',
    feature: {
      text: 'Кожен звук повторюється *двічі* — пам’ять легко тримає таку мелодію.',
      staff: {brackets: [[0, 1], [2, 3], [4, 5], [7, 8], [9, 10], [11, 12]].map(([a, b]) => ({a, b, label: '×2', below: true}))},
      caption: 'Пари однакових звуків'
    },
    again: 'Почуй тему ще раз і стеж за парами.'
  });
}

/* ---------------- laboratory ---------------- */

const EDITS = {
  was: {label: '▶ Було', notes: WAS, after: 'Це рядок «Було». Тепер зміни один звук.'},
  second: {label: 'Другий звук вище', notes: [60, 65, 64, 67], after: 'Другий звук вищий: мелодія злітає, на мить спускається і знову йде вгору.'},
  third: {label: 'Третій звук вище', notes: NOW, after: 'Третій звук вищий: лінія піднімається раніше.'},
  fourth: {label: 'Четвертий звук нижче', notes: [60, 62, 64, 62], after: 'Четвертий звук нижчий: наприкінці мелодія повертається вниз.'}
};

const LAB = [
  {
    id: 'SM-L1', kind: 'explore', need: 3,
    title: 'Зміни один звук у рядку «Стало».',
    lead: 'Обери зміну, послухай і подивись, де лінії розходяться.',
    prompt: 'Почни з рядка «Було», потім зміни один звук.',
    options: Object.entries(EDITS).map(([id, o]) => ({id, label: o.label, build: () => melody(o.notes), after: o.after})),
    picture: (api, frame, {choice}) => {
      const now = EDITS[choice ?? 'was'].notes;
      const same = changedAt(WAS, now) < 0;
      return same ? picture({id: 'v5sm', course: C, scene: SCENE, frame, minis: {items: [{label: 'Було', events: melody(WAS).events}, {label: 'Стало', events: melody(WAS).events}]}}) : notebook(WAS, now, {frame});
    }
  },
  labFind('SM-L2', [64, 62, 60, 62], [64, 62, 64, 62], {visible: true}),
  labFind('SM-L3', [67, 69, 67, 64], [67, 69, 65, 64], {visible: false})
];

function labFind(id, was, now, {visible}) {
  const at = changedAt(was, now);
  return {
    id, kind: 'choice', neutral: true, layout: 'positions',
    title: 'На якому місці звук інший?',
    lead: visible ? 'Обидва рядки видно: порівнюй звук за звуком.' : 'Тепер лише номери місць.',
    listen: {label: 'Послухати', build: () => pairOf(was, now), split: true},
    options: was.map((_, i) => ({id: i, label: String(i + 1)})), answer: at,
    explain: () => `Змінився звук ${at + 1}: у рядку «Стало» він став ${how(was[at], now[at])}.`,
    art: (api, frame, {answered}) => notebook(was, now, {frame: null, reveal: answered, hideBoth: !visible && !answered})
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Рядок «Було» видно. «Стало» — лише слухом.', hideNow: true},
  {lead: 'Тепер обидва рядки сховано: лише номери місць.', hideBoth: true},
  {lead: 'Без нот. Відповідь розкриє обидва рядки.', hideBoth: true}
];

function findItem(id, it, {graded, mode}) {
  const {was, now} = it;
  const at = changedAt(was, now);
  return {
    id, kind: 'choice', graded, layout: 'positions',
    title: 'На якому місці звук змінився?',
    lead: graded ? `${was.length} звуків. Послухай «Було» і «Стало» — у будь-якому порядку.` : mode.lead,
    listen: {label: 'Послухати', build: () => pairOf(was, now), split: true},
    options: was.map((_, i) => ({id: i, label: String(i + 1)})), answer: at,
    explain: () => `Змінився звук ${at + 1}: він став ${how(was[at], now[at])}.`,
    art: (api, frame, {answered}) => (answered ? notebook(was, now) : notebook(was, now, {reveal: false, hideNow: mode.hideNow, hideBoth: mode.hideBoth || graded}))
  };
}

const guided = p => p.guided.map((it, i) => findItem('SM-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => findItem('SM-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the copyist's error ---------------- */

/** A familiar melody and its copy with one wrong note (the manuscript). */
function manuscripts() {
  const ode = fromRepertoire('odeToJoy', {bpm: 84, until: 8}).score;
  const tw = fromRepertoire('twinkle', {bpm: 84, until: 7}).score;
  return [
    {title: '«Ода до радості»', by: 'Л. ван Бетховен', score: ode, fifths: 2, meter: [4, 4], wrong: 5, to: 69},
    {title: 'Тема K. 265', by: 'В. А. Моцарт', score: tw, fifths: 0, meter: [2, 4], wrong: 4, to: 67}
  ];
}

function copyOf(m) {
  const events = m.score.events.map((e, i) => (i === m.wrong ? {...e, notes: [m.to]} : e));
  return {...m.score, events};
}

function mission() {
  return manuscripts().flatMap((m, n) => {
    const copy = copyOf(m);
    const right = m.score.events[m.wrong].notes[0];
    const staffOf = (score, marks = {}) => ({events: score.events, meter: m.meter, fifths: m.fifths, marks});
    const sources = () => compare([{label: 'Як звучить', score: m.score}, {label: 'Як переписано', score: copy}]);
    const page = (score, marks, caption) => picture({id: 'v5sm', course: C, scene: 'desk', title: m.title, subtitle: 'рукопис переписувача', staff: staffOf(score, marks), caption});
    return [
      {
        id: `SM-M${n * 2 + 1}`, kind: 'choice', graded: true, layout: 'positions',
        title: n ? 'Ще один рукопис: де помилка?' : 'Знайди помилку переписувача.',
        lead: `${m.title}: послухай, як мелодія звучить і як її переписано.`,
        listen: {label: 'Послухати', build: sources, split: true},
        options: m.score.events.map((_, i) => ({id: i, label: String(i + 1)})), answer: m.wrong,
        explain: () => `Помилка — у звуці ${m.wrong + 1}: у рукописі записано звук ${m.to > right ? 'вищий' : 'нижчий'}, ніж має бути.`,
        art: (api, frame, {answered}) => page(copy, answered ? {[m.wrong]: 'wrong'} : {}, answered ? '' : 'Рукопис: номери звуків — під кнопками відповіді')
      },
      {
        id: `SM-M${n * 2 + 2}`, kind: 'choice', graded: true,
        title: 'Як виправити цю ноту?',
        lead: `Звук ${m.wrong + 1} у рукописі неправильний. Він має бути вищим чи нижчим?`,
        listen: {label: 'Послухати', build: sources, split: true},
        options: [{id: 'up', label: 'Вищим'}, {id: 'down', label: 'Нижчим'}], answer: right > m.to ? 'up' : 'down',
        explain: () => `Правильно — ${nameOf(right)}: ${right > m.to ? 'вище' : 'нижче'} за записану ноту. Рукопис виправлено.`,
        after: [{label: 'Послухати виправлений рукопис', build: () => m.score}],
        art: (api, frame, {answered}) => page(answered ? m.score : copy, {[m.wrong]: answered ? 'focus' : 'wrong'}, '')
      }
    ];
  });
}

/* ---------------- plan ---------------- */

/** A stepwise-to-fifth melody of n sounds on white keys, C4–C5. */
function makeMelody(r, n) {
  const out = [WHITE[1 + Math.floor(r() * 4)]];
  while (out.length < n) {
    const k = WHITE.indexOf(out.at(-1));
    const options = WHITE.map((m, i) => i).filter(i => i !== k && Math.abs(i - k) <= 3 && Math.abs(WHITE[i] - out.at(-1)) !== 6);
    out.push(WHITE[options[Math.floor(r() * options.length)]]);
  }
  return out;
}

/** Change the sound at `at`: a semitone (when asked) or a step to a neighbour key, never equal to its neighbours. */
function change(r, notes, at, semitone) {
  const m = notes[at];
  const ok = x => x >= 60 && x <= 72 && x !== notes[at - 1] && x !== notes[at + 1];
  let cands = (semitone ? [m + 1, m - 1] : [m + 2, m - 2, m + 1, m - 1].filter(x => WHITE.includes(x))).filter(ok);
  if (!cands.length) cands = [m + 2, m - 2, m + 3, m - 3, m + 4, m - 4].filter(x => WHITE.includes(x) && ok(x));
  if (!cands.length) return null;
  const to = cands[Math.floor(r() * cands.length)];
  return notes.map((x, i) => (i === at ? to : x));
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x16a);
  const pos4 = shuffle([1, 2, 3]), pos5 = shuffle([2, 3, 4]);
  const semis = shuffle([true, true, false, false, false, false]);
  const items = [0, 1, 2, 3, 4, 5].map(i => {
    const n = i < 3 ? 4 : 5;
    const at = i < 3 ? pos4[i] : pos5[i - 3];
    for (;;) {
      const was = makeMelody(r, n);
      const now = change(r, was, at, semis[i]);
      if (now) return {was, now};
    }
  });
  const guided = [
    {was: [60, 64, 62, 60], now: [60, 64, 65, 60]},
    {was: [67, 65, 64, 62], now: [67, 65, 67, 62]},
    {was: [62, 64, 65, 67], now: [62, 64, 65, 69]}
  ];
  return {items: shuffle(items), guided};
}

export default defineLesson({
  id: ID, course: C, skill: 'memory', practiceLabel: 'пам’ять на звуки', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Тема варіацій K. 265', by: 'В. А. Моцарт'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Побачити й почути, як один змінений звук змінює шлях мелодії.',
    guided: 'Знаходити місце зміни, коли ноти поступово зникають.',
    independent: 'Шість пар. Зараховується перша відповідь.',
    mission: 'Знайти й виправити помилку переписувача.',
    outro: 'Почути, як пам’ять тримає мелодію.'
  },
  help: {
    default: 'Порівнюй звук за звуком: на якому місці шлях пішов інакше?',
    independent: 'Порівнюй звук за звуком: на якому місці шлях пішов інакше? Зміна може бути й наприкінці.',
    mission: 'Слухай рукопис і оригінал по черзі. Рахуй звуки на пальцях, щоб не загубити місце.'
  },
  adviceWeak: 'Порада: слухаючи «Стало», рахуй звуки про себе — так легше назвати місце зміни.'
});
