/**
 * 1.5 «Повтори ритм» (repeat-rhythm) — V5 contract LESSONS/1_5.
 * Goal: repeat the onsets of a rhythm together with its rests, over a steady pulse.
 * Rhythm = places of sounds against the pulse; a rest is an event too.
 * Composition: a rhythm board on the table (top view); cells of quarters and eighths.
 *
 * Tap scoring is the agreed V4 algorithm (core/tap-scoring.js, scoreRhythmTaps):
 * one tap per sound, ±0.20 of a beat, no extra taps. Thresholds are not changed.
 */
import {defineLesson} from '../define.js';
import {picker} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';
import {makeScore, CLICK_NOTE} from '../../pilots-v4/music.js';

const ID = 'repeat-rhythm';
const C = 1;
const BPM = 80;
const T = 60 / BPM;
const SCENE = 'table';

/** S01: onsets 0, 1, 1.5, 3 beats → cells (two per beat). */
const THEME = [1, 0, 1, 1, 0, 0, 1, 0];

const board = (pattern, frame, o = {}) => picture({
  id: 'v5rr', course: C, scene: SCENE, frame: frame && frame.time >= 0 ? frame : null,
  cells: {pattern, per: 2, bpm: BPM, cursor: Boolean(frame && frame.time >= 0), ...o.cells},
  metronome: o.metronome ? {beats: o.metronome} : null,
  caption: o.caption ?? ''
});

const pulseOnly = beats => makeScore(Array.from({length: beats}, (_, b) => ({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b % 4 ? 0.36 : 0.52, role: 'beat'})), beats * T + 0.3);
const beatTimes = n => Array.from({length: n}, (_, b) => b * T);

/* ---------------- stories ---------------- */

function intro() {
  const pulse = pulseOnly(4);
  const theme = cellsScore(THEME, {bpm: BPM, per: 2, midi: 67, pulse: true});
  return story(ID, 'intro', [
    part('Пульс крокує рівно: раз, два, три, чотири.', pulse, f => board(Array(8).fill(0), f, {metronome: beatTimes(4)}), {length: 6}),
    part('Ритм — це *місця* звуків на цих кроках.', theme, f => board(THEME, f), {length: 7}),
    part('Звуки: на «раз», на «два», на «і» та на «чотири».', theme, f => board(THEME, f, {caption: 'Чотири звуки на чотирьох долях'}), {length: 7}),
    part('На третю долю — тиша. Пауза теж *подія*.', theme, f => board(THEME, f, {cells: {marks: {4: 'wrong', 5: 'wrong'}}, caption: 'Третя доля — пауза'}), {length: 7}),
    part('Пульс тримай про себе, відстукуй тільки звуки.', null, () => board(THEME, null), {length: 4})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('shchedryk', {bpm: 84});
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'М. Леонтович',
    score, staff: {events: score.events, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай ритм мотиву «Щедрика».',
    feature: {
      text: 'Кожен такт: *довгий, два короткі, довгий*.',
      staff: {marks: {1: 'focus', 2: 'focus', 5: 'focus', 6: 'focus', 9: 'focus', 10: 'focus', 13: 'focus', 14: 'focus'}},
      cells: {pattern: [1, 0, 1, 1, 1, 0], per: 2, bpm: 84, group: 3, cursor: false},
      caption: 'Чверть, дві восьмі, чверть — у кожному такті'
    },
    again: 'Почуй, як ця ритмічна формула повторюється.'
  });
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'RR-L1', kind: 'pattern', mode: 'edit', bpm: BPM, per: 2, start: [1, 0, 1, 0, 1, 0, 1, 0],
    title: 'Зміни ритм на одну клітинку.',
    lead: 'Пульс лишається тим самим. Торкнися клітинки, потім послухай.',
    prompt: 'Увімкни або вимкни одну клітинку. Звук не пролунає, доки ти не натиснеш «Послухати».',
    after: (api, pattern) => {
      const rests = [0, 1, 2, 3].filter(b => !pattern[b * 2] && !pattern[b * 2 + 1]).length;
      const eighths = [0, 1, 2, 3].filter(b => pattern[b * 2 + 1]).length;
      return `Пульс не змінився, змінився малюнок: ${eighths ? `короткі звуки на «і» (${eighths})` : 'звуки лише на долях'}${rests ? `, пауз: ${rests}` : ''}.`;
    },
    picture: (api, frame, {pattern}) => board(pattern, frame, {caption: 'Кожна доля має дві клітинки: «раз» та «і»'})
  },
  {
    id: 'RR-L2', kind: 'echo', pattern: THEME, bpm: BPM, grid: 'show', scene: SCENE,
    title: 'Повтори ритм із сіткою.',
    lead: 'Послухай ритм, потім після відліку відстукай кожен звук.'
  },
  {
    id: 'RR-L3', kind: 'echo', pattern: THEME, bpm: BPM, grid: 'none', scene: SCENE,
    title: 'Той самий ритм — без сітки.',
    lead: 'Сітка з’явиться після спроби разом із твоїми натисканнями.'
  }
];

