/**
 * 3.10 «Місія: тональна опора» (tonality-mission) — V5 contract LESSONS/3_10.
 * Goal: combine tonic, mode, meter and ending. Every feature is checked on
 * its own («Яку ознаку ти зараз визначаєш?»): one question asks one thing.
 * Composition: a passport card of a phrase, filled feature by feature.
 *
 * The tonic is never asked by its letter name (no absolute pitch): after the
 * phrase three single sounds are offered, and the learner picks the one the
 * phrase rests on.
 * The close-up uses Frère Jacques as the passport piece (the contract leaves
 * the choice to the owner; noted in the register).
 */
import {defineLesson} from '../define.js';
import {picker, balanced, compare, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {degrees, keyName, tonicName, fifthsOf, tonalView, cadence, MINOR_MARKS} from '../tonal.js';
import {accompanied, melodyOf, downbeatMarks, generated} from '../meter.js';

const ID = 'tonality-mission';
const C = 3;
const SCENE = 'stand';
const LETTERS = ['А', 'Б', 'В'];
const FEATURE = {tonic: 'Тоніка', mode: 'Лад', meter: 'Розмір', ending: 'Завершення'};
const MODE_OPTIONS = [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}];
const METER_OPTIONS = [2, 3, 4].map(b => ({id: b, label: `${b}/4`}));
const END_OPTIONS = [{id: 'closed', label: 'Завершена'}, {id: 'open', label: 'Незавершена'}];
const BARS = {2: 8, 3: 6, 4: 4};
const BPM = {2: 96, 3: 92, 4: 84};

/** A phrase of the lesson: {tonic, mode, beats, end, bars, bpm} → score. */
function phraseScore(ph) {
  return Object.assign(accompanied(ph.bars, {beats: ph.beats, bpm: ph.bpm, tonic: ph.tonic, mode: ph.mode}), {bpm: ph.bpm});
}
const closed = ph => ph.end === 1 || ph.end === 8;
const passportText = ph => `${keyName(ph.tonic, ph.mode)} · ${ph.beats}/4 · ${closed(ph) ? 'завершена' : 'незавершена'}`;

/** The phrase on a staff with its key and meter; the passport lines filled so far. */
function passportView(ph, {frame = null, marks = {}, show = [], hide = false, title, id = 'v5tm'} = {}) {
  const sc = phraseScore(ph);
  const mel = melodyOf(sc);
  const lines = ['tonic', 'mode', 'meter', 'ending'].map(k => `${FEATURE[k]}: ${show.includes(k) ? ({
    tonic: tonicName(ph.tonic, ph.mode), mode: ph.mode === 'major' ? 'мажор' : 'мінор', meter: `${ph.beats}/4`, ending: closed(ph) ? 'на тоніці' : 'не на тоніці'
  })[k] : '—'}`);
  return picture({
    id, course: C, scene: SCENE, frame, events: sc.events, title: title ?? 'Паспорт фрази',
    staff: {events: mel, meter: [ph.beats, 4], bars: ph.bars.length, fifths: show.includes('mode') || show.includes('tonic') ? fifthsOf(ph.tonic, ph.mode) : 0, marks, hide},
    caption: lines.join(' · ')
  });
}

/* ---------------- one question per feature ---------------- */

function tonicStep(id, ph, {graded, lead, show = []}) {
  const sc = phraseScore(ph);
  // Three single sounds: the tonic, the fifth and the third (order from the plan).
  const tones = ph.candidates.map(d => degrees([[d, 2]], ph.tonic, ph.mode, {bpm: 72}));
  const answer = ph.candidates.indexOf(1);
  return {
    id, kind: 'choice', graded, title: 'Тоніка: на якому звуці фраза спочиває?',
    lead: lead ?? 'Послухай фразу, потім три звуки. Обери той, що звучить як дім.',
    listen: {label: 'Послухати', build: () => compare([{label: 'Фраза', score: sc}, ...tones.map((t, i) => ({label: `Звук ${LETTERS[i]}`, score: t}))]), split: true},
    options: LETTERS.map((l, i) => ({id: i, label: `Звук ${l}`})), answer,
    explain: () => `Звук ${LETTERS[answer]} — ${tonicName(ph.tonic, ph.mode)}: на ньому фраза закінчується й спочиває. Інші — V і III сходинки.`,
    art: (api, frame, {answered}) => (answered
      ? passportView(ph, {show: [...show, 'tonic'], marks: {[melodyOf(sc).length - 1]: 'focus'}})
      : picture({id: 'v5tmn', course: C, scene: SCENE, frame, neutral: 'Фраза, потім три звуки'}))
  };
}

