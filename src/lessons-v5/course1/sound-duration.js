/**
 * 1.3 «Довго чи коротко?» (sound-duration) — V5 contract LESSONS/1_3.
 * Goal: compare the duration of two sounds of the same pitch, measured in
 * beats of the pulse (not «by eye»). Loudness is a distractor, not a cue.
 * Composition: a ribbon of light on the desk that grows only while the sound lasts.
 */
import {defineLesson} from '../define.js';
import {line, clickTrack, makeScore, VELOCITY, balanced, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'sound-duration';
const C = 1;
const BPM = 72;
const T = 60 / BPM;
const acc = n => (n === 1 ? '1 долю' : n < 5 ? `${n} долі` : `${n} долей`);
const word = n => (n === 1 ? '1 доля' : n < 5 ? `${n} долі` : `${n} долей`);

/** One sound of `beats` with the pulse under it (clicks on every beat). */
function held(midi, beats, {pulse = true, velocity = VELOCITY.melody, lead = 0} = {}) {
  const events = [{at: lead * T, duration: beats * T * 0.96, notes: [midi], velocity, q: lead, qd: beats, index: 0}];
  if (pulse) events.push(...clickTrack(Array.from({length: beats + lead + 1}, (_, i) => i), BPM));
  return makeScore(events, (beats + lead + 1) * T);
}

/** Two sounds of one pitch: first, a pause of one beat, second. Optional quiet pulse. */
function twoSounds(midi, a, b, {pulse = false, loud = null} = {}) {
  const vel = i => (loud === i ? 0.9 : loud === null ? VELOCITY.melody : 0.42);
  const events = [
    {at: 0, duration: a * T * 0.96, notes: [midi], velocity: vel(0), q: 0, qd: a, index: 0},
    {at: (a + 1) * T, duration: b * T * 0.96, notes: [midi], velocity: vel(1), q: a + 1, qd: b, index: 1}
  ];
  if (pulse) events.push(...clickTrack(Array.from({length: a + b + 2}, (_, i) => i), BPM));
  return makeScore(events, (a + b + 1.4) * T);
}

const ribbonsOf = (score, {labels = false} = {}) => score.events.filter(e => e.role !== 'click').map((e, i) => ({start: e.q, length: e.qd, at: e.at, label: labels ? word(e.qd) : '', tone: i ? '#c9a7f9' : '#8950db'}));

const view = (score, frame, {scale = true, labels = false, beats = null, caption = '', staff = false} = {}) => picture({
  id: 'v5sd', course: C, scene: 'window', frame, events: score.events,
  ribbons: {ribbons: ribbonsOf(score, {labels}), beats: beats ?? Math.ceil(Math.max(...score.events.map(e => (e.q ?? 0) + (e.qd ?? 0)))), bpm: BPM, scale, numbers: scale},
  staff: staff ? {events: score.events.filter(e => e.role !== 'click'), meter: [4, 4], names: false} : null,
  caption
});

/* ---------------- stories ---------------- */

function intro() {
  const short = held(60, 1, {pulse: false}), long = held(60, 3, {pulse: false});
  const measured = held(60, 3), both = twoSounds(60, 1, 3, {pulse: true});
  const loud = twoSounds(60, 1, 3, {loud: 0});
  return story(ID, 'intro', [
    part('Один звук у залі одразу згасає.', short, f => view(short, f, {scale: false, beats: 4}), {length: 5}),
    part('Інший — *зависає* в повітрі.', long, f => view(long, f, {scale: false, beats: 4}), {length: 6}),
    part('Тривалість міряємо *долями* пульсу.', measured, f => view(measured, f, {beats: 4, labels: true}), {length: 7}),
    part('Довгий звук займає більше кроків пульсу.', both, f => view(both, f, {beats: 6, labels: true}), {length: 8}),
    part('Гучніший звук не означає довший.', loud, f => view(loud, f, {beats: 6, labels: true, caption: 'перший гучніший, другий довший'}), {length: 8}),
    part('Спробуй розтягнути звук самостійно.', null, () => view(held(60, 2), null, {beats: 4, labels: true}), {length: 4})
  ]);
}

/** An authored teaching piece: long notes over a moving accompaniment (the requested Saint-Saëns excerpt is not verified). */
function outroScore() {
  const melody = [[67, 3], [71, 1], [74, 2], [72, 1], [71, 1], [69, 4], [67, 4]];
  const top = line(melody, {bpm: 66});
  const bass = [];
  const k = 60 / 66;
  for (let q = 0; q < 16; q += 0.5) {
    const chord = q < 8 ? [43, 50, 55, 59] : [45, 52, 57, 60];
    const n = chord[Math.floor(q * 2) % 4];
    bass.push({at: q * k, duration: 0.5 * k * 0.8, notes: [q >= 12 ? [43, 50, 55, 59][Math.floor(q * 2) % 4] : n], velocity: 0.34, role: 'accomp'});
  }
  return makeScore([...top.events, ...bass], 16 * k + 0.4);
}

function outro() {
  const score = outroScore();
  const melody = score.events.filter(e => e.role !== 'accomp');
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Довгі звуки над рухом', subtitle: AUTHORED,
    score: {...score, events: score.events}, staff: {events: melody, meter: [4, 4], fifths: 1},
    listen: 'Послухай: мелодія тягнеться, а супровід рухається.',
    feature: {text: 'Найдовші звуки мелодії тривають *чотири долі*.', staff: {events: melody, marks: {5: 'focus', 6: 'focus'}, labels: i => (melody[i]?.qd >= 4 ? '4 долі' : '')}},
    again: 'Почуй, як довгі звуки тримаються над рухливим супроводом.'
  });
}

