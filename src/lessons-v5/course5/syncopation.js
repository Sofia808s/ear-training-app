/**
 * 5.3 «Синкопа» (syncopation) — V5 contract LESSONS/5_3.
 * Goal: reproduce accents between the beats. Explanation: the accent moves
 * to a weaker part relative to the pulse. S01: 72 BPM, onsets 0, .5, 1.5,
 * 2.5, 3.5 with the sound held across the beat.
 * Typical error: straightening the syncopation onto the beat — the lab lets
 * the learner hear both, and the feedback names a tap that fell on the beat.
 * Composition: a pulse ladder under the rhythm cells; held sounds are the
 * light tails of their cells, so «через долю» is visible.
 * Tap scoring is the agreed V4 algorithm (±0.20 T), unchanged.
 *
 * Close-up: «The Entertainer» already closes 2.9 (№21), and «Maple Leaf Rag»
 * is not verified in this build, so the close-up is an authored ragtime
 * phrase (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line, makeScore, CLICK_NOTE} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'syncopation';
const C = 5;
const SCENE = 'table';
const BPM = 72;
const T = 60 / BPM;

/** S01: onsets 0, .5, 1.5, 2.5, 3.5 (cells of eighths). */
const S01 = [1, 1, 0, 1, 0, 1, 0, 1];
const EVEN = [1, 0, 1, 0, 1, 0, 1, 0];
const sound = (pattern, o = {}) => cellsScore(pattern, {bpm: BPM, per: 2, midi: 67, pulse: true, hold: true, ...o});

function board(pattern, frame, o = {}) {
  return picture({
    id: o.id ?? 'v5sy', course: C, scene: o.scene ?? SCENE, frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern, per: 2, bpm: BPM, hold: true, barEvery: pattern.length > 8 ? 8 : 0, marks: o.marks, hide: o.hide, cursor: Boolean(frame && frame.time >= 0)},
    caption: o.caption ?? ''
  });
}

/** Cells that start between beats and hold across the next beat: the syncopations. */
const syncopes = p => p.map((on, i) => (on && i % 2 === 1 && !p[i + 1] ? i : -1)).filter(i => i >= 0);

/* ---------------- stories ---------------- */

function intro() {
  const even = sound(EVEN), sync = sound(S01);
  const marks = Object.fromEntries(syncopes(S01).map(i => [i, 'wrong']));
  return story(ID, 'intro', [
    part('Пульс рівний, звуки стоять на долях.', even, f => board(EVEN, f), {length: 7}),
    part('А тепер звуки приходять *між* долями й тягнуться через крок пульсу.', sync, f => board(S01, f), {length: 7}),
    part('Наголос переходить на слабше місце. Це синкопа.', sync, f => board(S01, f, {marks, caption: 'Звук на «і» тягнеться через долю'}), {length: 8})
  ]);
}

/** Authored ragtime phrase (2 bars, 4/4): the left hand on the beats, the right hand between them. */
const RH = [[72, 0.5], [76, 1], [79, 1], [76, 1], [74, 0.5], [77, 0.5], [81, 1], [84, 1], [79, 1.5]];
const LH = [[48, 1], [[55, 60, 64], 1], [43, 1], [[55, 60, 64], 1], [41, 1], [[57, 60, 65], 1], [43, 1], [[55, 59, 65], 1]];
function rag(bpm = 80) {
  const rh = line(RH, {bpm, role: 'melody'}), lh = line(LH, {bpm, role: 'bass', velocity: 0.5});
  const events = [...rh.events.map(e => ({...e, staff: 'rh'})), ...lh.events.map(e => ({...e, staff: 'lh'}))].sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, Math.max(rh.duration, lh.duration));
}

