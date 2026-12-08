/**
 * 3.8 «2/4 і 3/4» (meter-two-three) — V5 contract LESSONS/3_8.
 * Goal: hear grouping by two and by three in music (1.8 did it with bare
 * accents). The time signature writes down the grouping. The melody keeps an
 * even loudness: the grouping comes from the bass on the first beat, from
 * the chord change and from long notes on strong beats. The typical error,
 * «the accent is the loud melody note», is the lab's last example.
 * Composition: a bar ruler with movable bar lines over the staff.
 *
 * The close-up pairs two real pieces new to the course (1.8 used authored
 * dances): «Щедрик» in 3/4 and Mozart's K. 265 theme in 2/4.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, makeScore} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {REPERTOIRE} from '../../lesson-art/repertoire.js';
import {fromRepertoire} from '../pieces.js';
import {accompanied, melodyOf, downbeatMarks, downbeatTimes, generated} from '../meter.js';
import {fifthsOf} from '../tonal.js';

const ID = 'meter-two-three';
const C = 3;
const SCENE = 'atlas';
const OPTIONS = [{id: 2, label: '2/4 · по дві'}, {id: 3, label: '3/4 · по три'}];
const WORD = {2: 'раз-два', 3: 'раз-два-три'};

/** Staff of the melody with bar lines every `beats` (or without bars: one long line). */
function meterView(sc, beats, {frame = null, bars = true, marks = null, hide = false, caption = '', tonic = 60, title, subtitle, id = 'v5m23'} = {}) {
  const mel = melodyOf(sc);
  const end = Math.max(...mel.map(e => e.q + e.qd));
  const n = Math.ceil(end / beats - 1e-6);
  return picture({
    id, course: C, scene: SCENE, frame, events: sc.events, title, subtitle,
    staff: {events: mel, meter: bars ? [beats, 4] : [n * beats, 4], bars: bars ? n : 1, showMeter: bars, fifths: fifthsOf(tonic), marks: marks ?? {}, hide},
    cells: bars ? null : {pattern: Array(n * beats).fill(1), per: 1, bpm: sc.bpm ?? 84, accents: [], barEvery: 0, group: beats, numbers: false, cursor: Boolean(frame && frame.time >= 0)},
    caption
  });
}

/* ---------------- material ---------------- */

/** Twelve even quarters: grouped by 2 (six bars) or by 3 (four bars) only by the accompaniment. */
const EVEN = [1, 2, 3, 1, 3, 4, 5, 4, 3, 2, 3, 1];
function evenTune(beats, bpm = 84) {
  const chords = beats === 2 ? ['I', 'I', 'IV', 'V', 'V', 'I'] : ['I', 'IV', 'V', 'I'];
  const bars = chords.map((chord, b) => ({chord, notes: EVEN.slice(b * beats, (b + 1) * beats)}));
  return Object.assign(accompanied(bars, {beats, bpm}), {bpm});
}

/** The trap: loud melody notes every two beats over a bass in three (a hemiola-like line). */
function trapTune(bpm = 84) {
  const chords = ['I', 'IV', 'V', 'I'];
  const bars = chords.map((chord, b) => ({chord, notes: EVEN.slice(b * 3, b * 3 + 3)}));
  return Object.assign(accompanied(bars, {beats: 3, bpm, loudEvery: 2}), {bpm});
}

/** A repertoire melody repeated `times` (bars stay whole), as a score with q/qd. */
function repeated(key, times, {until = null, bpm = null} = {}) {
  const r = REPERTOIRE[key];
  const base = fromRepertoire(key, {until, bpm});
  const k = 60 / (bpm ?? r.bpm);
  const len = until ?? Math.max(...base.score.events.map(e => e.q + e.qd));
  const events = [];
  for (let t = 0; t < times; t++) for (const e of base.score.events) events.push({...e, at: e.at + t * len * k, q: e.q + t * len, role: 'melody', index: events.length});
  return Object.assign(makeScore(events, times * len * k + 0.4), {bpm: bpm ?? r.bpm, meta: base.meta});
}

/* ---------------- stories ---------------- */

function intro() {
  const two = evenTune(2, 72), three = evenTune(3, 72);
  return story(ID, 'intro', [
    part('Дванадцять рівних звуків. Бас приходить через два: раз-два.', two, f => meterView(two, 2, {frame: f}), {length: 9}),
    part('Ті самі звуки, але бас — через три: раз-два-три.', three, f => meterView(three, 3, {frame: f}), {length: 9}),
    part('Розмір записує групу: 2/4 — по дві чверті, 3/4 — по три.', null, () => meterView(three, 3, {marks: downbeatMarks(three, 3), caption: '3/4: три чверті в такті · 2/4: дві'}), {length: 6})
  ]);
}

