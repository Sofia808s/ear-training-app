/**
 * 2.3 «Секунди» (seconds) — V5 contract LESSONS/2_3.
 * Goal: tell a minor second (the tightest step) from a major second (the
 * ordinary step of a scale). Semitone and tone are an auxiliary explanation on
 * the keys: a semitone is the next key with nothing between; a tone skips one key.
 * Micro-introduction of ♯ ♭ ♮.
 * Composition: a magnifier over neighbouring keys — the keyboard close-up
 * under a small staff.
 *
 * Typical error: the direction sways the answer, so directions are balanced.
 */
import {defineLesson} from '../define.js';
import {picker, balanced} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {ivScore, ivView, IV, pairName} from '../intervals.js';

const ID = 'seconds';
const C = 2;
const SCENE = 'desk';
const OPTIONS = [{id: 1, label: 'Мала секунда'}, {id: 2, label: 'Велика секунда'}];
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5se', ...o});
const keyText = (a, b) => (Math.abs(a - b) === 1 ? 'сусідні клавіші, між ними нічого немає' : 'між клавішами є ще одна');

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До і Ре♭: звуки майже злипаються. Це *мала секунда*.', ivScore(60, 61), f => view(60, 61, {frame: f, names: true}), {length: 6}),
    part('До і Ре: звичайний крок гами. Це *велика секунда*.', ivScore(60, 62), f => view(60, 62, {frame: f, names: true}), {length: 6}),
    part('Мі і Фа — теж мала секунда: між цими білими клавішами немає чорної.', ivScore(64, 65), f => view(64, 65, {frame: f, names: true, label: 'м.2'}), {length: 7}),
    part('Фа і Соль — велика: між ними чорна клавіша.', ivScore(65, 67), f => view(65, 67, {frame: f, names: true, label: 'в.2'}), {length: 6}),
    part('На клавішах мала — півтон, велика — тон. Але слухай саму тісноту.', null, () => view(64, 65, {label: 'півтон'}), {length: 5})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 92, until: 16});
  const ev = score.events;
  const seconds = ev.slice(1).map((e, i) => ({a: i, b: i + 1, d: Math.abs(e.notes[0] - ev[i].notes[0])})).filter(m => m.d === 1 || m.d === 2);
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему «Оди до радості».',
    feature: {
      text: 'Тема крокує секундами: великі знизу, малі зверху.',
      staff: {brackets: seconds.map(m => ({a: m.a, b: m.b, label: IV[m.d].short, below: m.d === 2}))},
      caption: 'м.2: Фа♯–Соль. Усі інші кроки — великі секунди.'
    },
    again: 'Почуй ще раз: малі кроки звучать тісніше.'
  });
}

/* ---------------- laboratory ---------------- */

const SQUEEZE = {
  tone: {label: 'До → Ре', a: 60, b: 62},
  semi: {label: 'Стисни: До → Ре♭', a: 60, b: 61},
  mifa: {label: 'Мі → Фа', a: 64, b: 65},
  fasol: {label: 'Фа → Соль', a: 65, b: 67}
};

const SIGNS = {
  sharp: {label: '♯ — Фа → Фа♯', a: 65, b: 66, after: 'Дієз ♯ піднімає ноту на півтон: Фа → Фа♯, сусідня чорна клавіша.'},
  flat: {label: '♭ — Сі → Сі♭', a: 71, b: 70, after: 'Бемоль ♭ опускає ноту на півтон: Сі → Сі♭.'},
  natural: {label: '♮ — Фа♯ → Фа', a: 66, b: 65, after: 'Бекар ♮ скасовує знак: Фа♯ знову стає Фа.'}
};

