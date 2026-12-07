/**
 * 1.8 «Сильна доля» (strong-beat) — V5 contract LESSONS/1_8.
 * Goal: hear a periodic accent that groups beats by 2, 3 and 4.
 * An accent returns regularly and makes a group (a bar).
 * Data: accent models 2/3/4; loudness (velocity) is the only difference.
 * Composition: a drum skin and a row of beat cells on the shelf.
 *
 * The final story uses authored teaching pieces (a waltz and a march). The
 * requested Strauss and Schubert excerpts were not checked against a score,
 * so they are not quoted (see the V5 register).
 */
import {defineLesson} from '../define.js';
import {makeScore, line, VELOCITY, picker, balanced} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'strong-beat';
const C = 1;
const SCENE = 'shelf';

/** n equal attacks; every `group`-th is louder (velocity only). */
function attacks(n, group, {bpm = 80, midi = 67, strong = 0.95, weak = 0.42, accents = true} = {}) {
  const T = 60 / bpm;
  const events = Array.from({length: n}, (_, i) => {
    const on = accents && group && i % group === 0;
    return {at: i * T, duration: Math.min(0.32, T * 0.5), notes: Array.isArray(midi) ? midi : [midi], velocity: on ? strong : weak, role: 'rhythm', cell: i, q: i, qd: 1, index: i};
  });
  return makeScore(events, n * T + 0.3);
}

const accentsOf = (n, group) => Array.from({length: n}, (_, i) => i).filter(i => group && i % group === 0);

function beatsView(n, group, frame, {bpm = 80, bars = true, accents = true, caption = '', taps = null} = {}) {
  return picture({
    id: 'v5sb', course: C, scene: SCENE, frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern: Array(n).fill(1), per: 1, bpm, accents: accents ? accentsOf(n, group) : [], barEvery: bars ? group : 0, group: group || 4, numbers: Boolean(group && (bars || accents)), cursor: Boolean(frame && frame.time >= 0), taps},
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('Вісім рівних ударів.', attacks(8, 0), f => beatsView(8, 0, f, {bars: false, accents: false}), {length: 6}),
    part('Тепер кожен другий — *сильніший*.', attacks(8, 2), f => beatsView(8, 2, f, {bars: false}), {length: 6}),
    part('Сильний удар повертається — так виникає *група*: раз-два.', attacks(8, 2), f => beatsView(8, 2, f), {length: 7}),
    part('А через три — раз-два-три. Так звучить вальс.', attacks(9, 3), f => beatsView(9, 3, f), {length: 7}),
    part('Рахуй від сильного удару до наступного сильного.', null, () => beatsView(9, 3, null), {length: 4})
  ]);
}

/* ---------------- authored pieces: a waltz and a march ---------------- */

const BPM_W = 96, BPM_M = 84;

/** Melody (with downbeat velocity) and an «oom-pah-pah» / «oom-pah» accompaniment. */
function dance(melody, bass, chords, {beats, bpm}) {
  const m = line(melody, {bpm});
  const T = 60 / bpm;
  const accomp = [];
  bass.forEach((b, bar) => {
    accomp.push({at: bar * beats * T, duration: T * 0.9, notes: [b], velocity: 0.62, role: 'accomp'});
    for (let k = 1; k < beats; k++) accomp.push({at: (bar * beats + k) * T, duration: T * 0.6, notes: chords[bar], velocity: 0.3, role: 'accomp'});
  });
  m.events.forEach(e => { if (Math.abs(e.q % beats) < 1e-6) e.velocity = 0.8; });
  return makeScore([...m.events, ...accomp], bass.length * beats * T + 0.5);
}

function waltz() {
  const melody = [[67, 2], 64, [65, 2], 62, 64, 67, 72, [71, 3], [69, 2], 65, [67, 2], 64, 65, 62, 59, [60, 3]];
  return dance(melody, [48, 43, 48, 43, 41, 48, 43, 48], [[52, 55], [53, 55], [52, 55], [50, 55], [53, 57], [52, 55], [53, 55], [52, 55]], {beats: 3, bpm: BPM_W});
}

