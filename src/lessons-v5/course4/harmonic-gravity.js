/**
 * 4.7 «Гармонічне тяжіння» (harmonic-gravity) — V5 contract LESSONS/4_7.
 * Goal: hear the wish to continue (a stop on D) and the return to the
 * support (T). Explanation: the dominant pulls towards the tonic.
 * S01: C F G / C F G C. Typical error: taking any loud chord for an ending,
 * so the lab and the practice play loud open endings on purpose.
 * Composition: a harmonic question — function cards under two staves, the
 * D → T pull drawn as an arc (dashed while it is still waiting).
 *
 * Close-up: the end of BWV 846 (dominant pedal before the tonic) is not
 * verified bar by bar yet, so the close-up is an authored phrase over a
 * dominant pedal, labelled as such (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, compare, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {functionsOf, fromFunctions, progression, harmonyView, keyTitle, voice} from '../harmony.js';
import {makeScore, VELOCITY} from '../music.js';

const ID = 'harmonic-gravity';
const C = 4;
const SCENE = 'window';
const TOP = {T: 0, S: 2};
const OPTIONS = [{id: 'T', label: 'Завершено'}, {id: 'D', label: 'Відкрито'}];

/** Items of a progression: tops keep the tonic on top for T and S, D takes `dTop` (1 = leading tone). */
const itemsOf = (tonic, fns, {dTop = 1, loudLast = false} = {}) => fromFunctions(tonic, fns, fns.map(fn => (fn === 'D' ? dTop : TOP[fn])))
  .map((it, i) => ({...it, velocity: loudLast ? (i === fns.length - 1 ? 0.95 : 0.5) : undefined}));
const play = (items, o = {}) => progression(items, o);
const view = (sc, items, o = {}) => harmonyView(sc, items, {scene: SCENE, id: 'v5hg', ...o});
/** The D → T arc when the phrase resolves; an open phrase has no arc (its last card stands alone). */
const pullOf = fns => (fns.at(-1) === 'T' && fns.at(-2) === 'D' ? {from: fns.length - 2, to: fns.length - 1, label: 'D → T'} : null);

/* ---------------- stories ---------------- */

function intro() {
  const open = itemsOf('C', ['T', 'S', 'D']), closed = itemsOf('C', ['T', 'S', 'D', 'T']);
  const a = play(open), b = play(closed);
  return story(ID, 'intro', [
    part('До — Фа — Соль. Музика зупинилася й чекає.', a, f => view(a, open, {frame: f, fns: ['T', 'S', '?']}), {length: 7}),
    part('Ще один акорд — До. Тепер фраза вдома.', b, f => view(b, closed, {frame: f, fns: ['T', 'S', 'D', 'T']}), {length: 8}),
    part('D тягне до T: Сі вгорі хоче піднятися до До.', b, f => view(b, closed, {frame: f, pull: {from: 2, to: 3, label: 'D → T'}, marks: {upper: {2: 'focus', 3: 'focus'}}}), {length: 8})
  ]);
}

/** Authored close-up: a dominant pedal (Соль in the bass) under C/G – G7 – C/G – G7, then C. */
const PEDAL = [
  {bass: 43, upper: [64, 67, 72], names: ['E4', 'G4', 'C5'], bn: 'G2'},
  {bass: 43, upper: [62, 65, 71], names: ['D4', 'F4', 'B4'], bn: 'G2'},
  {bass: 43, upper: [64, 67, 72], names: ['E4', 'G4', 'C5'], bn: 'G2'},
  {bass: 43, upper: [62, 65, 71], names: ['D4', 'F4', 'B4'], bn: 'G2'},
  {bass: 36, upper: [64, 67, 72], names: ['E4', 'G4', 'C5'], bn: 'C2'}
];
function pedalScore() {
  const events = [];
  let at = 0;
  PEDAL.forEach((c, k) => {
    const len = k === PEDAL.length - 1 ? 2.6 : 1.3;
    events.push({at, duration: len, notes: [c.bass], names: [c.bn], velocity: k === PEDAL.length - 1 ? 0.8 : 0.66, role: 'bass', chord: k, q: k * 2, qd: 2});
    events.push({at, duration: len, notes: c.upper, names: c.names, velocity: VELOCITY.melody * 0.9, role: 'upper', chord: k, q: k * 2, qd: 2});
    at += len + 0.12;
  });
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, at + 0.3);
}

