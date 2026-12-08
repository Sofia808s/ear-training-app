/**
 * 4.5 «Почуй бас» (hear-bass) — V5 contract LESSONS/4_5.
 * Goal: follow the lowest voice. The bass is the lowest real sound; it can
 * move while the upper notes stay. Typical error: following the melody.
 * Composition: a separate low sound lane under the chords (the bass staff
 * apart from the upper voices).
 *
 * Close-up (ред. 2): Pachelbel's ground D–A–B–F♯–G–D–G–A is not a stepwise
 * descending bass — it leaps (fourth down, second up) while the violin above
 * descends by steps F♯–E–D–C♯–B–A–B–C♯. That contrast is the feature.
 */
import {defineLesson} from '../define.js';
import {picker, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'hear-bass';
const C = 4;
const SCENE = 'window';
const MOVES = {down: 'вниз', up: 'вгору', same: 'на місці'};
const CONTOURS = ['down-down', 'up-up', 'down-up', 'up-down'];
const CONTOUR_LABEL = {'down-down': 'Вниз, вниз', 'up-up': 'Вгору, вгору', 'down-up': 'Вниз, вгору', 'up-down': 'Вгору, вниз'};
const NAME = {36: 'До', 38: 'Ре', 40: 'Мі', 41: 'Фа', 43: 'Соль', 45: 'Ля', 47: 'Сі', 48: 'До', 50: 'Ре', 52: 'Мі', 53: 'Фа', 55: 'Соль'};

/** Chords with a separate bass: [{bass, upper: [midi]}]; one chord per `length` s. */
function voiced(list, {length = 1.5, gap = 0.2, solo = null} = {}) {
  const events = [];
  list.forEach((c, i) => {
    const at = i * (length + gap);
    if (solo !== 'upper') events.push({at, duration: length, notes: [c.bass], velocity: 0.78, role: 'bass', q: i * 2, qd: 2, chord: i});
    if (solo !== 'bass') events.push({at, duration: length, notes: c.upper, velocity: VELOCITY.melody * 0.85, role: 'upper', q: i * 2, qd: 2, chord: i});
  });
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, list.length * (length + gap));
}

/** Two staves: upper voices (treble) and the bass (bass clef), the bass lane lit in lavender when `light`. */
function bassView(sc, {frame = null, light = true, hideBass = false, hideUpper = false, caption = '', title, subtitle, id = 'v5hb', scene = SCENE, marks = {}} = {}) {
  const up = sc.events.filter(e => e.role === 'upper'), bass = sc.events.filter(e => e.role === 'bass');
  const beats = Math.max(2, Math.ceil(Math.max(...sc.events.map(e => e.q + e.qd))));
  return picture({
    id, course: C, scene, frame, events: sc.events, title, subtitle,
    minis: {followFrame: true, items: [
      {label: 'Верхні голоси', events: up.length ? up : bass, meter: [beats, 4], bars: 1, line: false, hide: hideUpper || !up.length},
      {label: light ? 'Бас ▸' : 'Бас', events: bass.length ? bass : up, meter: [beats, 4], bars: 1, clef: 'bass', line: light, hide: hideBass || !bass.length, marks}
    ]},
    caption
  });
}

/* ---------------- material ---------------- */

const S01 = [{bass: 48, upper: [64, 67, 72]}, {bass: 47, upper: [62, 67, 74]}, {bass: 48, upper: [64, 67, 72]}];

/* ---------------- stories ---------------- */