function modeStep(id, ph, {graded, lead, show = []}) {
  const sc = phraseScore(ph);
  return {
    id, kind: 'choice', graded, title: 'Лад: мажор чи мінор?',
    lead: lead ?? 'Знайди тоніку й послухай третю сходинку над нею.',
    listen: {label: 'Послухати', build: () => sc},
    options: MODE_OPTIONS, answer: ph.mode,
    explain: () => `${keyName(ph.tonic, ph.mode)}: над тонікою ${ph.mode === 'major' ? 'велика' : 'мала'} терція.`,
    art: (api, frame, {answered}) => (answered ? passportView(ph, {show: [...show, 'tonic', 'mode']}) : picture({id: 'v5tmn', course: C, scene: SCENE, frame, neutral: 'Фраза із супроводом'}))
  };
}

function meterStep(id, ph, {graded, lead, show = []}) {
  const sc = phraseScore(ph);
  return {
    id, kind: 'choice', graded, title: 'Розмір: по скільки чвертей у такті?',
    lead: lead ?? 'Скільки кроків від одного сильного до наступного? Слухай бас і зміну акорду.',
    listen: {label: 'Послухати', build: () => sc},
    options: METER_OPTIONS, answer: ph.beats,
    explain: () => `${ph.beats}/4: бас і новий акорд приходять кожні ${{2: 'дві', 3: 'три', 4: 'чотири'}[ph.beats]} чверті${ph.beats === 4 ? ', на третій долі — слабша опора' : ''}.`,
    art: (api, frame, {answered}) => (answered ? passportView(ph, {show: [...show, 'meter'], marks: downbeatMarks(sc, ph.beats)}) : picture({id: 'v5tmn', course: C, scene: SCENE, frame, neutral: 'Фраза із супроводом'}))
  };
}

function endingStep(id, ph, {graded, lead, show = []}) {
  const sc = phraseScore(ph);
  const last = melodyOf(sc).length - 1;
  return {
    id, kind: 'choice', graded, title: 'Завершення: фраза закінчилась?',
    lead: lead ?? 'Послухай останній звук. Він на тоніці чи ще чекає продовження?',
    listen: {label: 'Послухати', build: () => sc},
    options: END_OPTIONS, answer: closed(ph) ? 'closed' : 'open',
    explain: () => (closed(ph)
      ? `Фраза закінчується на тоніці ${tonicName(ph.tonic, ph.mode)} після V: завершено.`
      : `Фраза зупиняється на ${ph.end === 5 ? 'V' : ph.end === 2 ? 'II' : 'VII'} сходинці над акордом V: звук чекає продовження.`),
    after: closed(ph) ? null : [{label: 'Почути тоніку після фрази', build: () => chain([sc, degrees([[1, 3]], ph.tonic, ph.mode)], 0.3)}],
    art: (api, frame, {answered}) => (answered ? passportView(ph, {show: [...show, 'ending'], marks: {[last]: 'focus'}}) : picture({id: 'v5tmn', course: C, scene: SCENE, frame, neutral: 'Слухай кінець фрази'}))
  };
}

const STEP = {tonic: tonicStep, mode: modeStep, meter: meterStep, ending: endingStep};

/* ---------------- stories ---------------- */

/** S01: a new phrase in G major, 3/4, closing on G. */
const S01 = {tonic: 67, mode: 'major', beats: 3, end: 1, bpm: 92, candidates: [5, 1, 3], bars: [
  {notes: [1, 2, 3], chord: 'I'}, {notes: [[4, 2], 2], chord: 'V'}, {notes: [3, 4, 5], chord: 'I'}, {notes: [[6, 2], 4], chord: 'IV'},
  {notes: [[5, 2], 7], chord: 'V'}, {notes: [[8, 3]], chord: 'I'}
]};

