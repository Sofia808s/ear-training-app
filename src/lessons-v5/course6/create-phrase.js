/**
 * 6.8 «Створення фрази» (create-phrase) — V5 contract LESSONS/6_8.
 * Goal: create and edit a finished phrase. Explanation: repetition,
 * contrast, return — the form a a' b a.
 * S01: a four-bar authored phrase (До мажор, 4/4):
 *   a  Мі Ре До(𝅗𝅥) · a' Фа Мі Ре(𝅗𝅥) · b Соль Ля Соль Фа · a Мі Ре До(𝅗𝅥).
 * The editor is the compose kind with durations: one place per sound, a key
 * row До4–До5 and a duration row; the original and the edited version are
 * separate buttons (A/B), never one mixed playback.
 * Lab: hear the four parts; then edit a' (one sound, one duration) and
 * compare with the original.
 * Guided: the template a a' b a — write the return, then the variant, then
 * the contrast. Independent: creative — the learner's own motif a; the
 * phrase a a' b a grows from it (not graded).
 * Typical error: no ending — the help «Поверни перший мотив наприкінці».
 * Mission: a phrase for «Відкриття»: 2–4 bars, edit, name, save to «Мої
 * мелодії». The closing story plays the saved phrase.
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {latestWork} from '../works.js';

const ID = 'create-phrase';
const C = 6;
const SCENE = 'table';
const BPM = 88;
const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const DURATIONS = [0.5, 1, 2];
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const UK = {60: 'До', 62: 'Ре', 64: 'Мі', 65: 'Фа', 67: 'Соль', 69: 'Ля', 71: 'Сі', 72: 'До', 74: 'Ре', 76: 'Мі'};

/* ---------------- the demonstration phrase ---------------- */

const PARTS = {
  a: [[64, 1], [62, 1], [60, 2]],
  a2: [[65, 1], [64, 1], [62, 2]],
  b: [[67, 1], [69, 1], [67, 1], [65, 1]],
  ret: [[64, 1], [62, 1], [60, 2]]
};
const ORDER = ['a', 'a2', 'b', 'ret'];
const LABEL = {a: 'a', a2: 'a′', b: 'b', ret: 'a'};
const phraseOf = parts => ORDER.flatMap(k => parts[k]);

/** Brackets a · a′ · b · a over a phrase built from parts. */
function formBrackets(parts, labels = LABEL) {
  const out = [];
  let i = 0;
  for (const k of ORDER) {
    const n = parts[k].length;
    out.push({a: i, b: i + n - 1, label: labels[k] ?? ''});
    i += n;
  }
  return out;
}

function sheet(items, o = {}) {
  const sc = line(items, {bpm: BPM});
  const beats = items.reduce((a, [, b]) => a + b, 0);
  return picture({
    id: o.id ?? 'v5cp', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: (o.score ?? sc).events, title: o.title, subtitle: o.subtitle,
    staff: {events: sc.events, meter: [4, 4], bars: Math.max(1, Math.ceil(beats / 4)), progressive: o.progressive, brackets: o.brackets ?? [], marks: o.marks ?? {}},
    caption: o.caption
  });
}

/** Diatonic step of a white key (До4–Мі5) moved by `k` steps. */
const stepped = (m, k) => SCALE[Math.max(0, Math.min(SCALE.length - 1, SCALE.indexOf(m) + k))] ?? m;

/* ---------------- stories ---------------- */

function intro() {
  const items = phraseOf(PARTS);
  const sc = line(items, {bpm: BPM});
  return story(ID, 'intro', [
    part('Чотиритактова фраза. Послухай її цілком.', sc, f => sheet(items, {frame: f, progressive: true}), {length: 11, tail: 1.2}),
    part('Мотив a, його варіант a′ на крок вище, контраст b — і повернення a.', sc, f => sheet(items, {frame: f, brackets: formBrackets(PARTS)}), {length: 11, tail: 1}),
    part('Повернення першого мотиву ставить крапку: фраза завершена.', null, () => sheet(items, {brackets: formBrackets(PARTS), caption: 'Повтор · контраст · повернення'}), {length: 7})
  ]);
}