function outro() {
  const waltz = repeated('shchedryk', 1);
  const march = repeated('twinkle', 1, {until: 16});
  const base = {id: 'v5o23', course: C, scene: 'stand'};
  const staffOf = (sc, beats, o = {}) => ({events: melodyOf(sc), meter: [beats, 4], fifths: 0, ...o});
  const gap = 1.2, split = waltz.duration + gap;
  const both = makeScore([...waltz.events, ...march.events.map(e => ({...e, at: e.at + split}))], split + march.duration);
  const minis = frame => ({items: [
    {label: '«Щедрик» · 3/4', events: melodyOf(waltz), meter: [3, 4], bars: 4, fifths: 0, line: false, marks: downbeatMarks(waltz, 3), frame: frame && frame.time < split ? frame : null},
    {label: 'Моцарт, K. 265 · 2/4', events: melodyOf(march), meter: [2, 4], bars: 8, fifths: 0, line: false, marks: downbeatMarks(march, 2), frame: frame && frame.time >= split ? {...frame, time: frame.time - split} : null}
  ]});
  return story(ID, 'outro', [
    part('«Щедрик» Леонтовича: мотив кружляє по три чверті.', waltz, f => picture({...base, frame: f, events: waltz.events, title: 'Щедрик', subtitle: 'М. Леонтович', staff: staffOf(waltz, 3, {progressive: true})}), {length: 6, tail: 1.4}),
    part('Тема Моцарта K. 265 крокує по дві.', march, f => picture({...base, frame: f, events: march.events, title: 'Ah, vous dirai-je, maman', subtitle: 'В. А. Моцарт, K. 265', staff: staffOf(march, 2, {progressive: true})}), {length: 6, tail: 1.4}),
    part('Перші долі тактів: у «Щедрику» — раз-два-три, у Моцарта — раз-два.', null, () => picture({...base, events: [], minis: minis(null), caption: '3/4 і 2/4: позначено першу долю кожного такту'}), {length: 7}),
    part('Тепер обидва поспіль. Рахуй про себе.', both, f => picture({...base, frame: f, events: both.events, minis: minis(f)}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'M23-L1', kind: 'explore', need: 2,
    title: 'Постав тактові риски.',
    lead: 'Мелодія однакова: дванадцять рівних чвертей. Змінюються риски й супровід.',
    prompt: 'Почни з рисок через дві чверті.',
    options: [2, 3].map(b => ({id: String(b), label: b === 2 ? 'Риски через 2 — марш' : 'Риски через 3 — вальс', build: () => evenTune(b),
      after: b === 2 ? '2/4: бас на кожну другу чверть, шість тактів. Раз-два, як крок.' : '3/4: бас на кожну третю чверть, чотири такти. Раз-два-три, як вальс.'})),
    picture: (api, frame, {choice}) => {
      const b = Number(choice ?? 2);
      return meterView(evenTune(b), b, {frame, marks: choice ? downbeatMarks(evenTune(b), b) : {}});
    }
  },
  {
    id: 'M23-L2', kind: 'tap',
    title: 'Подиригуй вальсом: торкайся на «раз».',
    lead: 'Перші два такти слухай. Далі натискай на першу долю кожного такту.',
    run: () => {
      const sc = evenTune(3, 84), T = 60 / 84;
      return {score: sc, T: 3 * T, countIn: 2, targets: downbeatTimes(4, 3, 84)};
    },
    explain: r => (r?.correct ? 'Так: бас і нова гармонія приходять разом із «раз».' : 'Слухай бас: він звучить саме на «раз». Між ним — два легкі акорди.'),
    art: (api, frame, {result, running}) => meterView(evenTune(3, 84), 3, {frame: frame && frame.name === 'tap' ? frame : null, marks: result && !running ? downbeatMarks(evenTune(3, 84), 3, 2) : {}})
  },
  {
    id: 'M23-L3', kind: 'choice', neutral: true,
    title: 'Гучні звуки — ще не такт.',
    lead: 'У мелодії гучна кожна друга нота. Порахуй бас.',
    listen: {label: 'Послухати', build: () => trapTune()},
    options: OPTIONS, answer: 3,
    explain: () => 'Бас і акорди групують по три: це 3/4. Гучні ноти мелодії через дві — це акценти всередині тактів, а не такти.',
    art: (api, frame, {answered}) => (answered ? meterView(trapTune(), 3, {marks: downbeatMarks(trapTune(), 3)}) : meterView(trapTune(), 3, {frame, bars: false}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Тактові риски видно.', show: 'bars'},
  {lead: 'Рисок немає: видно лише рівні чверті.', show: 'cells'},
  {lead: 'Лише слух. Такти покажемо після відповіді.', show: null}
];

function meterItem(id, it, {graded, mode: m}) {
  const sc = Object.assign(accompanied(it.bars, {beats: it.beats, bpm: it.bpm, tonic: it.tonic}), {bpm: it.bpm});
  return {
    id, kind: 'choice', graded, title: 'По дві чи по три?',
    lead: graded ? 'Новий фрагмент. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.beats,
    explain: () => `${it.beats}/4: бас і новий акорд приходять кожні ${it.beats === 2 ? 'дві' : 'три'} чверті — ${WORD[it.beats]}.`,
    art: (api, frame, {answered}) => {
      if (answered) return meterView(sc, it.beats, {tonic: it.tonic, marks: downbeatMarks(sc, it.beats)});
      if (!graded && m.show === 'bars') return meterView(sc, it.beats, {frame, tonic: it.tonic});
      if (!graded && m.show === 'cells') return meterView(sc, it.beats, {frame, tonic: it.tonic, bars: false, hide: true});
      return picture({id: 'v5m23n', course: C, scene: SCENE, frame, neutral: 'Мелодія із супроводом'});
    }
  };
}

const guided = p => p.guided.map((it, i) => meterItem('M23-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => meterItem('M23-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: conduct a real piece ---------------- */

const PIECES = {
  shchedryk: {title: 'Щедрик', by: 'М. Леонтович', beats: 3, build: () => repeated('shchedryk', 2), bars: 8},
  mozart: {title: 'Тема K. 265', by: 'В. А. Моцарт', beats: 2, build: () => repeated('twinkle', 1, {until: 16}), bars: 8}
};

function mission(p) {
  return p.pieces.map((k, n) => {
    const pc = PIECES[k];
    const sc = pc.build();
    const T = 60 / sc.bpm;
    return {
      id: 'M23-M' + (n + 1), kind: 'tap', graded: true,
      title: `Подиригуй: «${pc.title}».`,
      lead: 'Перші два такти слухай і знайди групу. Далі торкайся на «раз» кожного такту.',
      run: () => ({score: sc, T: pc.beats * T, countIn: 2, targets: downbeatTimes(pc.bars, pc.beats, sc.bpm)}),
      art: (api, frame, {result, running}) => picture({
        id: 'v5m23m', course: C, scene: 'stand', title: pc.title, subtitle: pc.by,
        frame: frame && frame.name === 'tap' ? frame : null, events: sc.events,
        staff: {events: melodyOf(sc), meter: [pc.beats, 4], fifths: 0, hide: !result || running, marks: result && !running ? downbeatMarks(sc, pc.beats, 2) : {}},
        caption: result && !running ? `${pc.beats}/4: ${WORD[pc.beats]}` : 'Ноти з’являться після спроби'
      })
    };
  });
}

/* ---------------- plan ---------------- */

const TONICS = [60, 62, 65, 67, 57, 64];
const TEMPI = [72, 80, 88, 96, 104, 76];

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x38a);
  const threes = balanced(seed, 6, 0x38b);
  const tonics = shuffle(TONICS), tempi = shuffle(TEMPI);
  const items = threes.map((three, i) => {
    const beats = three ? 3 : 2;
    return {beats, tonic: tonics[i], bpm: tempi[i], bars: generated(r, beats, beats === 2 ? 8 : 6)};
  });
  const flip = balanced(seed, 2, 0x38c)[0];
  const guided = [flip ? 3 : 2, flip ? 2 : 3, 3].map((beats, i) => ({beats, tonic: [60, 67, 62][i], bpm: [80, 88, 76][i], bars: generated(r, beats, beats === 2 ? 8 : 6)}));
  return {items, guided, pieces: shuffle(['shchedryk', 'mozart'])};
}

export default defineLesson({
  id: ID, course: C, skill: 'meter', practiceLabel: 'розміри 2/4 і 3/4', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Щедрик і K. 265', by: 'М. Леонтович, В. А. Моцарт'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Переставити тактові риски й почути марш або вальс.',
    guided: 'Визначати групу, коли риски зникають.',
    independent: 'Шість нових фрагментів. Зараховується перша відповідь.',
    mission: 'Подиригувати справжніми творами в 3/4 і 2/4.',
    outro: 'Почути 3/4 у «Щедрику» і 2/4 у темі Моцарта.'
  },
  help: {
    default: 'Скільки кроків від одного сильного до наступного? Слухай бас і зміну акорду, а не гучну ноту мелодії.',
    mission: 'Знайди, де мотив починається знову: це «раз».'
  },
  adviceWeak: 'Порада: рахуй уголос «раз-два» і «раз-два-три» під музику. Той рахунок, що збігається з басом, і є розмір.'
});
