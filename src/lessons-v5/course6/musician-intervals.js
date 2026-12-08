/**
 * 6.1 «Інтервальний слух» (musician-intervals) — V5 contract LESSONS/6_1.
 * Goal: intervals in melodic and harmonic context, in every register.
 * Explanation: the distance stays when the register changes.
 * S01: До–Мі, Фа–Сі, Соль–До, Ре–Сі♭ (в.3, тритон, ч.4, м.6).
 * Lab: the learner carries one interval to the low, middle and high register,
 * then hears it in turn and together; a neutral question on a tritone.
 * Guided: a bracket without a name → notes only → hearing only.
 * Independent: the full pool (м.2 … ч.8), all registers, both textures.
 * Typical error: the register changes the answer — so registers are balanced.
 * Mission: in two known songs mark the leaps, then name them. The same
 * notes До and Соль give a fifth upward in «Ah, vous dirai-je, maman» and a
 * fourth downward at the end of «Frère Jacques».
 * Close-up: a meeting with a course 2 theme — the opening of K. 265.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, makeScore} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {IV, ivScore, ivView, comparePairs, pairsView} from '../intervals.js';

const ID = 'musician-intervals';
const C = 6;
const SCENE = 'atlas';
const view = (a, b, o = {}) => ivView(a, b, {course: C, scene: SCENE, id: 'v5mi', ...o});

/* ---------------- stories ---------------- */

const S01 = [
  {a: 60, b: 64, label: 'в.3'},
  {a: 65, b: 71, label: 'тритон'},
  {a: 67, b: 72, label: 'ч.4'},
  {a: 62, b: 70, label: 'м.6'}
];

