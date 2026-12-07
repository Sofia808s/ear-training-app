/**
 * 1.10 «Запитання і відповідь» (question-answer) — V5 contract LESSONS/1_10.
 * Goal: hear whether a phrase is open (a question, a half cadence) or closed
 * (an answer, a full cadence on the tonic).
 * The tonic is the note where the phrase rests over its home chord — not
 * «the last note»: open phrases also have a last note.
 * Composition: two musical sentences on an open spread.
 *
 * Data: four-bar phrases in 2/4 (six quarters and a final half note) over a
 * simple bass: I – I – V – I (closed) or I – I – IV – V (open).
 * The requested Mozart K. 331 theme is not quoted (not checked against a score);
 * the final story uses an authored period, labelled so.
 */
import {defineLesson} from '../define.js';
import {line, makeScore, compare, picker, balanced, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'question-answer';
const C = 1;
const SCENE = 'atlas';
const BPM = 80;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const deg = (tonic, d) => tonic + Math.floor(d / 7) * 12 + MAJOR[((d % 7) + 7) % 7];

/** A phrase: melody degrees (last one a half note) and its bass, in the key of `tonic`. */
function phrase(tonic, degrees, closed, {bpm = BPM} = {}) {
  const notes = degrees.map(d => deg(tonic, d));
  const mel = line([...notes.slice(0, -1), [notes.at(-1), 2]], {bpm});
  const T = 60 / bpm;
  const root = tonic - 24 + (tonic > 64 ? -12 : 0) + 12;
  // Bars of two beats: I, I, (V or IV), (I or V).
  const bars = closed ? [0, 0, 4, 0] : [0, 0, 3, 4];
  const accomp = bars.map((d, b) => ({at: b * 2 * T, duration: 2 * T * 0.92, notes: [deg(root, d), deg(root, d + 2) + 12, deg(root, d + 4) + 12], velocity: 0.3, role: 'accomp'}));
  return makeScore([...mel.events, ...accomp], 8 * T + 0.4);
}

const melodyOf = score => score.events.filter(e => e.role !== 'accomp');

/** The spread: one or two phrases on staves; the tonic note can be marked as «опора». */
function spread(rows, {frame = null, tonicMark = false, keyName = ''} = {}) {
  return picture({
    id: 'v5qa', course: C, scene: SCENE, frame,
    minis: {items: rows.map(r => ({
      label: r.label, events: melodyOf(r.score), line: false, meter: [2, 4],
      marks: tonicMark ? Object.fromEntries(melodyOf(r.score).map((e, i) => [i, e.notes[0] % 12 === r.tonic % 12 ? 'focus' : null]).filter(x => x[1])) : (r.marks ?? {}),
      caption: r.caption ?? '', state: r.state
    }))},
    caption: tonicMark ? `Опора — ${keyName}: на ній фраза спочиває` : ''
  });
}

/* ---------------- material ---------------- */

/** Templates: six quarters, then the final note; closed ends on the tonic, open on 2, 5 or the leading tone. */
const TEMPLATES = [
  {body: [0, 2, 4, 3, 2, 1], closed: 0, open: 4},
  {body: [4, 3, 2, 4, 3, 2], closed: 0, open: 1},
  {body: [4, 5, 4, 2, 3, 1], closed: 0, open: -1},
  {body: [0, 4, 3, 2, 1, 2], closed: 0, open: 1}
];
const KEYS = [{tonic: 67, name: 'Соль'}, {tonic: 65, name: 'Фа'}, {tonic: 62, name: 'Ре'}, {tonic: 60, name: 'До'}];

const build = (t, key, closed) => phrase(key.tonic, [...t.body, closed ? t.closed : t.open], closed);

/* ---------------- stories ---------------- */

const KEY_C = {tonic: 60, name: 'До'};
const Q = build(TEMPLATES[0], KEY_C, false), A = build(TEMPLATES[0], KEY_C, true);
// S01: C E G D (question) / C E G C (answer) — short: three quarters and a half note.
function shortPhrase(closed) {
  const notes = [60, 64, 67, closed ? 72 : 62];
  const mel = line([notes[0], notes[1], notes[2], [notes[3], 3]], {bpm: BPM});
  const T = 60 / BPM;
  const chords = [{at: 0, duration: 3 * T * 0.95, notes: [48, 55, 64], velocity: 0.3, role: 'accomp'}, {at: 3 * T, duration: 3 * T * 0.95, notes: closed ? [48, 55, 64] : [43, 50, 59], velocity: 0.3, role: 'accomp'}];
  return makeScore([...mel.events, ...chords], 6 * T + 0.4);
}

function intro() {
  const q = shortPhrase(false), a = shortPhrase(true);
  const row = (sc, label, f, o = {}) => picture({id: 'v5qa', course: C, scene: SCENE, frame: f, events: sc.events,
    staff: {events: melodyOf(sc), meter: [3, 4], progressive: o.progressive ?? false, marks: o.marks ?? {}, names: true}, caption: o.caption ?? label});
  return story(ID, 'intro', [
    part('Фраза: До, Мі, Соль… і Ре.', q, f => row(q, 'Запитання', f, {progressive: true}), {length: 6}),
    part('Хочеться *продовження*: фраза ніби питає.', q, f => row(q, 'Зупинка поза опорою', f, {marks: {3: 'focus'}}), {length: 7}),
    part('А ця повертається *додому*, до До.', a, f => row(a, 'Відповідь', f, {progressive: true}), {length: 6}),
    part('Опора — звук, на якому фраза спочиває, а не будь-яка остання нота.', a, f => row(a, 'Відповідь спочиває на опорі', f, {marks: {3: 'focus'}}), {length: 8}),
    part('Слухай: чи хочеться після кінця ще продовження?', null, () => spread([{label: 'Запитання', score: Q, tonic: 60}, {label: 'Відповідь', score: A, tonic: 60}]), {length: 5})
  ]);
}

/** An authored eight-bar period in C major: question (bars 1–4) and answer (bars 5–8). */
export function period() {
  const q = phrase(60, [4, 5, 4, 2, 3, 2, 1], false, {bpm: 76});
  const a = phrase(60, [4, 5, 4, 2, 3, 1, 0], true, {bpm: 76});
  const shift = q.duration - 0.4;
  return makeScore([...q.events, ...a.events.map(e => ({...e, at: e.at + shift, q: e.q === undefined ? e.q : e.q + 8}))], shift + a.duration);
}

function outro() {
  const score = period();
  const mel = melodyOf(score);
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Період із двох речень', subtitle: AUTHORED,
    score, staff: {events: mel, meter: [2, 4], fifths: 0},
    listen: 'Послухай два речення: запитання і відповідь.',
    feature: {
      text: 'Перше речення зупиняється на *Ре*, друге спочиває на *До*.',
      staff: {marks: {6: 'focus', 13: 'focus'}, labels: i => (i === 6 ? 'запитання' : i === 13 ? 'відповідь' : '')}
    },
    again: 'Почуй ще раз: однаковий початок, різні кінці.'
  });
}

