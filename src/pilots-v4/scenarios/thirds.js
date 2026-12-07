/**
 * 2.4 «Терції» (thirds) — V4 scenario, contract lessons/03_THIRDS.
 *
 * Goal: hear minor and major thirds regardless of direction and height.
 * Not «sad/happy», not counting semitones: the width is heard from a common
 * note; semitones appear only as an auxiliary caption after the answer.
 */
import {THIRDS, interval, thirdsMission, shift, rng, shuffle} from '../music.js';
import {thirdPicture, pairsPicture, phrasePicture, THIRD_NAME} from '../art/thirds.js';
import {sequence, listeningStrip} from '../../pilots-v1/flow.js';
import {listened} from '../kinds/choice.js';
import {thirdsIntro} from '../stories/thirds.js';
import {makeStory} from '../../pilots-v1/material.js';
import {storyVisual} from '../../pilots-v1/scenes.js';
import {spellThird} from '../../pilots-v1/art/common.js';
import {ukName} from '../../lesson-art/notation.js';

const ID = 'thirds';
const LEAD = 0.6; // the changing note moves first, the sound follows (T08: «звук після завершення руху»)
const pairName = notes => spellThird(notes[0], notes[1]).map(p => ukName(p, {octave: false})).join('–');
const sizeOf = notes => Math.abs(notes[1] - notes[0]);

/* ---------------- laboratory: one object, five actions ---------------- */

const LAB_VIEWS = [
  {title: 'Послухай До–Мі.', label: '▶ Послухати', notes: [60, 64], after: 'До–Мі — велика терція.'},
  {title: 'До–Мі♭: відстань стала меншою.', label: 'Опустити Мі', notes: [60, 63], from: [60, 64], after: 'Верхній звук опустився на півтон. Тепер це мала терція.'},
  {title: 'Повернулася велика терція.', label: 'Повернути Мі', notes: [60, 64], from: [60, 63], after: 'До–Мі знову ширша: велика терція.'},
  {title: 'Фа–Ля — теж велика терція.', label: 'Перенести на Фа', notes: [65, 69], from: [60, 64], after: 'Висота інша, а відстань та сама.'},
  {title: 'Дві ноти одночасно.', label: 'Зіграємо разом', notes: [65, 69], harmonic: true, after: 'Разом звучить та сама велика терція: дужка тепер вертикальна.'}
];

const labScore = v => (v.from ? shift(interval(v.notes[0], v.notes[1], v.harmonic), LEAD) : interval(v.notes[0], v.notes[1], v.harmonic));

const LAB = [{
  id: 'T07', kind: 'listen',
  title: api => LAB_VIEWS[api.local.view ?? 0].title,
  lead: 'Одна пара звуків. Кожна дія змінює одне — і ти чуєш результат.',
  againLabel: 'Послухати ще раз',
  actions: LAB_VIEWS.map(v => ({label: v.label, build: () => labScore(v), after: v.after})),
  art(api, frame, stage) {
    const i = Math.max(0, api.local.view ?? 0);
    const v = LAB_VIEWS[i];
    const playing = frame && frame.time !== undefined;
    // Before the first sound nothing is drawn yet; after an action its result stays visible.
    if (stage < 0 && !playing) return thirdPicture({notes: v.notes, frame: {time: -1, events: labScore(v).events, active: []}});
    return thirdPicture({notes: v.notes, harmonic: v.harmonic, frame: playing ? frame : null, from: v.from, lead: v.from ? LEAD : 0});
  }
}];

/* ---------------- guided ---------------- */

