/**
 * 3.1 «Тоніка» (tonic) — V4 scenario, contract lessons/04_TONIC and
 * material K (01_MUSIC_DATA).
 *
 * Goal: hear the home note of a key — not simply the last note. The lesson
 * comes before keys, degrees and chords: the harmony sets the context in
 * sound only (no numerals, no functions in the UI), the picture is a line
 * over a warm band of the home note.
 */
import {TONIC, tonal, makeScore, VELOCITY, noteName, rng, shuffle} from '../music.js';
import {tonicPicture} from '../art/tonic.js';
import {listeningStrip, AB_GAP} from '../../pilots-v1/flow.js';
import {tonicIntro} from '../stories/tonic.js';
import {makeStory} from '../../pilots-v1/material.js';
import {storyVisual} from '../../pilots-v1/scenes.js';

const ID = 'tonic';
const SILENCE = 2.5; // K11: time to imagine the ending
const P = TONIC.phrases;
const name = m => noteName(m, {octave: false});

/** A tonal example: context + melody, the whole thing shifted by `shift` semitones. */
function example(key, melodyPairs, shift = 0) {
  const ph = P[key];
  return tonal({context: ph.context, contextShift: ph.contextShift ?? 0, melodyPairs, shiftBy: shift});
}

/** Labelled parts one after another with the 0.8 s comparison pause. */
function chain(parts) {
  let at = 0;
  const events = [], marks = [];
  for (const part of parts) {
    events.push(...part.score.events.map(e => ({...e, at: e.at + at, role: part.role ?? e.role})));
    marks.push({label: part.label, start: at, end: at + part.score.duration});
    at += part.score.duration + (part.gap ?? AB_GAP);
  }
  const last = parts.at(-1);
  return {score: makeScore(events, Math.max(0.1, at - (last.gap ?? AB_GAP))), marks};
}

const single = (midi, seconds = 1.25) => makeScore([{at: 0, duration: seconds, notes: [midi], velocity: VELOCITY.melody, role: 'candidate'}], seconds + 0.2);

/* ---------------- laboratory: one phrase, three actions ---------------- */

const kaOpen = P['K-A'].open, kaClosed = [...P['K-A'].open, ...P['K-A'].close];
const LAB_VIEWS = [
  {title: 'Почуй незавершену фразу.', label: '▶ Послухати', build: () => example('K-A', kaOpen), open: true, tonic: null, after: 'Фраза ніби зупинилася на півдорозі.'},
  {title: 'Ось звук, до якого повернулася фраза.', label: 'Почути завершення', build: () => example('K-A', kaClosed), tonic: 60, after: 'До — опора: фраза повернулася додому.'},
  {title: 'Тепер музична опора — Соль.', label: 'Змінити тональність', build: () => example('K-A', kaClosed, 7), tonic: 67, after: 'Тональність змінилася — і опорою став інший звук, Соль.'}
];

const LAB = [{
  id: 'K07', kind: 'listen',
  title: api => LAB_VIEWS[api.local.view ?? 0].title,
  lead: 'Спершу звучить музичний контекст, потім мелодія.',
  actions: LAB_VIEWS.map(v => ({label: v.label, build: () => v.build().score, after: v.after})),
  art(api, frame) {
    const v = LAB_VIEWS[Math.max(0, api.local.view ?? 0)];
    const ex = v.build();
    const playing = frame && frame.time !== undefined;
    const done = (api.local.done ?? 0) > (api.local.view ?? 0);
    // The data and the picture change first, then the sound (K09); the band is named after hearing.
    return tonicPicture({events: ex.score.events, frame: playing ? frame : done ? null : {time: -1}, tonic: v.tonic, named: Boolean(v.tonic) && (done || (playing && frame.time > ex.melodyStart)), open: v.open});
  }
}];

/* ---------------- guided ---------------- */