/* ---------------- practice ---------------- */

const LAB = [
  {
    id: 'D-L1', kind: 'explore', title: 'Розтягни стрічку звуку.',
    lead: 'Обери довжину — і почуй, скільки ударів пульсу триває звук.',
    prompt: 'Почни з однієї долі, потім розтягни звук.',
    options: [1, 2, 3, 4].map(n => ({id: n, label: word(n), build: () => held(60, n), after: `${word(n)} — ${n === 1 ? 'один крок' : n + ' кроки'} пульсу.`})),
    picture: (api, frame, {choice}) => view(held(60, choice ?? 1), frame, {beats: 5, labels: !frame || frame.time === undefined})
  },
  {
    id: 'D-L2', kind: 'choice', neutral: true, title: 'Який звук довший?',
    lead: 'Дві стрічки на шкалі пульсу.',
    listen: {label: 'Послухати', build: () => twoSounds(60, 1, 3, {pulse: true})},
    options: [{id: 'first', label: 'Перший'}, {id: 'second', label: 'Другий'}], answer: 'second',
    explain: () => 'Другий звук триває 3 долі, перший — 1. Довгий звук займає більше ударів.',
    art: (api, frame, {answered}) => view(twoSounds(60, 1, 3, {pulse: true}), frame, {beats: 6, labels: answered})
  },
  {
    id: 'D-L3', kind: 'choice', neutral: true, title: 'А тепер без шкали.',
    lead: 'Порахуй удари про себе, поки звучить кожен звук.',
    listen: {label: 'Послухати', build: () => twoSounds(64, 4, 2)},
    options: [{id: 'first', label: 'Перший'}, {id: 'second', label: 'Другий'}], answer: 'first',
    explain: () => 'Перший звук — 4 долі, другий — 2.',
    art: (api, frame, {answered}) => (answered ? view(twoSounds(64, 4, 2), null, {beats: 7, labels: true}) : picture({id: 'v5sd', course: C, scene: 'window', frame, neutral: 'Два звуки'}))
  }
];

function guided(p) {
  const [a, b, c] = p.guided;
  const item = (it, i, mode) => {
    const sc = twoSounds(it.midi, it.a, it.b, {pulse: mode === 'scale'});
    const answer = it.a > it.b ? 'first' : 'second';
    return {
      id: 'D-G' + (i + 1), kind: 'choice', title: 'Який звук довший?',
      lead: mode === 'scale' ? 'Шкала пульсу видна під час звучання.' : mode === 'after' ? 'Шкала з’явиться після відповіді.' : 'Без шкали: тримай пульс про себе.',
      listen: {label: 'Послухати', build: () => sc},
      options: [{id: 'first', label: 'Перший'}, {id: 'second', label: 'Другий'}], answer,
      explain: (api, r) => `${answer === 'first' ? 'Перший' : 'Другий'} звук довший: він триває ${acc(Math.max(it.a, it.b))}, а ${answer === 'first' ? 'другий' : 'перший'} — ${acc(Math.min(it.a, it.b))}.`,
      art: (api, frame, {answered}) => (mode === 'scale' || answered ? view(sc, answered ? null : frame, {beats: it.a + it.b + 1, labels: answered}) : picture({id: 'v5sd', course: C, scene: 'window', frame, neutral: 'Два звуки'}))
    };
  };
  return [item(a, 0, 'scale'), item(b, 1, 'after'), item(c, 2, 'none')];
}

