/**
 * 4.10 «Місія: чуємо гармонію» (harmony-mission) — V5 contract LESSONS/4_10.
 * Goal: chords + bass + the return to the support, heard layer by layer:
 * bass → third (major or minor) → top → direction (ending on T or D).
 * S01: C/E, F, G7, C. Typical error: haste — so each layer is its own step,
 * and the help always says «Почни з басу».
 * Composition: the harmonic map on a spread — the layers as rows, the chords
 * as columns; a row fills in only after its own answer.
 *
 * Close-up: Pachelbel's Canon (owner's choice between Pachelbel and Satie;
 * Satie already closes 4.6), mapped: bass, chord quality, degree.
 */
import {defineLesson} from '../define.js';
import {picker, compare, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {chord} from '../chords.js';
import {degreeName, voiceFull, keyTitle} from '../harmony.js';

const ID = 'harmony-mission';
const C = 4;
const SCENE = 'table';
const QUALITY_CELL = {major: 'мажор', minor: 'мінор', dom7: 'D7'};
const MOVE = {up: 'вгору', down: 'вниз', same: 'на місці'};

/* ---------------- material ---------------- */

/** Progressions as scale degrees: {deg, q, inv (bass tone)}. */
const PROGS = {
  s01: [{deg: 1, q: 'major', inv: 1}, {deg: 4, q: 'major', inv: 0}, {deg: 5, q: 'dom7', inv: 0}, {deg: 1, q: 'major', inv: 0}],
  a: [{deg: 1, q: 'major', inv: 0}, {deg: 6, q: 'minor', inv: 0}, {deg: 2, q: 'minor', inv: 1}, {deg: 5, q: 'major', inv: 0}],
  b: [{deg: 1, q: 'major', inv: 0}, {deg: 5, q: 'major', inv: 1}, {deg: 6, q: 'minor', inv: 0}, {deg: 5, q: 'major', inv: 0}],
  c: [{deg: 1, q: 'major', inv: 0}, {deg: 2, q: 'minor', inv: 0}, {deg: 5, q: 'dom7', inv: 0}, {deg: 1, q: 'major', inv: 0}],
  d: [{deg: 1, q: 'major', inv: 1}, {deg: 2, q: 'minor', inv: 0}, {deg: 5, q: 'dom7', inv: 0}, {deg: 1, q: 'major', inv: 0}],
  e: [{deg: 1, q: 'major', inv: 0}, {deg: 6, q: 'minor', inv: 0}, {deg: 4, q: 'major', inv: 0}, {deg: 5, q: 'major', inv: 0}]
};

/** A progression in a key: chords, voicings (top follows the previous top), the score and its layers. */
function realize(tonic, key) {
  const spec = PROGS[key];
  let near = 76;
  const chords = spec.map(s => {
    const c = chord(degreeName(tonic, s.deg) + '4', s.q);
    const v = voiceFull(c, {upper: s.q === 'dom7' ? [0, 1, 3] : [0, 1, 2], bassTone: s.inv, near});
    near = v.upper.at(-1).midi;
    return {...s, c, v};
  });
  const events = [];
  let at = 0;
  chords.forEach((x, k) => {
    const len = k === chords.length - 1 ? 2.0 : 1.4;
    events.push({at, duration: len, notes: [x.v.bass.midi], names: [x.v.bass.name], velocity: 0.8, role: 'bass', chord: k, q: k * 2, qd: 2});
    events.push({at, duration: len, notes: x.v.upper.map(u => u.midi), names: x.v.upper.map(u => u.name), velocity: VELOCITY.melody, role: 'upper', chord: k, q: k * 2, qd: 2});
    at += len + 0.2;
  });
  events.forEach((e, i) => { e.index = i; });
  const score = makeScore(events, at);
  const uk = n => n.uk;
  const bassUk = chords.map(x => uk(x.c)[x.inv]);
  const tops = chords.map(x => x.v.upper.at(-1));
  const topUk = tops.map((t, k) => uk(chords[k].c)[chords[k].c.notes.findIndex(m => m % 12 === t.midi % 12)]);
  const d = tops[3].midi - tops[2].midi;
  const ending = spec.at(-1).deg === 1 ? 'T' : 'D';
  return {
    tonic, key, chords, score,
    layers: {
      bass: bassUk, quality: chords.map(x => QUALITY_CELL[x.q]), top: topUk,
      move: d > 0 ? 'up' : d < 0 ? 'down' : 'same', ending,
      roots: chords.map(x => uk(x.c)[0])
    }
  };
}

/** Only some notes of the score: the bass, the top voice, or the inner voices (lab «рентген»). */
function layerScore(P, which) {
  const events = P.score.events.flatMap(e => {
    if (which === 'all') return [e];
    if (which === 'bass') return e.role === 'bass' ? [e] : [];
    if (e.role !== 'upper') return [];
    const notes = which === 'top' ? e.notes.slice(-1) : e.notes.slice(0, -1);
    const names = which === 'top' ? e.names.slice(-1) : e.names.slice(0, -1);
    return [{...e, notes, names}];
  });
  events.forEach((e, i) => { e.index = i; });
  return makeScore(events, P.score.duration);
}

/** The map rows; `show` names the visible layers, `states` their marks. */
function mapRows(P, show = [], states = {}) {
  const L = P.layers;
  return [
    {key: 'bass', label: 'Бас', cells: L.bass},
    {key: 'quality', label: 'Акорд', cells: L.quality},
    {key: 'top', label: 'Верх', cells: L.top},
    {key: 'ending', label: 'Закінчення', cells: ['', '', '', L.ending === 'T' ? 'T — вдома' : 'D — чекає']}
  ].map(r => ({label: r.label, cells: r.cells, hidden: !show.includes(r.key), state: states[r.key] ?? null}));
}

function mapView(P, o = {}) {
  const up = P.score.events.filter(e => e.role === 'upper'), bass = P.score.events.filter(e => e.role === 'bass');
  return picture({
    id: o.id ?? 'v5hm', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: o.events ?? P.score.events,
    title: o.title ?? `Гармонічна карта · ${keyTitle(P.tonic)}`,
    minis: o.staves === false ? null : {followFrame: true, items: [
      {label: 'Верхні голоси', events: up, meter: [8, 4], bars: 1, line: false, hide: o.hideNotes, marks: o.marks?.upper ?? {}},
      {label: 'Бас', events: bass, meter: [8, 4], bars: 1, clef: 'bass', line: Boolean(o.bassLine), hide: o.hideNotes, marks: o.marks?.bass ?? {}}
    ]},
    map: {rows: mapRows(P, o.show ?? [], o.states ?? {}), columns: 4},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const P = realize('C', 's01');
  const sc = P.score;
  return story(ID, 'intro', [
    part('Чотири акорди. Спершу просто послухай.', sc, f => mapView(P, {frame: f, title: 'Гармонічна карта'}), {length: 7}),
    part('Карта читається шарами: бас — Мі, Фа, Соль, До.', layerScore(P, 'bass'), f => mapView(P, {frame: f, events: layerScore(P, 'bass').events, show: ['bass'], bassLine: true}), {length: 7}),
    part('Потім терції акордів, верхній голос і закінчення: D7 → T.', sc, f => mapView(P, {frame: f, show: ['bass', 'quality', 'top', 'ending']}), {length: 9})
  ]);
}

/** Pachelbel: one ground under the first violin; the map of the eight chords. */
const PACH = {
  bass: ['Ре', 'Ля', 'Сі', 'Фа♯', 'Соль', 'Ре', 'Соль', 'Ля'],
  quality: ['М', 'М', 'м', 'м', 'М', 'М', 'М', 'М'],
  degree: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V']
};
function outro() {
  const {score, meta} = fromRepertoire('pachelbelCanon', {staves: ['treble', 'bass'], bpm: 72, until: 24});
  // The map columns follow the bass (one chord per bass note); the violin's half notes span two.
  const ev = score.events.map(e => (e.staff === 'bass' ? {...e, chord: Math.floor(e.q) % 8} : e));
  const sc = {...score, events: ev};
  const ground = ev.filter(e => e.staff === 'bass' && e.q < 8);
  const base = {id: 'v5ohm', course: C, scene: 'stand', title: meta.title, subtitle: 'Й. Пахельбель'};
  const rows = hidden => [
    {label: 'Бас', cells: PACH.bass, hidden},
    {label: 'Акорд', cells: PACH.quality, hidden},
    {label: 'Ступінь', cells: PACH.degree, hidden}
  ];
  const view = (f, hidden, caption) => picture({...base, frame: f, events: ev,
    minis: {followFrame: false, items: [{label: 'Бас: вісім звуків по колу', events: ground, meter: [4, 4], bars: 2, fifths: 2, clef: 'bass', line: !hidden}]},
    map: {rows: rows(hidden), columns: 8}, caption});
  return story(ID, 'outro', [
    part('Пахельбель, Канон ре мажор. Бас повторює вісім звуків.', sc, f => view(f, true), {length: 20, tail: 1.6}),
    part('Карта: бас, лад акорду, ступінь. Остання — V, і коло починається знову.', null, () => view(null, false, 'М — мажорний, м — мінорний'), {length: 9}),
    part('Почуй ще раз, стежачи за картою: V тягне назад до I.', sc, f => view(f, false), {length: 20, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const S01 = () => realize('C', 's01');
const XRAY = {
  bass: {label: 'Лише бас', after: 'Бас: Мі — Фа — Соль — До. Перший акорд стоїть не на основі: До мажор з Мі в басі.'},
  inner: {label: 'Середні голоси', after: 'Середина тримає терції акордів: тут чути мажор чи мінор.'},
  top: {label: 'Лише верх', after: 'Верхній голос: Мі — Фа — Фа — Мі. Наприкінці він спускається.'},
  all: {label: 'Усе разом', after: 'Усі шари разом: тепер кожен з них можна знайти на слух.'}
};
const SHOW = {bass: ['bass'], inner: ['quality'], top: ['top'], all: ['bass', 'quality', 'top']};
const BUILD = {
  root: {label: 'До–Мі–Соль, бас До', inv: 0, after: 'Основний вигляд: у басі основа До.'},
  sixth: {label: 'Той самий акорд, бас Мі', inv: 1, after: 'Ті самі звуки, але в басі Мі. Акорд До мажор не змінився — змінився бас.'}
};
const ENDS = {
  d: {label: 'Зупинись на D7', n: 3, after: 'Після D7 хочеться ще: Сі й Фа просять розв’язання.'},
  t: {label: 'Заверши на T', n: 4, after: 'D7 → T: Фа спускається до Мі, Сі піднімається до До. Вдома.'}
};
const firstN = (P, n) => {
  const events = P.score.events.filter(e => e.chord < n);
  const last = events.at(-1);
  return makeScore(events, last.at + last.duration + 0.2);
};

const LAB = [
  {
    id: 'HM-L1', kind: 'explore', need: 2,
    title: 'Віднови будову першого акорду.',
    lead: 'Акорд До мажор. Який звук у басі?',
    prompt: 'Обери бас.',
    options: Object.entries(BUILD).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => {
      const c = chord('C4', 'major'), v = voiceFull(c, {bassTone: o.inv, near: 76});
      return makeScore([{at: 0, duration: 2, notes: [v.bass.midi, ...v.upper.map(u => u.midi)], velocity: VELOCITY.melody, q: 0, qd: 2, index: 0, chord: 0}], 2.2);
    }})),
    picture: (api, frame, {choice}) => {
      const c = chord('C4', 'major'), v = voiceFull(c, {bassTone: BUILD[choice ?? 'root'].inv, near: 76});
      const sc = makeScore([{at: 0, duration: 2, notes: [v.bass.midi], names: [v.bass.name], role: 'bass', q: 0, qd: 2, chord: 0, index: 0}, {at: 0, duration: 2, notes: v.upper.map(u => u.midi), names: v.upper.map(u => u.name), role: 'upper', q: 0, qd: 2, chord: 0, index: 1}], 2.2);
      return picture({id: 'v5hml', course: C, scene: SCENE, events: sc.events,
        minis: {items: [{label: 'Верхні голоси', events: [sc.events[1]], meter: [2, 4], bars: 1, line: false}, {label: 'Бас', events: [sc.events[0]], meter: [2, 4], bars: 1, clef: 'bass', line: false, marks: choice ? {0: 'focus'} : {}}]},
        stack: {chords: [{notes: c.notes, names: c.uk, gaps: c.gaps, label: choice ? `бас ${v.bass.name.startsWith('E') ? 'Мі' : 'До'}` : 'До мажор'}]}});
    }
  },
  {
    id: 'HM-L2', kind: 'explore', need: 4,
    title: 'Рентген: розбери фрагмент на шари.',
    lead: 'Вмикай шари по одному.',
    prompt: 'Почни з басу.',
    options: Object.entries(XRAY).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => layerScore(S01(), id)})),
    picture: (api, frame, {choice}) => mapView(S01(), {show: SHOW[choice] ?? [], bassLine: choice === 'bass', title: 'Рентген фрагмента'})
  },
  {
    id: 'HM-L3', kind: 'explore', need: 2,
    title: 'Почуй завершення.',
    lead: 'Та сама послідовність: зупинись на D7 або дійди до T.',
    prompt: 'Обери, де зупинитися.',
    options: Object.entries(ENDS).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => firstN(S01(), o.n)})),
    picture: (api, frame, {choice}) => mapView(S01(), {show: choice === 't' ? ['bass', 'quality', 'top', 'ending'] : ['bass', 'quality', 'top'], title: 'Завершення'})
  }
];