function guided(p) {
  const kb = P['K-B'];
  const endings = p.homeFirst ? [kb.endings[0], kb.endings[1]] : [kb.endings[1], kb.endings[0]];
  const k10 = () => chain(endings.map((end, i) => ({label: i ? 'Друга фраза' : 'Перша фраза', score: example('K-B', [...kb.open, ...end]).score})));
  const kaD = () => {
    const ex = example('K-A', kaOpen, 2);
    return {score: makeScore(ex.score.events, ex.score.duration + SILENCE), marks: [{label: 'Фраза', start: 0}, {label: 'Уяви завершення…', start: ex.score.duration}]};
  };
  const ke = P['K-E'];
  const k12 = () => chain([
    {label: 'Фраза', score: example('K-E', [...ke.open, ...ke.endings[0]]).score},
    {label: 'Звук А', score: single(69)},
    {label: 'Звук Б', score: single(65)}
  ]);
  return [
    {
      id: 'K10', kind: 'choice', title: 'Яка фраза повернулася до опори?',
      lead: 'Дві фрази відрізняються лише закінченням.',
      listen: {label: 'Послухати обидві фрази', build: k10, split: true},
      options: [{id: 'first', label: 'Перша'}, {id: 'second', label: 'Друга'}], answer: p.homeFirst ? 'first' : 'second',
      explain: () => `Додому повернулася ${p.homeFirst ? 'перша' : 'друга'} фраза: вона завершилася на До — опорі цієї тональності.`,
      art(api, frame, {answered}) {
        const {score, marks} = k10();
        const playing = frame && frame.time !== undefined && frame.time >= 0;
        // A soft line of the home note while listening; named only after the answer.
        return tonicPicture({events: playing ? partEvents(score, marks, frame.time) : partEvents(score, marks, marks[p.homeFirst ? 0 : 1].start), frame: playing ? {...frame, time: frame.time - currentStart(marks, frame.time)} : null, tonic: 60, soft: !answered, named: answered, caption: playing ? frame.label : answered ? (p.homeFirst ? 'Перша фраза' : 'Друга фраза') : ''});
      }
    },
    {
      id: 'K11', kind: 'listen', title: 'Уяви останній звук.',
      lead: 'Фраза зупиниться. У тиші уяви, яким звуком вона завершиться.',
      actions: [
        {label: '▶ Послухати фразу', build: kaD, after: 'Яким звуком фраза могла б спокійно завершитися? Уяви його.'},
        {label: 'Почути завершення', build: () => ({score: makeScore([{at: 0, duration: 1.25, notes: [62], velocity: VELOCITY.melody, role: 'melody'}], 1.45), marks: [{label: 'Завершення', start: 0}]}), after: 'Ре — опора цієї тональності. Чи збігся звук з уявленим?'}
      ],
      art(api, frame, stage) {
        const ex = example('K-A', kaOpen, 2);
        const playing = frame && frame.time !== undefined && frame.time >= 0;
        const ending = stage >= 1 || (playing && frame.name === 'act1');
        const events = ending ? [...ex.score.events, {at: ex.score.duration, duration: 1.25, notes: [62], role: 'melody'}] : ex.score.events;
        const fr = playing ? (frame.name === 'act1' ? {...frame, time: frame.time + ex.score.duration} : frame) : stage < 0 ? {time: -1} : null;
        return tonicPicture({events, frame: fr, tonic: ending ? 62 : null, named: ending && (!playing || frame.name === 'act1'), open: !ending});
      }
    },
    {
      id: 'K12', kind: 'choice', title: 'Знайди опору серед двох звуків.',
      lead: 'Спочатку фраза, потім два окремі звуки.',
      help: 'Уяви, на якому звуці мелодія могла б спокійно завершитися. Останній звук не завжди є опорою.',
      listen: {label: 'Послухати фразу і два звуки', build: k12, split: true},
      options: [{id: 'A', label: 'Звук А'}, {id: 'B', label: 'Звук Б'}], answer: 'B',
      explain: () => 'Опора тут — Фа (звук Б). Фраза закінчилася на Ля, але додому вона тяжіє до Фа.',
      art(api, frame, {answered}) {
        const {score} = k12();
        const playing = frame && frame.time !== undefined;
        return tonicPicture({events: score.events, frame: playing ? frame : null, tonic: answered ? 65 : null, named: answered, reveal: answered});
      }
    }
  ];
}

/** Events of the part sounding at `time` (and that part's start). */
function currentStart(marks, time) {
  let start = 0;
  for (const m of marks) if (time >= m.start) start = m.start;
  return start;
}
function partEvents(score, marks, time) {
  const start = currentStart(marks, time), i = marks.findIndex(m => m.start === start);
  const end = marks[i + 1]?.start ?? Infinity;
  return score.events.filter(e => e.at >= start - 0.001 && e.at < end).map(e => ({...e, at: e.at - start}));
}

/* ---------------- independent: four items, three or more keys ---------------- */

const KEY_OF = {0: 'C', 2: 'D', 5: 'F', 7: 'G'};

