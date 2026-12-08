/**
 * 6.3 «Гармонічний слух» (musician-harmony) — V5 contract LESSONS/6_3.
 * Goal: the quality and the function of chords.
 * Explanation: structure (what the chord is built of) and role (what it does
 * in the key) are different features: Соль мажор is D in До мажор and T in
 * Соль мажор — the same chord, two roles.
 * S01: C, Am/C, F, G7, C.
 * Lab: one chord in two functions; then the layers of one progression —
 * the bass alone, the chords in root position (quality), the functions.
 * Guided: with labels → without (quality, function, position).
 * Independent: the full pool — seven qualities, functions, positions.
 * Typical error: aug and maj7 confused — whenever one is the answer, the
 * other is an option, and the help says «Спочатку тризвук, потім додатковий звук».
 * Mission: the harmonic map of a new progression; bass position, quality and
 * function are separate graded steps, the map fills cell by cell.
 * Close-up: Chopin op. 28 (another prelude than No. 20) is not checked
 * against a score in this build: an authored prelude with its map (blocker).
 */
import {defineLesson} from '../define.js';
import {picker, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {chord, chordView, brokenThenBlock, rootsFor} from '../chords.js';
import {degreeName, voiceFull, keyTitle} from '../harmony.js';

const ID = 'musician-harmony';
const C = 6;
const SCENE = 'table';

/* ---------------- material ---------------- */

const QUALITY = {
  major: {label: 'Мажорний тризвук', cell: 'мажор', text: 'велика терція, потім мала'},
  minor: {label: 'Мінорний тризвук', cell: 'мінор', text: 'мала терція, потім велика'},
  dim: {label: 'Зменшений тризвук', cell: 'зменш.', text: 'дві малі терції'},
  aug: {label: 'Збільшений тризвук', cell: 'збільш.', text: 'дві великі терції — лише три звуки'},
  dom7: {label: 'Домінантсептакорд', cell: 'D7', text: 'мажорний тризвук і мала септима'},
  maj7: {label: 'Великий мажорний септакорд', cell: 'вел. 7', text: 'мажорний тризвук і велика септима — чотири звуки'},
  min7: {label: 'Малий мінорний септакорд', cell: 'мін. 7', text: 'мінорний тризвук і мала септима'}
};
const POSITION = ['Основний вид', 'Перше обернення', 'Друге обернення'];
const POSITION_TEXT = ['у басі основа', 'у басі терція', 'у басі квінта'];
const FN = {1: 'T', 2: 'S', 4: 'S', 5: 'D'};
const FN_TEXT = {T: 'тоніка — опора, дім', S: 'субдомінанта — рух від дому', D: 'домінанта — напруга, що веде додому'};
const FN_OPTIONS = ['T', 'S', 'D'].map(id => ({id, label: {T: 'T — тоніка', S: 'S — субдомінанта', D: 'D — домінанта'}[id]}));

/** Upper tones of a four-part voicing per quality (sevenths keep root, third and seventh). */
const UPPER = {dom7: [0, 1, 3], maj7: [1, 2, 3], min7: [1, 2, 3]};

/**
 * A progression in a major key: [{deg, q, inv}] → chords, voicings, a score
 * whose events carry `chord` and `role` (bass | upper), and the map layers.
 */
function realize(tonic, spec, {length = 1.4} = {}) {
  let near = 74;
  const chords = spec.map(s => {
    const c = chord(degreeName(tonic, s.deg) + '4', s.q);
    const v = voiceFull(c, {upper: UPPER[s.q] ?? [0, 1, 2], bassTone: s.inv ?? 0, near});
    near = v.upper.at(-1).midi;
    return {...s, c, v};
  });
  const events = [];
  let at = 0;
  chords.forEach((x, k) => {
    const len = k === chords.length - 1 ? 2 : length;
    events.push({at, duration: len, notes: [x.v.bass.midi], names: [x.v.bass.name], velocity: 0.8, role: 'bass', chord: k, q: k * 2, qd: 2});
    events.push({at, duration: len, notes: x.v.upper.map(u => u.midi), names: x.v.upper.map(u => u.name), velocity: VELOCITY.melody, role: 'upper', chord: k, q: k * 2, qd: 2});
    at += len + 0.2;
  });
  events.forEach((e, i) => { e.index = i; });
  return {
    tonic, chords, score: makeScore(events, at),
    layers: {
      bass: chords.map(x => x.c.uk[x.inv ?? 0]),
      quality: chords.map(x => QUALITY[x.q].cell),
      fn: chords.map(x => FN[x.deg] ?? '')
    }
  };
}

/** Only the bass, or the chords in root position (quality without inversion). */
function layerScore(P, which) {
  if (which === 'root') return realize(P.tonic, P.chords.map(x => ({deg: x.deg, q: x.q, inv: 0}))).score;
  if (which !== 'bass' && which !== 'upper') return P.score;
  const events = P.score.events.filter(e => which === 'all' || e.role === which).map((e, i) => ({...e, index: i}));
  return makeScore(events, P.score.duration);
}

/**
 * The harmonic map: upper voices and bass on two small staves, the layers as
 * rows. `show` lists visible rows; `cells` overrides cells ('?' asks).
 */
function mapView(P, o = {}) {
  const up = P.score.events.filter(e => e.role === 'upper'), bass = P.score.events.filter(e => e.role === 'bass');
  const n = P.chords.length;
  const row = (key, label) => ({label, cells: o.cells?.[key] ?? P.layers[key], hidden: !(o.show ?? []).includes(key), state: o.states?.[key] ?? null});
  return picture({
    id: o.id ?? 'v5mh', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: o.events ?? P.score.events,
    title: o.title ?? `Гармонічна карта · ${keyTitle(P.tonic)}`, subtitle: o.subtitle,
    minis: o.staves === false ? null : {followFrame: true, items: [
      {label: 'Верхні голоси', events: up, meter: [n * 2, 4], bars: 1, line: false, hide: o.hideNotes, marks: o.marks ?? {}},
      {label: 'Бас', events: bass, meter: [n * 2, 4], bars: 1, clef: 'bass', line: Boolean(o.bassLine), hide: o.hideNotes}
    ]},
    map: {rows: [row('bass', 'Бас'), row('quality', 'Якість'), row('fn', 'Функція')], columns: n},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

const S01 = [{deg: 1, q: 'major'}, {deg: 6, q: 'minor', inv: 1}, {deg: 4, q: 'major'}, {deg: 5, q: 'dom7'}, {deg: 1, q: 'major'}];

function intro() {
  const P = realize('C', S01);
  const fnCells = {fn: ['T', '', 'S', 'D', 'T']};
  return story(ID, 'intro', [
    part('П’ять акордів. Спершу просто послухай.', P.score, f => mapView(P, {frame: f, title: 'Гармонічна карта'}), {length: 9, tail: 1}),
    part('Будова: мажор, мінор з До в басі, мажор, D7, мажор.', P.score, f => mapView(P, {frame: f, show: ['bass', 'quality']}), {length: 9, tail: 1}),
    part('Роль: дім, рух, напруга, повернення. Будова й роль — різні ознаки.', P.score, f => mapView(P, {frame: f, show: ['bass', 'quality', 'fn'], cells: fnCells}), {length: 9, tail: 1.4})
  ]);
}

/**
 * Authored prelude (До мажор, 4/4, one chord per half bar, 8 chords):
 * I – IV – V6 – I – ii7 – V7 – I6 – I. Each chord is an upper block over its
 * bass; the map shows the bass, the quality and the function.
 */
const PRELUDE = [
  {deg: 1, q: 'major'}, {deg: 4, q: 'major'}, {deg: 5, q: 'major', inv: 1}, {deg: 1, q: 'major'},
  {deg: 2, q: 'min7'}, {deg: 5, q: 'dom7'}, {deg: 1, q: 'major', inv: 1}, {deg: 1, q: 'major'}
];
function outro() {
  const P = realize('C', PRELUDE, {length: 1.5});
  const base = {id: 'v5omh', scene: 'stand', title: 'Прелюдія-хорал', subtitle: AUTHORED};
  return story(ID, 'outro', [
    part('Навчальна прелюдія. Послухай її цілком.', P.score, f => mapView(P, {...base, frame: f}), {length: 14, tail: 1.6}),
    part('Карта: бас, якість і функція кожного акорду. Будова й роль читаються окремо.', null,
      () => mapView(P, {...base, show: ['bass', 'quality', 'fn']}), {length: 10}),
    part('Почуй ще раз і стеж за картою.', P.score, f => mapView(P, {...base, frame: f, show: ['bass', 'quality', 'fn']}), {length: 14, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

/** Соль мажор as D (До мажор: C–F–G) and as T (Соль мажор: C–D–G). */
const ROLES = {
  inC: {label: 'У До мажорі', tonic: 'C', spec: [{deg: 1, q: 'major'}, {deg: 4, q: 'major'}, {deg: 5, q: 'major'}],
    after: 'Соль мажор — D: напруга, хочеться далі, до До.'},
  inG: {label: 'У Соль мажорі', tonic: 'G', spec: [{deg: 4, q: 'major'}, {deg: 5, q: 'major'}, {deg: 1, q: 'major'}],
    after: 'Той самий Соль мажор — T: опора, музика вдома.'}
};

const LAYERS = {
  all: {label: 'Цілком', show: ['bass', 'quality', 'fn'], after: 'Усі шари разом: бас, якість і функція.'},
  bass: {label: 'Бас окремо', show: ['bass'], after: 'Лише бас: До — До — Фа — Соль — До. Другий акорд має До в басі.'},
  root: {label: 'Якість', show: ['quality'], after: 'Акорди в основному виді: мажор, мінор, мажор, D7, мажор.'},
  fn: {label: 'Функції', show: ['fn'], after: 'Ролі в До мажорі: T — S — D — T. Ля мінор тут лише прикрашає тоніку.'}
};

const LAB = [
  {
    id: 'MH-L1', kind: 'explore', need: 2,
    title: 'Той самий акорд — дві ролі.',
    lead: 'Обидва рази останнім звучить Соль мажор. Послухай, що він робить.',
    prompt: 'Порівняй дві тональності.',
    options: Object.entries(ROLES).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => realize(o.tonic, o.spec).score})),
    picture: (api, frame, {choice}) => {
      const o = ROLES[choice ?? 'inC'];
      const P = realize(o.tonic, o.spec);
      return choice
        ? mapView(P, {frame, show: ['quality', 'fn'], marks: {2: 'focus'}, caption: choice === 'inC' ? 'Соль мажор = D' : 'Соль мажор = T'})
        : mapView(P, {hideNotes: true, show: [], title: 'Соль мажор у двох тональностях'});
    }
  },
  {
    id: 'MH-L2', kind: 'explore', need: 4,
    title: 'Розклади гармонію на шари.',
    lead: 'Одна послідовність. Кожна кнопка вмикає один шар.',
    prompt: 'Почни з басу.',
    options: Object.entries(LAYERS).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => layerScore(realize('C', S01), id)})),
    picture: (api, frame, {choice}) => {
      const P = realize('C', S01);
      if (!choice) return mapView(P, {show: [], hideNotes: true});
      const sc = layerScore(P, choice);
      return mapView(P, {frame, events: sc.events, show: LAYERS[choice].show, bassLine: choice === 'bass', cells: {fn: ['T', '', 'S', 'D', 'T']}});
    }
  },
  {
    id: 'MH-L3', kind: 'choice', neutral: true,
    title: 'Три звуки чи чотири?',
    lead: 'Спочатку почуй тризвук, потім — чи є додатковий звук.',
    listen: {label: 'Послухати акорд', build: () => brokenThenBlock(chord('F4', 'maj7'))},
    options: ['aug', 'maj7', 'dom7'].map(id => ({id, label: QUALITY[id].label})), answer: 'maj7',
    explain: () => 'Фа–Ля–До — мажорний тризвук, а над ним Мі: велика септима. Це великий мажорний септакорд, а не збільшений тризвук.',
    art: (api, frame, {answered}) => {
      const c = chord('F4', 'maj7');
      return chordView(brokenThenBlock(c), [c], {course: C, scene: SCENE, id: 'v5mhc', frame, hide: !answered, names: answered, gaps: answered, stack: answered ? true : false});
    }
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Підписи видно: терції, бас і ролі. Звір їх зі слухом.', support: 'labels'},
  {lead: 'Ноти без підписів. Слухай і назви шар.', support: 'notes'},
  {lead: 'Лише слух. Підписи покажемо після відповіді.', support: null}
];

/** Quality options: the answer, its twin (aug ↔ maj7), then neighbours. */
function qualityOptions(q, shuffle) {
  const twin = {aug: 'maj7', maj7: 'aug', dom7: 'maj7', min7: 'dom7', major: 'minor', minor: 'major', dim: 'minor'}[q];
  const rest = shuffle(Object.keys(QUALITY).filter(x => x !== q && x !== twin));
  return Object.keys(QUALITY).filter(x => [q, twin, ...rest.slice(0, 2)].includes(x)).map(id => ({id, label: QUALITY[id].label}));
}

function qualityItem(id, it, graded, m) {
  const c = chord(it.root, it.q);
  const sc = brokenThenBlock(c);
  const v = o => chordView(sc, [c], {course: C, scene: SCENE, id: 'v5mhq', ...o});
  return {
    id, kind: 'choice', graded, title: 'Будова: який акорд?',
    lead: graded ? 'Новий акорд. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати акорд', build: () => sc},
    options: it.options, answer: it.q,
    explain: () => `${QUALITY[it.q].label}: ${QUALITY[it.q].text}.`,
    art: (api, frame, {answered}) => {
      if (answered) return v({frame, gaps: true});
      if (!graded && m.support === 'labels') return v({frame, gaps: true, names: false});
      if (!graded && m.support === 'notes') return v({frame, gaps: false, names: false, stack: false});
      return v({frame, hide: true, stack: false});
    }
  };
}

function functionItem(id, it, graded, m) {
  const P = realize(it.tonic, it.spec);
  const ask = it.ask;
  const fnCells = P.layers.fn.map((x, k) => (k === ask ? '?' : ''));
  return {
    id, kind: 'choice', graded, title: `Роль: що робить ${ask + 1}-й акорд?`,
    lead: graded ? 'Нова послідовність. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати послідовність', build: () => P.score},
    options: FN_OPTIONS, answer: P.layers.fn[ask],
    explain: () => `${ask + 1}-й акорд — ${P.layers.fn[ask]}: ${FN_TEXT[P.layers.fn[ask]]} у тональності ${keyTitle(it.tonic)}.`,
    art: (api, frame, {answered}) => {
      if (answered) return mapView(P, {frame, show: ['bass', 'quality', 'fn'], marks: {[ask]: 'focus'}});
      if (!graded && m.support === 'labels') return mapView(P, {frame, show: ['bass', 'quality', 'fn'], cells: {fn: P.layers.fn.map((x, k) => (k === ask ? '?' : x))}, marks: {[ask]: 'focus'}});
      if (!graded && m.support === 'notes') return mapView(P, {frame, show: ['fn'], cells: {fn: fnCells}, marks: {[ask]: 'focus'}});
      return mapView(P, {frame, show: ['fn'], cells: {fn: fnCells}, hideNotes: true});
    }
  };
}

function positionItem(id, it, graded, m) {
  const c = chord(it.root, it.q, {inversion: it.inv});
  // The chord, then its lowest note alone (the bass decides the position).
  const listen = makeScore([
    {at: 0, duration: 1.8, notes: c.notes, names: c.names, velocity: VELOCITY.melody, q: 0, qd: 2, index: 0},
    {at: 2.4, duration: 1.4, notes: [c.notes[0]], names: [c.names[0]], velocity: 0.8, q: 2, qd: 2, index: 1}
  ], 4);
  const v = o => chordView(listen, [c], {course: C, scene: SCENE, id: 'v5mhp', labels: [o.label ?? ''], ...o});
  return {
    id, kind: 'choice', graded, title: 'Бас: який вид акорду?',
    lead: graded ? 'Новий акорд. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати акорд, потім бас', build: () => listen},
    options: POSITION.map((label, k) => ({id: k, label})), answer: it.inv,
    explain: () => `${POSITION[it.inv]}: ${POSITION_TEXT[it.inv]} (${c.uk[0]}).`,
    art: (api, frame, {answered}) => {
      if (answered) return v({frame, label: POSITION[it.inv]});
      if (!graded && m.support === 'labels') return v({frame, gaps: true});
      if (!graded && m.support === 'notes') return v({frame, gaps: false, names: false, stack: false});
      return v({frame, hide: true, stack: false});
    }
  };
}

function item(id, it, {graded, mode: m}) {
  if (it.type === 'quality') return qualityItem(id, it, graded, m);
  if (it.type === 'function') return functionItem(id, it, graded, m);
  return positionItem(id, it, graded, m);
}

const guided = p => p.guided.map((it, i) => item('MH-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('MH-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the harmonic map ---------------- */

/** New progressions: what each step asks (chord indices). */
const MAPS = {
  a: {spec: [{deg: 1, q: 'major'}, {deg: 4, q: 'major', inv: 1}, {deg: 5, q: 'dom7'}, {deg: 1, q: 'major'}], inv: 1, qual: 2, fn: 1},
  b: {spec: [{deg: 1, q: 'major'}, {deg: 2, q: 'min7'}, {deg: 5, q: 'major', inv: 1}, {deg: 1, q: 'major'}], inv: 2, qual: 1, fn: 2},
  c: {spec: [{deg: 1, q: 'major', inv: 1}, {deg: 4, q: 'maj7'}, {deg: 5, q: 'dom7'}, {deg: 1, q: 'major'}], inv: 0, qual: 1, fn: 1}
};

function mission(p) {
  const {tonic, map} = p.mission;
  const M = MAPS[map];
  const P = realize(tonic, M.spec);
  const n = P.chords.length;
  const blank = () => Array(n).fill('');
  const ask = (k, key) => ({...Object.fromEntries(['bass', 'quality', 'fn'].map(r => [r, blank()])), [key]: blank().map((x, i) => (i === k ? '?' : ''))});
  const fill = (k, key, extra = {}) => ({...extra, [key]: (extra[key] ?? blank()).map((x, i) => (i === k ? P.layers[key][k] : x))});
  const invChord = P.chords[M.inv], qualChord = P.chords[M.qual];
  const after1 = fill(M.inv, 'bass');
  const after2 = fill(M.qual, 'quality', after1);
  const after3 = fill(M.fn, 'fn', after2);
  const view = (cells, o) => mapView(P, {show: ['bass', 'quality', 'fn'], cells, ...o});
  return [
    {
      id: 'MH-M1', kind: 'choice', graded: true,
      title: `Карта, шар 1: бас ${M.inv + 1}-го акорду`,
      lead: 'Нова послідовність. Слухай бас позначеного акорду: основа, терція чи квінта?',
      listen: {label: 'Послухати послідовність', build: () => P.score},
      options: POSITION.map((label, k) => ({id: k, label})), answer: invChord.inv ?? 0,
      explain: () => `${POSITION[invChord.inv ?? 0]}: у басі ${P.layers.bass[M.inv]}.`,
      art: (api, frame, {answered}) => view(answered ? after1 : ask(M.inv, 'bass'), {frame, marks: {[M.inv]: 'focus'}, hideNotes: !answered})
    },
    {
      id: 'MH-M2', kind: 'choice', graded: true,
      title: `Карта, шар 2: якість ${M.qual + 1}-го акорду`,
      lead: 'Спочатку тризвук, потім — чи є септима.',
      listen: {label: 'Послухати послідовність', build: () => P.score},
      options: qualityOptions(qualChord.q, list => list), answer: qualChord.q,
      explain: () => `${QUALITY[qualChord.q].label}: ${QUALITY[qualChord.q].text}.`,
      art: (api, frame, {answered}) => view(answered ? after2 : {bass: after1.bass, quality: ask(M.qual, 'quality').quality, fn: blank()}, {frame, marks: {[M.qual]: 'focus'}, hideNotes: !answered})
    },
    {
      id: 'MH-M3', kind: 'choice', graded: true,
      title: `Карта, шар 3: роль ${M.fn + 1}-го акорду`,
      lead: `Тональність ${keyTitle(tonic)}. Що робить позначений акорд?`,
      listen: {label: 'Послухати послідовність', build: () => P.score},
      options: FN_OPTIONS, answer: P.layers.fn[M.fn],
      explain: () => `${P.layers.fn[M.fn]}: ${FN_TEXT[P.layers.fn[M.fn]]}. Тепер карта має всі три шари.`,
      art: (api, frame, {answered}) => (answered
        ? mapView(P, {frame, show: ['bass', 'quality', 'fn'], marks: {[M.fn]: 'focus'}, caption: 'Повна карта: будова й роль кожного акорду'})
        : view({...after2, fn: ask(M.fn, 'fn').fn}, {frame, marks: {[M.fn]: 'focus'}, hideNotes: true}))
    }
  ];
}

/* ---------------- plan ---------------- */

const SHAPES = [['T', 'S', 'D', 'T'], ['T', 'S', 'T', 'D'], ['T', 'D', 'T', 'S']];
const DEG = {T: 1, S: 4, D: 5};
const KEYS = ['C', 'G', 'F', 'D', 'Bb', 'A'];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x63a);
  const quals = shuffle(Object.keys(QUALITY));
  const q3 = [quals[0], quals[1], pick(['aug', 'maj7'])].filter((q, i, a) => a.indexOf(q) === i);
  while (q3.length < 3) q3.push(quals.find(q => !q3.includes(q)));
  const qItem = q => {
    const roots = rootsFor([q]).filter(r => !['F#3', 'C#4', 'Db4', 'Ab3'].includes(r));
    return {type: 'quality', q, root: pick(roots), options: qualityOptions(q, shuffle)};
  };
  const keys = shuffle(KEYS);
  const fItem = (tonic, shapeIdx, ask) => ({type: 'function', tonic, spec: SHAPES[shapeIdx].map(f => ({deg: DEG[f], q: 'major'})), ask});
  const pItem = inv => ({type: 'position', root: pick(['C4', 'D4', 'F4', 'G4', 'A3']), q: pick(['major', 'minor']), inv});
  const fAsks = shuffle([1, 2, 3]);
  return {
    guided: [qItem(pick(['aug', 'maj7'])), fItem('G', 0, 2), pItem(pick([1, 2]))],
    items: shuffle([qItem(q3[0]), qItem(q3[1]), qItem(q3[2]),
      fItem(keys[0], pick([0, 1, 2]), fAsks[0]), fItem(keys[1], pick([0, 1, 2]), fAsks[1]),
      pItem(pick([0, 1, 2]))]),
    mission: {tonic: pick(['C', 'G', 'F', 'D']), map: pick(Object.keys(MAPS))}
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'harmony', practiceLabel: 'будова й роль акордів', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Прелюдія-хорал', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути той самий акорд у двох ролях і розкласти гармонію на шари.',
    guided: 'Розрізняти будову, бас і роль, коли підписи зникають.',
    independent: 'Шість завдань: якість, роль і вид акорду.',
    mission: 'Заповнити гармонічну карту нової послідовності, шар за шаром.',
    outro: 'Прочитати карту цілої прелюдії.'
  },
  help: {
    default: 'Спочатку тризвук, потім додатковий звук. Роль — окреме питання: дім, рух чи напруга?',
    mission: 'Один шар за раз: бас, потім будова, потім роль.'
  },
  adviceWeak: 'Порада: слухай акорд двічі — спершу будову (тризвук, септима), потім роль у тональності.'
});