const LAB = [
  {
    id: 'SE-L1', kind: 'explore', need: 4,
    title: 'Стисни крок до півтону.',
    lead: 'Обери пару й подивись на клавіші: чи є щось між ними?',
    prompt: 'Почни з До → Ре, потім стисни.',
    options: Object.entries(SQUEEZE).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b),
      after: `${pairName(o.a, o.b)}: ${keyText(o.a, o.b)}. ${IV[o.b - o.a].name[0].toUpperCase() + IV[o.b - o.a].name.slice(1)}.`})),
    picture: (api, frame, {choice}) => {
      const o = SQUEEZE[choice ?? 'tone'];
      return view(o.a, o.b, {frame, names: true, label: choice ? IV[o.b - o.a].short : null});
    }
  },
  {
    id: 'SE-L2', kind: 'explore', need: 3,
    title: 'Знаки ♯ ♭ ♮.',
    lead: 'Знак біля ноти зсуває її на півтон. Послухай кожен.',
    prompt: 'Почни з дієза.',
    options: Object.entries(SIGNS).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b, {steps: 0}), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = SIGNS[choice ?? 'sharp'];
      return view(o.a, o.b, {frame, names: true, steps: 0, label: choice ? 'півтон' : null});
    }
  },
  {
    id: 'SE-L3', kind: 'choice', neutral: true, title: 'Тісно чи звичайно?',
    lead: 'Тепер від іншої опори й униз. Послухай.',
    listen: {label: 'Послухати', build: () => ivScore(70, 69)},
    options: OPTIONS, answer: 1,
    explain: () => 'Сі♭ → Ля: сусідні клавіші. Мала секунда — і вниз вона така ж тісна.',
    art: (api, frame, {answered}) => (answered ? view(70, 69, {names: true, label: 'м.2', keys: true}) : picture({id: 'v5sen', course: C, scene: SCENE, frame, neutral: 'Два сусідні звуки'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Дужка підписана.', label: true},
  {lead: 'Дужка є, підпису немає.', label: false},
  {lead: 'Лише слухом. Ноти з’являться після відповіді.', hide: true}
];

function pairItem(id, it, {graded, mode}) {
  const {a, b} = it, d = Math.abs(a - b);
  return {
    id, kind: 'choice', graded, title: 'Мала чи велика секунда?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b)},
    options: OPTIONS, answer: d,
    explain: () => `${pairName(a, b)} ${b > a ? 'вгору' : 'вниз'}: ${keyText(a, b)}. ${IV[d].name[0].toUpperCase() + IV[d].name.slice(1)}.`,
    art: (api, frame, {answered}) => (answered ? view(a, b, {names: true, label: IV[d].short, keys: true})
      : mode.hide || graded ? picture({id: 'v5sen', course: C, scene: SCENE, frame, neutral: 'Два сусідні звуки'})
        : view(a, b, {frame, keys: false, label: mode.label ? IV[d].short : ' '}))
  };
}

const guided = p => p.guided.map((it, i) => pairItem('SE-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('SE-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: Für Elise ---------------- */

function elise() {
  return fromRepertoire('furElise', {bpm: 54, until: 2.5});
}

function mission() {
  const {score} = elise();
  const ev = score.events;
  const swing = {
    id: 'SE-M1', kind: 'choice', graded: true,
    title: '«До Елізи»: яка секунда коливається?',
    lead: 'Початок: два звуки чергуються. Тісно чи звичайно?',
    listen: {label: 'Послухати початок', build: () => score},
    options: OPTIONS, answer: 1,
    explain: () => 'Мі–Ре♯: мала секунда. Звуки майже злипаються, тому мелодія ніби вагається.',
    art: (api, frame, {answered}) => picture({
      id: 'v5sem', course: C, scene: 'stand', frame, events: ev, title: 'До Елізи', subtitle: 'Л. ван Бетховен',
      staff: answered ? {events: ev, meter: [3, 8], pickup: 0.5, names: true,
        brackets: [{a: 0, b: 1, label: 'м.2'}, {a: 2, b: 3, label: 'м.2'}]} : null,
      contour: answered ? null : {points: ev.map(e => e.notes[0]), hide: true, numbers: true}
    })
  };
  // After the swing: Мі–Сі, Сі–Ре, Ре–До, До–Ля. Only Ре–До is a second (major).
  const moves = [4, 5, 6, 7];
  const at = moves.findIndex(i => Math.abs(ev[i + 1].notes[0] - ev[i].notes[0]) <= 2);
  const find = {
    id: 'SE-M2', kind: 'choice', graded: true, layout: 'positions',
    title: 'Далі в «До Елізи»: де ще секунда?',
    lead: 'Після коливання мелодія спускається. Лише один перехід — секунда.',
    listen: {label: 'Послухати початок', build: () => score},
    options: moves.map((i, k) => ({id: k, label: `${i + 1}–${i + 2}`})), answer: at,
    explain: () => 'Ре–До: велика секунда. Інші переходи ширші: Мі–Сі, Сі–Ре, До–Ля.',
    art: (api, frame, {answered}) => picture({
      id: 'v5sem2', course: C, scene: 'stand', frame, events: ev, title: 'До Елізи', subtitle: 'Л. ван Бетховен',
      staff: answered ? {events: ev, meter: [3, 8], pickup: 0.5, names: true, brackets: [{a: 6, b: 7, label: 'в.2'}]} : null,
      contour: answered ? null : {points: ev.map(e => e.notes[0]), hide: true, numbers: true}
    })
  };
  return [swing, find];
}

/* ---------------- plan ---------------- */

/** A second from a seeded start in a register; `minor` picks the size, `up` the direction. */
function second(r, minor, up) {
  for (;;) {
    const a = 57 + Math.floor(r() * 22);
    const b = up ? a + (minor ? 1 : 2) : a - (minor ? 1 : 2);
    if (b >= 55 && b <= 81) return {a, b};
  }
}

export function plan(seed) {
  const {r} = picker(seed, 0x23a);
  const minors = balanced(seed, 6, 0x23b);
  const ups = balanced(seed, 6, 0x23c);
  return {
    items: minors.map((m, i) => second(r, m, ups[i])),
    guided: [{a: 67, b: 68}, {a: 74, b: 72}, {a: 59, b: 60}]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'секунди', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Стиснути крок до півтону й познайомитися зі знаками ♯ ♭ ♮.',
    guided: 'Розрізняти малу й велику секунду, коли підпис зникає.',
    independent: 'Шість секунд угору й униз від нових звуків. Зараховується перша відповідь.',
    mission: 'Знайти секунди в «До Елізи».',
    outro: 'Почути великі й малі кроки в «Оді до радості».'
  },
  help: {
    default: 'Звуки майже злипаються? Це мала секунда. Звичайний крок гами — велика.',
    mission: 'Секунда — це сусідні звуки. Шукай перехід, де мелодія не стрибає.'
  },
  adviceWeak: 'Порада: заспівай До–Ре–Мі–Фа. Мі–Фа — тісніший крок за інші. Порівнюй із ним.'
});