function march() {
  const melody = [72, 64, 67, 67, [69, 0.5], [67, 0.5], [65, 0.5], [64, 0.5], [62, 2], 60, 64, 67, 72, [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [60, 2]];
  return dance(melody, [48, 48, 41, 43, 48, 48, 43, 48], [[52, 55], [52, 55], [53, 57], [53, 55], [52, 55], [52, 55], [53, 55], [52, 55]], {beats: 2, bpm: BPM_M});
}

function outro() {
  const score = waltz();
  const melody = score.events.filter(e => e.role !== 'accomp');
  const downbeats = Object.fromEntries(melody.map((e, i) => [i, e.q % 3 === 0 ? 'focus' : null]).filter(x => x[1]));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Маленький вальс', subtitle: AUTHORED,
    score, staff: {events: melody, meter: [3, 4], fifths: 0},
    listen: 'Послухай вальс: бас звучить на першу долю, акорди — на другу й третю.',
    feature: {text: 'Сильна доля — *перша* в кожному такті: раз-два-три.', staff: {marks: downbeats}, caption: 'Виділено ноти сильних доль'},
    again: 'Почуй вальс ще раз і рахуй: раз-два-три.'
  });
}

/* ---------------- laboratory ---------------- */

const GROUPS = {
  2: {label: 'Акцент через два — марш', after: 'Раз-два, раз-два: група з двох. Так крокує марш.'},
  3: {label: 'Акцент через три — вальс', after: 'Раз-два-три: група з трьох. Так кружляє вальс.'},
  4: {label: 'Акцент через чотири', after: 'Раз-два-три-чотири: довша група. Сильний удар приходить рідше.'}
};

const LAB = [
  {
    id: 'SB-L1', kind: 'explore',
    title: 'Постав акцент і послухай.',
    lead: 'Обери, через скільки ударів повертається сильний.',
    prompt: 'Почни з маршу, потім спробуй вальс.',
    options: Object.entries(GROUPS).map(([g, o]) => ({id: g, label: o.label, build: () => attacks(12, Number(g)), after: o.after})),
    picture: (api, frame, {choice}) => beatsView(12, Number(choice ?? 2), frame, {bars: choice !== null})
  },
  {
    id: 'SB-L2', kind: 'tap',
    title: 'Відстукай лише сильні удари.',
    lead: 'Перші чотири удари — відлік. Далі натискай тільки разом із сильним.',
    run: () => strongRun(2),
    art: tapArt(2)
  },
  {
    id: 'SB-L3', kind: 'choice', neutral: true, title: 'По скільки ударів у групі?',
    lead: 'Тепер без світла: лише слух.',
    listen: {label: 'Послухати', build: () => attacks(12, 3)},
    options: [2, 3, 4].map(g => ({id: g, label: `По ${g}`})), answer: 3,
    explain: () => 'По три: сильний удар повертається на кожен третій. Це вальс.',
    art: (api, frame, {answered}) => (answered ? beatsView(12, 3, null) : beatsView(12, 0, frame, {bars: false, accents: false}))
  }
];

/** Tap only the strong attacks: 4 count-in attacks, then 8 more; targets are the accents. */
function strongRun(group, bpm = 80) {
  const score = attacks(12, group, {bpm});
  const T = 60 / bpm;
  const targets = accentsOf(12, group).filter(i => i >= 4).map(i => i * T);
  return {score, T: T * group, countIn: 4 / group, targets};
}

