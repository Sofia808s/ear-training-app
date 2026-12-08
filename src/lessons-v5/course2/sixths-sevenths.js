/**
 * 2.6 «Сексти та септими» (sixths-sevenths) — V5 contract LESSONS/2_6.
 * Goal: tell m6 / M6 / m7 / M7. A seventh is «almost an octave» that pulls
 * further; a sixth is wide but soft.
 * Composition: a high arch of notation — a wide bracket over a tall staff.
 *
 * Laboratory: from the octave the top note goes down a semitone at a time:
 * ч.8 → в.7 → м.7 → в.6 → м.6. Practice first separates sixth from seventh,
 * then the size inside each family; independent uses the full pool.
 * Typical error: a major seventh heard as an octave.
 */
import {defineLesson} from '../define.js';
import {line, picker} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {ivScore, ivView, IV, pairName, keyWindow} from '../intervals.js';

const ID = 'sixths-sevenths';
const C = 2;
const SCENE = 'window';
const FAMILY = [{id: 'sixth', label: 'Секста'}, {id: 'seventh', label: 'Септима'}];
const FULL = [8, 9, 10, 11].map(d => ({id: d, label: IV[d].name[0].toUpperCase() + IV[d].name.slice(1)}));
const familyOf = d => (d <= 9 ? 'sixth' : 'seventh');
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5ss', ...o});

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До і Ля: широко, але м’яко. Це *секста*.', ivScore(60, 69), f => view(60, 69, {frame: f, names: true}), {length: 6}),
    part('До і Сі: майже октава, і звук тягнеться далі. Це *септима*.', ivScore(60, 71), f => view(60, 71, {frame: f, names: true}), {length: 7}),
    part('Кожна буває малою й великою: До–Ля♭ і До–Ля.', ivScore(60, 68), f => view(60, 68, {frame: f, names: true, label: 'м.6'}), {length: 6}),
    part('До–Сі♭ — мала септима, До–Сі — велика.', ivScore(60, 70), f => view(60, 70, {frame: f, names: true, label: 'м.7'}), {length: 6}),
    part('Слухай: чи бракує до октави зовсім трохи?', null, () => view(60, 71, {label: 'в.7', marked: [60, 71, 72]}), {length: 4})
  ]);
}

/**
 * «Широка пісня» — an authored phrase: it opens with a major sixth up,
 * answers with a minor seventh and settles on the tonic.
 */
const SONG = [67, [76, 2], 74, 72, 74, 72, 69, [67, 2], [null, 1], 62, [72, 2], 71, 69, 71, 67, [72, 2]];

function outro() {
  const score = line(SONG, {bpm: 80});
  const ev = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'window', title: 'Широка пісня', subtitle: AUTHORED,
    score, staff: {events: ev, meter: [4, 4]},
    listen: 'Послухай широку пісню.',
    feature: {
      text: 'Пісня злітає на сексту, а у відповідь — на септиму.',
      staff: {brackets: [{a: 0, b: 1, label: 'в.6'}, {a: 8, b: 9, label: 'м.7'}]},
      caption: 'Соль–Мі — велика секста; Ре–До — мала септима.'
    },
    again: 'Почуй ще раз обидва широкі стрибки.'
  });
}

/* ---------------- laboratory ---------------- */

const STEPS = [12, 11, 10, 9, 8];

const LAB = [
  {
    id: 'SS-L1', kind: 'explore', need: 5,
    title: 'Опускай верхню ноту від октави.',
    lead: 'Нижня нота — До. Кожен крок знижує верхню на півтон.',
    prompt: 'Почни з октави До–До.',
    options: STEPS.map(d => ({id: 'd' + d, label: d === 12 ? 'Октава: До–До' : `${IV[d].short}: ${pairName(60, 60 + d)}`, build: () => ivScore(60, 60 + d),
      after: d === 12 ? 'Октава: та сама назва, звук спокійний.' : d === 11 ? 'Велика септима: майже октава, звук тягнеться вгору.' : d === 10 ? 'Мала септима: ще напружена, але м’якша.' : d === 9 ? 'Велика секста: широка й світла.' : 'Мала секста: широка й трохи сумна.'})),
    picture: (api, frame, {choice}) => {
      const d = choice ? Number(choice.slice(1)) : 12;
      return view(60, 60 + d, {frame, names: true, label: choice ? IV[d].short : null, marked: [60, 60 + d, 72]});
    }
  },
  {
    id: 'SS-L2', kind: 'choice', neutral: true, title: 'Секста чи септима?',
    lead: 'Порівняй з октавою: вона окремою кнопкою.',
    listen: {label: 'Послухати', build: () => ivScore(65, 76)},
    before: [{label: 'Октава від Фа', build: () => ivScore(65, 77)}],
    options: FAMILY, answer: 'seventh',
    explain: () => 'Фа–Мі: велика септима. До октави бракує лише півтону.',
    art: (api, frame, {answered}) => (answered ? view(65, 76, {names: true, label: 'в.7', marked: [65, 76, 77]}) : picture({id: 'v5ssn', course: C, scene: SCENE, frame, neutral: 'Широкий інтервал'}))
  }
];

/* ---------------- practice ---------------- */

function familyItem(id, it, lead) {
  const {a, b} = it, d = Math.abs(a - b);
  return {
    id, kind: 'choice', graded: false, title: 'Секста чи септима?', lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b)},
    options: FAMILY, answer: familyOf(d),
    explain: () => `${pairName(a, b)}: ${IV[d].name}. ${d >= 10 ? 'Майже октава, тягнеться далі.' : 'Широко, але м’яко.'}`,
    art: (api, frame, {answered}) => (answered ? view(a, b, {names: true, label: IV[d].short}) : view(a, b, {frame, keys: false, label: ' '}))
  };
}