/* ---------------- steps by layer ---------------- */

/** Three bass lines: the real one, all roots, and one with a changed note. Ids stay fixed, order comes from the plan. */
function bassLines(P) {
  const real = P.layers.bass.join('–');
  const roots = P.layers.roots.join('–');
  const alt = [...P.layers.bass];
  const k = P.chords.findIndex(x => x.inv === 0 && x.deg !== 1);
  alt[k >= 0 ? k : 1] = P.chords[k >= 0 ? k : 1].c.uk[1];
  const altLine = alt.join('–');
  const third = [...P.layers.bass];
  third[0] = P.chords[0].c.uk[P.chords[0].inv === 1 ? 0 : 1];
  const lines = [real, roots !== real ? roots : third.join('–'), altLine !== real && altLine !== roots ? altLine : third.join('–')];
  if (new Set(lines).size < 3) lines[2] = [...P.layers.bass].reverse().join('–');
  return lines;
}

const LAYER_TITLE = {bass: 'Бас: які звуки внизу?', quality: 'Терція: який акорд?', top: 'Верх: куди йде наприкінці?', ending: 'Закінчення: вдома чи чекає?'};

function layerStep(id, P, layer, o = {}) {
  const graded = Boolean(o.graded);
  const sc = P.score;
  const known = o.known ?? [];
  const k = o.chord ?? P.chords.findIndex(x => x.q !== 'dom7' && x.deg !== 1);
  const base = {id, kind: 'choice', graded, title: `${keyTitle(P.tonic)} · ${LAYER_TITLE[layer]}`, lead: o.lead ?? (graded ? 'Почни з басу. Зараховується перша відповідь.' : '')};
  const art = (show, extra = {}) => (api, frame, {answered}) => mapView(P, {frame, events: frame?.events ?? P.score.events, show: answered ? [...known, show] : known, states: answered ? {[show]: 'right'} : {},
    hideNotes: !answered && o.hideNotes, staves: answered || !o.noStaves, ...extra});
  if (layer === 'bass') {
    const lines = bassLines(P);
    const order = o.order ?? [0, 1, 2];
    return {...base,
      listen: {label: 'Послухати', build: () => sc},
      options: order.map(i => ({id: 'b' + i, label: lines[i]})), answer: 'b0',
      explain: () => `Бас: ${lines[0]}.${P.chords.some(x => x.inv) ? ' Один з акордів стоїть не на основі — бас не завжди дорівнює назві акорду.' : ''}`,
      art: art('bass', {bassLine: true})};
  }
  if (layer === 'quality') {
    const c = P.chords[k];
    const solo = makeScore(P.score.events.filter(e => e.chord === k).map((e, i) => ({...e, at: e.at - P.score.events.find(x => x.chord === k).at, index: i})), 1.8);
    return {...base, title: `${keyTitle(P.tonic)} · Терція: акорд ${k + 1} мажорний чи мінорний?`,
      listen: {label: 'Послухати', build: () => compare([{label: 'Уся послідовність', score: sc}, {label: `Акорд ${k + 1}`, score: solo}]), split: true},
      options: [{id: 'major', label: 'Мажорний'}, {id: 'minor', label: 'Мінорний'}], answer: c.q,
      explain: () => `Акорд ${k + 1}: ${c.c.uk.join('–')}. Від основи ${c.c.uk[0]} до ${c.c.uk[1]} — ${c.q === 'major' ? 'велика' : 'мала'} терція, тому акорд ${c.q === 'major' ? 'мажорний' : 'мінорний'}.`,
      art: art('quality', {marks: {upper: {[k]: 'focus'}}})};
  }
  if (layer === 'top') {
    const L = P.layers;
    return {...base,
      listen: {label: 'Послухати', build: () => sc},
      options: Object.entries(MOVE).map(([id, label]) => ({id, label: label[0].toUpperCase() + label.slice(1)})), answer: L.move,
      explain: () => `Верхній голос наприкінці: ${L.top[2]} → ${L.top[3]}, ${MOVE[L.move]}.`,
      art: art('top', {marks: {upper: {2: 'focus', 3: 'focus'}}})};
  }
  return {...base,
    listen: {label: 'Послухати', build: () => sc},
    options: [{id: 'T', label: 'Вдома (T)'}, {id: 'D', label: 'Чекає (D)'}], answer: P.layers.ending,
    explain: () => (P.layers.ending === 'T' ? `Останній акорд — ${P.layers.roots[3]}, тоніка: фраза вдома.` : `Останній акорд — ${P.layers.roots[3]}, домінанта: фраза чекає продовження.`),
    art: art('ending')};
}