/** The closing story: the learner's saved phrase; the demonstration phrase when there is none. */
function outro() {
  const work = latestWork('lesson-create-phrase');
  const own = Boolean(work?.notes?.length);
  const items = own ? work.notes.map(n => [n.midi, n.beats]) : phraseOf(PARTS);
  const sc = line(items, {bpm: own ? work.bpm : BPM});
  const base = {id: 'v5ocp', scene: 'stand', title: own ? (work.name || 'Моя фраза') : 'Фраза a a′ b a', subtitle: own ? 'твоя фраза · «Мої мелодії»' : AUTHORED};
  return story(ID, 'outro', [
    part(own ? 'Твоя фраза. Послухай її цілком.' : 'Навчальна фраза. Послухай її цілком.', sc, f => sheet(items, {...base, frame: f, score: sc}), {length: 12, tail: 1.6}),
    part(own ? 'Вона збережена в «Моїх мелодіях»: її можна відкрити у «Відкритті».' : 'Повтор, контраст і повернення — три кроки до завершеної фрази.', null, () => sheet(items, {...base, caption: own ? 'Відкриття → Експерименти → Мої мелодії' : 'a · a′ · b · a', brackets: own ? [] : formBrackets(PARTS)}), {length: 8}),
    part('Почуй ще раз.', sc, f => sheet(items, {...base, frame: f, score: sc}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- steps ---------------- */

/** A phrase with one part replaced by the learner's places (null = an empty place). */
function withPart(parts, key, notes, beats) {
  return phraseOf({...parts, [key]: notes.map((m, i) => [m ?? null, beats[i]])});
}
/** Empty places sound as rests, so the rest of the phrase keeps its place in time. */
const play = items => line(items, {bpm: BPM});

/** An editor step for one part of the template; the rest of the phrase stays. */
function partStep(id, key, o = {}) {
  const parts = o.parts ?? PARTS;
  const n = o.slots ?? parts[key].length;
  const beats = o.beats ?? parts[key].map(([, b]) => b);
  return {
    id, kind: 'compose', keys: KEYS, slots: n, beats, durations: o.durations === false ? undefined : DURATIONS,
    start: o.start, questionLabel: o.questionLabel ?? 'Послухати фразу',
    title: o.title, lead: o.lead,
    question: () => play(withPart(parts, key, Array(n).fill(null), beats)),
    full: (api, notes, b) => play(withPart(parts, key, notes, b)),
    plain: o.original ? () => play(phraseOf(parts)) : undefined, plainLabel: 'Оригінал', plainAlways: true,
    picture: (api, frame, {notes, beats: b}) => {
      const items = withPart(parts, key, notes, b);
      const full = notes.every(m => m != null);
      return sheet(items, {frame: frame && frame.time >= 0 ? frame : null, brackets: full ? formBrackets({...parts, [key]: notes.map((m, i) => [m, b[i]])}) : [],
        caption: full ? '' : `Порожні місця — такт ${LABEL[key]}`});
    },
    reaction: o.reaction,
    ...o.extra
  };
}

/** Facts about a phrase: does it end on До, does it bring the first motif back? */
function phraseFacts(items) {
  const notes = items.map(([m]) => m);
  const last = notes.at(-1);
  const end = last % 12 === 0 ? `Фраза закінчується на ${UK[last]} — є крапка.` : `Фраза закінчується на ${UK[last]}: крапки ще немає.`;
  const first = notes.slice(0, 2).join(), tail = notes.slice(-3, -1).join();
  const back = notes.length >= 5 && notes.slice(-3).slice(0, 2).join() === first ? ' Початок повертається наприкінці — це повернення.' : '';
  return end + back + (first === tail && !back ? ' Перший мотив повертається.' : '');
}

/* ---------------- laboratory ---------------- */

const SHOW = {
  a: {label: 'a — мотив', after: 'Мі — Ре — До: мотив a.'},
  a2: {label: 'a′ — варіант', after: 'Той самий малюнок на крок вище: варіант a′.'},
  b: {label: 'b — контраст', after: 'Соль — Ля — Соль — Фа: інший рух і рівні чверті — контраст.'},
  ret: {label: 'a — повернення', after: 'Мотив a знову: повернення ставить крапку.'}
};

const LAB = [
  {
    id: 'CP-L1', kind: 'explore', need: 4,
    title: 'Чотири частини фрази.',
    lead: 'Послухай кожну частину окремо.',
    prompt: 'Почни з мотиву a.',
    options: Object.entries(SHOW).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => line(PARTS[id], {bpm: BPM})})),
    picture: (api, frame, {choice}) => {
      if (!choice) return sheet(phraseOf(PARTS), {caption: 'Фраза a a′ b a', brackets: []});
      return sheet(PARTS[choice], {frame, brackets: [{a: 0, b: PARTS[choice].length - 1, label: LABEL[choice]}], caption: SHOW[choice].label});
    }
  },
  partStep('CP-L2', 'a2', {
    title: 'Зміни один звук і одну тривалість.',
    lead: 'Тут стоїть a′. Обери місце, зміни звук або тривалість. Порівняй «Оригінал» і свою фразу.',
    start: PARTS.a2.map(([m]) => m), original: true,
    reaction: notes => (notes.join() === PARTS.a2.map(([m]) => m).join() ? 'Звуки ті самі, що в оригіналі. Порівняй тривалості на слух.' : `Твій a′: ${notes.map(m => UK[m]).join(' — ')}. Порівняй з оригіналом: що змінилося в характері?`)
  })
];

/* ---------------- practice: the template a a' b a ---------------- */

const guided = () => [
  partStep('CP-G1', 'ret', {
    title: 'Поверни перший мотив.', lead: 'Останній такт порожній. Поверни мотив a: три звуки, крапка на До.',
    reaction: notes => (notes.join() === PARTS.a.map(([m]) => m).join() ? 'Мотив a повернувся — фраза завершена.' : phraseFacts(withPart(PARTS, 'ret', notes, [1, 1, 2])))
  }),
  partStep('CP-G2', 'a2', {
    title: 'Варіант мотиву.', lead: 'Другий такт порожній. Напиши a′ — мотив a, але трохи інакше: вище, нижче чи з іншою тривалістю.',
    reaction: notes => {
      const a = PARTS.a.map(([m]) => m);
      const same = notes.join() === a.join();
      const shape = notes.every((m, i) => i === 0 || Math.sign(m - notes[i - 1]) === Math.sign(a[i] - a[i - 1]));
      return same ? 'Це точний повтор a. Варіант змінює щось одне — спробуй зсунути на крок.' : shape ? 'Малюнок той самий, висота інша — це варіант a′.' : 'Малюнок змінився сильніше: це вже майже новий мотив.';
    }
  }),
  partStep('CP-G3', 'b', {
    title: 'Контраст.', lead: 'Третій такт порожній. Напиши b — щось інше: інший напрям, інший ритм.',
    reaction: notes => `Контраст: ${notes.map(m => UK[m]).join(' — ')}. Після нього повернення a звучить як дім.`
  })
];

/** Independent (creative): the learner's motif a grows into a a′ b a. */
function grown(notes, beats) {
  const a = notes.map((m, i) => [m, beats[i]]);
  const a2 = a.map(([m, b]) => [m == null ? null : stepped(m, 1), b]);
  return [...a, ...a2, ...PARTS.b, ...a];
}

const independent = p => p.items.map((start, i) => ({
  id: `CP-I0${i + 1}`, kind: 'compose', keys: KEYS, slots: 3, beats: [1, 1, 2], durations: DURATIONS, creative: true,
  questionLabel: 'Послухати шаблон',
  title: `Власний мотив ${i + 1}.`,
  lead: 'Напиши мотив a з трьох звуків. З нього виросте ціла фраза a a′ b a. Тут немає правильної відповіді.',
  start: [start, null, null],
  question: () => play(phraseOf(PARTS)),
  full: (api, notes, b) => play(grown(notes, b)),
  picture: (api, frame, {notes, beats: b}) => {
    const items = notes.every(Boolean) ? grown(notes, b) : notes.map((m, k) => [m, b[k]]);
    return sheet(items, {frame: frame && frame.time >= 0 ? frame : null, brackets: notes.every(Boolean) ? formBrackets({a: notes.map((m, k) => [m, b[k]]), a2: notes, b: PARTS.b, ret: notes}) : [],
      caption: notes.every(Boolean) ? 'Твій мотив у формі a a′ b a' : 'Мотив a'});
  },
  reaction: (notes, b) => phraseFacts(grown(notes, b))
}));

/* ---------------- mission: a phrase for «Відкриття» ---------------- */

const mission = () => [{
  id: 'CP-M1', kind: 'compose', keys: KEYS, slots: 8, beats: [1, 1, 2, 1, 1, 1, 1, 4], durations: DURATIONS,
  questionLabel: 'Послухати зразок',
  title: 'Фраза для «Відкриття».',
  lead: 'Створи фразу з восьми звуків (2–4 такти). Відредагуй звуки й тривалості, послухай, назви й збережи.',
  question: () => play(phraseOf(PARTS)),
  full: (api, notes, b) => play(notes.map((m, i) => [m, b[i]])),
  picture: (api, frame, {notes, beats: b}) => {
    const items = notes.map((m, i) => [m, b[i]]).filter(([m]) => m != null);
    if (!items.length) return picture({id: 'v5cpm', course: C, scene: SCENE, neutral: 'Почни з мотиву'});
    return sheet(items, {frame: frame && frame.time >= 0 ? frame : null, caption: `${items.length} із 8 звуків · ${items.reduce((s, [, q]) => s + q, 0)} дол.`});
  },
  reaction: (notes, b) => phraseFacts(notes.map((m, i) => [m, b[i]])),
  save: {name: 'Моя фраза', melody: (notes, b) => ({notes: notes.map((midi, i) => ({midi, beats: b[i]})), bpm: BPM})}
}];

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle} = picker(seed, 0x68a);
  return {items: shuffle([60, 64, 67, 72]).slice(0, 2)};
}

export default defineLesson({
  id: ID, course: C, skill: 'create', practiceLabel: 'фраза a a′ b a',
  creativeLabel: 'Фразу створено',
  piece: {title: 'Твоя фраза', by: 'Мої мелодії'},
  dynamicOutro: true,
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути частини фрази й відредагувати одну з них.',
    guided: 'Заповнити шаблон a a′ b a: повернення, варіант, контраст.',
    independent: 'Власний мотив, з якого виростає ціла фраза.',
    mission: 'Створити, назвати й зберегти фразу для «Відкриття».',
    outro: 'Послухати свою фразу.'
  },
  help: {
    default: 'Поверни перший мотив наприкінці — так фраза отримає крапку.',
    mission: 'Поверни перший мотив наприкінці й закінчи на До.'
  },
  adviceGood: 'Твоя фраза чекає в «Моїх мелодіях» у «Відкритті».',
  adviceWeak: 'Порада: повтор, контраст, повернення — і крапка на До.'
});