function intro() {
  const sc = voiced(S01, {length: 1.8});
  return story(ID, 'intro', [
    part('Три акорди. Верх майже стоїть.', sc, f => bassView(sc, {frame: f, light: false}), {length: 7}),
    part('А внизу бас іде: До — Сі — До.', voiced(S01, {length: 1.8, solo: 'bass'}), f => bassView(voiced(S01, {length: 1.8, solo: 'bass'}), {frame: f}), {length: 7}),
    part('Бас — найнижчий звук. Він може рухатися, коли верх стоїть.', sc, f => bassView(sc, {frame: f, caption: 'Бас: До — Сі — До'}), {length: 7})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('pachelbelCanon', {staves: ['treble', 'bass'], until: 16});
  const ev = score.events;
  const bass = ev.filter(e => e.staff === 'bass'), violin = ev.filter(e => e.staff === 'treble').map(e => ({...e, q: e.q - 8}));
  const base = {id: 'v5ohb', course: C, scene: 'stand', title: meta.title, subtitle: 'Й. Пахельбель'};
  const minis = (frame, marked) => ({followFrame: true, items: [
    {label: 'Перша скрипка: кроками вниз', events: violin, meter: [4, 4], bars: 2, fifths: 2, line: marked, clef: 'treble'},
    {label: 'Бас: кварта вниз, секунда вгору', events: bass, meter: [4, 4], bars: 4, fifths: 2, line: marked, clef: 'bass'}
  ]});
  return story(ID, 'outro', [
    part('Пахельбель, Канон ре мажор. Спершу звучить лише бас.', score, f => picture({...base, frame: f, events: ev, minis: minis(f, false)}), {length: 14, tail: 1.6}),
    part('Бас стрибає: Ре — Ля — Сі — Фа♯ — Соль — Ре — Соль — Ля.', null, () => picture({...base, events: [], minis: minis(null, true), caption: 'Кварта вниз, секунда вгору — і знову'}), {length: 8}),
    part('А скрипка спускається кроками: Фа♯ — Мі — Ре — До♯… Почуй обидві лінії.', score, f => picture({...base, frame: f, events: ev, minis: minis(f, true)}), {length: 14, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const SOLO = {
  all: {label: 'Усі голоси', solo: null, after: 'Разом: верх майже не рухається, а щось унизу змінюється.'},
  bass: {label: 'Лише бас', solo: 'bass', after: 'Бас окремо: До — Сі — До. Крок униз і назад.'},
  upper: {label: 'Лише верхні', solo: 'upper', after: 'Верхні голоси: Мі і Соль стоять, до них додається До або Ре.'}
};
const UNDER = {
  c: {label: 'Бас До', bass: 48, after: 'Під Мі–Соль–До бас До: До мажорний тризвук.'},
  a: {label: 'Бас Ля', bass: 45, after: 'Той самий верх, бас Ля: тепер звучить ля мінорний септакорд.'},
  f: {label: 'Бас Фа', bass: 41, after: 'Бас Фа: верх не змінився, а гармонія — так. Бас вирішує, який це акорд.'}
};

const LAB = [
  {
    id: 'HB-L1', kind: 'explore', need: 3,
    title: 'Вимкни верхні голоси.',
    lead: 'Простеж бас окремо, потім поверни верх.',
    prompt: 'Почни з усіх голосів.',
    options: Object.entries(SOLO).map(([id, o]) => ({id, label: o.label, build: () => voiced(S01, {length: 1.6, solo: o.solo}), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = SOLO[choice ?? 'all'];
      return bassView(voiced(S01, {length: 1.6, solo: o.solo}), {frame, hideUpper: o.solo === 'bass', hideBass: o.solo === 'upper'});
    }
  },
  {
    id: 'HB-L2', kind: 'explore', need: 3,
    title: 'Пересунь бас під тими самими звуками.',
    lead: 'Верх — Мі, Соль, До. Змінюється лише нижній звук.',
    prompt: 'Почни з басу До.',
    options: Object.entries(UNDER).map(([id, o]) => ({id, label: o.label, build: () => voiced([{bass: o.bass, upper: [64, 67, 72]}], {length: 2.4}), after: o.after})),
    picture: (api, frame, {choice}) => bassView(voiced([{bass: UNDER[choice ?? 'c'].bass, upper: [64, 67, 72]}], {length: 2.4}), {frame})
  },
  {
    id: 'HB-L3', kind: 'choice', neutral: true,
    title: 'Мелодія йде вгору. А бас?',
    lead: 'Слухай нижче, ніж мелодія.',
    listen: {label: 'Послухати', build: () => voiced(TRAP, {length: 1.4})},
    options: Object.entries(MOVES).map(([id, label]) => ({id, label: label[0].toUpperCase() + label.slice(1)})), answer: 'down',
    explain: () => 'Верхній голос піднімається Мі — Фа — Соль, а бас спускається До — Сі — Ля. Вони рухаються протилежно.',
    art: (api, frame, {answered}) => (answered ? bassView(voiced(TRAP, {length: 1.4})) : picture({id: 'v5hbn', course: C, scene: SCENE, frame, neutral: 'Три акорди'}))
  }
];

const TRAP = [{bass: 48, upper: [55, 60, 64]}, {bass: 47, upper: [55, 62, 65]}, {bass: 45, upper: [57, 60, 67]}];

/* ---------------- practice ---------------- */

/** Bass lines (three notes) with an upper voice that often moves the other way. */
const LINES = {
  'down-down': [[48, 47, 45], [52, 50, 48], [55, 53, 52], [50, 48, 47]],
  'up-up': [[48, 50, 52], [45, 47, 48], [43, 45, 47], [41, 43, 45]],
  'down-up': [[48, 43, 45], [52, 48, 50], [50, 43, 48], [48, 41, 43]],
  'up-down': [[43, 48, 45], [45, 50, 48], [41, 48, 43], [48, 52, 47]]
};
const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Closed-position voicings (55–79) of the C-major triad built on the bass note. */
function voicings(bass) {
  const i = SCALE.indexOf(((bass % 12) + 12) % 12);
  const pcs = [0, 2, 4].map(k => SCALE[(i + k) % 7]);
  const out = [];
  for (let low = 55; low <= 70; low++) {
    if (!pcs.includes(low % 12)) continue;
    const v = [low];
    while (v.length < 3) { let m = v.at(-1) + 1; while (!pcs.includes(m % 12) || v.some(x => x % 12 === m % 12)) m++; v.push(m); }
    if (v[2] <= 79) out.push(v);
  }
  return out;
}

/**
 * Chords over a bass line. With `contrary` the top voice moves against the
 * bass (the typical trap: following the melody); otherwise it moves by the
 * smallest step.
 */
function lineChords(basses, contrary) {
  const out = [];
  basses.forEach((b, i) => {
    const vs = voicings(b);
    let pick = vs[Math.floor(vs.length / 2)];
    if (i > 0) {
      const prevTop = out[i - 1].upper[2], dir = Math.sign(b - basses[i - 1]);
      const want = contrary ? vs.filter(v => Math.sign(v[2] - prevTop) === -dir) : vs;
      const pool = want.length ? want : vs;
      pick = pool.reduce((best, v) => (Math.abs(v[2] - prevTop) < Math.abs(best[2] - prevTop) ? v : best));
    }
    out.push({bass: b, upper: pick});
  });
  return out;
}

const GUIDE = [
  {lead: 'Бас підсвічено лавандою.', light: true},
  {lead: 'Видно обидві лінії, бас без підсвітки.', light: false},
  {lead: 'Лише слух. Лінії покажемо після відповіді.', hide: true}
];

function contourItem(id, it, {graded, mode: m}) {
  const list = lineChords(it.basses, it.contrary);
  const sc = voiced(list, {length: 1.5});
  const names = it.basses.map(b => NAME[b] ?? '').join(' — ');
  return {
    id, kind: 'choice', graded, title: 'Куди рухається бас?',
    lead: graded ? 'Нова послідовність. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: CONTOURS.map(c => ({id: c, label: CONTOUR_LABEL[c]})), answer: it.contour,
    explain: () => `Бас: ${names} — ${CONTOUR_LABEL[it.contour].toLowerCase()}.`,
    after: [{label: 'Лише бас', build: () => voiced(list, {length: 1.5, solo: 'bass'})}],
    art: (api, frame, {answered}) => {
      if (answered) return bassView(sc, {caption: `Бас: ${names}`});
      if (!graded && !m.hide) return bassView(sc, {frame, light: m.light});
      return picture({id: 'v5hbn', course: C, scene: SCENE, frame, neutral: 'Три акорди'});
    }
  };
}

const guided = p => p.guided.map((it, i) => contourItem('HB-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => contourItem('HB-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the line of the Canon's bass ---------------- */

/** First bar of the ground (D A B F♯) and the second (G D G A), and two wrong drawings each. */
const BARS = [
  {title: 'Такт 1', real: [50, 45, 47, 42], fakes: [[50, 49, 47, 45], [50, 57, 55, 59]], from: 0},
  {title: 'Такт 2', real: [43, 38, 43, 45], fakes: [[43, 45, 47, 45], [43, 41, 40, 38]], from: 4}
];
const LETTERS = ['А', 'Б', 'В'];

function mission(p) {
  const {score} = fromRepertoire('pachelbelCanon', {staves: ['treble', 'bass'], until: 8});
  return BARS.map((b, n) => {
    const order = p.orders[n];
    const lines = order.map(k => (k === 0 ? b.real : b.fakes[k - 1]));
    const answer = order.indexOf(0);
    const ev = notes => notes.map((m, i) => ({at: i, duration: 1, notes: [m], q: i, qd: 1, index: i}));
    const sc = fromBar(score, b.from);
    return {
      id: 'HB-M' + (n + 1), kind: 'choice', graded: true,
      title: `Канон Пахельбеля, ${b.title.toLowerCase()}: яка лінія басу?`,
      lead: 'Тут звучить лише бас. Порівняй з трьома записами.',
      listen: {label: 'Послухати бас', build: () => sc},
      options: LETTERS.map((l, i) => ({id: i, label: `Запис ${l}`})), answer,
      explain: () => `Запис ${LETTERS[answer]}: ${b.real.map(m => NAME[m] ?? (m === 42 ? 'Фа♯' : '')).join(' — ')}. Бас стрибає: кварта вниз, секунда вгору.`,
      art: (api, frame, {answered}) => picture({id: 'v5hbm', course: C, scene: 'stand', frame, events: sc.events, title: 'Канон ре мажор', subtitle: 'Й. Пахельбель',
        minis: {items: lines.map((l, i) => ({label: `Запис ${LETTERS[i]}`, events: ev(l), meter: [4, 4], bars: 1, clef: 'bass', fifths: 2, line: true, state: answered ? (i === answer ? 'right' : null) : null}))}})
    };
  });
}

/** The Canon's bass from quarter `from` for four quarters (the opening bars are bass alone). */
function fromBar(score, from) {
  const list = score.events.filter(e => e.staff === 'bass' && e.q >= from && e.q < from + 4);
  const t0 = list[0].at;
  return makeScore(list.map((e, i) => ({...e, at: e.at - t0, q: e.q - from, index: i})), list.at(-1).at - t0 + list.at(-1).duration + 0.4);
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x45a);
  const contours = shuffle([...CONTOURS, ...shuffle(CONTOURS).slice(0, 2)]);
  const items = contours.map(contour => ({contour, basses: pick(LINES[contour]), contrary: r() < 0.6}));
  return {
    items,
    guided: ['down-up', 'up-down', 'down-down'].map(contour => ({contour, basses: LINES[contour][0], contrary: true})),
    orders: [shuffle([0, 1, 2]), shuffle([0, 1, 2])]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'harmony', practiceLabel: 'рух басу', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Канон ре мажор', by: 'Й. Пахельбель'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Простежити бас окремо й пересунути його під тими самими верхніми звуками.',
    guided: 'Чути рух басу, коли підсвітка зникає.',
    independent: 'Шість нових послідовностей. Зараховується перша відповідь.',
    mission: 'Знайти запис справжньої лінії басу в Каноні Пахельбеля.',
    outro: 'Почути, як бас стрибає, а скрипка йде кроками.'
  },
  help: {
    default: 'Слухай нижче, ніж мелодія. Заспівай найнижчий звук кожного акорду.',
    mission: 'Бас починає з Ре. Наступний звук нижчий чи вищий?'
  },
  adviceWeak: 'Порада: спершу натисни «Лише бас», заспівай три звуки, а потім слухай їх у всіх голосах.'
});
