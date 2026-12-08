/**
 * 5.5 «Тріолі» (triplets) — V5 contract LESSONS/5_5.
 * Goal: divide the beat into three. Explanation: three equal steps inside
 * one beat. S01: 72 BPM, onsets 0, 1/3, 2/3 against 0, .5.
 * Lab: a switch «2 / 3 на долю» against the metronome. Typical error:
 * uneven triplets — the lab plays an uneven version on purpose.
 * Composition: the beat as a wheel of three spokes — three cells per beat,
 * the metronome beside them.
 * Tap scoring is the agreed V4 algorithm (±0.20 T), unchanged.
 *
 * Mission: tap a triplet accompaniment under a held melody (steady pulse).
 * Close-up: Beethoven's op. 27 no. 2 is not verified bar by bar in this
 * build, so the close-up is an authored nocturne with a triplet accompaniment
 * (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line, makeScore, VELOCITY, CLICK_NOTE} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'triplets';
const C = 5;
const SCENE = 'window';
const BPM = 72;
const T = 60 / BPM;

const BEAT3 = {t: [1, 1, 1], q: [1, 0, 0], ls: [1, 0, 1]};
const bar3 = names => names.flatMap(n => BEAT3[n]);
const sound3 = (pattern, o = {}) => cellsScore(pattern, {bpm: BPM, per: 3, midi: 67, pulse: true, ...o});
const sound2 = pattern => cellsScore(pattern, {bpm: BPM, per: 2, midi: 67, pulse: true});
const beatTimes = n => Array.from({length: n}, (_, b) => b * T);

function board(pattern, frame, o = {}) {
  return picture({
    id: o.id ?? 'v5tr', course: C, scene: o.scene ?? SCENE, frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern, per: o.per ?? 3, bpm: BPM, marks: o.marks, cursor: Boolean(frame && frame.time >= 0)},
    metronome: {beats: beatTimes(pattern.length / (o.per ?? 3))},
    caption: o.caption ?? ''
  });
}

/** Uneven «triplets»: the middle note late (0, .45, .66 of a beat). */
function uneven(beats = 4) {
  const events = [];
  for (let b = 0; b < beats; b++) {
    for (const x of [0, 0.45, 0.66]) events.push({at: (b + x) * T, duration: 0.18, notes: [67], velocity: VELOCITY.melody, role: 'rhythm'});
    events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b ? 0.3 : 0.5, role: 'beat'});
  }
  return makeScore(events.sort((a, b) => a.at - b.at), beats * T + 0.3);
}

/* ---------------- stories ---------------- */

const TWO = [1, 1, 1, 1, 1, 1, 1, 1];
const THREE = bar3(['t', 't', 't', 't']);

function intro() {
  const a = sound2(TWO), b = sound3(THREE);
  return story(ID, 'intro', [
    part('Долю можна поділити на два: раз-і, раз-і.', a, f => board(TWO, f, {per: 2}), {length: 6}),
    part('А можна на три рівні кроки: раз-і-а, раз-і-а.', b, f => board(THREE, f), {length: 6}),
    part('Тріоль — три рівні звуки замість двох у тій самій долі.', b, f => board(THREE, f, {caption: 'Пульс той самий — усередині три кроки'}), {length: 8})
  ]);
}

/** Authored nocturne (4/4): a held melody over a triplet accompaniment and a bass. */
const ACC = [[55, 60, 64], [55, 60, 64], [57, 60, 65], [55, 59, 62]];
const MEL = [[72, 2], [71, 1], [72, 1], [74, 2], [71, 2]];
function nocturne(bpm = 60) {
  const t = 60 / bpm, events = [];
  ACC.forEach((tri, half) => {
    for (let b = 0; b < 2; b++) tri.forEach((m, k) => {
      const q = half * 2 + b + k / 3;
      events.push({at: q * t, duration: t / 3 * 0.9, notes: [m], velocity: 0.4, role: 'acc', staff: 'acc', q, qd: 1 / 3});
    });
    events.push({at: half * 2 * t, duration: 2 * t * 0.95, notes: [[48, 48, 53, 43][half]], velocity: 0.55, role: 'bass', staff: 'bass', q: half * 2, qd: 2});
  });
  const mel = line(MEL, {bpm});
  events.push(...mel.events.map(e => ({...e, staff: 'mel'})));
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, 8 * t + 0.6);
}