function tapArt(group) {
  return (api, frame, {result, running}) => {
    const playing = frame && frame.name === 'tap';
    const taps = !running && result ? {list: result.taps, matched: (result.matched ?? []).map(m => m.tap)} : null;
    return beatsView(12, group, playing ? frame : null, {taps, caption: playing && frame.time < 4 * 0.75 ? 'Відлік: чотири удари' : ''});
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Тактові риски видно.', bars: true},
  {lead: 'Рисок немає: лише слухай.', bars: false},
  {lead: 'Без підказок. Групи покажемо після відповіді.', bars: false, neutral: true}
];

function groupItem(id, it, {graded, mode}) {
  const sc = attacks(12, it.group, {bpm: it.bpm, midi: it.midi});
  return {
    id, kind: 'choice', graded, title: 'По скільки ударів у групі?',
    lead: graded ? 'Новий тембр і темп. Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: [2, 3, 4].map(g => ({id: g, label: `По ${g}`})), answer: it.group,
    explain: (api, r) => {
      const base = `По ${it.group}: сильний удар повертається на кожен ${it.group === 2 ? 'другий' : it.group === 3 ? 'третій' : 'четвертий'}.`;
      if (String(r.answer) === String(it.group)) return base;
      if ([2, 4].includes(Number(r.answer)) && [2, 4].includes(it.group)) return `${base} Між двома сильними ${it.group === 4 ? 'три' : 'один'} слабкі удари — рахуй їх.`;
      return base;
    },
    art: (api, frame, {answered}) => (answered ? beatsView(12, it.group, null, {bpm: it.bpm}) : mode.neutral || graded ? picture({id: 'v5sb', course: C, scene: SCENE, frame, neutral: 'Дванадцять ударів'}) : beatsView(12, mode.bars ? it.group : 0, frame, {bpm: it.bpm, bars: mode.bars, accents: false}))
  };
}

const guided = p => p.guided.map((it, i) => groupItem('SB-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => groupItem('SB-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: tap the strong beats of a piece ---------------- */

function mission() {
  const pieces = [
    {title: 'вальсу', score: waltz(), beats: 3, bpm: BPM_W},
    {title: 'маршу', score: march(), beats: 2, bpm: BPM_M}
  ];
  return pieces.map((p, n) => {
    const T = 60 / p.bpm;
    const bars = 8;
    // Count-in: the first two bars; then the learner taps the first beat of every bar.
    const targets = Array.from({length: bars - 2}, (_, b) => (b + 2) * p.beats * T);
    const run = () => ({score: p.score, T: p.beats * T, countIn: 2, targets});
    const melody = p.score.events.filter(e => e.role !== 'accomp');
    return {
      id: 'SB-M' + (n + 1), kind: 'tap', graded: true,
      title: `Відстукай сильні долі ${p.title}.`,
      lead: 'Перші два такти слухай. Далі натискай лише на «раз» кожного такту.',
      run,
      art: (api, frame, {result, running}) => picture({
        id: 'v5sb', course: C, scene: 'stand', title: n ? 'Маленький марш' : 'Маленький вальс', subtitle: AUTHORED,
        frame: frame && frame.time >= 0 ? frame : null, events: p.score.events,
        staff: {events: melody, meter: [p.beats, 4], fifths: 0, marks: result && !running ? Object.fromEntries(melody.map((e, i) => [i, Math.abs(e.q % p.beats) < 1e-6 && e.q >= 2 * p.beats ? 'focus' : null]).filter(x => x[1])) : {}}
      })
    };
  });
}

/* ---------------- plan ---------------- */

const TIMBRES = [48, 55, 67, 76, [60, 64, 67], [55, 62]];
const TEMPI = [66, 72, 80, 88, 96, 100];

export function plan(seed) {
  const {shuffle} = picker(seed, 0x18a);
  const groups = shuffle([2, 2, 3, 3, 4, 4]);
  const timbres = shuffle(TIMBRES), tempi = shuffle(TEMPI);
  const items = groups.map((group, i) => ({group, midi: timbres[i], bpm: tempi[i]}));
  const flip = balanced(seed, 2, 0x18b)[0];
  const guided = [{group: flip ? 3 : 2, midi: 67, bpm: 80}, {group: flip ? 2 : 3, midi: 60, bpm: 76}, {group: 4, midi: 72, bpm: 84}];
  return {items, guided};
}

export default defineLesson({
  id: ID, course: C, skill: 'meter', practiceLabel: 'групи сильних доль', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Маленький вальс', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, як повторюваний акцент створює групу.',
    guided: 'Визначати групу, коли тактові риски зникають.',
    independent: 'Шість фрагментів у різних тембрах і темпах. Зараховується перша відповідь.',
    mission: 'Відстукати сильні долі вальсу і маршу.',
    outro: 'Почути сильну долю у вальсі.'
  },
  help: {
    default: 'Рахуй від найсильнішого удару до наступного такого самого.',
    independent: 'Рахуй від найсильнішого удару до наступного такого самого. Між двома сильними: один слабкий — по 2, три слабкі — по 4.',
    mission: 'Слухай бас: він звучить на сильну долю.'
  },
  adviceWeak: 'Порада: знайди найгучніший удар і рахуй «раз, два…» до наступного такого самого — так видно групу.'
});
