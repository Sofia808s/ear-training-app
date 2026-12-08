/**
 * 2.8 «Послідовно чи разом?» (interval-texture) — V5 contract LESSONS/2_8.
 * Goal: tell successive (melodic) from simultaneous (harmonic) sound. The
 * same two notes can be played one after another or together: on the staff
 * that is a row or a vertical.
 * Composition: two layers on one staff — the row and the vertical side by side.
 *
 * Typical error: a fast arpeggio is heard as «together». The help asks how
 * many beginnings of sound are heard; practice contains quick spreads.
 * Mission: in Bach's Invention No. 1 (BWV 772, bars 1–2, verified text) the
 * learner marks the moments where two voices begin together.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {ivScore, ivView, IV, pairName, spellPair, keyWindow} from '../intervals.js';

const ID = 'interval-texture';
const C = 2;
const SCENE = 'table';
const BPM = 56;
const moments = n => `${n} ${n === 1 ? 'момент' : n < 5 ? 'моменти' : 'моментів'}`;
const OPTIONS = [{id: 'melodic', label: 'По черзі'}, {id: 'harmonic', label: 'Разом'}];
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5tx', ...o});

/** Two notes with a short spread (a quick arpeggio): two beginnings, then both sound on. */
function spread(a, b, gap) {
  const names = spellPair(a, b);
  return makeScore([
    {at: 0, duration: 1.2 + gap, notes: [a], names: [names[0]], velocity: VELOCITY.melody, q: 0, qd: 1, index: 0},
    {at: gap, duration: 1.2, notes: [b], names: [names[1]], velocity: VELOCITY.melody, q: 1, qd: 1, index: 1}
  ], 1.5 + gap);
}
const soundOf = it => (it.spread ? spread(it.a, it.b, it.spread) : ivScore(it.a, it.b, {harmonic: it.harmonic}));
const kindOf = it => (it.harmonic && !it.spread ? 'harmonic' : 'melodic');

/** The row and the vertical of one pair, side by side on one sheet. */
function bothWays(a, b, frame = null, {active = null} = {}) {
  const [na, nb] = spellPair(a, b);
  const row = makeScore([
    {at: 0, duration: 0.6, notes: [a], names: [na], velocity: VELOCITY.melody, q: 0, qd: 1, index: 0},
    {at: 0.8, duration: 0.6, notes: [b], names: [nb], velocity: VELOCITY.melody, q: 1, qd: 1, index: 1}
  ]);
  const col = makeScore([{at: 0, duration: 1.4, notes: [a, b], names: [na, nb], velocity: VELOCITY.melody, q: 0, qd: 2, index: 0}]);
  return picture({
    id: 'v5txb', course: C, scene: SCENE, frame, events: active === 'harmonic' ? col.events : row.events,
    minis: {items: [
      {label: 'По черзі: рядок', events: row.events, line: false, meter: [2, 4], state: active === 'melodic' ? 'right' : null},
      {label: 'Разом: вертикаль', events: col.events, line: false, meter: [2, 4], state: active === 'harmonic' ? 'right' : null}
    ]},
    caption: `${pairName(a, b)}: ті самі ноти, різний спосіб`
  });
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До, потім Мі: звуки ідуть *по черзі*. На стані — рядок.', ivScore(60, 64), f => view(60, 64, {frame: f, names: true}), {length: 6}),
    part('До і Мі *разом*: на стані ноти стоять одна над одною.', ivScore(60, 64, {harmonic: true}), f => view(60, 64, {frame: f, harmonic: true, names: true}), {length: 6}),
    part('Ті самі дві ноти — рядком або вертикаллю.', null, () => bothWays(60, 64), {length: 6}),
    part('Слухай, скільки початків звука: один чи два?', spread(60, 67, 0.18), f => view(60, 67, {frame: f, score: spread(60, 67, 0.18)}), {length: 5})
  ]);
}

/* The outro: Bach, Invention No. 1, bars 1–2 — two voices on two staves. */
function invention() {
  const {score, meta} = fromRepertoire('inventionOne', {staves: ['treble', 'bass'], bpm: BPM});
  return {score, meta};
}