function outro() {
  const sc = nocturne();
  const mel = sc.events.filter(e => e.staff === 'mel'), acc = sc.events.filter(e => e.staff === 'acc'), bass = sc.events.filter(e => e.staff === 'bass');
  const base = {id: 'v5otr', course: C, scene: 'stand', title: 'Нічна пісня', subtitle: AUTHORED};
  const cells = {pattern: bar3(['t', 't', 't', 't', 't', 't', 't', 't']), per: 3, bpm: 60, barEvery: 12, cursor: false};
  return story(ID, 'outro', [
    part('Навчальний ноктюрн. Мелодія тягнеться, під нею щось рівно хитається.', sc, f => picture({...base, frame: f, events: sc.events,
      minis: {followFrame: true, items: [{label: 'Мелодія', events: mel, meter: [4, 4], bars: 2, line: false}, {label: 'Бас', events: bass, meter: [4, 4], bars: 2, clef: 'bass', line: false}]}}), {length: 9, tail: 1.6}),
    part('Супровід — тріолі: три рівні звуки на кожну долю, весь час.', null, () => picture({...base, events: acc, staff: {events: acc, meter: [4, 4], bars: 2}, cells, caption: 'Раз-і-а, раз-і-а — вісім доль'}), {length: 8}),
    part('Почуй ще раз і порахуй про себе «раз-і-а».', sc, f => picture({...base, frame: f, events: sc.events, staff: {events: acc, meter: [4, 4], bars: 2}}), {length: 9, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const SWITCH = {
  two: {label: '2 на долю', build: () => sound2(TWO), pattern: TWO, per: 2, after: 'Два рівні звуки на долю: раз-і.'},
  three: {label: '3 на долю', build: () => sound3(THREE), pattern: THREE, per: 3, after: 'Три рівні звуки на ту саму долю: раз-і-а. Пульс не змінився.'},
  uneven: {label: 'Нерівні три', build: () => uneven(4), pattern: THREE, per: 3, after: 'Нерівно: середній звук запізнюється. Тріоль — це три однакові кроки.'}
};

const LAB = [
  {
    id: 'TR-L1', kind: 'explore', need: 3,
    title: 'Перемкни: 2 чи 3 на долю.',
    lead: 'Метроном той самий. Змінюється лише поділ долі.',
    prompt: 'Почни з двох.',
    options: Object.entries(SWITCH).map(([id, o]) => ({id, label: o.label, after: o.after, build: o.build})),
    picture: (api, frame, {choice}) => {
      const o = SWITCH[choice ?? 'two'];
      return board(o.pattern, frame, {per: o.per, caption: choice === 'uneven' ? 'Середній звук не на своєму місці' : ''});
    }
  },
  {
    id: 'TR-L2', kind: 'echo', pattern: bar3(['t', 'q', 't', 'q']), bpm: BPM, per: 3, grid: 'show', scene: SCENE, group: 4,
    title: 'Відстукай тріолі з метрономом.',
    lead: 'Рахуй «раз-і-а» рівно. На долях без тріолі — один удар.'
  },
  {
    id: 'TR-L3', kind: 'choice', neutral: true,
    title: 'Два чи три на долю?',
    lead: 'Слухай метроном і звуки між його ударами.',
    listen: {label: 'Послухати', build: () => sound3(bar3(['t', 't', 'q', 't']))},
    options: [{id: 2, label: 'Два'}, {id: 3, label: 'Три'}], answer: 3,
    explain: () => 'Три рівні звуки між ударами метронома: тріолі.',
    art: (api, frame, {answered}) => (answered ? board(bar3(['t', 't', 'q', 't']), null, {caption: 'Три клітинки на долю'})
      : picture({id: 'v5trn', course: C, scene: SCENE, frame, neutral: 'Метроном і звуки між ударами', metronome: {beats: beatTimes(4)}}))
  }
];

/* ---------------- practice ---------------- */

const GRID = ['show', 'count', 'none'];
const GRID_LEAD = {show: 'Сітка видна весь час.', count: 'Сітка зникне після відліку.', none: 'Без сітки. Вона з’явиться після спроби.'};

const guided = p => p.guided.map((pattern, i) => ({
  id: 'TR-G' + (i + 1), kind: 'echo', pattern, bpm: BPM, per: 3, grid: GRID[i], scene: SCENE,
  title: 'Послухай і повтори.', lead: GRID_LEAD[GRID[i]]
}));
const independent = p => p.items.map((pattern, i) => ({
  id: 'TR-I0' + (i + 1), kind: 'echo', graded: true, pattern, bpm: BPM, per: 3, grid: 'none', scene: SCENE,
  title: 'Повтори ритм із тріолями.',
  lead: 'Новий малюнок. Зараховується перша спроба відстукати.'
}));

/* ---------------- mission: the triplet accompaniment ---------------- */

function accompanimentRun(bpm = 60) {
  const t = 60 / bpm, events = [];
  for (let b = 0; b < 4; b++) events.push({at: b * t, duration: 0.08, notes: [CLICK_NOTE], velocity: b === 0 ? 0.62 : 0.48, role: 'beat'});
  const mel = line(MEL, {bpm});
  events.push(...mel.events.map(e => ({...e, at: e.at + 4 * t})));
  [0, 2, 4, 6].forEach((q, k) => events.push({at: (4 + q) * t, duration: 2 * t * 0.95, notes: [[48, 48, 53, 43][k]], velocity: 0.5, role: 'bass'}));
  for (let b = 0; b < 8; b++) events.push({at: (4 + b) * t, duration: 0.06, notes: [CLICK_NOTE], velocity: 0.18, role: 'beat'});
  events.sort((a, b) => a.at - b.at);
  const targets = Array.from({length: 24}, (_, k) => (4 + k / 3) * t);
  return {score: makeScore(events, 12.5 * t), T: t, countIn: 4, targets};
}

const mission = () => [
  {
    id: 'TR-M1', kind: 'tap', graded: true,
    title: 'Зіграй тріольний супровід.',
    lead: 'Після відліку звучать мелодія й бас. Ти — супровід: три рівні натискання на кожну долю, вісім доль.',
    run: () => accompanimentRun(),
    explain: r => (r?.correct ? 'Тріолі рівні й не збилися з пульсу — супровід тримав музику.' : 'Рахуй «раз-і-а» на кожен тихий удар пульсу і не поспішай.'),
    art: (api, frame, {result, running}) => {
      const playing = frame && frame.name === 'tap', t = 1;
      const taps = !running && result ? {list: result.taps.map(x => x - 4 * t), matched: (result.matched ?? []).map(m => m.tap - 4 * t)} : null;
      return picture({id: 'v5trm', course: C, scene: 'desk', frame: playing ? {...frame, time: frame.time - 4 * t} : null,
        cells: {pattern: Array(24).fill(1), per: 3, bpm: 60, barEvery: 12, taps, tapsLabel: 'Твій супровід', cursor: Boolean(playing)},
        caption: playing && frame.time < 4 * t ? 'Відлік: чотири удари' : 'Вісім доль по три звуки'});
    }
  },
  {
    id: 'TR-M2', kind: 'echo', graded: true, pattern: bar3(['t', 'ls', 't', 'q']), bpm: BPM, per: 3, grid: 'count', scene: 'desk',
    title: 'Тепер — тріоль разом із «довгий-короткий».',
    lead: 'Послухай і відстукай кожен звук. На другій долі — два звуки з трьох місць.'
  }
];

/* ---------------- plan ---------------- */

function oneBar(r) {
  for (let guard = 0; guard < 100; guard++) {
    const names = [0, 1, 2, 3].map(k => (k === 3 ? 'q' : ['t', 'q', 'ls', 't'][Math.floor(r() * 4)]));
    if (names.filter(n => n === 't').length >= 2) return bar3(names);
  }
  return bar3(['t', 'q', 't', 'q']);
}

export function plan(seed) {
  const {r} = picker(seed, 0x55e);
  return {
    items: [oneBar(r), oneBar(r), oneBar(r)],
    guided: [bar3(['t', 'q', 't', 'q']), bar3(['q', 't', 't', 'q']), bar3(['t', 't', 'q', 'q'])]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'тріолі', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Нічна пісня', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перемикати поділ долі на два й на три та почути нерівну тріоль.',
    guided: 'Повторювати тріолі, коли сітка зникає.',
    independent: 'Три нові малюнки. Зараховується перша спроба.',
    mission: 'Утримати рівний тріольний супровід під мелодією.',
    outro: 'Почути тріольний супровід у ноктюрні.'
  },
  help: {
    default: 'Рахуй «раз-і-а» рівно: три однакові кроки на кожну долю.',
    mission: 'Слухай тихий пульс і вкладай у кожен удар рівно три натискання.'
  },
  adviceWeak: 'Порада: проговорюй «раз-і-а» під метроном, поки три склади не стануть однаковими.'
});