function intro() {
  const sc = phraseScore(S01);
  return story(ID, 'intro', [
    part('Нова фраза. Слухай цілком.', sc, f => passportView(S01, {frame: f}), {length: 9}),
    part('Опора — Соль: тут фраза спочиває.', degrees([5, 3, [1, 3]], 67, 'major', {bpm: 72}),
      f => tonalView(degrees([5, 3, [1, 3]], 67, 'major', {bpm: 72}), 67, 'major', {frame: f, scene: SCENE, id: 'v5tmi', marks: {1: 'stable'}, caption: 'Тоніка: Соль'}), {length: 6}),
    part('Над Соль — Сі: велика терція. Лад — мажор. Розмір — 3/4.', sc, f => passportView(S01, {frame: f, show: ['tonic', 'mode', 'meter'], marks: downbeatMarks(sc, 3)}), {length: 9}),
    part('Кожну ознаку перевіряємо окремо — так складається паспорт.', null, () => passportView(S01, {show: ['tonic', 'mode', 'meter', 'ending']}), {length: 6})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('frereJacques');
  const ev = score.events;
  const last = ev.length - 1;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'народна пісня-канон',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай «Frère Jacques» цілком: паспорт складемо разом.',
    feature: {
      text: 'Тоніка До, лад мажор, розмір 4/4. Пісня завершується на тоніці.',
      staff: {marks: {[last]: 'focus', 0: 'focus'}},
      caption: 'Паспорт: До мажор · 4/4 · завершена'
    },
    again: 'Почуй пісню ще раз і перевір кожну ознаку самостійно.'
  });
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'TM-L1', kind: 'explore', need: 4,
    title: 'Розбери фразу: опора → лад → розмір.',
    lead: 'Кожна кнопка показує одну ознаку тієї самої фрази.',
    prompt: 'Почни з усієї фрази.',
    options: [
      {id: 'all', label: 'Уся фраза', build: () => phraseScore(S01), after: 'Фраза в Соль мажорі, 3/4, закінчується на Соль.'},
      {id: 'tonic', label: 'Опора', build: () => chain([phraseScore(S01), degrees([[1, 3]], 67)], 0.6), after: 'Тоніка — Соль: після фрази цей звук звучить як дім.'},
      {id: 'mode', label: 'Лад', build: () => degrees([1, 2, [3, 2]], 67, 'major', {bpm: 72}), after: 'Соль–Ля–Сі: III — Сі, велика терція над тонікою. Мажор.'},
      {id: 'meter', label: 'Розмір', build: () => ({...phraseScore(S01), events: phraseScore(S01).events.filter(e => e.role === 'accomp')}), after: 'Лише супровід: бас кожні три чверті — 3/4.'}
    ],
    picture: (api, frame, {choice}) => {
      if (choice === 'mode') return tonalView(degrees([1, 2, [3, 2]], 67, 'major', {bpm: 72}), 67, 'major', {frame, scene: SCENE, id: 'v5tml', marks: {1: 'stable', 3: 'focus'}, names: {1: 'Соль', 3: 'Сі'}});
      const show = {all: [], tonic: ['tonic'], meter: ['tonic', 'mode', 'meter']}[choice ?? 'all'] ?? [];
      const sc = phraseScore(S01);
      return passportView(S01, {frame: choice === 'tonic' ? null : frame, show, marks: choice === 'meter' ? downbeatMarks(sc, 3) : {}});
    }
  },
  {
    id: 'TM-L2', kind: 'explore', need: 2,
    title: 'Завершення: та сама фраза, інший кінець.',
    lead: 'Порівняй закінчення на тоніці й на V.',
    prompt: 'Почни із завершеної фрази.',
    options: [
      {id: 'closed', label: 'Кінець на тоніці', build: () => phraseScore(S01), after: 'V → I: фраза завершена.'},
      {id: 'open', label: 'Кінець на V', build: () => phraseScore(OPEN), after: 'Фраза зупинилась на Ре над акордом V: хочеться продовження.'}
    ],
    picture: (api, frame, {choice}) => passportView(choice === 'open' ? OPEN : S01, {frame, show: choice ? ['ending'] : []})
  }
];

/** S01 with an open ending: the last bar holds V over the V chord. */
const OPEN = {...S01, end: 5, bars: [...S01.bars.slice(0, 4), {notes: [[4, 2], 2], chord: 'IV'}, {notes: [[5, 3]], chord: 'V'}]};

/* ---------------- practice ---------------- */

const GUIDED_FEATURES = [
  {feature: 'tonic', lead: 'Зараз визначаємо лише тоніку. Фраза закінчується на ній.'},
  {feature: 'mode', lead: 'Тепер лише лад. Тоніку вже знайдено: слухай III над нею.'},
  {feature: 'meter', lead: 'Тепер лише розмір: рахуй від баса до баса.'},
  {feature: 'ending', lead: 'Тепер лише завершення: слухай останній звук.'}
];

