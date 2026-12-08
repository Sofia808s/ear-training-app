/**
 * 5.8 «Два голоси» (two-voices) — V5 contract LESSONS/5_8.
 * Goal: hold one line against another. Explanation: the voices have their
 * own directions. S01: upper C5 D5 E5 D5, lower C3 C3 G3 C3.
 * Lab: the learner mutes one voice and hears the other, then follows one in
 * the whole. Typical error: jumping between the voices — the practice pairs
 * voices that move in different directions, so following the wrong one gives
 * a different answer, and the explanation names both.
 * Composition: two staves, one above the other; the followed voice carries
 * its pencil line, the other stays grey.
 *
 * Close-up: BWV 772 already serves 2.8 (№20); BWV 775 / 779 are not verified
 * in this build, so the close-up is an authored two-voice invention
 * (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'two-voices';
const C = 5;
const SCENE = 'atlas';
const BPM = 72;
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Diatonic step index (0 = C4) → MIDI and name. */
const midiOf = d => 60 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];
const nameOf = d => LET[((d % 7) + 7) % 7] + (4 + Math.floor(d / 7));

/** Two voices as step indices, one note each per `q` quarters. */
function duet(upper, lower, {q = 1, bpm = BPM, solo = null} = {}) {
  const t = 60 / bpm, events = [];
  const add = (list, role, vel) => list.forEach((d, i) => events.push({at: i * q * t, duration: q * t * 0.92, notes: [midiOf(d)], names: [nameOf(d)], velocity: vel, role, q: i * q, qd: q, voice: role}));
  if (solo !== 'lower') add(upper, 'upper', VELOCITY.melody);
  if (solo !== 'upper') add(lower, 'lower', VELOCITY.melody * 0.95);
  events.sort((a, b) => a.at - b.at || (a.role === 'upper' ? -1 : 1));
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, Math.max(upper.length, lower.length) * q * t + 0.3);
}

