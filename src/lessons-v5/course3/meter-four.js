/**
 * 3.9 «4/4» (meter-four) — V5 contract LESSONS/3_9.
 * Goal: tell 4/4 from 2/4. In 4/4 the third beat is a second, weaker support;
 * in 2/4 every second beat is an equal «раз». Rule [КОД]: accents alone do
 * not always decide the meter; the harmonic rhythm (a chord per bar) and the
 * phrase endings (a whole bar held) decide it together.
 * Composition: a long bar of four cells with a big and a middle support.
 *
 * Mission (its own mechanic): match the heard phrase with one of two
 * notations of the same notes, barred in 2/4 and in 4/4. Ambiguous phrases
 * are excluded: every mission phrase has a clear harmonic rhythm.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, makeScore} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire, AUTHORED} from '../pieces.js';
import {accompanied, melodyOf, downbeatMarks, generated} from '../meter.js';
import {fifthsOf} from '../tonal.js';

const ID = 'meter-four';
const C = 3;
const SCENE = 'shelf';
const OPTIONS = [{id: 2, label: '2/4'}, {id: 4, label: '4/4'}];

/** Clicks with an accent model: velocities per beat of a group. */
const MODELS = {
  two: {label: 'Третя як перша (2/4)', vel: [0.92, 0.4, 0.92, 0.4], group: 2, after: 'Раз-два, раз-два: перша й третя рівні. Це дві групи по дві — 2/4.'},
  four: {label: 'Третя слабша за першу (4/4)', vel: [0.95, 0.38, 0.66, 0.38], group: 4, after: 'Раз-два-три-чотири: третя — друга опора, але слабша. Одна група з чотирьох — 4/4.'},
  flat: {label: 'Третя зовсім слабка', vel: [0.95, 0.38, 0.38, 0.38], group: 4, after: 'Лише один сильний удар на чотири: група з чотирьох, але без середньої опори вона звучить непевно.'}
};
function clicks(model, {bars = 3, bpm = 80, midi = [55, 62]} = {}) {
  const T = 60 / bpm;
  const events = Array.from({length: bars * 4}, (_, i) => ({at: i * T, duration: T * 0.45, notes: midi, velocity: MODELS[model].vel[i % 4], role: 'rhythm', cell: i, q: i, qd: 1, index: i}));
  return Object.assign(makeScore(events, bars * 4 * T + 0.3), {bpm});
}
function clicksView(model, frame, {caption = ''} = {}) {
  const m = MODELS[model];
  const n = 12;
  return picture({
    id: 'v5m4c', course: C, scene: SCENE, frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern: Array(n).fill(1), per: 1, bpm: 80, accents: Array.from({length: n}, (_, i) => i).filter(i => m.vel[i % 4] > 0.6), barEvery: m.group, group: m.group, numbers: true, cursor: Boolean(frame && frame.time >= 0)},
    caption
  });
}

function meterView(sc, beats, {frame = null, bars = true, marks = null, hide = false, tonic = 60, caption = '', title, subtitle, id = 'v5m4', scene = SCENE} = {}) {
  const mel = melodyOf(sc);
  const end = Math.max(...mel.map(e => e.q + e.qd));
  const n = Math.ceil(end / beats - 1e-6);
  return picture({
    id, course: C, scene, frame, events: sc.events, title, subtitle,
    staff: {events: mel, meter: bars ? [beats, 4] : [n * beats, 4], bars: bars ? n : 1, showMeter: bars, fifths: fifthsOf(tonic), marks: marks ?? {}, hide},
    cells: bars ? null : {pattern: Array(n * beats).fill(1), per: 1, bpm: sc.bpm ?? 84, accents: [], barEvery: 0, group: 4, numbers: false, cursor: Boolean(frame && frame.time >= 0)},
    caption
  });
}

/* ---------------- material ---------------- */