function guided(p) {
  const wide = p.widerFirst ? [[60, 64], [60, 63]] : [[60, 63], [60, 64]];
  const widerAnswer = p.widerFirst ? 'first' : 'second';
  const sample = [62, 65], task = p.sameAsSample ? [67, 70] : [67, 71];
  return [
    {
      id: 'T12', kind: 'choice', title: 'Яка терція ширша?',
      lead: 'Дві пари від спільного До. Після прослуховування над ними з’являться дужки.',
      listen: {label: 'Послухати обидві пари', build: () => sequence([{label: 'Перша пара', score: interval(...wide[0])}, {label: 'Друга пара', score: interval(...wide[1])}]), split: true},
      options: [{id: 'first', label: 'Перша'}, {id: 'second', label: 'Друга'}], answer: widerAnswer,
      explain: () => 'Від спільного До Мі далі, ніж Мі♭: До–Мі — велика терція, До–Мі♭ — мала.',
      art: (api, frame, {answered}) => pairsPicture(wide.map(notes => ({notes})), {frame: frame && frame.time !== undefined ? frame : null, heardAll: listened(api.step, api), reveal: answered})
    },
    {
      id: 'T13', kind: 'choice', title: 'Послухай зразок і знайди таку саму відстань.',
      lead: 'Послухай зразок, потім завдання.',
      listen: {label: 'Послухати зразок і завдання', build: () => sequence([{label: 'Зразок', score: interval(...sample)}, {label: 'Завдання', score: interval(...task)}]), split: true},
      options: [{id: 'same', label: 'Така сама'}, {id: 'other', label: 'Інша'}], answer: p.sameAsSample ? 'same' : 'other',
      explain: () => `Зразок ${pairName(sample)} — мала терція. Завдання ${pairName(task)} — ${THIRD_NAME[sizeOf(task)]}.`,
      art: (api, frame, {answered}) => answered
        ? pairsPicture([{notes: sample}, {notes: task}], {reveal: true, labels: ['Зразок', 'Завдання']})
        : listeningStrip({active: Boolean(frame && frame.time >= 0), label: frame?.label || 'Зразок і завдання'})
    },
    {
      id: 'T14', kind: 'choice', title: 'Мала чи велика?',
      listen: {label: 'Послухати інтервал', build: () => interval(65, 68)},
      options: [{id: 3, label: 'Мала терція'}, {id: 4, label: 'Велика терція'}], answer: 3,
      before: [{label: 'Порівняти зі зразками', build: () => sequence([{label: 'Мала: До–Мі♭', score: interval(60, 63)}, {label: 'Велика: До–Мі', score: interval(60, 64)}]), split: true}],
      explain: () => 'Фа–Ля♭ — мала терція: верхній звук ближче.',
      art: (api, frame, {answered}) => answered
        ? thirdPicture({notes: [65, 68]})
        : listeningStrip({active: Boolean(frame && frame.time >= 0), label: frame?.label || 'Інтервал'})
    }
  ];
}

/* ---------------- independent: six balanced examples ---------------- */

/** Exactly 6: minor/major × ascending/descending/harmonic, roots 55–69 shared by both sizes. */
export function thirdsItems(seed) {
  const r = rng(seed);
  const roots = shuffle(THIRDS.roots.filter(n => n >= 55 && n <= 69), r).slice(0, 6);
  const kinds = shuffle([3, 4].flatMap(size => ['up', 'down', 'together'].map(mode => ({size, mode}))), r);
  const items = kinds.map((k, i) => ({...k, root: roots[i]}));
  // The larger third must not always sit higher: make the root ranges overlap.
  const major = items.filter(i => i.size === 4), minor = items.filter(i => i.size === 3);
  if (Math.min(...major.map(i => i.root)) > Math.max(...minor.map(i => i.root))) {
    const a = major.reduce((x, y) => (x.root < y.root ? x : y)), b = minor.reduce((x, y) => (x.root > y.root ? x : y));
    [a.root, b.root] = [b.root, a.root];
  }
  return items.map(i => ({...i, notes: i.mode === 'down' ? [i.root + i.size, i.root] : [i.root, i.root + i.size]}));
}

function independent(p) {
  return p.items.map((item, n) => ({
    id: 'T' + (15 + n), kind: 'choice', title: 'Яку терцію чуєш?',
    listen: {label: 'Послухати інтервал', build: () => interval(item.notes[0], item.notes[1], item.mode === 'together')},
    options: [{id: 3, label: 'Мала терція'}, {id: 4, label: 'Велика терція'}], answer: item.size,
    after: [{label: 'Порівняти малу й велику від тієї самої ноти', build: () => sequence([
      {label: 'Мала терція', score: interval(Math.min(...item.notes), Math.min(...item.notes) + 3, item.mode === 'together')},
      {label: 'Велика терція', score: interval(Math.min(...item.notes), Math.min(...item.notes) + 4, item.mode === 'together')}
    ]), split: true}],
    explain(api, r) {
      const right = `Це ${THIRD_NAME[item.size]}: ${item.size} півтони.`;
      if (Number(r.answer) === item.size) return right;
      return `Твоя відповідь: ${THIRD_NAME[Number(r.answer)]}. Тут ${THIRD_NAME[item.size]}. Послухай від спільної ноти.`;
    },
    art: (api, frame, {answered}) => answered
      ? thirdPicture({notes: item.notes, harmonic: item.mode === 'together', frame: frame && frame.time !== undefined && frame.name === 'listen' ? frame : null})
      : listeningStrip({active: Boolean(frame && frame.time >= 0), label: 'Інтервал'})
  }));
}

/* ---------------- mission: find the third in a melody ---------------- */