function sizeItem(id, it, lead, {graded = false} = {}) {
  const {a, b} = it, d = Math.abs(a - b);
  const fam = familyOf(d);
  return {
    id, kind: 'choice', graded, title: graded ? 'Який це інтервал?' : fam === 'sixth' ? 'Мала чи велика секста?' : 'Мала чи велика септима?',
    lead: graded ? 'Зараховується перша відповідь.' : lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b)},
    options: graded ? FULL : FULL.filter(o => familyOf(o.id) === fam), answer: d,
    explain: () => `${pairName(a, b)} ${b > a ? 'вгору' : 'вниз'}: ${IV[d].name}.`,
    art: (api, frame, {answered}) => (answered ? view(a, b, {names: true, label: IV[d].short})
      : picture({id: 'v5ssn', course: C, scene: SCENE, frame, neutral: 'Широкий інтервал'}))
  };
}

const guided = p => [
  familyItem('SS-G1', p.guided[0], 'Ноти видно, дужка без підпису.'),
  familyItem('SS-G2', p.guided[1], 'Чи бракує до октави зовсім трохи?'),
  sizeItem('SS-G3', p.guided[2], 'Тепер усередині родини: мала чи велика?')
];
const independent = p => p.items.map((it, i) => sizeItem('SS-I0' + (i + 1), it, '', {graded: true}));

/* ---------------- mission: the wide leap in a phrase ---------------- */

const PHRASES = [
  {notes: [62, 64, 65, 74, 72], at: 2},
  {notes: [64, 62, 60, 70, 69], at: 2},
  {notes: [69, 67, 65, 76, 74], at: 2},
  {notes: [72, 71, 69, 60, 62], at: 2}
];

function mission(p) {
  const ph = PHRASES[p.phrase];
  const sc = line([...ph.notes.slice(0, -1), [ph.notes.at(-1), 2]]);
  const [x, y] = [ph.notes[ph.at], ph.notes[ph.at + 1]];
  const d = Math.abs(x - y);
  const staffOf = answered => (answered ? {events: sc.events, meter: [6, 4], bars: 1, showMeter: false, names: true, brackets: [{a: ph.at, b: ph.at + 1, label: IV[d].short}]} : null);
  return [
    {
      id: 'SS-M1', kind: 'choice', graded: true, layout: 'positions',
      title: 'Познач широкий стрибок у фразі.',
      lead: 'Фраза рухається кроками, і лише раз стрибає далеко.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [0, 1, 2, 3].map(i => ({id: i, label: `${i + 1}–${i + 2}`})), answer: ph.at,
      explain: () => `Стрибок між звуками ${ph.at + 1} і ${ph.at + 2}: ${pairName(x, y)}.`,
      art: (api, frame, {answered}) => picture({id: 'v5ssm', course: C, scene: 'stand', frame, events: sc.events, staff: staffOf(answered),
        contour: answered ? null : {points: ph.notes, hide: true, numbers: true}})
    },
    {
      id: 'SS-M2', kind: 'choice', graded: true,
      title: 'Який це стрибок?',
      lead: `Той самий стрибок, звуки ${ph.at + 1} і ${ph.at + 2}. Визнач його вид.`,
      listen: {label: 'Послухати фразу', build: () => sc},
      before: [{label: 'Лише стрибок', build: () => ivScore(x, y)}],
      options: FULL, answer: d,
      explain: () => `${pairName(x, y)}: ${IV[d].name}.`,
      art: (api, frame, {answered}) => picture({id: 'v5ssm', course: C, scene: 'stand', frame, events: sc.events, staff: staffOf(answered),
        keys: answered ? {...keyWindow([x, y]), marked: [x, y], labelled: null} : null,
        contour: answered ? null : {points: ph.notes, hide: true, numbers: true}})
    }
  ];
}

/* ---------------- plan ---------------- */

function pairOf(r, d) {
  for (;;) {
    const a = 53 + Math.floor(r() * 16);
    const b = r() < 0.65 ? a + d : a - d;
    if (b >= 48 && b <= 81) return {a, b};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x26a);
  // Six items over four intervals: every interval at least once, one sixth and one seventh twice.
  const sizes = shuffle([8, 9, 10, 11, r() < 0.5 ? 8 : 9, r() < 0.5 ? 10 : 11]);
  return {
    items: sizes.map(d => pairOf(r, d)),
    guided: [{a: 62, b: 71}, {a: 64, b: 75}, {a: 67, b: 75}],
    phrase: Math.floor(r() * PHRASES.length)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'сексти й септими', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Широка пісня', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Опускати верхню ноту від октави й чути, як змінюється інтервал.',
    guided: 'Спершу секста проти септими, потім мала проти великої.',
    independent: 'Шість широких інтервалів. Зараховується перша відповідь.',
    mission: 'Знайти широкий стрибок у фразі й визначити його вид.',
    outro: 'Почути сексту й септиму в пісні.'
  },
  help: {
    default: 'Чи бракує до октави зовсім трохи? Тоді це септима. Широко, але спокійно — секста.',
    mission: 'Шукай місце, де мелодія злітає далеко, а потім порівняй цей стрибок з октавою.'
  },
  adviceWeak: 'Порада: заспівай октаву, а потім опусти верхній звук на крок. Так знаходиться септима, ще крок — секста.'
});