/* ---------------- practice ---------------- */

const GRID = ['show', 'count', 'none'];
const GRID_LEAD = {
  show: 'Сітка видна весь час.',
  count: 'Сітка зникне після відліку.',
  none: 'Без сітки. Вона з’явиться після спроби.'
};

const guided = p => p.guided.map((pattern, i) => ({
  id: 'RR-G' + (i + 1), kind: 'echo', pattern, bpm: BPM, grid: GRID[i], scene: SCENE,
  title: 'Послухай і повтори ритм.', lead: GRID_LEAD[GRID[i]]
}));

const independent = p => p.items.map((pattern, i) => ({
  id: 'RR-I0' + (i + 1), kind: 'echo', graded: true, pattern, bpm: BPM, grid: 'none', scene: SCENE,
  title: 'Повтори ритм на два такти.',
  lead: 'Послухай скільки потрібно. Зараховується перша спроба відстукати.'
}));

/* ---------------- mission: the rhythm of a rhyme ---------------- */

const RHYME = [
  {
    title: '«Ладки, ладки, де були?»',
    pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0],
    syllables: ['Лад', '', 'ки', '', 'лад', '', 'ки', '', 'де', 'бу', 'ли', '', '', '', '', '']
  },
  {
    title: '«У бабусі. Що їли?»',
    pattern: [1, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0],
    syllables: ['У', 'ба', 'бу', '', 'сі', '', '', '', 'Що', 'ї', 'ли', '', '', '', '', '']
  }
];

const mission = () => RHYME.map((r, n) => ({
  id: 'RR-M' + (n + 1), kind: 'echo', graded: true, listen: false, listenAfter: true,
  pattern: r.pattern, syllables: r.syllables, bpm: BPM, grid: 'show', scene: 'desk',
  title: `Відстукай ритм слів ${r.title}`,
  lead: 'Читай склади про себе під пульс: кожен склад — один удар, порожні клітинки — тиша.'
}));

/* ---------------- plan ---------------- */

const BEAT = {q: [1, 0], ee: [1, 1], r: [0, 0]};

/** A two-bar rhythm of quarters, eighths and rests with exactly `rests` rest beats. */
function twoBars(r, rests) {
  for (let guard = 0; guard < 200; guard++) {
    const beats = Array.from({length: 8}, (_, b) => (b % 4 === 0 ? (r() < 0.5 ? 'q' : 'ee') : r() < 0.55 ? 'q' : 'ee'));
    const free = [1, 2, 3, 5, 6, 7];
    for (let k = 0; k < rests; k++) beats[free.splice(Math.floor(r() * free.length), 1)[0]] = 'r';
    const cells = beats.flatMap(b => BEAT[b]);
    const eighths = beats.filter(b => b === 'ee').length;
    if (eighths >= 1 && eighths <= 4 && beats.at(-1) !== 'ee') return cells;
  }
  return [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0];
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x15a);
  const restCounts = shuffle([1, 2, 3]);
  const items = restCounts.map(k => twoBars(r, k));
  const guided = [[1, 0, 1, 1, 1, 0, 1, 0], [1, 1, 1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 1, 1, 1, 0]];
  return {items, guided};
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'повторення ритму', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Щедрик', by: 'М. Леонтович'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, що ритм — це місця звуків на незмінному пульсі.',
    guided: 'Повторювати ритм, коли сітка поступово зникає.',
    independent: 'Три ритми на два такти. Зараховується перша спроба.',
    mission: 'Відстукати ритм слів забавлянки.',
    outro: 'Почути ритмічну формулу у справжній музиці.'
  },
  help: {
    default: 'Тримай пульс ногою, а відстукуй тільки звуки.',
    independent: 'Тримай пульс ногою, а відстукуй тільки звуки. На паузі не натискай.',
    mission: 'Кожен склад — одне натискання. Порожня клітинка — тиша, пульс іде далі.'
  },
  adviceWeak: 'Порада: тримай пульс ногою або кивком голови, а рукою відстукуй лише звуки — паузи витримуй.'
});
