/**
 * 5.4 «Пунктир» (dotted-rhythm) — V5 contract LESSONS/5_4.
 * Goal: hear the 3:1 ratio. Explanation: the dot lengthens a note by half.
 * S01: 72 BPM, .75 + .25 of a beat against .5 + .5.
 * Lab: the learner stretches the first note of a pair and hears even
 * eighths turn into a dotted pair. Typical error: playing 3:1 as 2:1
 * (a triplet feel) — the lab plays that version on purpose, and the cells
 * have four places per beat, so 3:1 is three cells and one.
 * Composition: a beat cut into four sixteenth cells; the long note is a
 * held tail of three cells, the short one a single cell.
 * Tap scoring is the agreed V4 algorithm (±0.20 T), unchanged.
 *
 * Mission: complete the dotted rhythm of a new phrase (two beats are empty).
 * Close-up: Handel's Messiah overture is not verified in this build, so the
 * close-up is an authored ceremonial opening in the French-overture manner
 * (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line, makeScore, VELOCITY, CLICK_NOTE} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'dotted-rhythm';
const C = 5;
const SCENE = 'shelf';
const BPM = 72;
const T = 60 / BPM;

const BEAT = {even: [1, 0, 1, 0], dotted: [1, 0, 0, 1], q: [1, 0, 0, 0], four: [1, 1, 1, 1]};
const bar = names => names.flatMap(n => BEAT[n]);
const sound = (pattern, o = {}) => cellsScore(pattern, {bpm: BPM, per: 4, midi: 67, pulse: true, hold: true, ...o});

function board(pattern, frame, o = {}) {
  return picture({
    id: o.id ?? 'v5dr', course: C, scene: o.scene ?? SCENE, frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern, per: o.per ?? 4, bpm: BPM, hold: true, marks: o.marks, cursor: Boolean(frame && frame.time >= 0)},
    caption: o.caption ?? ''
  });
}

/** 2:1 — the wrong, «triplet» version of a dotted pair (onsets 0 and 2/3 of a beat). */
function twoToOne(beats = 4) {
  const events = [];
  for (let b = 0; b < beats; b++) {
    events.push({at: b * T, duration: T * 0.6, notes: [67], velocity: VELOCITY.melody, role: 'rhythm'});
    events.push({at: (b + 2 / 3) * T, duration: T * 0.3, notes: [67], velocity: VELOCITY.melody, role: 'rhythm'});
    events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b ? 0.3 : 0.5, role: 'beat'});
  }
  return makeScore(events.sort((a, b) => a.at - b.at), beats * T + 0.3);
}

const dottedPairs = p => p.map((on, i) => (i % 4 === 0 && on && !p[i + 1] && !p[i + 2] && p[i + 3] ? i : -1)).filter(i => i >= 0);

/* ---------------- stories ---------------- */

const EVEN = bar(['even', 'even', 'even', 'q']);
const DOTTED = bar(['dotted', 'dotted', 'dotted', 'q']);

function intro() {
  const a = sound(EVEN), b = sound(DOTTED);
  return story(ID, 'intro', [
    part('Дві рівні восьмі на кожну долю: та-та, та-та.', a, f => board(EVEN, f), {length: 6}),
    part('Тепер перша нота довша, друга — коротка: та-а-а-та.', b, f => board(DOTTED, f), {length: 6}),
    part('Довгий звук утричі довший за короткий: три клітинки й одна.', b, f => board(DOTTED, f, {caption: 'Крапка подовжує ноту на половину: ¾ + ¼ долі'}), {length: 8})
  ]);
}

/** Authored ceremonial opening (4/4): dotted figures over held chords. */
const TOP = [[72, 1.5], [71, 0.5], [72, 0.75], [74, 0.25], [76, 1], [77, 0.75], [76, 0.25], [74, 0.75], [72, 0.25], [71, 1.5], [67, 0.5], [72, 4]];
const LOW = [[[48, 55, 64], 2], [[48, 57, 64], 2], [[53, 57, 65], 2], [[55, 59, 62], 2], [[48, 55, 64], 4]];
function overture() {
  const top = line(TOP, {bpm: 60}), low = line(LOW, {bpm: 60, velocity: 0.45});
  const events = [...top.events.map(e => ({...e, staff: 'top'})), ...low.events.map(e => ({...e, staff: 'low'}))].sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, Math.max(top.duration, low.duration));
}

