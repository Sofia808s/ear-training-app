/**
 * 6.7 «Імпровізація» (improvisation) — V5 contract LESSONS/6_7.
 * Goal: an answer inside a given support. Explanation: develop the idea you
 * heard — repeat a turn of the question, move it, and end on a support note.
 * S01: До – Фа – Соль – До (T – S – D – T), 80 BPM, До мажор, keys До4–До5.
 * The accompaniment plays one chord a bar; the question sounds over T and S,
 * the learner's four sounds (♩ ♩ 𝅗𝅥 | 𝅝) over D and T.
 * Lab: the accompaniment, the question, the support notes; then free play —
 * four sounds of one's own, heard with and without the accompaniment.
 * Guided: «відповідь на тоніці» — the last sound fixed on До, then free.
 * Independent: two answers to new questions, never graded for accuracy.
 * Typical error: the fear of «getting it wrong» — every reaction is a fact
 * about the answer (where it ends, what it repeats), never a verdict.
 * Mission: improvise and save the answer («Мої мелодії»). The closing story
 * plays the learner's own saved answer; without one, an authored example.
 */
import {defineLesson} from '../define.js';
import {picker, makeScore, VELOCITY, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {latestWork} from '../works.js';

const ID = 'improvisation';
const C = 6;
const SCENE = 'desk';
const BPM = 80;
const T = 60 / BPM;
const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const ANSWER_BEATS = [1, 1, 2, 4];
const UK = {60: 'До', 62: 'Ре', 64: 'Мі', 65: 'Фа', 67: 'Соль', 69: 'Ля', 71: 'Сі', 72: 'До'};

/* ---------------- material ---------------- */

/** T – S – D – T, one chord a bar, below the melody (bass + three voices). */
const CHORDS = [
  {fn: 'T', name: 'До', bass: 48, upper: [52, 55, 60]},
  {fn: 'S', name: 'Фа', bass: 41, upper: [53, 57, 60]},
  {fn: 'D', name: 'Соль', bass: 43, upper: [50, 55, 59]},
  {fn: 'T', name: 'До', bass: 48, upper: [52, 55, 60]}
];

function accompaniment({bars = [0, 1, 2, 3]} = {}) {
  const events = [];
  bars.forEach((k, j) => {
    const c = CHORDS[k], at = j * 4 * T;
    events.push({at, duration: 4 * T * 0.96, notes: [c.bass], velocity: VELOCITY.context, role: 'bass', chord: j, q: j * 4, qd: 4});
    for (const h of [0, 2]) events.push({at: at + h * T, duration: 2 * T * 0.9, notes: c.upper, velocity: VELOCITY.context * 0.85, role: 'accomp', chord: j, q: j * 4 + h, qd: 2});
  });
  return events;
}

/** Questions: two bars over T and S, ending open (not on До). */
const QUESTIONS = {
  q1: [[64, 1], [65, 1], [67, 2], [69, 1], [67, 1], [65, 2]],
  q2: [[60, 1], [64, 1], [67, 2], [65, 1], [64, 1], [62, 2]],
  q3: [[67, 1], [64, 1], [60, 2], [65, 1], [69, 1], [72, 2]],
  q4: [[72, 1], [71, 1], [69, 2], [65, 1], [67, 1], [69, 2]],
  q5: [[64, 1], [62, 1], [60, 1], [64, 1], [65, 2], [69, 2]]
};

/** The phrase: the question (bars 1–2), the answer (bars 3–4), the accompaniment under all four. */
function phraseScore(q, answer = null, {accomp = true, from = 0} = {}) {
  const mel = line([...QUESTIONS[q], ...(answer ? answer.map((m, i) => [m, ANSWER_BEATS[i]]) : [])], {bpm: BPM});
  const events = [...mel.events.map(e => ({...e, role: e.index < QUESTIONS[q].length ? 'question' : 'answer'})), ...(accomp ? accompaniment() : [])];
  const bars = answer ? 4 : 2;
  const kept = events.filter(e => e.q >= from && e.q < bars * 4).map(e => ({...e, at: e.at - from * T, q: e.q - from}));
  kept.sort((a, b) => a.at - b.at);
  kept.forEach((e, i) => { e.index = i; });
  return makeScore(kept, (bars * 4 - from) * T + 0.6);
}

/** Only the learner's four sounds (no accompaniment). */
const answerOnly = notes => line(notes.map((m, i) => [m, ANSWER_BEATS[i]]), {bpm: BPM});

/** The studio picture: the melody staff (question + answer) and the function cards. */
function studio(q, answer, o = {}) {
  const melody = line([...QUESTIONS[q], ...answer.map((m, i) => [m ?? 72, ANSWER_BEATS[i]])], {bpm: BPM}).events
    .filter((e, i) => i < QUESTIONS[q].length || answer[i - QUESTIONS[q].length] != null);
  const sounding = o.score ?? phraseScore(q, answer.every(Boolean) ? answer : null);
  return picture({
    id: o.id ?? 'v5im', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sounding.events, title: o.title, subtitle: o.subtitle,
    staff: {events: melody, meter: [4, 4], bars: 4, brackets: o.brackets ?? [], marks: o.marks ?? {}},
    functions: {chords: CHORDS.map(c => ({fn: c.fn, name: c.name}))},
    caption: o.caption ?? 'Такти 1–2: запитання · такти 3–4: твоя відповідь'
  });
}

/** A factual reaction: where the answer ends and what it takes from the question. Never a verdict. */
function reaction(q, notes) {
  const last = notes.at(-1);
  const end = last % 12 === 0
    ? `Відповідь закінчується на ${UK[last]} — тоніці: фраза завершена.`
    : [64, 67].includes(last) ? `Відповідь закінчується на ${UK[last]} — стійкому звуці, але не на тоніці.`
      : `Відповідь закінчується на ${UK[last]}: фраза лишилася відкритою, як нове запитання.`;
  const qn = QUESTIONS[q].map(([m]) => m);
  const sameStart = notes[0] === qn[0] && notes[1] === qn[1];
  const shape = Math.sign(notes[1] - notes[0]) === Math.sign(qn[1] - qn[0]) && notes[1] !== notes[0];
  const idea = sameStart ? ' Початок повторює запитання — це розвиток почутого задуму.'
    : shape ? ' Перший крок іде в тому самому напрямку, що й у запитанні.' : '';
  return end + idea;
}

/* ---------------- stories ---------------- */

function intro() {
  const acc = makeScore(accompaniment(), 16 * T + 0.6);
  const q = phraseScore('q1');
  const model = [67, 65, 64, 60];
  const full = phraseScore('q1', model);
  return story(ID, 'intro', [
    part('Акомпанемент: До — Фа — Соль — До. Тоніка, рух, напруга, дім.', acc, f => studio('q1', [null, null, null, null], {frame: f, score: acc, caption: 'Чотири такти опори'}), {length: 13, tail: 0.8}),
    part('Над ним звучить запитання — два такти.', q, f => studio('q1', [null, null, null, null], {frame: f, score: q}), {length: 8, tail: 0.8}),
    part('Відповідь — чотири звуки над Соль і До. Закінчи на опорному звуці.', full, f => studio('q1', model, {frame: f, score: full, caption: 'Приклад відповіді: Соль — Фа — Мі — До'}), {length: 14, tail: 1.2})
  ]);
}

/** The closing story: the learner's own saved answer; an authored example when there is none. */
function outro() {
  const work = latestWork('lesson-improvisation');
  const notes = work?.notes?.map(n => n.midi) ?? [];
  // A saved work holds the question and the answer; the question is found by its first six notes.
  const q = Object.keys(QUESTIONS).find(k => QUESTIONS[k].every(([m], i) => notes[i] === m));
  const own = Boolean(q) && notes.length === QUESTIONS[q].length + 4;
  const qq = own ? q : 'q2';
  const answer = own ? notes.slice(-4) : [64, 62, 64, 60];
  const sc = phraseScore(qq, answer);
  const title = own ? (work.name || 'Моя відповідь') : 'Приклад відповіді';
  const base = {id: 'v5oim', scene: 'stand', title, subtitle: own ? 'твоя імпровізація' : AUTHORED};
  return story(ID, 'outro', [
    part(own ? 'Твоя відповідь. Послухай запитання й відповідь цілком.' : 'Приклад відповіді. Послухай запитання й відповідь цілком.', sc, f => studio(qq, answer, {...base, frame: f, score: sc}), {length: 15, tail: 1.6}),
    part(reaction(qq, answer).split('.')[0] + '.', null, () => studio(qq, answer, {...base, score: sc, brackets: [{a: 0, b: QUESTIONS[qq].length - 1, label: 'запитання'}, {a: QUESTIONS[qq].length, b: QUESTIONS[qq].length + 3, label: 'відповідь'}]}), {length: 8}),
    part('Почуй ще раз: запитання, відповідь і опора під ними.', sc, f => studio(qq, answer, {...base, frame: f, score: sc}), {length: 15, tail: 1.8})
  ]);
}

/* ---------------- steps ---------------- */

function composeStep(id, q, o = {}) {
  return {
    id, kind: 'compose', keys: KEYS, slots: 4, beats: ANSWER_BEATS, questionLabel: 'Послухати запитання',
    title: o.title ?? 'Відповідь із чотирьох звуків.',
    lead: o.lead ?? 'Послухай запитання. Обери чотири звуки — правильної відповіді немає.',
    start: o.start,
    question: () => phraseScore(q),
    full: (api, notes) => phraseScore(q, notes),
    plain: (api, notes) => answerOnly(notes),
    picture: (api, frame, {notes, playing}) => {
      // «Лише мої звуки» starts at 0 s: shift the frame to the answer bars so the right notes light.
      const f = frame && frame.time >= 0 ? (playing === 'plain' ? {...frame, time: frame.time + 8 * T} : frame) : null;
      return studio(q, notes, {frame: f});
    },
    reaction: notes => reaction(q, notes),
    ...o.extra
  };
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'IM-L1', kind: 'explore', need: 3,
    title: 'Опора під імпровізацією.',
    lead: 'Послухай акомпанемент, запитання й опорні звуки.',
    prompt: 'Почни з акомпанементу.',
    options: [
      {id: 'acc', label: 'Акомпанемент', after: 'До — Фа — Соль — До: чотири такти, один акорд на такт.', build: () => makeScore(accompaniment(), 16 * T + 0.6)},
      {id: 'question', label: 'Запитання', after: 'Два такти мелодії над До і Фа. Вона зупиняється на Фа — запитання відкрите.', build: () => phraseScore('q1')},
      {id: 'support', label: 'Опорні звуки', after: 'До, Мі, Соль — звуки тонічного акорду. На них відповідь звучить завершено.', build: () => line([[60, 1], [64, 1], [67, 1], [72, 1]], {bpm: BPM})}
    ],
    picture: (api, frame, {choice}) => {
      if (choice === 'support') return picture({id: 'v5ims', course: C, scene: SCENE, frame, events: line([[60, 1], [64, 1], [67, 1], [72, 1]], {bpm: BPM}).events,
        staff: {events: line([[60, 1], [64, 1], [67, 1], [72, 1]], {bpm: BPM}).events, meter: [4, 4], bars: 1}, keys: {low: 60, high: 72, marked: [60, 64, 67, 72], labels: true}, caption: 'Опорні звуки До мажору'});
      const sc = choice === 'question' ? phraseScore('q1') : makeScore(accompaniment(), 16 * T + 0.6);
      return studio('q1', [null, null, null, null], {frame: choice ? frame : null, score: sc});
    }
  },
  {
    ...composeStep('IM-L2', 'q1', {title: 'Вільна гра: чотири звуки.', lead: 'Обери будь-які чотири звуки. Послухай їх із акомпанементом і окремо.'}),
    reaction: notes => `Твої звуки: ${notes.map(m => UK[m]).join(' — ')}. ${reaction('q1', notes)}`
  }
];