const guided = p => {
  const P = realize(p.guided.key, p.guided.prog);
  return [
    layerStep('HM-G1', P, 'bass', {lead: 'Почни з басу. Ноти видно, бас підсвічено.', order: p.guided.order}),
    layerStep('HM-G2', P, 'quality', {lead: 'Бас уже на карті. Тепер — терція одного акорду.', known: ['bass'], noStaves: true}),
    layerStep('HM-G3', P, 'ending', {lead: 'Лише слух. Карту доповнимо після відповіді.', known: ['bass', 'quality'], noStaves: true})
  ];
};

const independent = p => p.items.map((it, i) => layerStep('HM-I0' + (i + 1), realize(it.key, it.prog), it.layer, {graded: true, order: it.order, noStaves: true}));

const mission = p => {
  const P = realize(p.mission.key, p.mission.prog);
  const order = ['bass', 'quality', 'top', 'ending'];
  return order.map((layer, i) => layerStep(`HM-M${i + 1}`, P, layer, {graded: true, order: p.mission.order, known: order.slice(0, i), noStaves: true,
    lead: i === 0 ? 'Нова прогресія. Карту заповнюємо шар за шаром. Почни з басу.' : 'Попередні шари вже на карті. Зараховується перша відповідь.'}));
};

/* ---------------- plan ---------------- */