function missionStep(id, name, title, lead) {
  const m = thirdsMission(name);
  return {
    id, kind: 'choice', graded: true, title, lead,
    listen: {label: 'Послухати мелодію', againLabel: 'Послухати мелодію ще раз', build: () => m.score},
    options: [1, 2, 3, 4].map(i => ({id: i, label: 'Перехід ' + i})), answer: m.target, layout: 'positions',
    after: [{label: 'Послухати цю пару', build: () => interval(m.notes[m.target - 1], m.notes[m.target])}],
    explain(api, r) {
      const pair = [m.notes[m.target - 1], m.notes[m.target]];
      const right = `Перехід ${m.target}: ${pairName(pair)} — ${THIRD_NAME[m.size]}.`;
      return Number(r.answer) === m.target ? right : `Терція — у переході ${m.target}: ${pairName(pair)}. Інші переходи — секунди.`;
    },
    art: (api, frame, {answered, record}) => phrasePicture(m.notes, {frame: frame && frame.time !== undefined ? frame : null, answered, target: m.target, chosen: answered ? Number(record.answer) : null})
  };
}

/* ---------------- material of an attempt ---------------- */

function plan(seed) {
  const r = rng(seed ^ 0x5bd1e995);
  return {
    widerFirst: r() < 0.5,
    sameAsSample: r() < 0.5,
    items: thirdsItems(seed),
    // Mission phrases: one minor and one major target; the position is not always the same.
    minorPhrase: ['T-M1', 'T-M4', 'T-M5'][Math.floor(r() * 3)],
    majorPhrase: ['T-M2', 'T-M3'][Math.floor(r() * 2)]
  };
}

export const thirds = {
  id: ID,
  kind: 'interval',
  skill: 'thirds',
  practiceLabel: 'малі й великі терції',
  missionGraded: true,
  plan,
  steps(phase, p) {
    if (phase === 'lab') return LAB;
    if (phase === 'guided') return guided(p);
    if (phase === 'independent') return independent(p);
    if (phase === 'mission') return [
      missionStep('T21', p.minorPhrase, 'У мелодії є терція. Знайди її.', 'Послухай усю мелодію. Який перехід — мала терція?'),
      missionStep('T22', p.majorPhrase, 'Тепер знайди велику терцію.', 'Який перехід — велика терція?')
    ];
    return [];
  },
  goals: {
    lab: 'Почути, як змінюється відстань між двома звуками.',
    guided: 'Порівнювати терції від спільного звуку.',
    independent: 'Шість інтервалів. Зараховується перша відповідь.',
    mission: 'Знайти терцію всередині мелодії.',
    outro: 'Почути терції в «До Елізи».'
  },
  help: {
    lab: 'Кожна дія змінює лише одне. Слухай, наскільки далеко верхній звук від нижнього.',
    guided: 'Порівнюй від спільного звуку: у великій терції другий звук далі, у малій — ближче.',
    independent: 'Пригадай До–Мі (велика) і До–Мі♭ (мала). Яка з них ближча до почутого?',
    mission: 'Більшість переходів у мелодії — сусідні звуки. Шукай перехід із помітним кроком.',
    default: 'Терція — відстань через один звук. Мала — вужча, велика — ширша.'
  },
  story(kind) {
    if (kind === 'intro') return {definition: thirdsIntro.definition, scene: thirdsIntro.scene};
    return {definition: makeStory(ID, kind), scene: storyVisual(ID, kind)};
  },
  subResults(r) {
    const sizes = r.independent.map((x, i) => ({x, item: r.plan?.items?.[i]}));
    const mode = m => sizes.filter(s => s.item?.mode === m);
    const ok = list => list.filter(s => s.x?.first?.correct).length + ' із ' + list.length;
    if (!r.plan) return [];
    return [
      {label: 'Мелодичні', value: ok([...mode('up'), ...mode('down')])},
      {label: 'Одночасні', value: ok(mode('together'))}
    ];
  },
  resultExtra: s => ({plan: s.plan}),
  advice(r) {
    const items = r.plan?.items ?? [];
    const wrong = r.independent.map((x, i) => (x?.first?.correct ? null : items[i])).filter(Boolean);
    if (!wrong.length && r.missionCorrect === r.missionTotal) return 'Терції звучать впевнено. Спробуй почути їх у знайомих мелодіях.';
    if (wrong.filter(i => i.mode === 'together').length >= Math.max(1, wrong.length / 2)) return 'Порада: потренуй одночасні терції — прислухайся, наскільки щільно звучать два звуки разом.';
    if (wrong.length) return 'Порада: порівнюй від спільного звуку — від нього велика терція ширша за малу на один півтон.';
    return 'Порада: у мелодії шукай перехід, де звук «перестрибує» через сусіда — це і є терція.';
  }
};