/* ---------------- practice ---------------- */

const guided = p => [
  composeStep('IM-G1', p.guided[0], {title: 'Відповідь на тоніці.', lead: 'Останній звук уже стоїть на До. Обери три звуки перед ним.', start: [null, null, null, 60]}),
  composeStep('IM-G2', p.guided[1], {title: 'Відповідь на тоніці без підказки.', lead: 'Тепер усі чотири звуки твої. Спробуй закінчити на До.'}),
  composeStep('IM-G3', p.guided[2], {title: 'Розвинь запитання.', lead: 'Почни відповідь так само, як запитання, а закінчи на опорному звуці.'})
];

const independent = p => p.items.map((q, i) => ({
  ...composeStep(`IM-I0${i + 1}`, q, {title: `Нове запитання ${i + 1}.`, lead: 'Твоя відповідь. Тут не рахують правильність — лише послухай, що вийшло.'}),
  creative: true
}));

const mission = p => [composeStep('IM-M1', p.mission, {
  title: 'Імпровізуй відповідь і збережи її.',
  lead: 'Нове запитання. Склади відповідь, послухай, заверши — і збережи у «Моїх мелодіях».',
  extra: {
    save: {
      name: 'Моя відповідь',
      melody: notes => ({notes: [...QUESTIONS[p.mission].map(([midi, beats]) => ({midi, beats})), ...notes.map((midi, i) => ({midi, beats: ANSWER_BEATS[i]}))], bpm: BPM})
    }
  }
})];

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle} = picker(seed, 0x67a);
  const list = shuffle(['q2', 'q3', 'q4', 'q5']);
  return {guided: [list[0], list[1], 'q1'], items: [list[2], list[3]], mission: shuffle(['q2', 'q3', 'q4', 'q5']).find(q => q !== list[2] && q !== list[3]) ?? 'q1'};
}

export default defineLesson({
  id: ID, course: C, skill: 'create', practiceLabel: 'запитання і відповідь',
  creativeLabel: 'Відповідь створено',
  piece: {title: 'Твоя відповідь', by: 'імпровізація'},
  dynamicOutro: true,
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути опору й зіграти чотири власні звуки над нею.',
    guided: 'Відповідати на запитання, закінчуючи на опорному звуці.',
    independent: 'Дві власні відповіді на нові запитання — без оцінки.',
    mission: 'Імпровізувати відповідь і зберегти її.',
    outro: 'Послухати свою відповідь цілком.'
  },
  help: {
    default: 'Закінчи на опорному звуці: До, Мі або Соль. Тут немає помилок — лише вибір.',
    mission: 'Закінчи на опорному звуці. Можна почати так само, як запитання.'
  },
  adviceGood: 'Твої відповіді звучать як продовження запитання. Збережені фрази чекають у «Відкритті».',
  adviceWeak: 'Порада: почни відповідь із повтору початку запитання й закінчи на До.'
});