const KEYS = ['G', 'F', 'D', 'Bb', 'A', 'Eb'];
const PROG_KEYS = ['a', 'b', 'c', 'd', 'e'];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x410);
  const keys = shuffle(KEYS);
  const layers = shuffle(['bass', 'quality', 'top', 'ending', pick(['bass', 'quality']), pick(['top', 'ending'])]);
  const progs = shuffle([...PROG_KEYS, pick(PROG_KEYS)]);
  return {
    guided: {key: 'G', prog: pick(['a', 'd']), order: shuffle([0, 1, 2])},
    items: layers.map((layer, i) => ({key: keys[i], prog: progs[i], layer, order: shuffle([0, 1, 2])})),
    mission: {key: pick(['C', 'D', 'F']), prog: progs[6] ?? pick(PROG_KEYS), order: shuffle([0, 1, 2])}
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'harmony', practiceLabel: 'шари гармонії', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal} шарів карти`,
  piece: {title: 'Канон ре мажор', by: 'Й. Пахельбель'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Розібрати фрагмент на шари: бас, терції, верх, завершення.',
    guided: 'Слухати по одному шару, від басу до закінчення.',
    independent: 'Шість завдань на різні шари в нових тональностях. Зараховується перша відповідь.',
    mission: 'Скласти гармонічну карту нової прогресії: чотири шари, кожен окремо.',
    outro: 'Прочитати карту Канону Пахельбеля: бас, лад акордів, ступені.'
  },
  help: {
    default: 'Почни з басу. Потім терція, верх і останній акорд.',
    mission: 'Не поспішай: слухай один шар за раз. Почни з басу.'
  },
  adviceWeak: 'Порада: слухай фрагмент кілька разів, щоразу стежачи лише за одним шаром.'
});
