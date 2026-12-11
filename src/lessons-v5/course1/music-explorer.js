/**
 * 1.12 «Місія: музичний дослідник» (music-explorer) — V5 contract LESSONS/1_12.
 * Goal: combine pitch, duration, rhythm and memory: one musical event has
 * several features; each question names the feature it asks about.
 * Composition: the atlas of the first course.
 *
 * Typical error: carrying the previous answer over — the independent tasks
 * change the asked feature every time and the title names it.
 */
import {defineLesson} from '../define.js';
import {line, makeScore, compare, picker, nameOf, BPM} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'music-explorer';
const C = 1;
const SCENE = 'atlas';
const T = 60 / BPM;
const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];
const word = n => (n === 1 ? '1 доля' : n < 5 ? `${n} долі` : `${n} долей`);

/** S01: C D G E with durations 1, 1, 2, 4. */
const THEME = [[60, 1], [62, 1], [67, 2], [64, 4]];
const themeScore = () => line(THEME);

const highestOf = notes => notes.indexOf(Math.max(...notes));
const longestOf = beats => beats.indexOf(Math.max(...beats));

function layerView(sc, frame, layer, {marks = {}, caption = ''} = {}) {
  const ev = sc.events;
  return picture({
    id: 'v5mx', course: C, scene: SCENE, frame, events: ev,
    staff: layer === 'staff' || layer === 'all' ? {events: ev, meter: [4, 4], marks, names: layer === 'all'} : null,
    contour: layer === 'pitch' ? {points: ev.map(e => e.notes[0]), numbers: true} : null,
    ribbons: layer === 'length' ? {ribbons: ev.map((e, i) => ({start: e.q, length: e.qd, at: e.at, label: word(e.qd), tone: marks[i] ? '#8950db' : '#c9a7f9'})), beats: Math.ceil(ev.at(-1).q + ev.at(-1).qd), bpm: BPM} : null,
    cells: layer === 'rhythm' ? {pattern: Array.from({length: Math.ceil(ev.at(-1).q + ev.at(-1).qd)}, (_, b) => (ev.some(e => Math.abs(e.q - b) < 1e-6) ? 1 : 0)), per: 1, bpm: BPM, accents: [0, 4], barEvery: 4, cursor: Boolean(frame && frame.time >= 0)} : null,
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const sc = themeScore();
  return story(ID, 'intro', [
    part('Одна фраза — кілька ознак.', sc, f => layerView(sc, f, 'staff'), {length: 7}),
    part('Висота: найвищий звук — *Соль*.', sc, f => layerView(sc, f, 'pitch'), {length: 7}),
    part('Тривалість: найдовший — *Мі*, чотири долі.', sc, f => layerView(sc, f, 'length', {marks: {3: 'focus'}}), {length: 8}),
    part('Ритм: сильна доля — на початку кожного такту.', sc, f => layerView(sc, f, 'rhythm'), {length: 8}),
    part('Дослідник щоразу питає: яку *ознаку* шукаємо зараз?', null, () => layerView(sc, null, 'all'), {length: 5})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('shchedryk', {bpm: 84});
  const ev = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'М. Леонтович',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай «Щедрик» уважно, як дослідник.',
    feature: {
      text: 'Найвищий звук — *Сі♭*, сильна доля — перша з трьох у кожному такті.',
      staff: {marks: {0: 'focus', 4: 'focus', 8: 'focus', 12: 'focus'}, names: true},
      caption: 'Висота, ритм і повтор в одному мотиві'
    },
    again: 'Почуй ще раз: усі ознаки звучать разом.'
  });
}

/* ---------------- laboratory: layers ---------------- */

const LAYERS = {
  pitch: {label: 'Шар висоти', after: 'Висота: шлях іде вгору до Соль, потім спускається до Мі.'},
  length: {label: 'Шар тривалості', after: 'Тривалість: 1, 1, 2 і 4 долі — останній звук найдовший.'},
  rhythm: {label: 'Шар ритму', after: 'Ритм: звуки на 1, 2 і 3 долі, далі довгий звук через сильну долю.'}
};

const LAB = [{
  id: 'MX-L1', kind: 'explore',
  title: 'Розбери фразу на шари.',
  lead: 'Та сама фраза — три погляди. Обери шар і послухай.',
  prompt: 'Почни з висоти, потім подивись на тривалість і ритм.',
  options: Object.entries(LAYERS).map(([id, o]) => ({id, label: o.label, build: () => themeScore(), after: o.after})),
  picture: (api, frame, {choice}) => layerView(themeScore(), frame, choice ?? 'staff')
}];

/* ---------------- question builders ---------------- */

function phraseScore(p) {
  return line(p.notes.map((m, i) => [m, p.beats[i]]));
}

const Q = {
  highest: (id, p, o) => {
    const sc = phraseScore(p), at = highestOf(p.notes);
    return {
      id, kind: 'choice', graded: o.graded, layout: 'positions',
      title: 'Висота: де найвищий звук?',
      help: 'Слухай лише висоту: після якого звуку мелодія починає спускатися? Тривалість тут не важлива.',
      lead: o.lead ?? 'Питаємо лише про висоту.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: p.notes.map((_, i) => ({id: i, label: String(i + 1)})), answer: at,
      explain: () => `Найвищий — звук ${at + 1}, ${nameOf(p.notes[at])}.`,
      art: (api, frame, {answered}) => (answered || o.show ? layerView(sc, answered ? null : frame, answered ? 'staff' : o.show, {marks: answered ? {[at]: 'focus'} : {}}) : picture({id: 'v5mx', course: C, scene: SCENE, frame, contour: {points: p.notes, hide: true, numbers: true}, events: sc.events}))
    };
  },
  longest: (id, p, o) => {
    const sc = phraseScore(p), at = longestOf(p.beats);
    return {
      id, kind: 'choice', graded: o.graded, layout: 'positions',
      title: 'Тривалість: де найдовший звук?',
      help: 'Не зважай на висоту: порахуй про себе, скільки триває кожен звук, і знайди той, що тягнеться найдовше.',
      lead: o.lead ?? 'Питаємо лише про тривалість, не про висоту.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: p.notes.map((_, i) => ({id: i, label: String(i + 1)})), answer: at,
      explain: () => `Найдовший — звук ${at + 1}: ${word(p.beats[at])}.`,
      art: (api, frame, {answered}) => (answered || o.show ? layerView(sc, answered ? null : frame, 'length', {marks: answered ? {[at]: 'focus'} : {}}) : picture({id: 'v5mx', course: C, scene: SCENE, frame, contour: {points: p.notes, hide: true, numbers: true}, events: sc.events}))
    };
  },
  group: (id, p, o) => {
    const n = 12, g = p.group;
    const events = Array.from({length: n}, (_, i) => ({at: i * T * 0.9, duration: 0.3, notes: [p.notes[i % p.notes.length]], velocity: i % g === 0 ? 0.92 : 0.42, q: i, qd: 1, index: i}));
    const sc = makeScore(events, n * T * 0.9 + 0.3);
    return {
      id, kind: 'choice', graded: o.graded,
      title: 'Ритм: по скільки ударів у групі?',
      help: 'Знайди сильний, гучніший удар і порахуй удари до наступного сильного: раз-два, раз-два-три чи раз-два-три-чотири.',
      lead: o.lead ?? 'Питаємо про акценти, не про висоту.',
      listen: {label: 'Послухати', build: () => sc},
      options: [2, 3, 4].map(x => ({id: x, label: `По ${x}`})), answer: g,
      explain: () => `По ${g}: сильний удар повертається на кожен ${g === 2 ? 'другий' : g === 3 ? 'третій' : 'четвертий'}.`,
      art: (api, frame, {answered}) => picture({id: 'v5mx', course: C, scene: SCENE, frame: frame && frame.time >= 0 ? frame : null, cells: {pattern: Array(n).fill(1), per: 1, bpm: BPM / 0.9, accents: answered ? Array.from({length: n}, (_, i) => i).filter(i => i % g === 0) : [], barEvery: answered ? g : 0, numbers: answered, group: g, cursor: Boolean(frame && frame.time >= 0)}})
    };
  },
  memory: (id, p, o) => {
    const was = p.notes, now = was.map((m, i) => (i === p.changed ? p.to : m));
    return {
      id, kind: 'choice', graded: o.graded, layout: 'positions',
      title: 'Пам’ять: на якому місці звук змінився?',
      help: 'Порахуй звуки «Було» на пальцях, потім послухай «Стало» й зупинись на тому, що прозвучав інакше.',
      lead: o.lead ?? 'Порівняй «Було» і «Стало».',
      listen: {label: 'Послухати', build: () => compare([{label: 'Було', score: line(was)}, {label: 'Стало', score: line(now)}]), split: true},
      options: was.map((_, i) => ({id: i, label: String(i + 1)})), answer: p.changed,
      explain: () => `Змінився звук ${p.changed + 1}: ${nameOf(was[p.changed])} → ${nameOf(now[p.changed])}.`,
      art: (api, frame, {answered}) => picture({id: 'v5mx', course: C, scene: SCENE, frame, minis: answered ? {items: [{label: 'Було', events: line(was).events}, {label: 'Стало', events: line(now).events, marks: {[p.changed]: 'focus'}}]} : null, contour: answered ? null : {points: now, hide: true, numbers: true}, events: []})
    };
  },
  move: (id, p, o) => {
    const sc = line([p.a, [p.b, 2]]);
    const leap = WHITE.indexOf(Math.max(p.a, p.b)) - WHITE.indexOf(Math.min(p.a, p.b)) > 1;
    return {
      id, kind: 'choice', graded: o.graded,
      title: 'Відстань: крок чи стрибок?',
      help: 'Крок — сусідня нота, як сходинка поруч. Стрибок перескакує щонайменше одну ноту. Напрям не важливий.',
      lead: o.lead ?? 'Питаємо про відстань, не про напрям.',
      listen: {label: 'Послухати', build: () => sc},
      options: [{id: 'step', label: 'Крок'}, {id: 'leap', label: 'Стрибок'}], answer: leap ? 'leap' : 'step',
      explain: () => `${nameOf(p.a)} → ${nameOf(p.b)}: ${leap ? 'між ними є пропущені ноти, стрибок' : 'сусідні ноти, крок'}.`,
      art: (api, frame, {answered}) => (answered ? picture({id: 'v5mx', course: C, scene: SCENE, staff: {events: sc.events, meter: [3, 4], bars: 1, names: true, showMeter: false}, keys: {low: 60, high: 72}, events: sc.events}) : picture({id: 'v5mx', course: C, scene: SCENE, frame, neutral: 'Два звуки'}))
    };
  }
};

/* ---------------- practice ---------------- */

function guided(p) {
  return [
    Q.highest('MX-G1', p.guided[0], {lead: 'Шар висоти видно.', show: 'pitch'}),
    Q.longest('MX-G2', p.guided[1], {lead: 'Шар тривалості з’явиться після відповіді.'}),
    Q.group('MX-G3', {group: 3, notes: [60]}, {lead: 'Лише слухом: знайди сильний удар.'})
  ];
}

const independent = p => p.items.map((it, i) => Q[it.type]('MX-I0' + (i + 1), it, {graded: true}));

/* ---------------- mission: a passport of a real fragment ---------------- */

function mission() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 92, until: 16});
  const ev = score.events;
  const page = (frame, marks = {}) => picture({id: 'v5mx', course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен', frame, events: ev, staff: {events: ev, meter: meta.meter, fifths: meta.fifths, marks}});
  const top = Math.max(...ev.map(e => e.notes[0]));
  const topIdx = ev.map((e, i) => (e.notes[0] === top ? i : -1)).filter(i => i >= 0);
  return [
    {
      id: 'MX-M1', kind: 'choice', graded: true, title: 'Паспорт фрази · висота: який звук найвищий?',
      lead: 'Тема «Оди до радості». Питаємо про найвищий звук.',
      listen: {label: 'Послухати фрагмент', build: () => score},
      options: [{id: 'a', label: 'Ля'}, {id: 'g', label: 'Соль'}, {id: 'f', label: 'Фа♯'}], answer: 'a',
      explain: () => 'Найвищий звук — Ля: мелодія піднімається до нього двічі поспіль.',
      art: (api, frame, {answered}) => page(answered ? null : frame, answered ? Object.fromEntries(topIdx.map(i => [i, 'focus'])) : {})
    },
    {
      id: 'MX-M2', kind: 'choice', graded: true, title: 'Паспорт фрази · тривалість: де найдовший звук?',
      lead: 'Питаємо лише про тривалість.',
      listen: {label: 'Послухати фрагмент', build: () => score},
      options: [{id: 'start', label: 'На початку'}, {id: 'middle', label: 'Посередині'}, {id: 'end', label: 'Наприкінці'}], answer: 'end',
      explain: () => 'Найдовший звук — останній: дві долі, фраза на ньому спочиває.',
      art: (api, frame, {answered}) => page(answered ? null : frame, answered ? {[ev.length - 1]: 'focus'} : {})
    },
    {
      id: 'MX-M3', kind: 'choice', graded: true, title: 'Паспорт фрази · ритм: по скільки долей у такті?',
      lead: 'Рахуй від сильної долі до наступної сильної.',
      listen: {label: 'Послухати фрагмент', build: () => score},
      options: [{id: 3, label: 'По 3'}, {id: 4, label: 'По 4'}], answer: 4,
      explain: () => 'По 4: тема крокує тактами на чотири долі.',
      art: (api, frame, {answered}) => page(answered ? null : frame, answered ? Object.fromEntries(ev.map((e, i) => [i, e.q % 4 === 0 ? 'focus' : null]).filter(x => x[1])) : {})
    }
  ];
}

/* ---------------- plan ---------------- */

/** A phrase of n white-key sounds (moves up to a fourth) with one clear highest and one clear longest sound. */
function phrase(r, n) {
  for (;;) {
    const notes = [WHITE[Math.floor(r() * 5)]];
    while (notes.length < n) {
      const k = WHITE.indexOf(notes.at(-1));
      const opts = WHITE.filter((m, i) => i !== k && Math.abs(i - k) <= 3 && Math.abs(m - notes.at(-1)) !== 6);
      notes.push(opts[Math.floor(r() * opts.length)]);
    }
    const beats = notes.map(() => 1);
    beats[Math.floor(r() * n)] = 3;
    const top = Math.max(...notes);
    if (notes.filter(m => m === top).length === 1 && highestOf(notes) !== longestOf(beats)) return {notes, beats};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x112a);
  const types = shuffle(['highest', 'longest', 'group', 'memory', 'move', 'highest']);
  // No two neighbours ask about the same feature.
  for (let i = 1; i < types.length; i++) if (types[i] === types[i - 1]) [types[i], types[(i + 2) % types.length]] = [types[(i + 2) % types.length], types[i]];
  const items = types.map(type => {
    if (type === 'group') return {type, group: [2, 3, 4][Math.floor(r() * 3)], notes: [[48], [67], [72]][Math.floor(r() * 3)]};
    if (type === 'move') {
      const a = WHITE[1 + Math.floor(r() * 5)];
      const span = r() < 0.5 ? 1 : 2 + Math.floor(r() * 2);
      const b = WHITE[Math.min(7, WHITE.indexOf(a) + span)];
      return {type, a, b: b === a ? WHITE[WHITE.indexOf(a) - 1] : b};
    }
    if (type === 'memory') {
      const p = phrase(r, 4);
      const changed = 1 + Math.floor(r() * 3);
      const k = WHITE.indexOf(p.notes[changed]);
      const to = WHITE[k < 7 ? k + 1 : k - 1];
      return {type, notes: p.notes, changed, to: to === p.notes[changed - 1] || to === p.notes[changed + 1] ? WHITE[Math.max(0, k - 1)] : to};
    }
    return {type, ...phrase(r, 4 + Math.floor(r() * 2))};
  });
  return {items, guided: [{notes: [60, 64, 69, 65], beats: [1, 1, 1, 3]}, {notes: [67, 65, 64, 62, 60], beats: [1, 3, 1, 1, 1]}]};
}

export default defineLesson({
  id: ID, course: C, skill: 'explorer', practiceLabel: 'ознаки звуку', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Щедрик', by: 'М. Леонтович'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Побачити, що одна фраза має шар висоти, тривалості й ритму.',
    guided: 'Розглядати по одному шару за раз.',
    independent: 'Шість змішаних завдань. Зараховується перша відповідь.',
    mission: 'Скласти паспорт справжньої фрази.',
    outro: 'Почути всі ознаки разом.'
  },
  help: {default: 'Яку саме ознаку питають зараз — висоту, тривалість, ритм чи пам’ять?'},
  adviceWeak: 'Порада: перед відповіддю прочитай, яку ознаку питають, і слухай лише її.'
});