const guided = p => p.guided.map((ph, i) => STEP[GUIDED_FEATURES[i].feature]('TM-G' + (i + 1), ph, {graded: false, lead: GUIDED_FEATURES[i].lead}));
const independent = p => p.items.map((ph, i) => STEP[ph.feature]('TM-I0' + (i + 1), ph, {graded: true}));

/* ---------------- mission: the passport of two new phrases ---------------- */

function mission(p) {
  const out = [];
  p.passports.forEach((ph, n) => {
    ['tonic', 'mode', 'meter', 'ending'].forEach((f, k) => {
      const shown = ['tonic', 'mode', 'meter', 'ending'].slice(0, k);
      const st = STEP[f](`TM-M${n + 1}${k + 1}`, ph, {graded: true, show: shown,
        lead: `Паспорт фрази ${n + 1}. ${FEATURE[f]} — лише ця ознака.`});
      if (k === 3) {
        const explain = st.explain;
        st.explain = (api, r) => `${explain(api, r)} Паспорт: ${passportText(ph)}.`;
      }
      out.push(st);
    });
  });
  return out;
}

/* ---------------- plan ---------------- */

const TONICS = [60, 62, 65, 67, 57, 64];

function makePhrase(r, pick, {tonic, mode, beats, end}) {
  return {tonic, mode, beats, end, bpm: BPM[beats], candidates: pick([[1, 5, 3], [5, 1, 3], [3, 5, 1], [5, 3, 1], [1, 3, 5], [3, 1, 5]]),
    bars: generated(r, beats, BARS[beats], {mode, end})};
}

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x310a);
  const tonics = shuffle(TONICS);
  const meters = shuffle([2, 3, 4, 2, 3, 4]);
  const minors = balanced(seed, 6, 0x310b);
  const features = shuffle(['tonic', 'mode', 'meter', 'ending', 'mode', 'meter']);
  const opens = balanced(seed, 6, 0x310c);
  const items = features.map((feature, i) => ({
    feature, ...makePhrase(r, pick, {tonic: tonics[i], mode: minors[i] ? 'minor' : 'major', beats: meters[i],
      end: feature === 'ending' && opens[i] ? pick([2, 5]) : 1})
  }));
  const guided = [
    makePhrase(r, pick, {tonic: 62, mode: 'major', beats: 4, end: 1}),
    makePhrase(r, pick, {tonic: 57, mode: 'minor', beats: 3, end: 1}),
    makePhrase(r, pick, {tonic: 65, mode: 'major', beats: 2, end: 1}),
    makePhrase(r, pick, {tonic: 64, mode: 'minor', beats: 4, end: pick([2, 5])})
  ];
  const pm = shuffle([3, 4, 2]);
  const passports = [
    makePhrase(r, pick, {tonic: pick([62, 65]), mode: minors[0] ? 'major' : 'minor', beats: pm[0], end: 1}),
    makePhrase(r, pick, {tonic: pick([67, 60]), mode: minors[0] ? 'minor' : 'major', beats: pm[1], end: 1})
  ];
  // The passport's ending question is open in one of the two phrases.
  const openOne = balanced(seed, 2, 0x310d)[0] ? 0 : 1;
  passports[openOne] = {...passports[openOne], end: 5, bars: generated(r, passports[openOne].beats, BARS[passports[openOne].beats], {mode: passports[openOne].mode, end: 5})};
  return {items, guided, passports};
}

export default defineLesson({
  id: ID, course: C, skill: 'tonality', practiceLabel: 'тоніка, лад, розмір і завершення', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal} ознак`,
  piece: {title: 'Frère Jacques', by: 'народна пісня'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Розібрати фразу по ознаках: опора, лад, розмір, завершення.',
    guided: 'Визначати по одній ознаці.',
    independent: 'Шість змішаних запитань. Зараховується перша відповідь.',
    mission: 'Скласти паспорт двох нових фраз: тоніка, лад, розмір, завершення.',
    outro: 'Скласти паспорт пісні «Frère Jacques».'
  },
  help: {
    default: 'Яку ознаку ти зараз визначаєш? Тоніка — звук спочинку; лад — терція над тонікою; розмір — відстань між басами; завершення — останній звук.',
    mission: 'Одна ознака за раз. Перечитай назву завдання: що саме треба визначити?'
  },
  adviceWeak: 'Порада: перед кожною відповіддю скажи собі, яку ознаку визначаєш, і слухай лише її.'
});