/** One melody, two harmonic rhythms: a chord every two beats (2/4) or every four (4/4). */
const TUNE = [3, 2, 1, 2, 3, 3, [3, 2], 2, 2, 3, 2, [1, 4]];
function tune(beats, bpm = 84) {
  const quarters = TUNE.flatMap(x => (Array.isArray(x) ? [x] : [[x, 1]]));
  const bars = [];
  let cur = [], used = 0;
  for (const [d, len] of quarters) {
    if (len > beats) {
      // A note longer than the bar (the 4/4 whole-bar ending) is a half note and a rest in 2/4.
      bars.push([[d, beats]], ...Array.from({length: len / beats - 1}, () => [[null, beats]]));
      continue;
    }
    cur.push([d, len]);
    used += len;
    if (used >= beats - 1e-6) { bars.push(cur); cur = []; used = 0; }
  }
  const chords = beats === 2 ? ['I', 'V', 'I', 'IV', 'V', 'I', 'V', 'I'] : ['I', 'IV', 'V', 'I'];
  return Object.assign(accompanied(bars.map((notes, b) => ({notes, chord: chords[b] ?? 'I'})), {beats, bpm}), {bpm});
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('Перша й третя долі рівні: раз-два, раз-два.', clicks('two'), f => clicksView('two', f), {length: 7}),
    part('Тепер третя слабша за першу: раз-два-*три*-чотири.', clicks('four'), f => clicksView('four', f), {length: 7}),
    part('У 4/4 акорд тримається цілий такт — чотири чверті.', tune(4, 76), f => meterView(tune(4, 76), 4, {frame: f}), {length: 9}),
    part('У 2/4 він змінюється вдвічі частіше.', tune(2, 76), f => meterView(tune(2, 76), 2, {frame: f}), {length: 9})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 100, until: 16});
  const ev = score.events;
  const marks = Object.fromEntries(ev.map((e, i) => [i, Math.abs(e.q % 4) < 1e-6 ? 'focus' : null]).filter(x => x[1]));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен, 4/4',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему «Оди до радості» цілком.',
    feature: {
      text: 'Чотири чверті в такті. Речення закінчуються довгим звуком на третій долі.',
      staff: {marks},
      caption: 'Позначено першу долю кожного такту'
    },
    again: 'Почуй ще раз і рахуй: раз-два-три-чотири.'
  });
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'M4-L1', kind: 'explore', need: 3,
    title: 'Посилюй і послаблюй третю долю.',
    lead: 'Дванадцять ударів. Змінюється лише сила третьої долі.',
    prompt: 'Почни з рівних першої й третьої.',
    options: Object.entries(MODELS).map(([id, m]) => ({id, label: m.label, build: () => clicks(id), after: m.after})),
    picture: (api, frame, {choice}) => clicksView(choice ?? 'two', frame)
  },
  {
    id: 'M4-L2', kind: 'explore', need: 2,
    title: 'Покажи такти: 4/4 чи 2/4?',
    lead: 'Та сама мелодія. Змінюється, як часто приходить новий акорд.',
    prompt: 'Почни з 4/4.',
    options: [4, 2].map(b => ({id: String(b), label: b === 4 ? 'Такти по чотири' : 'Такти по дві', build: () => tune(b),
      after: b === 4 ? '4/4: бас на першу й тихіше на третю, акорд — на цілий такт.' : '2/4: новий акорд кожні дві чверті, кожна непарна доля — «раз».'})),
    picture: (api, frame, {choice}) => {
      const b = Number(choice ?? 4);
      return meterView(tune(b), b, {frame, marks: choice ? downbeatMarks(tune(b), b) : {}});
    }
  },
  {
    id: 'M4-L3', kind: 'choice', neutral: true,
    title: 'Удари рівні. Який розмір?',
    lead: 'Акцентів майже немає. Слухай, коли змінюється акорд.',
    listen: {label: 'Послухати', build: () => tune(4, 88)},
    options: OPTIONS, answer: 4,
    explain: () => 'Акорд тримається чотири чверті, а фраза закінчується цілим тактом. Це 4/4: розмір чути не лише з акцентів.',
    art: (api, frame, {answered}) => (answered ? meterView(tune(4, 88), 4, {marks: downbeatMarks(tune(4, 88), 4)}) : meterView(tune(4, 88), 4, {frame, bars: false}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Тактові риски видно.', show: 'bars'},
  {lead: 'Рисок немає: лише рівні чверті.', show: 'cells'},
  {lead: 'Лише слух. Такти покажемо після відповіді.', show: null}
];

function meterItem(id, it, {graded, mode: m}) {
  const sc = Object.assign(accompanied(it.bars, {beats: it.beats, bpm: it.bpm, tonic: it.tonic}), {bpm: it.bpm});
  return {
    id, kind: 'choice', graded, title: '2/4 чи 4/4?',
    lead: graded ? 'Новий фрагмент. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.beats,
    explain: () => (it.beats === 4
      ? '4/4: акорд тримається чотири чверті, на третій долі — слабша опора.'
      : '2/4: новий акорд кожні дві чверті; кожна непарна доля — «раз».'),
    art: (api, frame, {answered}) => {
      if (answered) return meterView(sc, it.beats, {tonic: it.tonic, marks: downbeatMarks(sc, it.beats)});
      if (!graded && m.show === 'bars') return meterView(sc, it.beats, {frame, tonic: it.tonic});
      if (!graded && m.show === 'cells') return meterView(sc, it.beats, {frame, tonic: it.tonic, bars: false, hide: true});
      return picture({id: 'v5m4n', course: C, scene: SCENE, frame, neutral: 'Мелодія із супроводом'});
    }
  };
}

const guided = p => p.guided.map((it, i) => meterItem('M4-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => meterItem('M4-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: which notation matches the sound? ---------------- */

/** Authored phrases with a clear harmonic rhythm (bars of the true meter). */
const PHRASES = {
  hymn: {title: 'Вечірній хорал', beats: 4, tonic: 65, bpm: 80, bars: [
    {notes: [1, 2, 3, 1], chord: 'I'}, {notes: [[4, 2], 3, 4], chord: 'IV'}, {notes: [[5, 2], [2, 2]], chord: 'V'}, {notes: [[1, 4]], chord: 'I'}
  ]},
  polka: {title: 'Польова полька', beats: 2, tonic: 67, bpm: 100, bars: [
    {notes: [1, 3], chord: 'I'}, {notes: [5, 7], chord: 'V'}, {notes: [6, 4], chord: 'IV'}, {notes: [[5, 2]], chord: 'V'},
    {notes: [3, 5], chord: 'I'}, {notes: [4, 6], chord: 'IV'}, {notes: [5, 7], chord: 'V'}, {notes: [[8, 2]], chord: 'I'}
  ]}
};
const LETTERS = ['А', 'Б'];

function mission(p) {
  return p.phrases.map((k, n) => {
    const ph = PHRASES[k];
    const sc = Object.assign(accompanied(ph.bars, {beats: ph.beats, bpm: ph.bpm, tonic: ph.tonic}), {bpm: ph.bpm});
    const mel = melodyOf(sc);
    const end = Math.max(...mel.map(e => e.q + e.qd));
    const versions = p.flip[n] ? [4, 2] : [2, 4];
    const answer = versions.indexOf(ph.beats);
    return {
      id: 'M4-M' + (n + 1), kind: 'choice', graded: true,
      title: n ? 'Ще одна фраза: який запис правильний?' : 'Який запис відповідає звучанню?',
      lead: 'Ноти однакові. Різняться лише тактові риски.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: versions.map((b, i) => ({id: i, label: `Запис ${LETTERS[i]} · ${b}/4`})), answer,
      explain: () => `«${ph.title}» — ${ph.beats}/4: ${ph.beats === 4 ? 'акорд тримається цілий такт із чотирьох чвертей' : 'новий акорд кожні дві чверті'}.`,
      art: (api, frame, {answered}) => picture({
        id: 'v5m4m', course: C, scene: 'stand', frame, events: sc.events, title: ph.title, subtitle: AUTHORED,
        minis: {items: versions.map((b, i) => ({label: `Запис ${LETTERS[i]} · ${b}/4`, events: mel, meter: [b, 4], bars: Math.ceil(end / b - 1e-6), fifths: fifthsOf(ph.tonic), line: false,
          marks: answered ? downbeatMarks(sc, b) : null, state: answered ? (i === answer ? 'right' : 'wrong') : null}))}
      })
    };
  });
}

/* ---------------- plan ---------------- */

const TONICS = [60, 62, 65, 67, 57, 64];
const TEMPI = [72, 80, 88, 96, 76, 84];

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x39a);
  const fours = balanced(seed, 6, 0x39b);
  const tonics = shuffle(TONICS), tempi = shuffle(TEMPI);
  const items = fours.map((four, i) => {
    const beats = four ? 4 : 2;
    return {beats, tonic: tonics[i], bpm: tempi[i], bars: generated(r, beats, beats === 2 ? 8 : 4)};
  });
  const flip = balanced(seed, 2, 0x39c);
  const guided = [flip[0] ? 4 : 2, flip[0] ? 2 : 4, 4].map((beats, i) => ({beats, tonic: [60, 67, 62][i], bpm: [80, 88, 76][i], bars: generated(r, beats, beats === 2 ? 8 : 4)}));
  return {items, guided, phrases: shuffle(['hymn', 'polka']), flip: balanced(seed, 2, 0x39d)};
}

export default defineLesson({
  id: ID, course: C, skill: 'meter', practiceLabel: 'розміри 2/4 і 4/4', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Посилити й послабити третю долю й почути різницю між 4/4 і 2/4.',
    guided: 'Визначати розмір, коли риски зникають.',
    independent: 'Шість нових фрагментів. Зараховується перша відповідь.',
    mission: 'Обрати запис, тактові риски якого відповідають звучанню.',
    outro: 'Почути 4/4 в «Оді до радості».'
  },
  help: {
    default: 'Чи є відчутний підсилений удар посередині групи? І як часто змінюється акорд: кожні дві чверті чи кожні чотири?',
    mission: 'Слухай, де змінюється акорд, і порівняй з тактовими рисками в записах.'
  },
  adviceWeak: 'Порада: рахуй «раз-два-три-чотири» і стеж, чи новий акорд приходить на «три». Якщо так — це 2/4.'
});
