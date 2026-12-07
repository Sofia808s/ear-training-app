/**
 * 1.7 «Крок чи стрибок?» (step-or-leap) — V5 contract LESSONS/1_7.
 * Goal: tell neighbouring sounds (a step: a second) from a wider distance
 * (a leap: a third or more). On the staff a step goes from a line to the next
 * space; a leap skips notes. The keyboard shows the skipped keys.
 * Composition: a keyboard lid with a sheet on the stand above it.
 *
 * Typical error: a step high up sounds «wider» — the independent pairs are in
 * different registers on purpose.
 */
import {defineLesson} from '../define.js';
import {line, balanced, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'step-or-leap';
const C = 1;
const SCENE = 'shelf';
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
const isWhite = m => WHITE_PC.includes(((m % 12) + 12) % 12);

const two = (a, b) => line([a, [b, 2]]);
/** White keys strictly between a and b: the notes a leap skips. */
const between = (a, b) => {
  const out = [];
  for (let m = Math.min(a, b) + 1; m < Math.max(a, b); m++) if (isWhite(m)) out.push(m);
  return out;
};
const kindOf = (a, b) => (between(a, b).length ? 'leap' : 'step');
const skipText = n => (n === 1 ? 'пропущено одну ноту' : n < 5 ? `пропущено ${n} ноти` : `пропущено ${n} нот`);
const labelOf = (a, b) => (kindOf(a, b) === 'step' ? 'крок' : `стрибок: ${skipText(between(a, b).length)}`);

/**
 * The pair on the staff (and, optionally, the keys): a bracket between the
 * two concrete notes once revealed; skipped notes can be shown as pale heads.
 */
function pairView(a, b, {frame = null, bracket = true, bracketLabel = true, keys = true, ghosts = false, names = false, caption = ''} = {}) {
  const sc = two(a, b);
  const skipped = ghosts ? between(a, b) : [];
  // Ghost notes are drawn between the two real notes and never sound (time far beyond the example).
  const events = [sc.events[0], ...skipped.map((m, i) => ({at: 999, duration: 0.1, notes: [m], q: 1 + i, qd: 1, index: 10 + i})), {...sc.events[1], q: 1 + skipped.length}];
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return picture({
    id: 'v5sl', course: C, scene: SCENE, frame, events: sc.events,
    staff: {events, meter: [events.length + 1, 4], bars: 1, showMeter: false, names,
      dim: skipped.map((_, i) => i + 1),
      brackets: bracket ? [{a: 0, b: events.length - 1, label: bracketLabel ? labelOf(a, b) : ' ', below: false}] : []},
    keys: keys ? {low: Math.min(60, Math.floor(lo / 12) * 12), high: Math.max(72, Math.ceil((hi + 1) / 12) * 12), marked: skipped, labelled: null} : null,
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const step = two(60, 62), leap = two(60, 65);
  return story(ID, 'intro', [
    part('До і Ре — сусіди. Це *крок*.', step, f => pairView(60, 62, {frame: f, names: true, bracket: false}), {length: 6}),
    part('До і Фа: між ними є інші ноти. Це *стрибок*.', leap, f => pairView(60, 65, {frame: f, names: true, bracket: false}), {length: 6}),
    part('Крок на нотному стані — з лінії на сусідній проміжок.', step, f => pairView(60, 62, {frame: f, names: true}), {length: 7}),
    part('Стрибок пропускає ноти: Ре і Мі залишились позаду.', leap, f => pairView(60, 65, {frame: f, ghosts: true, names: true}), {length: 7}),
    part('Слухай: чи можна заспівати ці звуки без проміжного?', null, () => pairView(60, 65, {ghosts: true}), {length: 4})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 88, until: 16});
  const ev = score.events;
  const steps = ev.slice(1).map((e, i) => ({a: i, b: i + 1, ok: e.notes[0] !== ev[i].notes[0] && Math.abs(e.notes[0] - ev[i].notes[0]) <= 2})).filter(x => x.ok);
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему «Оди до радості».',
    feature: {
      text: 'Тема рухається майже лише *кроками* — від ноти до сусідньої.',
      staff: {brackets: steps.map(s => ({a: s.a, b: s.b, label: 'к', below: true}))},
      caption: 'к — крок; між однаковими нотами — повтор'
    },
    again: 'Почуй ще раз: жодного стрибка в цих тактах.'
  });
}

/* ---------------- laboratory ---------------- */

const MOVES = {
  next: {label: 'Сусідня клавіша: До → Ре', a: 60, b: 62, after: 'До → Ре: сусідні клавіші й сусідні місця на стані. Крок.'},
  skip1: {label: 'Через одну: До → Мі', a: 60, b: 64, after: 'До → Мі: Ре пропущено. Це вже стрибок.'},
  skip3: {label: 'Через три: До → Соль', a: 60, b: 67, after: 'До → Соль: пропущено три ноти. Великий стрибок.'},
  half: {label: 'Мі → Фа (без чорної між ними)', a: 64, b: 65, after: 'Мі → Фа: між ними немає жодної клавіші. Теж крок, і навіть найменший.'}
};

const LAB = [
  {
    id: 'SL-L1', kind: 'explore', need: 3,
    title: 'Переступи по клавішах.',
    lead: 'Обери хід і подивись, що пропущено на клавіатурі й на стані.',
    prompt: 'Почни із сусідньої клавіші, потім перестрибни.',
    options: Object.entries(MOVES).map(([id, o]) => ({id, label: o.label, build: () => two(o.a, o.b), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = MOVES[choice ?? 'next'];
      return pairView(o.a, o.b, {frame, ghosts: true, bracket: choice !== null});
    }
  },
  labPair('SL-L2', 67, 69, 'Соль → Ля: сусідні ноти. Крок.'),
  labPair('SL-L3', 77, 79, 'Фа → Соль високо — все одно сусіди. Високий крок лише здається ширшим.')
];

function labPair(id, a, b, text) {
  return {
    id, kind: 'choice', neutral: true, title: 'Крок чи стрибок?',
    lead: b > 72 ? 'Тепер високо. Не дай реєстру тебе обдурити.' : 'Послухай два звуки.',
    listen: {label: 'Послухати', build: () => two(a, b)},
    options: [{id: 'step', label: 'Крок'}, {id: 'leap', label: 'Стрибок'}], answer: kindOf(a, b),
    explain: () => text,
    art: (api, frame, {answered}) => (answered ? pairView(a, b, {ghosts: true}) : picture({id: 'v5sl', course: C, scene: SCENE, frame, neutral: 'Два звуки'}))
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Ноти видно, дужка показує відстань.', view: (a, b) => pairView(a, b, {bracketLabel: false, keys: false})},
  {lead: 'Ноти видно, дужки вже немає.', view: (a, b) => pairView(a, b, {bracket: false, keys: false})},
  {lead: 'Лише слухом. Ноти з’являться після відповіді.', view: null}
];

function pairItem(id, it, {graded, mode}) {
  const {a, b} = it;
  const answer = kindOf(a, b);
  return {
    id, kind: 'choice', graded, title: 'Крок чи стрибок?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => two(a, b)},
    options: [{id: 'step', label: 'Крок'}, {id: 'leap', label: 'Стрибок'}], answer,
    explain: () => `${nameOf(a)} → ${nameOf(b)}: ${answer === 'step' ? 'сусідні ноти, крок' : `${skipText(between(a, b).length)}, стрибок`}.`,
    art: (api, frame, {answered}) => (answered ? pairView(a, b, {ghosts: true}) : mode.view ? mode.view(a, b) : picture({id: 'v5sl', course: C, scene: SCENE, frame, neutral: 'Два звуки'}))
  };
}

const guided = p => p.guided.map((it, i) => pairItem('SL-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('SL-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the one leap in a phrase ---------------- */

const PHRASES = [
  [64, 62, 60, 65, 64],
  [67, 69, 71, 72, 67],
  [60, 62, 67, 65, 64],
  [72, 71, 69, 65, 67]
];

function mission(p) {
  return p.phrases.map((notes, n) => {
    const sc = line([...notes.slice(0, -1), [notes.at(-1), 2]]);
    const at = notes.slice(1).findIndex((m, i) => kindOf(notes[i], m) === 'leap');
    return {
      id: 'SL-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще одна фраза: де стрибок?' : 'Познач єдиний стрибок у фразі.',
      lead: 'П’ять звуків — чотири переходи. Лише один із них стрибок.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [0, 1, 2, 3].map(i => ({id: i, label: `${i + 1}–${i + 2}`})), answer: at,
      explain: () => `Стрибок між звуками ${at + 1} і ${at + 2}: ${nameOf(notes[at])} → ${nameOf(notes[at + 1])}, ${skipText(between(notes[at], notes[at + 1]).length)}. Решта — кроки.`,
      art: (api, frame, {answered}) => picture({
        id: 'v5sl', course: C, scene: 'stand', frame, events: sc.events,
        staff: answered ? {events: sc.events, meter: [6, 4], bars: 1, showMeter: false, brackets: notes.slice(1).map((m, i) => ({a: i, b: i + 1, label: kindOf(notes[i], m) === 'leap' ? 'стрибок' : 'к', below: kindOf(notes[i], m) !== 'leap'}))} : null,
        contour: answered ? null : {points: notes, hide: true, numbers: true}
      })
    };
  });
}

/* ---------------- plan ---------------- */

const REGISTERS = [[55, 64], [60, 69], [65, 74], [69, 79]];

/** A pair: a step (a second on white keys) or a leap (a third to a sixth), in a register window. */
function pairIn(r, [lo, hi], leap) {
  for (;;) {
    const a = lo + Math.floor(r() * (hi - lo));
    if (!isWhite(a)) continue;
    const span = leap ? [3, 4, 5, 7, 8, 9][Math.floor(r() * 6)] : [1, 2][Math.floor(r() * 2)];
    const b = r() < 0.5 ? a + span : a - span;
    if (isWhite(b) && b >= 55 && b <= 81 && kindOf(a, b) === (leap ? 'leap' : 'step') && Math.abs(a - b) !== 6) return {a, b};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x17a);
  const leaps = balanced(seed, 6, 0x17b);
  const regs = shuffle([0, 1, 2, 3, 3, 2]);
  const items = leaps.map((leap, i) => pairIn(r, REGISTERS[regs[i]], leap));
  const guided = [{a: 62, b: 65}, {a: 69, b: 71}, {a: 64, b: 60}];
  const order = shuffle([0, 1, 2, 3]);
  return {items, guided, phrases: order.slice(0, 2).map(i => PHRASES[i])};
}

export default defineLesson({
  id: ID, course: C, skill: 'steps', practiceLabel: 'кроки і стрибки', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути різницю між сусідніми звуками і пропуском.',
    guided: 'Розрізняти крок і стрибок, коли підказки зникають.',
    independent: 'Шість пар у різних регістрах. Зараховується перша відповідь.',
    mission: 'Знайти єдиний стрибок у фразі.',
    outro: 'Почути мелодію, що рухається кроками.'
  },
  help: {
    default: 'Чи можна заспівати ці два звуки без проміжного? Якщо між ними хочеться вставити ще один — це стрибок.',
    mission: 'Слухай перехід за переходом. Стрибок той, де «бракує» проміжного звуку.'
  },
  adviceWeak: 'Порада: подумки заповни відстань між звуками. Якщо поміщається ще один звук — це стрибок, навіть високо.'
});