function outro() {
  const sc = pedalScore();
  const items = PEDAL.map((_, k) => ({c: functionsOf('C')[k === 4 ? 'T' : 'D'], fn: k === 4 ? 'T' : 'D'}));
  const base = {id: 'v5ohg', scene: 'stand', title: 'Органний пункт', subtitle: AUTHORED};
  const cards = (f, o = {}) => harmonyView(sc, items, {...base, frame: f, fns: ['', '', '', '', ''], names: false, ...o});
  return story(ID, 'outro', [
    part('Навчальна п’єса з органним пунктом. Послухай до кінця.', sc, f => cards(f), {length: 9, tail: 1.6}),
    part('Бас тримає Соль — домінанту. Над ним акорди змінюються, а напруга лишається.', null, () => cards(null, {fns: ['D', 'D', 'D', 'D', 'T'], marks: {bass: {0: 'focus', 1: 'focus', 2: 'focus', 3: 'focus'}}, pull: {from: 3, to: 4, label: 'D → T'},
      caption: 'Чотири акорди над Соль — і лише потім До'}), {length: 9}),
    part('Почуй ще раз: напруга тримається, аж поки бас не прийде на До.', sc, f => cards(f, {fns: ['D', 'D', 'D', 'D', 'T'], pull: {from: 3, to: 4, label: 'D → T'}}), {length: 9, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const L1 = {
  d: {label: 'Зупинись на D', fns: ['T', 'S', 'D'], after: 'Зупинка на D: Сі вгорі не дійшла до До. Хочеться ще одного акорду.'},
  t: {label: 'Поверни на T', fns: ['T', 'S', 'D', 'T'], after: 'Після D прийшла T: Сі піднялася до До. Фраза завершена.'}
};
const L2 = {
  loud: {label: 'Гучний акорд D', fns: ['T', 'S', 'D'], loud: true, after: 'Гучно, але не завершено: D і далі чекає на T. Гучність не закінчує фразу.'},
  soft: {label: 'Тихий акорд T', fns: ['T', 'S', 'D', 'T'], soft: true, after: 'Тихо, але вдома. Завершеність дає повернення на T, а не сила звуку.'}
};
const soft = items => items.map((it, i) => ({...it, velocity: i === items.length - 1 ? 0.34 : undefined}));

const LAB = [
  {
    id: 'HG-L1', kind: 'explore', need: 2,
    title: 'Зупини прогресію.',
    lead: 'Обери, де зупинитися: на D чи на T.',
    prompt: 'До мажор: T — S — D…',
    options: Object.entries(L1).map(([id, o]) => ({id, label: o.label, build: () => play(itemsOf('C', o.fns)), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = L1[choice ?? 'd'], items = itemsOf('C', o.fns), sc = play(items);
      return view(sc, items, {frame, pull: choice ? pullOf(o.fns, o.fns.at(-1) === 'D') : null, hideNotes: !choice});
    }
  },
  {
    id: 'HG-L2', kind: 'explore', need: 2,
    title: 'Гучний — ще не кінець.',
    lead: 'Порівняй гучний D і тихий T наприкінці.',
    prompt: 'Слухай не силу звуку, а чи хочеться продовження.',
    options: Object.entries(L2).map(([id, o]) => ({id, label: o.label, after: o.after,
      build: () => play(o.soft ? soft(itemsOf('C', o.fns)) : itemsOf('C', o.fns, {loudLast: o.loud}))})),
    picture: (api, frame, {choice}) => {
      const o = L2[choice ?? 'loud'], items = itemsOf('C', o.fns, {loudLast: o.loud}), sc = play(items);
      return view(sc, items, {frame, caption: choice === 'loud' ? 'Останній акорд — найгучніший, але це D' : choice === 'soft' ? 'Останній акорд — тихий, але це T' : ''});
    }
  },
  {
    id: 'HG-L3', kind: 'choice', neutral: true,
    title: 'Соль мажор. Чи хочеться ще одного акорду?',
    lead: 'Нова тональність. Дослухай до кінця.',
    listen: {label: 'Послухати', build: () => play(itemsOf('G', ['T', 'S', 'D'], {dTop: 2}))},
    options: [{id: 'yes', label: 'Так, хочеться'}, {id: 'no', label: 'Ні, вже вдома'}], answer: 'yes',
    explain: () => 'Зупинка на D (Ре мажорний тризвук). Нагорі Ля, а не тоніка Соль — фраза чекає повернення.',
    art: (api, frame, {answered}) => {
      const items = itemsOf('G', ['T', 'S', 'D'], {dTop: 2}), sc = play(items);
      return answered ? view(sc, items, {pull: pullOf(['T', 'S', 'D'], true)}) : view(sc, items, {frame, fns: ['', '', ''], names: false, hideNotes: true});
    }
  }
];

/* ---------------- practice ---------------- */

const SHAPES = {T: [['T', 'D', 'T'], ['T', 'S', 'D', 'T']], D: [['T', 'S', 'D'], ['T', 'S', 'T', 'D']]};
const GUIDE = [
  {lead: 'Функції підписано, крім останньої. Сі нагорі — підказка.', show: 'cards'},
  {lead: 'Видно лише ноти, функцій немає.', show: 'notes'},
  {lead: 'Лише слух. Функції покажемо після відповіді.', show: null}
];

function endingItem(id, it, {graded, mode: m}) {
  const items = itemsOf(it.key, it.fns, {dTop: it.dTop, loudLast: it.loud});
  const sc = play(items);
  const end = it.fns.at(-1);
  const hidden = it.fns.map(() => '');
  return {
    id, kind: 'choice', graded, title: `${keyTitle(it.key)}: фраза завершена?`,
    lead: graded ? 'Нова тональність. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: end,
    explain: () => (end === 'T'
      ? `Остання функція — T (${items.at(-1).c.uk[0]}): повернення до опори.`
      : `Остання функція — D (${items.at(-1).c.uk[0]}): фраза чекає T.${it.loud ? ' Гучність цього не змінює.' : ''}`),
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, items, {pull: pullOf(it.fns, end === 'D')});
      if (!graded && m.show === 'cards') return view(sc, items, {frame, fns: [...it.fns.slice(0, -1), '?']});
      if (!graded && m.show === 'notes') return view(sc, items, {frame, fns: hidden, names: false});
      return view(sc, items, {frame, fns: hidden, names: false, hideNotes: true});
    }
  };
}

const guided = p => p.guided.map((it, i) => endingItem('HG-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => endingItem('HG-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: finish the piece ---------------- */

const BODY = ['T', 'S', 'T', 'S'];
const BODY_TOPS = [0, 2, 1, 0];
const bodyItems = tonic => fromFunctions(tonic, BODY, BODY_TOPS);

function finished(tonic, endFns) {
  const items = [...bodyItems(tonic), ...fromFunctions(tonic, endFns, endFns.map(fn => (fn === 'D' ? 1 : TOP[fn])))];
  return {items, sc: progression(items, {length: 1.05, gap: 0.16})};
}

const ENDING_TEXT = (prev, last) => {
  if (last === 'D') return 'Закінчення на D — запитання: п’єса чекає продовження.';
  if (last === 'S') return 'Закінчення на S — м’яко зависає, але не вдома.';
  if (prev === 'D') return 'D → T: найсильніше завершення, повний каданс.';
  if (prev === 'S') return 'S → T: м’яке, спокійне завершення.';
  return 'T → T: акорд уже вдома й лишається там — спокійно, без напруги.';
};

function mission(p) {
  const out = p.mission.map((m, n) => {
    const a = finished(m.key, ['D']), b = finished(m.key, ['T']);
    const order = m.firstClosed ? [b, a] : [a, b];
    const answer = m.firstClosed ? 1 : 2;
    return {
      id: `HG-M${n + 1}`, kind: 'choice', graded: true, layout: 'positions',
      title: `${keyTitle(m.key)}: яке закінчення завершує п’єсу?`,
      lead: 'Та сама п’єса з двома останніми акордами. Послухай кожну окремо.',
      listen: {label: 'Послухати', build: () => compare(order.map((v, i) => ({label: `Закінчення ${i + 1}`, score: v.sc}))), split: true},
      options: [{id: 1, label: 'Закінчення 1'}, {id: 2, label: 'Закінчення 2'}], answer,
      explain: () => `Закінчення ${answer}: останній акорд — T, ${b.items.at(-1).c.uk[0]}. Інше зупиняється на D і чекає.`,
      art: (api, frame, {answered}) => {
        if (!answered) return picture({id: 'v5hgn', course: C, scene: SCENE, frame, neutral: 'Два закінчення однієї п’єси'});
        return harmonyView(b.sc, b.items, {id: 'v5hgm', scene: SCENE, title: 'Завершене закінчення', pull: {from: 3, to: 4, label: 'S → T'}});
      }
    };
  });
  const tonic = p.create;
  const body = bodyItems(tonic);
  const cards = {
    T: {label: 'T', sub: functionsOf(tonic).T.uk[0]},
    S: {label: 'S', sub: functionsOf(tonic).S.uk[0]},
    D: {label: 'D', sub: functionsOf(tonic).D.uk[0]}
  };
  const chosenItems = picks => [...body, ...fromFunctions(tonic, picks.map(x => x ?? 'T'), picks.map(fn => (fn === 'D' ? 1 : TOP[fn ?? 'T'])))];
  out.push({
    id: 'HG-M3', kind: 'harmonize',
    title: `Створи своє закінчення (${keyTitle(tonic)})`,
    lead: 'Чотири акорди вже звучать. Обери два останні — і послухай п’єсу. Тут немає правильної відповіді.',
    hint: 'Обери передостанній і останній акорди. Кожна картка звучить одразу.',
    cards,
    slots: [{label: 'Акорд 5', cards: ['T', 'S', 'D']}, {label: 'Акорд 6', cards: ['T', 'S', 'D']}],
    preview: (api, i, id) => {
      const v = voice(functionsOf(tonic)[id], id === 'D' ? 1 : TOP[id], 70);
      return makeScore([{at: 0, duration: 1.2, notes: [v.bass.midi, ...v.upper.map(x => x.midi)], velocity: VELOCITY.melody, role: 'upper', chord: 4 + i, q: 0, qd: 2, index: 0}], 1.4);
    },
    build: (api, picks) => progression(chosenItems(picks), {length: 1.05, gap: 0.16}),
    explain: (api, picks) => `Твоє закінчення: ${picks.join(' → ')}. ${ENDING_TEXT(picks[0], picks[1])}`,
    picture: (api, frame, {picks}) => {
      const items = chosenItems(picks), sc = progression(items, {length: 1.05, gap: 0.16});
      return harmonyView(sc, items, {id: 'v5hgc', scene: 'table', frame, fns: [...BODY, picks[0] ?? '?', picks[1] ?? '?'], hideNotes: picks.some(x => !x)});
    }
  });
  return out;
}

/* ---------------- plan ---------------- */

const KEYS = ['A', 'Bb', 'Eb', 'E', 'Ab', 'B'];  // guided uses G, F, D; independent keys are new

export function plan(seed) {
  const {pick, shuffle, bool} = picker(seed, 0x47a);
  const keys = shuffle(KEYS);
  const ends = shuffle(['T', 'T', 'T', 'D', 'D', 'D']);
  const items = ends.map((end, i) => {
    const fns = pick(SHAPES[end]);
    return {key: keys[i], fns, dTop: pick([1, 2, 0]), loud: end === 'D' ? bool() : false};
  });
  const g = shuffle(['T', 'D']);
  return {
    items,
    guided: [
      {key: 'G', fns: SHAPES.T[1], dTop: 1},
      {key: 'F', fns: pick(SHAPES[g[0]]), dTop: 1},
      {key: 'D', fns: pick(SHAPES[g[1]]), dTop: pick([2, 0]), loud: g[1] === 'D'}
    ],
    mission: [{key: 'C', firstClosed: bool()}, {key: pick(['G', 'F', 'D']), firstClosed: bool()}],
    create: pick(['C', 'G', 'F'])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'harmony', practiceLabel: 'завершені й відкриті фрази', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Органний пункт', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Зупинити прогресію на D і на T та почути різницю.',
    guided: 'Чути завершену й відкриту фразу, коли підписи зникають.',
    independent: 'Шість фраз у нових тональностях. Зараховується перша відповідь.',
    mission: 'Обрати закінчення, що завершує п’єсу, а потім створити своє.',
    outro: 'Почути, як домінанта в басі тримає напругу до самої тоніки.'
  },
  help: {
    default: 'Чи хочеться ще одного акорду? Якщо так — фраза зупинилася на D.',
    mission: 'Заспівай тоніку й порівняй: яке закінчення приходить саме на неї?'
  },
  adviceWeak: 'Порада: після кожної фрази заспівай тоніку. Якщо останній акорд її не містить, фраза відкрита.'
});