/* ---------------- laboratory ---------------- */

const ENDINGS = {
  do: {label: 'Закінчити на До', last: 0, closed: true, after: 'До над домашнім акордом: фраза спочиває. Це відповідь.'},
  re: {label: 'Закінчити на Ре', last: 1, closed: false, after: 'Ре: фраза зупинилась, але не вдома. Хочеться продовження — це запитання.'},
  si: {label: 'Закінчити на Сі', last: -1, closed: false, after: 'Сі тягнеться вгору до До. Фраза відкрита.'}
};

const LAB = [
  {
    id: 'QA-L1', kind: 'explore',
    title: 'Обери останню ноту фрази.',
    lead: 'Початок однаковий. Змінюється лише кінець.',
    prompt: 'Спробуй кожну кінцівку й послухай, чи фраза спочиває.',
    options: Object.entries(ENDINGS).map(([id, o]) => ({id, label: o.label, build: () => phrase(60, [4, 3, 2, 4, 3, 2, o.last], o.closed), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = ENDINGS[choice ?? 'do'];
      const sc = phrase(60, [4, 3, 2, 4, 3, 2, o.last], o.closed);
      return picture({id: 'v5qa', course: C, scene: SCENE, frame, events: sc.events, staff: {events: melodyOf(sc), meter: [2, 4], marks: {6: 'focus'}, names: true}});
    }
  },
  {
    id: 'QA-L2', kind: 'choice', neutral: true, title: 'Яка фраза завершена?',
    lead: 'Послухай кожну фразу окремо.',
    listen: {label: 'Послухати', build: () => compare([{label: 'Фраза А', score: Q}, {label: 'Фраза Б', score: A}]), split: true},
    options: [{id: 'A', label: 'Фраза А'}, {id: 'B', label: 'Фраза Б'}], answer: 'B',
    explain: () => 'Фраза Б повертається до До й спочиває. Фраза А зупиняється на Соль — це запитання.',
    art: (api, frame, {answered}) => spread([{label: 'А', score: Q, tonic: 60}, {label: 'Б', score: A, tonic: 60}], {tonicMark: answered, keyName: 'До'})
  },
  {
    id: 'QA-L3', kind: 'choice', neutral: true, title: 'Передбач кінцівку.',
    lead: 'Фраза обірвалась перед останнім звуком. Чим її закрити?',
    listen: {label: 'Послухати початок', build: () => line(TEMPLATES[1].body.map(d => deg(60, d)))},
    options: [{id: 'do', label: 'Повернутися на До'}, {id: 're', label: 'Зупинитися на Ре'}], answer: 'do',
    explain: () => 'На До фраза спочиває — це відповідь. Ре залишило б її відкритою.',
    after: [{label: 'Послухати з кінцівкою До', build: () => build(TEMPLATES[1], KEY_C, true)}, {label: 'З кінцівкою Ре', build: () => build(TEMPLATES[1], KEY_C, false)}],
    art: (api, frame) => picture({id: 'v5qa', course: C, scene: SCENE, frame, neutral: 'Фраза без кінця'})
  }
];

/* ---------------- practice ---------------- */

function pairItem(id, it, mode) {
  const key = KEYS[it.key], t = TEMPLATES[it.t];
  const q = build(t, key, false), a = build(t, key, true);
  const parts = it.answerFirst ? [{label: 'Фраза А', score: a}, {label: 'Фраза Б', score: q}] : [{label: 'Фраза А', score: q}, {label: 'Фраза Б', score: a}];
  const answer = it.answerFirst ? 'A' : 'B';
  return {
    id, kind: 'choice', title: 'Яка фраза — відповідь?',
    lead: mode.lead,
    listen: {label: 'Послухати', build: () => compare(parts), split: true},
    options: [{id: 'A', label: 'Фраза А'}, {id: 'B', label: 'Фраза Б'}], answer,
    explain: () => `Відповідь — фраза ${answer === 'A' ? 'А' : 'Б'}: вона спочиває на опорі ${key.name}.`,
    art: (api, frame, {answered}) => (mode.neutral && !answered
      ? picture({id: 'v5qa', course: C, scene: SCENE, frame, neutral: 'Дві фрази'})
      : spread(parts.map((p, k) => ({label: k ? 'Б' : 'А', score: p.score, tonic: key.tonic})), {tonicMark: mode.tonic || answered, keyName: key.name}))
  };
}

const GUIDE = [
  {lead: 'Опору позначено на обох фразах.', tonic: true},
  {lead: 'Ноти видно, опору — ні.', tonic: false},
  {lead: 'Лише слухом. Опору покажемо після відповіді.', neutral: true}
];

const guided = p => p.guided.map((it, i) => pairItem('QA-G' + (i + 1), it, GUIDE[i]));

function independent(p) {
  return p.items.map((it, i) => {
    const key = KEYS[it.key], t = TEMPLATES[it.t];
    const sc = build(t, key, it.closed);
    const answer = it.closed ? 'answer' : 'question';
    return {
      id: 'QA-I0' + (i + 1), kind: 'choice', graded: true, title: 'Запитання чи відповідь?',
      lead: 'Нова тональність. Зараховується перша відповідь.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [{id: 'question', label: 'Запитання'}, {id: 'answer', label: 'Відповідь'}], answer,
      explain: () => (it.closed ? `Відповідь: фраза спочиває на опорі ${key.name}.` : `Запитання: фраза зупиняється на ${nameOf(melodyOf(sc).at(-1).notes[0])}, а опора тут — ${key.name}.`),
      art: (api, frame, {answered}) => (answered ? spread([{label: it.closed ? 'Відповідь' : 'Запитання', score: sc, tonic: key.tonic}], {tonicMark: true, keyName: key.name}) : picture({id: 'v5qa', course: C, scene: SCENE, frame, neutral: 'Фраза'}))
    };
  });
}

/* ---------------- mission: write your own answer ---------------- */

const KEYS_C = [60, 62, 64, 65, 67, 69, 71, 72];

function mission() {
  const T = 60 / BPM;
  const question = () => phrase(60, [2, 3, 4, 5, 4, 3, 1], false);
  const answerScore = notes => {
    const q = question();
    const ans = line([...notes.slice(0, -1).map(m => m ?? 60), [notes.at(-1) ?? 60, 2]], {bpm: BPM, from: 8});
    const shifted = ans.events;
    const bass = {at: 8 * T, duration: 4 * T * 0.9, notes: [48, 55, 64], velocity: 0.26, role: 'accomp'};
    return makeScore([...q.events, ...shifted, bass], 12 * T + 0.4);
  };
  return [{
    id: 'QA-M1', kind: 'compose', keys: KEYS_C, slots: 3,
    title: 'Допиши відповідь із трьох звуків.',
    lead: 'Запитання задано. Обери три звуки — єдиної правильної відповіді немає.',
    question: () => question(),
    full: (api, notes) => answerScore(notes),
    picture: (api, frame, {notes}) => picture({
      id: 'v5qa', course: C, scene: 'table', frame: frame && frame.time >= 0 ? frame : null,
      staff: {events: [...melodyOf(question()), ...notes.map((m, i) => (m == null ? null : {at: 99, duration: 0.1, notes: [m], q: 8 + i, qd: i === 2 ? 2 : 1})).filter(Boolean)], meter: [2, 4], bars: 6},
      caption: 'Такти 1–4: запитання · такти 5–6: твоя відповідь'
    }),
    reaction: notes => (notes.at(-1) === 60 || notes.at(-1) === 72
      ? 'Твоя відповідь спочиває на До — фраза завершена.'
      : `Твоя відповідь закінчується на ${nameOf(notes.at(-1))}: фраза лишилась трохи відкритою. Це теж може бути задумом.`)
  }];
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle} = picker(seed, 0x110);
  const closed = balanced(seed, 6, 0x111);
  const keys = shuffle([0, 1, 2, 0, 1, 2]);
  const ts = shuffle([0, 1, 2, 3, 0, 2]);
  const items = closed.map((c, i) => ({closed: c, key: keys[i], t: ts[i]}));
  const first = balanced(seed, 2, 0x112);
  const guided = [{key: 3, t: 1, answerFirst: first[0]}, {key: 3, t: 0, answerFirst: first[1]}, {key: 0, t: 3, answerFirst: !first[0]}];
  return {items, guided};
}

export default defineLesson({
  id: ID, course: C, skill: 'cadence', practiceLabel: 'запитання і відповідь',
  creativeLabel: 'Відповідь створено',
  piece: {title: 'Період із двох речень', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, як кінцівка відкриває чи закриває фразу.',
    guided: 'Відрізняти відповідь від запитання, коли позначка опори зникає.',
    independent: 'Шість фраз у нових тональностях. Зараховується перша відповідь.',
    mission: 'Дописати власну відповідь до запитання.',
    outro: 'Почути запитання й відповідь у музичному періоді.'
  },
  help: {
    default: 'Чи хочеться після цього кінця ще продовження? Якщо так — це запитання.',
    mission: 'Спробуй закінчити на До, а потім на іншому звуці — і порівняй.'
  },
  adviceWeak: 'Порада: після останнього звуку зачекай секунду. Якщо хочеться продовження — фраза відкрита, навіть коли останній звук знайомий.'
});