/** The four independent tasks; shifts move each into C, D, F or G within the safe range. */
const POOL = [
  {id: 'K13', type: 'ending', base: 'K-B', home: 60, shifts: [2, 0, 5, -5]},
  {id: 'K14', type: 'candidates', base: 'K-D', home: 67, other: 71, shifts: [0, -2, -5, -7]},
  {id: 'K15', type: 'candidates', base: 'K-E', ending: 0, home: 77, other: 69, shifts: [0, -3, -5, 2]},
  {id: 'K16', type: 'candidates', base: 'K-F', home: 60, other: 55, shifts: [0, 2, 5, 7]}
];

export function tonicItems(seed) {
  const r = rng(seed ^ 0x2c1b3c6d);
  for (let attempt = 0; attempt < 40; attempt++) {
    const items = POOL.map(item => ({...item, shift: item.shifts[Math.floor(r() * item.shifts.length)]}));
    const keys = new Set(items.map(i => ((i.home + i.shift) % 12 + 12) % 12));
    if (keys.size >= 3) {
      const positions = shuffle(['A', 'A', 'B', 'B'], r);
      return shuffle(items.map((i, n) => ({...i, target: positions[n]})), r);
    }
  }
  return POOL.map((i, n) => ({...i, shift: i.shifts[0], target: n % 2 ? 'B' : 'A'}));
}

function itemScore(item) {
  const ph = P[item.base];
  if (item.type === 'ending') {
    const ends = item.target === 'A' ? [ph.endings[0], ph.endings[1]] : [ph.endings[1], ph.endings[0]];
    return chain(ends.map((end, i) => ({label: i ? 'Приклад Б' : 'Приклад А', score: example(item.base, [...ph.open, ...end], item.shift).score})));
  }
  const melodyPairs = item.ending !== undefined ? [...ph.open, ...ph.endings[item.ending]] : ph.close ? [...ph.open] : [...ph.open];
  const home = item.home + item.shift, other = item.other + item.shift;
  const [a, b] = item.target === 'A' ? [home, other] : [other, home];
  return chain([
    {label: 'Фраза', score: example(item.base, melodyPairs, item.shift).score},
    {label: 'Звук А', score: single(a)},
    {label: 'Звук Б', score: single(b)}
  ]);
}

function independent(p) {
  return p.items.map((item, n) => {
    const home = item.home + item.shift;
    const ending = item.type === 'ending';
    return {
      id: 'K' + (13 + n), kind: 'choice',
      title: ending ? 'Яка фраза завершилася на опорі?' : 'Який звук є опорою?',
      lead: ending ? 'Дві фрази в одному контексті відрізняються закінченням.' : 'Спершу фраза, потім два окремі звуки.',
      listen: {label: ending ? 'Послухати А і Б' : 'Послухати', build: () => itemScore(item), split: true},
      options: ending ? [{id: 'A', label: 'У прикладі А'}, {id: 'B', label: 'У прикладі Б'}] : [{id: 'A', label: 'Звук А'}, {id: 'B', label: 'Звук Б'}],
      answer: item.target,
      after: [{label: 'Послухати контекст і опору', build: () => chain([
        {label: 'Контекст', score: tonal({context: P[item.base].context, contextShift: P[item.base].contextShift ?? 0, melodyPairs: [], shiftBy: item.shift}).score},
        {label: 'Опора', score: single(home, 1.5), gap: 0.3}
      ])}],
      explain(api, r) {
        const chosen = r.answer;
        if (ending) return chosen === item.target ? `Це ${name(home)} — опора цієї тональності.` : `Твоя відповідь — варіант ${chosen === 'A' ? 'А' : 'Б'}. Опора тут — ${name(home)}: на ньому завершився варіант ${item.target === 'A' ? 'А' : 'Б'}.`;
        const other = item.other + item.shift;
        return chosen === item.target ? `Це ${name(home)} — опора цієї тональності.` : `Твоя відповідь — ${name(other)}. Опора тут — ${name(home)}.`;
      },
      art(api, frame, {answered}) {
        if (!answered) return listeningStrip({active: Boolean(frame && frame.time >= 0), label: frame?.label || 'Музичний приклад'});
        const {score} = itemScore(item);
        const playing = frame && frame.time !== undefined && frame.name === 'listen';
        if (ending) {
          const ph = P[item.base];
          const ex = example(item.base, [...ph.open, ...ph.endings[0]], item.shift);
          return tonicPicture({events: ex.score.events, tonic: home, named: true, caption: 'Фраза, що повернулася до опори'});
        }
        return tonicPicture({events: score.events, frame: playing ? frame : null, tonic: home, named: true});
      }
    };
  });
}

/* ---------------- mission: answer the melody ---------------- */