function outro() {
  const sc = rag();
  const rh = sc.events.filter(e => e.staff === 'rh'), lh = sc.events.filter(e => e.staff === 'lh');
  const sync = Object.fromEntries(rh.map((e, i) => [i, (e.q % 1 === 0.5 && e.qd >= 1) ? 'focus' : null]).filter(([, v]) => v));
  const base = {id: 'v5osy', course: C, scene: 'stand', title: 'Навчальний регтайм', subtitle: AUTHORED};
  const minis = (frame, marks) => ({followFrame: true, items: [
    {label: 'Права рука', events: rh, meter: [4, 4], bars: 2, line: false, marks},
    {label: 'Ліва рука: крок пульсу', events: lh, meter: [4, 4], bars: 2, clef: 'bass', line: false}
  ]});
  return story(ID, 'outro', [
    part('Навчальний регтайм. Ліва рука крокує, права — грає.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis(f, {})}), {length: 8, tail: 1.6}),
    part('Права рука вступає між кроками лівої й тягне звук через долю.', null, () => picture({...base, events: sc.events, minis: minis(null, sync), caption: 'Позначено синкопи'}), {length: 8}),
    part('Почуй ще раз: ліва рука тримає пульс, права з ним грається.', sc, f => picture({...base, frame: f, events: sc.events, minis: minis(f, sync)}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const COMPARE = {
  even: {label: 'Рівні звуки на долях', pattern: EVEN, after: 'Кожен звук збігається з кроком пульсу. Наголоси рівні.'},
  sync: {label: 'Синкопа', pattern: S01, after: 'Звуки на «і» тягнуться через долю: наголос зсунувся між кроками.'},
  flat: {label: 'Синкопу вирівняно', pattern: [1, 1, 0, 0, 1, 0, 1, 0], after: 'Так звучить вирівняна синкопа: звуки знову на долях. Синкопи вже немає.'}
};

const LAB = [
  {
    id: 'SY-L1', kind: 'explore', need: 3,
    title: 'Рівно чи з синкопою?',
    lead: 'Порівняй три варіанти під той самий пульс.',
    prompt: 'Почни з рівних звуків.',
    options: Object.entries(COMPARE).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => sound(o.pattern)})),
    picture: (api, frame, {choice}) => {
      const p = COMPARE[choice ?? 'even'].pattern;
      return board(p, frame, {marks: choice === 'sync' ? Object.fromEntries(syncopes(p).map(i => [i, 'wrong'])) : {}});
    }
  },
  {
    id: 'SY-L2', kind: 'pattern', mode: 'edit', bpm: BPM, per: 2, hold: true, start: [...EVEN],
    title: 'Перенеси звук між долі.',
    lead: 'Вимкни звук на долі й увімкни його на «і» перед нею. Потім послухай.',
    prompt: 'Торкнися клітинок. Звук не пролунає, доки ти не натиснеш «Послухати».',
    after: (api, pattern) => {
      const n = syncopes(pattern).length;
      return n ? `Синкоп: ${n}. Звук на «і» тягнеться через долю — наголос між кроками пульсу.` : 'Поки всі звуки стоять на долях або коротко на «і». Спробуй, щоб після звуку на «і» доля була порожня.';
    },
    picture: (api, frame, {pattern}) => board(pattern, frame, {caption: 'Синкопа: звук на «і», а наступна доля — порожня'})
  },
  {
    id: 'SY-L3', kind: 'echo', pattern: S01, bpm: BPM, hold: true, grid: 'show', scene: SCENE,
    title: 'Повтори синкопу під пульс.',
    lead: 'Тримай пульс про себе, а удар став між кроками.'
  }
];

/* ---------------- practice ---------------- */

const GRID = ['show', 'count', 'none'];
const GRID_LEAD = {show: 'Сітка з пульсом видна весь час.', count: 'Сітка зникне після відліку.', none: 'Без сітки. Вона з’явиться після спроби.'};

const guided = p => p.guided.map((pattern, i) => ({
  id: 'SY-G' + (i + 1), kind: 'echo', pattern, bpm: BPM, hold: true, grid: GRID[i], scene: SCENE,
  title: 'Послухай і повтори синкопований ритм.', lead: GRID_LEAD[GRID[i]]
}));
const independent = p => p.items.map((pattern, i) => ({
  id: 'SY-I0' + (i + 1), kind: 'echo', graded: true, pattern, bpm: BPM, hold: true, grid: 'none', scene: SCENE,
  title: 'Повтори ритм на два такти.',
  lead: 'Новий малюнок. Зараховується перша спроба відстукати.'
}));

/* ---------------- mission: pulse and rhythm apart ---------------- */

/** Authored syncopated theme (2 bars, 4/4) with its rhythm as cells. */
const THEME = [[60, 0.5], [64, 1], [67, 1], [64, 1], [62, 0.5], [65, 0.5], [69, 1], [72, 1], [67, 1.5]];
const themeCells = () => {
  const cells = Array(16).fill(0);
  let q = 0;
  for (const [, d] of THEME) { cells[Math.round(q * 2)] = 1; q += d; }
  return cells;
};

function pulseRun() {
  const mel = line(THEME, {bpm: BPM});
  const events = [];
  for (let b = 0; b < 4; b++) events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b === 0 ? 0.62 : 0.48, role: 'beat'});
  events.push(...mel.events.map(e => ({...e, at: e.at + 4 * T})));
  const score = makeScore(events, (4 + 8) * T + 0.4);
  return {score, T, countIn: 4, targets: Array.from({length: 8}, (_, b) => (4 + b) * T)};
}

const mission = () => [
  {
    id: 'SY-M1', kind: 'tap', graded: true,
    title: 'Тема з синкопами: відстукай пульс.',
    lead: 'Після відліку мелодія звучить, а ти тримаєш рівний пульс — по одному натисканню на кожну долю.',
    run: () => pulseRun(),
    explain: r => (r?.correct ? 'Пульс рівний, хоча мелодія весь час вступає між долями.' : 'Не йди за мелодією: вона стрибає між долями, а пульс — рівний.'),
    art: (api, frame, {result, running}) => {
      const playing = frame && frame.name === 'tap';
      const taps = !running && result ? {list: result.taps, matched: (result.matched ?? []).map(m => m.tap)} : null;
      return picture({id: 'v5sym', course: C, scene: 'desk', frame: playing ? {...frame, time: frame.time - 4 * T} : null,
        cells: {pattern: Array.from({length: 16}, (_, i) => (i % 2 === 0 ? 1 : 0)), per: 2, bpm: BPM, barEvery: 8, taps: taps && {...taps, list: taps.list.map(t => t - 4 * T), matched: taps.matched.map(t => t - 4 * T)}, tapsLabel: 'Твій пульс', cursor: Boolean(playing)},
        caption: playing && frame.time < 4 * T ? 'Відлік: чотири удари' : 'Пульс: вісім рівних кроків'});
    }
  },
  {
    id: 'SY-M2', kind: 'echo', graded: true, pattern: themeCells(), bpm: BPM, hold: true, grid: 'count', scene: 'desk',
    title: 'Тепер — ритм самої теми.',
    lead: 'Послухай ритм теми, потім відстукай кожен звук. Пульс тримай про себе.'
  }
];

/* ---------------- plan ---------------- */

/** Two-beat blocks: quarters, the syncope «коротко-довго-коротко», eighths + quarter, a half. */
const BLOCK = {qq: [1, 0, 1, 0], sync: [1, 1, 0, 1], eeq: [1, 1, 1, 0], h: [1, 0, 0, 0]};

function twoBars(r) {
  for (let guard = 0; guard < 200; guard++) {
    const names = Array.from({length: 4}, (_, k) => (k === 3 ? (r() < 0.5 ? 'h' : 'qq') : ['qq', 'sync', 'eeq', 'sync'][Math.floor(r() * 4)]));
    if (names.filter(n => n === 'sync').length >= 2) return names.flatMap(n => BLOCK[n]);
  }
  return [...BLOCK.sync, ...BLOCK.qq, ...BLOCK.sync, ...BLOCK.h];
}

export function plan(seed) {
  const {r} = picker(seed, 0x53c);
  return {
    items: [twoBars(r), twoBars(r), twoBars(r)],
    guided: [S01, [...BLOCK.qq, ...BLOCK.sync], [...BLOCK.sync, ...BLOCK.sync]]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'синкопи', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Навчальний регтайм', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути різницю між рівними звуками й синкопою та перенести звук між долі.',
    guided: 'Повторювати синкопи, коли сітка зникає.',
    independent: 'Три нові ритми на два такти. Зараховується перша спроба.',
    mission: 'Окремо утримати пульс під синкопованою темою і відстукати її ритм.',
    outro: 'Почути синкопу в регтаймі: права рука між кроками лівої.'
  },
  help: {
    default: 'Тримай пульс, а удар став між кроками. Не вирівнюй звук на долю.',
    mission: 'Спершу пульс: рахуй «раз, два, три, чотири» рівно, хай мелодія стрибає.'
  },
  adviceWeak: 'Порада: рахуй уголос «раз-і-два-і» і плескай на «і» — так синкопа не з’їде на долю.'
});