function outro() {
  const sc = overture();
  const top = sc.events.filter(e => e.staff === 'top'), low = sc.events.filter(e => e.staff === 'low');
  const dotted = Object.fromEntries(top.map((e, i) => [i, e.qd === 0.75 || e.qd === 1.5 ? 'focus' : null]).filter(([, v]) => v));
  const base = {id: 'v5odr', course: C, scene: 'stand', title: 'Урочистий вступ', subtitle: AUTHORED};
  const minis = marks => ({followFrame: true, items: [
    {label: 'Мелодія', events: top, meter: [4, 4], bars: 3, line: false, marks},
    {label: 'Акорди', events: low, meter: [4, 4], bars: 3, clef: 'bass', line: false}
  ]});
  return story(ID, 'outro', [
    part('Урочистий вступ — у манері французької увертюри. Послухай.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis({})}), {length: 12, tail: 1.6}),
    part('Пунктир робить крок урочистим: довгий звук і короткий перед наступним.', null, () => picture({...base, events: sc.events, minis: minis(dotted), caption: 'Позначено пунктирні ноти'}), {length: 8}),
    part('Почуй ще раз: довгий — короткий, довгий — короткий.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis(dotted)}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const FEEL = {
  even: {label: 'Рівні восьмі', build: () => sound(bar(['even', 'even', 'even', 'even'])), pattern: bar(['even', 'even', 'even', 'even']), after: 'Дві рівні половини кожної долі: 1 : 1.'},
  dotted: {label: 'Пунктир 3 : 1', build: () => sound(bar(['dotted', 'dotted', 'dotted', 'dotted'])), pattern: bar(['dotted', 'dotted', 'dotted', 'dotted']), after: 'Три чверті долі й одна: короткий звук щільно перед наступною долею.'},
  wrong: {label: 'Неточно: 2 : 1', build: () => twoToOne(4), pattern: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1], per: 3, after: 'Так звучить 2 : 1 — розгойдано, як тріоль. Короткий звук прийшов зарано.'}
};

const LAB = [
  {
    id: 'DR-L1', kind: 'explore', need: 3,
    title: 'Рівно, пунктир чи розгойдано?',
    lead: 'Порівняй три поділи долі під той самий пульс.',
    prompt: 'Почни з рівних восьмих.',
    options: Object.entries(FEEL).map(([id, o]) => ({id, label: o.label, after: o.after, build: o.build})),
    picture: (api, frame, {choice}) => {
      const o = FEEL[choice ?? 'even'];
      return board(o.pattern, frame, {per: o.per ?? 4, caption: choice === 'wrong' ? 'Три місця на долю: 2 + 1 (не пунктир)' : 'Чотири місця на долю'});
    }
  },
  {
    id: 'DR-L2', kind: 'pattern', mode: 'edit', bpm: BPM, per: 4, hold: true, start: bar(['even', 'even', 'even', 'q']),
    title: 'Розтягни першу ноту пари.',
    lead: 'Пересунь другу восьму на останню клітинку долі. Потім послухай.',
    prompt: 'Торкнися клітинок. Звук не пролунає, доки ти не натиснеш «Послухати».',
    after: (api, pattern) => {
      const n = dottedPairs(pattern).length;
      return n ? `Пунктирних пар: ${n}. Перша нота триває три клітинки, друга — одну.` : 'Поки немає пари 3 : 1. Залиш звук на першій і останній клітинці долі.';
    },
    picture: (api, frame, {pattern}) => board(pattern, frame, {caption: 'Пунктир: звук на 1-й і 4-й клітинці долі'})
  },
  {
    id: 'DR-L3', kind: 'echo', pattern: DOTTED, bpm: BPM, per: 4, hold: true, grid: 'show', scene: SCENE,
    title: 'Відтвори пунктир за слухом.',
    lead: 'Короткий звук — щільно перед наступною долею.'
  }
];

/* ---------------- practice ---------------- */

const GRID = ['show', 'count', 'none'];
const GRID_LEAD = {show: 'Сітка видна весь час.', count: 'Сітка зникне після відліку.', none: 'Без сітки. Вона з’явиться після спроби.'};

const guided = p => p.guided.map((pattern, i) => ({
  id: 'DR-G' + (i + 1), kind: 'echo', pattern, bpm: BPM, per: 4, hold: true, grid: GRID[i], scene: SCENE,
  title: 'Послухай і повтори.', lead: GRID_LEAD[GRID[i]]
}));
const independent = p => p.items.map((pattern, i) => ({
  id: 'DR-I0' + (i + 1), kind: 'echo', graded: true, pattern, bpm: BPM, per: 4, hold: true, grid: 'none', scene: SCENE,
  title: 'Повтори ритм із пунктиром.',
  lead: 'Новий малюнок. Зараховується перша спроба відстукати.'
}));

/* ---------------- mission: complete the phrase ---------------- */

/** Phrases (one 4/4 bar, sixteenth cells) with pitches for each onset. */
const PHRASES = [
  {title: 'Марш', beats: ['dotted', 'dotted', 'even', 'q'], pitches: [60, 64, 67, 65, 64, 62, 60]},
  {title: 'Фанфара', beats: ['q', 'dotted', 'dotted', 'q'], pitches: [67, 67, 72, 71, 69, 67]},
  {title: 'Хорал', beats: ['dotted', 'even', 'dotted', 'q'], pitches: [64, 65, 67, 65, 64, 62, 60]},
  {title: 'Сигнал', beats: ['even', 'dotted', 'dotted', 'q'], pitches: [60, 60, 64, 62, 67, 65, 64]}
];

function phraseScore(ph) {
  const cells = bar(ph.beats);
  const onsets = cells.map((on, i) => (on ? i : -1)).filter(i => i >= 0);
  const items = onsets.map((i, k) => [ph.pitches[k], ((onsets[k + 1] ?? 16) - i) / 4]);
  return {cells, score: line(items, {bpm: BPM})};
}

function fillStep(id, ph, empty) {
  const {cells, score} = phraseScore(ph);
  const start = cells.map((v, i) => (empty.includes(Math.floor(i / 4)) ? 0 : v));
  return {
    id, kind: 'pattern', mode: 'dictation', graded: true, bpm: BPM, per: 4, cells: 16, group: 4, hold: true,
    title: `«${ph.title}»: заповни порожні долі`,
    lead: `Ритм записано, крім ${empty.map(b => b + 1).join(' і ')}-ї долі. Послухай фразу й допиши їх.`,
    target: cells, start, source: () => score, targetLabel: 'Послухати фразу',
    hint: 'Пунктир — звук на першій і четвертій клітинці долі. Рівні восьмі — на першій і третій.',
    explain: (api, r) => (r.correct ? 'Так: кожна пунктирна пара — три клітинки й одна.' : 'Порівняй ще раз: пунктирний звук короткий і щільно перед наступною долею.'),
    picture: (api, frame, {pattern, result}) => picture({id: 'v5drm', course: C, scene: 'desk', frame: null, events: score.events, title: ph.title,
      staff: result ? {events: score.events, meter: [4, 4], bars: 1} : null,
      cells: {pattern, per: 4, bpm: BPM, hold: true, marks: Object.fromEntries(empty.flatMap(b => [0, 1, 2, 3].map(k => [b * 4 + k, result && !result.cells[b * 4 + k] ? 'wrong' : null])).filter(([, v]) => v))},
      caption: result ? '' : `Порожні долі: ${empty.map(b => b + 1).join(', ')}`})
  };
}

const mission = p => p.mission.map((m, i) => fillStep(`DR-M${i + 1}`, PHRASES[m.phrase], m.empty));

/* ---------------- plan ---------------- */

function oneBar(r) {
  for (let guard = 0; guard < 100; guard++) {
    const names = [0, 1, 2].map(() => ['dotted', 'even', 'dotted', 'q'][Math.floor(r() * 4)]);
    if (names.filter(n => n === 'dotted').length >= 2) return bar([...names, r() < 0.5 ? 'q' : 'even']);
  }
  return bar(['dotted', 'even', 'dotted', 'q']);
}

export function plan(seed) {
  const {r, shuffle, pick} = picker(seed, 0x54d);
  const phrases = shuffle([0, 1, 2, 3]).slice(0, 2);
  return {
    items: [oneBar(r), oneBar(r), oneBar(r)],
    guided: [DOTTED, bar(['even', 'dotted', 'even', 'q']), bar(['dotted', 'q', 'dotted', 'q'])],
    mission: phrases.map(k => {
      const dotted = PHRASES[k].beats.map((b, i) => (b === 'dotted' ? i : -1)).filter(i => i >= 0);
      const other = PHRASES[k].beats.map((b, i) => (b !== 'dotted' && i < 3 ? i : -1)).filter(i => i >= 0);
      return {phrase: k, empty: [pick(dotted), pick(other.length ? other : [3])].sort()};
    })
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'пунктирний ритм', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Урочистий вступ', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути перехід від рівних восьмих до пунктиру й відрізнити 3 : 1 від 2 : 1.',
    guided: 'Повторювати пунктир, коли сітка зникає.',
    independent: 'Три нові малюнки. Зараховується перша спроба.',
    mission: 'Дописати пунктирний ритм у новій фразі.',
    outro: 'Почути, як пунктир робить музику урочистою.'
  },
  help: {
    default: 'Довгий звук утричі довший за короткий. Короткий — щільно перед наступною долею.',
    mission: 'Рахуй кожну долю як «раз-і-і-а»: пунктирний звук — на «раз» і на «а».'
  },
  adviceWeak: 'Порада: проговорюй «та-а-а-та» на кожну долю, тримаючи пульс рівним.'
});