const KM = P['K-M'];
const QUESTION = [...KM.open]; // 65 69 72 70 | 69 67, then two places of one beat each
const MISSION_KEYS = TONIC.missionKeys;

function missionScore(notes = null) {
  const melodyPairs = [...QUESTION, ...(notes ? notes.map(n => [n, 1]) : [])];
  return tonal({context: KM.context, contextShift: KM.contextShift, melodyPairs});
}

const MISSION = [{
  id: 'K17', kind: 'compose', title: 'Створи відповідь мелодії.',
  lead: 'Послухай музичне запитання. Останні два місця порожні — їх заповниш ти. Спробуй завершити на опорі.',
  keys: MISSION_KEYS, slots: 2,
  question: () => missionScore().score,
  full: (api, notes) => missionScore(notes).score,
  home: notes => notes.at(-1) === 65,
  reaction: notes => notes.at(-1) === 65
    ? 'Фраза завершилася на тоніці Фа.'
    : 'Це інше завершення: воно не повернулося на Фа; спробуй замінити останній звук.',
  picture(api, frame, {notes, stage}) {
    const playing = frame && frame.time !== undefined && frame.time >= 0;
    const full = notes.every(Boolean) && (frame?.name === 'mine' || stage === 'done');
    const ex = full ? missionScore(notes) : missionScore();
    const events = full ? ex.score.events.filter((e, i, all) => e.role !== 'melody' || e.index < QUESTION.length) : ex.score.events;
    const lit = playing && frame.name === 'mine' ? notes.map((n, i) => ex.score.events.some((e, k) => e.role === 'melody' && e.index === QUESTION.length + i && frame.active.includes(k))) : [false, false];
    return tonicPicture({events, frame: playing && frame.name !== 'key' ? frame : null, tonic: stage === 'done' ? 65 : null, named: stage === 'done', slots: notes.map((midi, i) => ({midi, lit: lit[i]}))});
  }
}];

/* ---------------- scenario ---------------- */

function plan(seed) {
  const r = rng(seed ^ 0x51ed270b);
  return {homeFirst: r() < 0.5, items: tonicItems(seed)};
}

export const tonic = {
  id: ID,
  kind: 'tonic',
  skill: 'tonic',
  practiceLabel: 'тональну опору',
  creativeLabel: 'Фразу створено',
  missionGraded: false,
  plan,
  steps(phase, p) {
    if (phase === 'lab') return LAB;
    if (phase === 'guided') return guided(p);
    if (phase === 'independent') return independent(p);
    if (phase === 'mission') return MISSION;
    return [];
  },
  goals: {
    lab: 'Почути, куди повертається фраза.',
    guided: 'Знаходити опору з підтримкою.',
    independent: 'Чотири завдання в різних тональностях. Зараховується перша відповідь.',
    mission: 'Завершити музичне запитання власними звуками.',
    outro: 'Почути опору в темі Моцарта.'
  },
  help: {
    lab: 'Слухай, на якому звуці фраза звучить спокійно і завершено.',
    guided: 'Уяви, на якому звуці мелодія могла б спокійно завершитися. Останній звук не завжди є опорою.',
    independent: 'Спершу вслухайся в контекст. Опора — звук, на якому все спокійно зупиняється, навіть якщо фраза закінчилася інакше.',
    mission: 'Обери місце, потім натисни клавішу. Щоб фраза повернулася додому, останнім звуком спробуй опору цієї тональності.',
    default: 'Тоніка — опорний звук тональності, до якого тяжіє мелодія.'
  },
  story(kind) {
    if (kind === 'intro') return {definition: tonicIntro.definition, scene: tonicIntro.scene};
    return {definition: makeStory(ID, kind), scene: storyVisual(ID, kind)};
  },
  resultExtra: s => ({plan: s.plan}),
  subResults(r) {
    const home = r.mission?.[0]?.home;
    return home === undefined || home === null ? [] : [{label: 'Завершення місії', value: home ? 'на тоніці' : 'інше завершення'}];
  },
  advice(r) {
    const items = r.plan?.items ?? [];
    const wrong = r.independent.map((x, i) => (x?.first?.correct ? null : items[i])).filter(Boolean);
    if (!wrong.length) return 'Опора тональності чується впевнено. Спробуй знайти тоніку в улюбленій пісні.';
    if (wrong.some(i => i.id === 'K15' || i.id === 'K16')) return 'Порада: опора — не обов’язково останній звук. Після фрази уяви спокійне завершення і порівняй із ним кожен звук.';
    return 'Порада: потренуй тональну опору — слухай контекст до кінця й шукай звук, на якому музика спочиває.';
  }
};