/** Two staves; `follow` ('upper' | 'lower') draws that voice's line. */
function view(sc, o = {}) {
  const up = sc.events.filter(e => e.role === 'upper'), low = sc.events.filter(e => e.role === 'lower');
  const beats = Math.max(4, Math.ceil(Math.max(...sc.events.map(e => e.q + e.qd))));
  return picture({
    id: o.id ?? 'v5tv', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    minis: {followFrame: true, items: [
      {label: o.follow === 'upper' ? 'Верхній голос ▸' : 'Верхній голос', events: up.length ? up : low, meter: [beats, 4], bars: o.bars ?? 1, line: o.follow === 'upper', hide: o.hide || !up.length, marks: o.marks?.upper ?? {}},
      {label: o.follow === 'lower' ? 'Нижній голос ▸' : 'Нижній голос', events: low.length ? low : up, meter: [beats, 4], bars: o.bars ?? 1, clef: 'bass', line: o.follow === 'lower', hide: o.hide || !low.length, marks: o.marks?.lower ?? {}}
    ]},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

/** S01: upper C5 D5 E5 D5 (7, 8, 9, 8), lower C3 C3 G3 C3 (-14, -14, -10, -14). */
const S01 = {upper: [7, 8, 9, 8], lower: [-14, -14, -10, -14]};

function intro() {
  const sc = duet(S01.upper, S01.lower, {q: 1.2});
  return story(ID, 'intro', [
    part('Два голоси звучать разом.', sc, f => view(sc, {frame: f}), {length: 6}),
    part('Верхній іде кроками: До — Ре — Мі — Ре.', sc, f => view(sc, {frame: f, follow: 'upper'}), {length: 6}),
    part('А нижній стоїть, стрибає на Соль і повертається. У кожного голосу — свій шлях.', sc, f => view(sc, {frame: f, follow: 'lower'}), {length: 8})
  ]);
}

/** Authored invention (4/4, two bars): the subject in the upper voice, imitated a bar later below. */
const INV = {
  upper: [7, 8, 9, 10, 8, 9, 7, 11, 10, 9, 8, 9, 10, 8, 7, 7],
  lower: [-7, -7, -7, -7, -7, -6, -5, -4, -6, -5, -7, -3, -4, -5, -6, -7]
};
function invention() {
  const t = 60 / 92, events = [];
  INV.upper.forEach((d, i) => events.push({at: i * 0.5 * t, duration: 0.5 * t * 0.9, notes: [midiOf(d)], names: [nameOf(d)], velocity: VELOCITY.melody, role: 'upper', q: i * 0.5, qd: 0.5}));
  INV.lower.forEach((d, i) => { if (i >= 4) events.push({at: i * 0.5 * t, duration: 0.5 * t * 0.9, notes: [midiOf(d)], names: [nameOf(d)], velocity: VELOCITY.melody * 0.9, role: 'lower', q: i * 0.5, qd: 0.5}); });
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, 8 * t + 0.5);
}

function outro() {
  const sc = invention();
  const base = {id: 'v5otv', scene: 'stand', title: 'Навчальна інвенція', subtitle: AUTHORED, bars: 2};
  return story(ID, 'outro', [
    part('Навчальна інвенція на два голоси. Послухай.', sc, f => view(sc, {...base, frame: f}), {length: 8, tail: 1.6}),
    part('Верхній голос починає тему, нижній вступає пізніше й відповідає їй.', null, () => view(sc, {...base, follow: 'upper', caption: 'Кожен голос — окрема лінія'}), {length: 8}),
    part('Почуй ще раз і стеж лише за нижнім голосом.', sc, f => view(sc, {...base, frame: f, follow: 'lower'}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const SOLO = {
  upper: {label: 'Лише верхній', solo: 'upper', follow: 'upper', after: 'Верхній голос окремо: До — Ре — Мі — Ре, кроками.'},
  lower: {label: 'Лише нижній', solo: 'lower', follow: 'lower', after: 'Нижній окремо: До, До, стрибок на Соль, назад до До.'},
  both: {label: 'Разом', solo: null, follow: null, after: 'Разом. Утримай у слуху верхній — нижній звучить, але не відволікає.'},
  followLow: {label: 'Разом, стеж за нижнім', solo: null, follow: 'lower', after: 'Тепер тримай нижній: його стрибок чути крізь верхній голос.'}
};

const LAB = [
  {
    id: 'TV-L1', kind: 'explore', need: 4,
    title: 'Приглуши один голос.',
    lead: 'Послухай голоси окремо, потім разом. Стеж за одним.',
    prompt: 'Почни з верхнього.',
    options: Object.entries(SOLO).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => duet(S01.upper, S01.lower, {q: 1.2, solo: o.solo})})),
    picture: (api, frame, {choice}) => {
      const o = SOLO[choice ?? 'both'];
      return view(duet(S01.upper, S01.lower, {q: 1.2, solo: o.solo}), {frame, follow: choice ? o.follow : null});
    }
  },
  {
    id: 'TV-L2', kind: 'choice', neutral: true,
    title: 'Верхній іде вгору. А нижній?',
    lead: 'Слухай лише нижній голос, наче верхнього немає.',
    listen: {label: 'Послухати', build: () => duet([7, 8, 9, 11], [-8, -9, -10, -12], {q: 1})},
    options: [{id: 'up', label: 'Вгору'}, {id: 'down', label: 'Вниз'}], answer: 'down',
    explain: () => 'Нижній голос спускається, поки верхній піднімається. Голоси рухаються протилежно.',
    art: (api, frame, {answered}) => (answered ? view(duet([7, 8, 9, 11], [-8, -9, -10, -12]), {follow: 'lower'})
      : picture({id: 'v5tvn', course: C, scene: SCENE, frame, neutral: 'Два голоси'}))
  }
];

/* ---------------- practice ---------------- */

const SHAPES = {
  up: [[1, 1, 2], [1, 2, 1], [2, 1, 1]],
  down: [[-1, -1, -2], [-1, -2, -1], [-2, -1, -1]],
  updown: [[1, 2, -2], [2, 1, -1], [1, 1, -3]],
  downup: [[-1, -2, 2], [-2, -1, 1], [-1, -1, 3]]
};
const SHAPE_UK = {up: 'Вгору', down: 'Вниз', updown: 'Вгору, потім униз', downup: 'Униз, потім угору'};
const OPTIONS = Object.entries(SHAPE_UK).map(([id, label]) => ({id, label}));
const VOICE_UK = {upper: 'верхній', lower: 'нижній'};
const OTHER = {up: 'down', down: 'up', updown: 'downup', downup: 'updown'};

const walk = (start, steps) => steps.reduce((out, s) => [...out, out.at(-1) + s], [start]);

function voiceItem(id, it, {graded, mode}) {
  const upper = walk(it.upStart, SHAPES[it.upShape][it.upVar]);
  const lower = walk(it.lowStart, SHAPES[it.lowShape][it.lowVar]);
  const sc = duet(upper, lower);
  const answer = it.voice === 'upper' ? it.upShape : it.lowShape;
  const other = it.voice === 'upper' ? it.lowShape : it.upShape;
  return {
    id, kind: 'choice', graded, title: `Як рухається ${VOICE_UK[it.voice]} голос?`,
    lead: graded ? 'Новий дует. Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer,
    explain: () => `${VOICE_UK[it.voice][0].toUpperCase() + VOICE_UK[it.voice].slice(1)} голос: ${SHAPE_UK[answer].toLowerCase()}. А ${it.voice === 'upper' ? 'нижній' : 'верхній'} — ${SHAPE_UK[other].toLowerCase()}: голоси йдуть своїми шляхами.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, {follow: it.voice});
      if (!graded && mode.show === 'follow') return view(sc, {frame, follow: it.voice});
      if (!graded && mode.show === 'notes') return view(sc, {frame});
      return picture({id: 'v5tvn', course: C, scene: SCENE, frame, neutral: `Стеж за: ${VOICE_UK[it.voice]} голос`});
    }
  };
}

const GUIDE = [
  {lead: 'Потрібний голос підсвічено лінією.', show: 'follow'},
  {lead: 'Обидва голоси без підсвічування.', show: 'notes'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', show: null}
];
const guided = p => p.guided.map((it, i) => voiceItem('TV-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => voiceItem('TV-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: follow a voice through a new duet ---------------- */

/** Authored two-voice fragments (4 bars, two notes per bar per voice); answer = bars where the voice rises. */
const DUETS = [
  {upper: [9, 8, 7, 8, 9, 11, 10, 9], lower: [-14, -12, -10, -11, -13, -14, -12, -10]},
  {upper: [7, 9, 11, 10, 9, 8, 7, 9], lower: [-10, -11, -12, -10, -9, -11, -13, -14]},
  {upper: [11, 10, 9, 10, 11, 9, 8, 7], lower: [-14, -13, -12, -14, -12, -11, -10, -14]}
];
const risesIn = list => [0, 1, 2, 3].filter(b => list[b * 2 + 1] > list[b * 2]).map(b => String(b + 1));

function followStep(id, d, voice) {
  const sc = duet(d.upper, d.lower, {q: 2, bpm: 96});
  const answer = risesIn(d[voice]);
  return {
    id, kind: 'mark', graded: true,
    title: `Стеж за ${voice === 'upper' ? 'верхнім' : 'нижнім'} голосом`,
    lead: `У кожному такті ${voice === 'upper' ? 'верхній' : 'нижній'} голос робить один рух. Познач такти, де він іде вгору.`,
    hint: 'Послухай дует, тримаючи один голос, потім познач такти.',
    listen: {label: 'Послухати дует', build: () => sc},
    segments: [1, 2, 3, 4].map(b => ({id: String(b), label: `Такт ${b}`})), answer, yes: 'вгору', no: 'не вгору',
    explain: () => `${voice === 'upper' ? 'Верхній' : 'Нижній'} голос іде вгору в тактах ${answer.join(', ')}. В інших — униз або на місці.`,
    picture: (api, frame, {result, playing}) => (result
      ? view(sc, {follow: voice, title: 'Навчальний дует', subtitle: AUTHORED, bars: 4})
      : picture({id: 'v5tvm', course: C, scene: 'table', frame: playing === 'fragment' ? frame : null, title: 'Навчальний дует', subtitle: AUTHORED, neutral: `Чотири такти · стеж за ${voice === 'upper' ? 'верхнім' : 'нижнім'}`}))
  };
}

const mission = p => p.mission.map((m, i) => followStep(`TV-M${i + 1}`, DUETS[m.duet], m.voice));

/* ---------------- plan ---------------- */

function pair(pick, voice) {
  const upShape = pick(Object.keys(SHAPES));
  const lowShape = pick([OTHER[upShape], OTHER[upShape], pick(Object.keys(SHAPES).filter(s => s !== upShape))]);
  return {voice, upShape, lowShape, upVar: pick([0, 1, 2]), lowVar: pick([0, 1, 2]), upStart: pick([7, 8, 9]), lowStart: pick([-12, -11, -10])};
}

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x58a);
  const voices = shuffle(['upper', 'upper', 'upper', 'lower', 'lower', 'lower']);
  const duets = shuffle([0, 1, 2]);
  return {
    items: voices.map(v => pair(pick, v)),
    guided: [pair(pick, 'upper'), pair(pick, 'lower'), pair(pick, pick(['upper', 'lower']))],
    mission: [{duet: duets[0], voice: 'lower'}, {duet: duets[1], voice: 'upper'}]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'melody', practiceLabel: 'два голоси', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Навчальна інвенція', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути голоси окремо й утримати один у звучанні разом.',
    guided: 'Стежити за потрібним голосом, коли підсвічування зникає.',
    independent: 'Шість дуетів: рух верхнього чи нижнього голосу. Зараховується перша відповідь.',
    mission: 'Простежити заданий голос у новому дуеті такт за тактом.',
    outro: 'Почути, як у інвенції голоси відповідають один одному.'
  },
  help: {
    default: 'Слухай лише потрібний голос, наче іншого немає.',
    mission: 'Заспівай потрібний голос тихо разом із записом — так він не загубиться.'
  },
  adviceWeak: 'Порада: спершу слухай дует, наспівуючи верхній голос, потім — нижній.'
});