function intro() {
  const cmp = comparePairs(S01.map(p => ({label: p.label, a: p.a, b: p.b})));
  const reg = comparePairs([{label: 'низько', a: 48, b: 52}, {label: 'середина', a: 60, b: 64}, {label: 'високо', a: 72, b: 76}]);
  const pv = (sc, o) => pairsView(sc, {course: C, scene: SCENE, id: 'v5mis', keys: false, ...o});
  return story(ID, 'intro', [
    part('Чотири пари звуків. Послухай кожну — ці відстані тобі вже знайомі.', cmp.score, f => pv(cmp, {frame: f, labels: null}), {length: 9, tail: 1.2}),
    part('Велика терція, тритон, кварта, мала секста.', cmp.score, f => pv(cmp, {frame: f, labels: S01.map(p => p.label)}), {length: 9, tail: 1}),
    part('Та сама терція внизу, посередині й угорі: регістр інший, відстань та сама.', reg.score, f => pv(reg, {frame: f, labels: ['в.3', 'в.3', 'в.3']}), {length: 8, tail: 1.4})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('twinkle', {until: 8});
  const ev = score.events;
  const base = {id: 'v5omi', course: C, scene: 'stand', title: meta.title, subtitle: meta.composer};
  const brackets = [{a: 1, b: 2, label: 'ч.5'}, {a: 3, b: 4, label: 'в.2'}, {a: 5, b: 6, label: 'в.2'}];
  const pic = (f, o = {}) => picture({...base, frame: f ?? null, events: ev, staff: {events: ev, meter: meta.meter, bars: 4, progressive: o.progressive, brackets: o.brackets ?? []}, caption: o.caption});
  return story(ID, 'outro', [
    part('Знайома тема з курсу 2. Послухай її цілком.', score, f => pic(f, {progressive: true}), {length: 7, tail: 1.6}),
    part('Тепер ти чуєш її будову: стрибок на квінту, потім кроки секундами.', null, () => pic(null, {brackets, caption: 'До–Соль — ч.5; Соль–Ля і Ля–Соль — в.2'}), {length: 8}),
    part('Почуй ще раз: стрибок і кроки разом.', score, f => pic(f, {brackets}), {length: 7, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const REGISTERS = {
  low: {label: 'Низько', a: 48, b: 52, after: 'До3–Мі3: низько й густо, але це та сама велика терція.'},
  mid: {label: 'Посередині', a: 60, b: 64, after: 'До4–Мі4: середина клавіатури, велика терція.'},
  high: {label: 'Високо', a: 72, b: 76, after: 'До5–Мі5: світло й прозоро — і знову велика терція.'}
};
const TEXTURE = {
  melodic: {label: 'По черзі', harmonic: false, after: 'Ре3–Ля3 по черзі: два звуки, квінта між ними.'},
  harmonic: {label: 'Разом', harmonic: true, after: 'Ре3–Ля3 разом: та сама квінта, тепер вертикаль.'}
};

const LAB = [
  {
    id: 'MI-L1', kind: 'explore', need: 3,
    title: 'Перенеси терцію в інший регістр.',
    lead: 'До–Мі можна зіграти низько, посередині й високо. Послухай усі три.',
    prompt: 'Вибери регістр.',
    options: Object.entries(REGISTERS).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => ivScore(o.a, o.b)})),
    picture: (api, frame, {choice}) => {
      const o = REGISTERS[choice ?? 'mid'];
      return choice ? view(o.a, o.b, {frame, label: 'в.3'}) : picture({id: 'v5min', course: C, scene: SCENE, neutral: 'Терція чекає на регістр'});
    }
  },
  {
    id: 'MI-L2', kind: 'explore', need: 2,
    title: 'Квінта внизу: по черзі й разом.',
    lead: 'Низький регістр. Послухай ту саму квінту двома способами.',
    prompt: 'Порівняй два способи.',
    options: Object.entries(TEXTURE).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => ivScore(50, 57, {harmonic: o.harmonic})})),
    picture: (api, frame, {choice}) => (choice ? view(50, 57, {frame, harmonic: TEXTURE[choice].harmonic, label: 'ч.5'}) : picture({id: 'v5min', course: C, scene: SCENE, neutral: 'Квінта Ре–Ля'}))
  },
  {
    id: 'MI-L3', kind: 'choice', neutral: true,
    title: 'Високо: яка це відстань?',
    lead: 'Два звуки у високому регістрі. Не зважай на висоту — слухай відстань.',
    listen: {label: 'Послухати', build: () => ivScore(77, 83)},
    options: [5, 6, 7].map(s => ({id: s, label: IV[s].name})), answer: 6,
    explain: () => 'Фа5–Сі5: тритон, напружений і «нестійкий», у будь-якому регістрі.',
    art: (api, frame, {answered}) => (answered ? view(77, 83, {frame, label: 'тритон'}) : picture({id: 'v5min', course: C, scene: SCENE, frame, neutral: 'Два високі звуки'}))
  }
];

/* ---------------- practice ---------------- */

const POOL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const LOWS = {low: [43, 45, 47, 48, 50], mid: [57, 59, 60, 62, 64], high: [69, 71, 72, 74]};
const REG_UK = {low: 'низько', mid: 'посередині', high: 'високо'};

/** Four options around the answer: neighbours by size, sorted by size. */
function optionsFor(s, pick) {
  const near = POOL.filter(x => x !== s && Math.abs(x - s) <= 3);
  const set = new Set([s]);
  while (set.size < 4) set.add(near.length ? near.splice(Math.floor(pick() * near.length), 1)[0] : POOL.find(x => !set.has(x)));
  return [...set].sort((a, b) => a - b).map(x => ({id: x, label: IV[x].name}));
}

const GUIDE = [
  {lead: 'Дужка показує відстань між нотами. Назви її.', support: 'bracket'},
  {lead: 'Видно лише ноти. Слухай відстань.', support: 'notes'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', support: null}
];

function item(id, it, {graded, mode: m}) {
  const [a, b] = it.down ? [it.low + it.s, it.low] : [it.low, it.low + it.s];
  return {
    id, kind: 'choice', graded,
    title: `${it.harmonic ? 'Разом' : 'По черзі'}, ${REG_UK[it.register]}: який інтервал?`,
    lead: graded ? 'Новий інтервал. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b, {harmonic: it.harmonic})},
    options: it.options, answer: it.s,
    explain: () => `${IV[it.s].name[0].toUpperCase() + IV[it.s].name.slice(1)} (${IV[it.s].short}) — ${REG_UK[it.register]}, ${it.harmonic ? 'разом' : 'по черзі'}. Регістр не змінює відстані.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(a, b, {frame, harmonic: it.harmonic, label: IV[it.s].short});
      if (!graded && m.support === 'bracket') return view(a, b, {frame, harmonic: it.harmonic, label: '?', keys: false});
      if (!graded && m.support === 'notes') return view(a, b, {frame, harmonic: it.harmonic, label: null, keys: false});
      return picture({id: 'v5min', course: C, scene: SCENE, frame, neutral: it.harmonic ? 'Два звуки разом' : 'Два звуки по черзі'});
    }
  };
}

const guided = p => p.guided.map((it, i) => item('MI-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('MI-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: leaps in real songs ---------------- */

function songPart(key, from, until) {
  const {score, meta} = fromRepertoire(key, {until});
  const ev = score.events.filter(e => e.q >= from);
  const t0 = ev[0].at;
  const events = ev.map((e, i) => ({...e, at: e.at - t0, q: e.q - from, index: i}));
  return {score: makeScore(events, events.at(-1).at + events.at(-1).duration + 0.4), meta};
}

const SONGS = {
  twinkle: {key: 'twinkle', from: 0, until: 8, bars: 4, answer: ['2'], leap: [1, 2], s: 7,
    explain: 'Стрибок один: До → Соль між звуками 2 і 3. Решта — повтори й кроки.'},
  frere: {key: 'frereJacques', from: 24, until: 32, bars: 2, answer: ['1', '2', '4', '5'], leap: [0, 1], s: 5,
    explain: 'Стрибки — До ↓ Соль і Соль ↑ До, двічі. Між тактами До повторюється.'}
};

function markView(sp, {frame, marked = [], result = null, answer = [], reveal = null}) {
  const ev = sp.score.events;
  const brackets = [];
  ev.slice(1).forEach((e, i) => {
    const id = String(i + 1);
    const on = marked.includes(id) || (result && answer.includes(id));
    if (!on) return;
    const label = result ? (answer.includes(id) ? (reveal?.(i) ?? 'стрибок') : '×') : '?';
    brackets.push({a: i, b: i + 1, label});
  });
  return picture({id: 'v5mim', course: C, scene: 'table', frame, events: ev, title: sp.meta.title, subtitle: sp.meta.composer,
    staff: {events: ev, meter: sp.meta.meter, bars: sp.bars, brackets}, caption: result ? '' : 'Познач місця стрибків'});
}

function mission() {
  const steps = [];
  for (const [k, song] of Object.entries(SONGS)) {
    const sp = {...songPart(song.key, song.from, song.until), bars: song.bars};
    const ev = sp.score.events;
    const n = ev.length;
    const short = i => IV[Math.abs(ev[i + 1].notes[0] - ev[i].notes[0])].short;
    steps.push({
      id: `MI-M${steps.length + 1}`, kind: 'mark', graded: true,
      title: `${sp.meta.title}: де мелодія стрибає?`,
      lead: 'Послухай фрагмент. Познач місця між звуками, де мелодія стрибає, а не йде кроком.',
      hint: 'Стрибок — коли між звуками є пропущені клавіші.',
      listen: {label: 'Послухати фрагмент', build: () => sp.score},
      segments: Array.from({length: n - 1}, (_, i) => ({id: String(i + 1), label: `Звуки ${i + 1}–${i + 2}`})),
      answer: song.answer, yes: 'стрибок', no: 'крок або повтор',
      explain: () => song.explain,
      picture: (api, frame, {marked, result, playing}) => markView(sp, {frame: playing === 'fragment' ? frame : null, marked, result, answer: song.answer, reveal: result ? short : null})
    });
    const [i, j] = song.leap;
    const pairScore = ivScore(ev[i].notes[0], ev[j].notes[0]);
    steps.push({
      id: `MI-M${steps.length + 1}`, kind: 'choice', graded: true,
      title: k === 'twinkle' ? 'Назви цей стрибок.' : 'Ті самі До і Соль. Який інтервал тепер?',
      lead: k === 'twinkle' ? 'Стрибок із пісні — окремо. Як він називається?' : 'Соль тепер нижче за До. Послухай стрибок окремо.',
      listen: {label: 'Послухати стрибок', build: () => pairScore},
      options: [5, 7, 8].map(s => ({id: s, label: IV[s].name})), answer: song.s,
      explain: () => (k === 'twinkle' ? 'До → Соль угору: чиста квінта.' : 'До → Соль униз: чиста кварта. Ті самі назви нот, але інший напрям і регістр — інша відстань.'),
      art: (api, frame, {answered}) => view(ev[i].notes[0], ev[j].notes[0], {frame, label: answered ? IV[song.s].short : '?', keys: answered})
    });
  }
  return steps;
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {pick, shuffle, r} = picker(seed, 0x61a);
  const regs = shuffle(['low', 'mid', 'high', 'low', 'mid', 'high']);
  const harm = balanced(seed, 6, 0x61b);
  const sizes = shuffle(POOL).slice(0, 6);
  const make = (s, register, harmonic) => {
    const lows = LOWS[register].filter(l => l + s <= 88);
    return {s, register, harmonic, low: pick(lows), down: !harmonic && r() < 0.5, options: optionsFor(s, r)};
  };
  return {
    guided: [make(pick([3, 4]), 'mid', false), make(pick([7, 9]), 'low', true), make(pick([2, 10]), 'high', false)],
    items: sizes.map((s, i) => make(s, regs[i], harm[i]))
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'інтервали в усіх регістрах', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ah, vous dirai-je, maman', by: 'тема K. 265'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перенести інтервал у різні регістри й почути, що відстань та сама.',
    guided: 'Називати інтервал, коли дужка й ноти зникають.',
    independent: 'Шість інтервалів з усього набору: різні регістри, по черзі й разом.',
    mission: 'Знайти стрибки у двох піснях і назвати їх.',
    outro: 'Почути тему курсу 2 як будову з інтервалів.'
  },
  help: {
    default: 'Яку знайому тему нагадує цей інтервал? Заспівай її початок подумки.',
    mission: 'Яку знайому тему нагадує цей стрибок? Порівняй його з початками відомих пісень.'
  },
  adviceWeak: 'Порада: прив’яжи кожен інтервал до знайомого початку пісні й перевіряй у різних регістрах.'
});