function independent(p) {
  return p.items.map((it, n) => {
    const sc = twoSounds(it.midi, it.a, it.b, {loud: it.loud});
    const answer = it.a > it.b ? 'first' : 'second';
    return {
      id: 'D' + String(7 + n).padStart(2, '0'), kind: 'choice', title: 'Який звук довший?',
      listen: {label: 'Послухати', build: () => sc},
      options: [{id: 'first', label: 'Перший'}, {id: 'second', label: 'Другий'}], answer,
      explain: (api, r) => {
        const right = `${answer === 'first' ? 'Перший' : 'Другий'} звук довший: він триває ${acc(Math.max(it.a, it.b))}, а ${answer === 'first' ? 'другий' : 'перший'} — ${acc(Math.min(it.a, it.b))}.`;
        if (r.answer === answer) return right;
        return right + (it.loud !== null && (it.loud === 0) === (answer === 'second') ? ' Гучніший звук був коротшим.' : '');
      },
      after: [{label: 'Послухати з пульсом', build: () => twoSounds(it.midi, it.a, it.b, {pulse: true, loud: it.loud})}],
      art: (api, frame, {answered}) => (answered ? view(sc, null, {beats: it.a + it.b + 1, labels: true}) : picture({id: 'v5sd', course: C, scene: 'window', frame, neutral: 'Два звуки'}))
    };
  });
}

/** Mission phrases: four sounds, one clearly the longest. */
const PHRASES = [
  {notes: [64, 62, 60, 67], beats: [1, 1, 4, 2]},
  {notes: [67, 69, 67, 64], beats: [2, 1, 1, 4]},
  {notes: [60, 64, 62, 60], beats: [1, 3, 1, 1]},
  {notes: [65, 64, 62, 60], beats: [4, 1, 1, 2]}
];

function mission(p) {
  return p.phrases.map((ph, n) => {
    const sc = line(ph.notes.map((m, i) => [m, ph.beats[i]]), {bpm: BPM});
    const longest = ph.beats.indexOf(Math.max(...ph.beats));
    return {
      id: 'D-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще одна фраза: де найдовший звук?' : 'Познач найдовший звук фрази.',
      lead: 'Чотири звуки — чотири місця.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [0, 1, 2, 3].map(i => ({id: i, label: String(i + 1)})), answer: longest,
      explain: () => `Найдовший — звук ${longest + 1}: ${word(ph.beats[longest])}.`,
      art: (api, frame, {answered}) => picture({id: 'v5sd', course: C, scene: 'window', frame, events: sc.events,
        ribbons: answered ? {ribbons: sc.events.map((e, i) => ({start: e.q, length: e.qd, at: e.at, label: word(e.qd), tone: i === longest ? '#8950db' : '#c9a7f9'})), beats: 8, bpm: BPM} : null,
        contour: answered ? null : {points: ph.notes, hide: true, numbers: true}})
    };
  });
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x13d);
  const pairs = [[1, 3], [2, 4], [1, 2], [3, 1], [4, 2], [2, 1], [1, 4], [3, 2]];
  const firstLonger = balanced(seed, 6, 0x13a);
  const registers = shuffle([67, 69, 72, 74, 65, 71]);
  const items = firstLonger.map((first, i) => {
    let [a, b] = pick(pairs);
    if ((a > b) !== first) [a, b] = [b, a];
    const loud = i % 2 === 0 ? (a > b ? 1 : 0) : null; // half of the items: the shorter one is louder
    return {midi: registers[i], a, b, loud};
  });
  const guided = [{midi: 60, a: 1, b: 2}, {midi: 62, a: 3, b: 1}, {midi: 64, a: 2, b: 4}];
  const phrases = shuffle([0, 1, 2, 3]).slice(0, 2).map(i => PHRASES[i]);
  return {items, guided, phrases};
}

export default defineLesson({
  id: ID, course: C, skill: 'duration', practiceLabel: 'тривалість звуків', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Довгі звуки над рухом', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, що довгий звук займає більше ударів пульсу.',
    guided: 'Порівнювати тривалість, коли шкала поступово зникає.',
    independent: 'Шість пар. Зараховується перша відповідь.',
    mission: 'Знайти найдовший звук у фразі.',
    outro: 'Почути довгі звуки у музиці.'
  },
  help: {
    lab: 'Слухай, скільки ударів пульсу звучить під кожною стрічкою.',
    guided: 'Порахуй удари пульсу, поки звучить кожен звук.',
    independent: 'Порахуй удари пульсу, поки звучить кожен звук. Гучність не важлива.',
    mission: 'Слухай кожен звук до кінця: найдовший займає найбільше долей.',
    default: 'Порахуй удари пульсу, поки звучить кожен звук.'
  },
  adviceWeak: 'Порада: рахуй про себе «раз-два-три» від початку звуку до його кінця і не зважай на гучність.'
});