function voicesView(frame, {marks = false} = {}) {
  const {score} = invention();
  const upper = score.events.filter(e => e.staff === 'treble');
  const lower = score.events.filter(e => e.staff === 'bass');
  // Moments where both voices begin together (shown after the feature appears).
  const together = new Set(lower.filter(l => upper.some(u => Math.abs(u.q - l.q) < 1e-6)).map(l => l.q));
  const mark = list => Object.fromEntries(list.map((e, i) => [i, marks && together.has(e.q) ? 'focus' : null]).filter(([, m]) => m));
  return picture({
    id: 'v5txo', course: C, scene: 'stand', frame, events: score.events, title: 'Інвенція №1', subtitle: 'Й. С. Бах, BWV 772',
    followFrame: true,
    minis: {items: [
      {label: 'Верхній голос', events: upper, line: false, meter: [4, 4], bars: 2, marks: mark(upper)},
      {label: 'Нижній голос', events: lower, line: false, meter: [4, 4], bars: 2, clef: 'bass', marks: mark(lower)}
    ]},
    caption: marks ? 'Позначено ноти, що починаються разом в обох голосах.' : ''
  });
}

function outro() {
  const {score} = invention();
  return story(ID, 'outro', [
    part('Послухай початок інвенції Баха: два голоси.', score, f => voicesView(f), {length: 8, tail: 1.6}),
    part('Спершу верхній голос сам. Потім вступає нижній — і звуки йдуть разом.', null, () => voicesView(null, {marks: true}), {length: 7}),
    part('Почуй ще раз: рядок кожного голосу й вертикалі між ними.', score, f => voicesView(f, {marks: true}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const SWITCH = {
  ceRow: {label: 'До–Мі по черзі', a: 60, b: 64, harmonic: false, after: 'По черзі: два початки звука, на стані — рядок.'},
  ceCol: {label: 'До–Мі разом', a: 60, b: 64, harmonic: true, after: 'Разом: один початок, ноти одна над одною.'},
  cgRow: {label: 'До–Соль по черзі', a: 60, b: 67, harmonic: false, after: 'Ширша пара, той самий принцип: рядок.'},
  cgCol: {label: 'До–Соль разом', a: 60, b: 67, harmonic: true, after: 'До і Соль разом: вертикаль.'}
};

const LAB = [
  {
    id: 'TX-L1', kind: 'explore', need: 4,
    title: 'Перемкни спосіб виконання.',
    lead: 'Та сама пара — по черзі або разом. Дивись на стан.',
    prompt: 'Почни з До–Мі по черзі.',
    options: Object.entries(SWITCH).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b, {harmonic: o.harmonic}), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = SWITCH[choice ?? 'ceRow'];
      return choice ? bothWays(o.a, o.b, frame, {active: o.harmonic ? 'harmonic' : 'melodic'}) : bothWays(o.a, o.b, frame);
    }
  },
  labItem('TX-L2', {a: 62, b: 65, harmonic: true}, 'Тепер без картинки. Як звучать Ре і Фа?', 'Один початок: Ре і Фа разом.'),
  labItem('TX-L3', {a: 60, b: 67, harmonic: true, spread: 0.16}, 'Дуже швидко. Скільки початків звука?', 'Два початки, хоч і дуже близько: Соль вступає пізніше. Це швидке розкладене звучання — по черзі.')
];

function labItem(id, it, lead, text) {
  return {
    id, kind: 'choice', neutral: true, title: 'По черзі чи разом?', lead,
    listen: {label: 'Послухати', build: () => soundOf(it)},
    options: OPTIONS, answer: kindOf(it),
    explain: () => text,
    art: (api, frame, {answered}) => (answered ? view(it.a, it.b, {score: soundOf(it), names: true}) : picture({id: 'v5txn', course: C, scene: SCENE, frame, neutral: 'Дві ноти'}))
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Ноти з’являються разом зі звуком.', show: 'staff'},
  {lead: 'Світяться лише клавіші.', show: 'keys'},
  {lead: 'Лише слухом.', show: null}
];

function pairItem(id, it, {graded, mode}) {
  const sc = soundOf(it), d = Math.abs(it.a - it.b), answer = kindOf(it);
  return {
    id, kind: 'choice', graded, title: 'По черзі чи разом?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer,
    explain: () => `${pairName(it.a, it.b)} (${IV[d].name}): ${answer === 'harmonic' ? 'один початок — разом' : it.spread ? 'два близькі початки — по черзі' : 'два початки — по черзі'}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(it.a, it.b, {score: sc, names: true});
      if (mode.show === 'staff') return picture({id: 'v5txg', course: C, scene: SCENE, frame, events: sc.events, staff: {events: sc.events, meter: [2, 4], bars: 1, showMeter: false, progressive: true}});
      if (mode.show === 'keys') return picture({id: 'v5txk', course: C, scene: SCENE, frame, events: sc.events, keys: {...keyWindow([it.a, it.b]), labelled: []}});
      return picture({id: 'v5txn', course: C, scene: SCENE, frame, neutral: 'Дві ноти'});
    }
  };
}

const guided = p => p.guided.map((it, i) => pairItem('TX-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('TX-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: where do the two voices begin together? ---------------- */

/** One bar of the invention as a score of its own (both voices), and the eighth-note cells where both begin. */
function bar(n) {
  const {score} = invention();
  const from = n * 4, T = 60 / BPM;
  const events = score.events.filter(e => e.q >= from && e.q < from + 4).map(e => ({...e, at: e.at - from * T}));
  const upper = events.filter(e => e.staff === 'treble'), lower = events.filter(e => e.staff === 'bass');
  const target = Array.from({length: 8}, (_, i) => {
    const q = from + i / 2;
    return upper.some(e => Math.abs(e.q - q) < 1e-6) && lower.some(e => Math.abs(e.q - q) < 1e-6) ? 1 : 0;
  });
  return {score: makeScore(events, 4 * T + 0.4), target, upper, lower};
}

function mission() {
  return [0, 1].map(n => {
    const b = bar(n);
    const count = b.target.filter(Boolean).length;
    return {
      id: 'TX-M' + (n + 1), kind: 'pattern', mode: 'dictation', graded: true, mine: false,
      title: n ? 'Такт 2: де голоси вступають разом?' : 'Інвенція Баха, такт 1: де два звуки разом?',
      lead: 'Клітинка — пів долі. Увімкни ті, де верхній і нижній голоси починають звук одночасно.',
      cells: 8, per: 2, bpm: BPM, group: 4, target: b.target, targetLabel: `Послухати такт ${n + 1}`,
      source: () => b.score,
      hint: 'Слухай два голоси: де разом із верхнім звуком вступає й нижній?',
      explain: (api, r) => (r.correct ? `Так: ${moments(count)}, де обидва голоси починають разом.` : `Разом починаються ${moments(count)} — послухай ще раз і порівняй із нотами.`),
      picture: (api, frame, {result}) => (result ? picture({
        id: 'v5txm', course: C, scene: 'stand', frame, events: b.score.events, followFrame: true,
        minis: {items: [
          {label: 'Верхній голос', events: b.upper.map(e => ({...e, q: e.q - n * 4})), line: false, meter: [4, 4]},
          {label: 'Нижній голос', events: b.lower.map(e => ({...e, q: e.q - n * 4})), line: false, meter: [4, 4], clef: 'bass'}
        ]}
      }) : picture({id: 'v5txm', course: C, scene: 'stand', frame, neutral: `Й. С. Бах, Інвенція №1 · такт ${n + 1}`}))
    };
  });
}

/* ---------------- plan ---------------- */

function pairOf(r, harmonic, spreadIt) {
  const d = [3, 4, 5, 7, 8, 9, 12][Math.floor(r() * 7)];
  const a = 55 + Math.floor(r() * 14);
  return {a, b: a + d, harmonic, spread: spreadIt ? 0.16 + r() * 0.06 : 0};
}

export function plan(seed) {
  const {r} = picker(seed, 0x28a);
  const harm = balanced(seed, 6, 0x28b);
  // One of the «по черзі» items is a quick spread (the typical trap).
  let spreads = 1;
  const items = harm.map(h => pairOf(r, h, !h && spreads-- > 0));
  return {
    items,
    guided: [{a: 62, b: 67, harmonic: false}, {a: 64, b: 72, harmonic: true}, {a: 59, b: 67, harmonic: false, spread: 0.2}]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'по черзі чи разом', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Інвенція №1, BWV 772', by: 'Й. С. Бах'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перемикати спосіб виконання тієї самої пари й бачити рядок або вертикаль.',
    guided: 'Розрізняти по черзі й разом, коли нотація зникає.',
    independent: 'Шість пар із різними інтервалами. Зараховується перша відповідь.',
    mission: 'Позначити в інвенції Баха моменти, де два голоси вступають разом.',
    outro: 'Почути два голоси інвенції.'
  },
  help: {
    default: 'Скільки початків звука ти чуєш — один чи два?',
    mission: 'Слухай нижній голос: коли він вступає, чи починає разом із ним і верхній?'
  },
  adviceWeak: 'Порада: рахуй початки звука, а не довжину. Навіть дуже близькі два початки — це «по черзі».'
});

