/**
 * 2.9 «Ритмічні комбінації» (rhythm-combinations) — V5 contract LESSONS/2_9.
 * Goal: restore the ending of a rhythmic pattern. A pattern repeats and
 * varies at the end: the learner hears two bars and rebuilds the last beats.
 * Composition: a two-bar rhythmic strip (cells, a bar line in the middle).
 * Tap scoring thresholds stay as approved (±0.20 T); nothing here changes them.
 *
 * Typical error: losing the pulse — the help says to count from bar one.
 * Mission (creative, no points for taste): give rhythm to an interval melody
 * without changing its pitches.
 */
import {defineLesson} from '../define.js';
import {picker} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';
import {sketchScore} from '../../pilots-v4/kinds/sketch.js';

const ID = 'rhythm-combinations';
const C = 2;
const SCENE = 'desk';
const BPM = 80;
const A = [1, 0, 1, 1, 0, 0, 1, 0];  // onsets 0, 1, 1.5, 3
const B = [1, 1, 0, 0, 1, 0, 1, 0];  // onsets 0, 0.5, 2, 3
const two = (first, second) => [...first, ...second];
const strip = (pattern, {pulse = true} = {}) => cellsScore(pattern, {bpm: BPM, per: 2, pulse});

function board(pattern, frame, {caption = '', hide = false, focus = null} = {}) {
  const marks = focus ? Object.fromEntries(focus.map(i => [i, 'wrong'])) : null;
  return picture({
    id: 'v5rc', course: C, scene: SCENE, frame, events: strip(pattern).events,
    cells: {pattern, per: 2, bpm: BPM, barEvery: 8, hide, marks},
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const AA = two(A, A), AB = two(A, B);
  return story(ID, 'intro', [
    part('Ритмічний малюнок на одну тактову стрічку.', strip(two(A, Array(8).fill(0))), f => board(two(A, Array(8).fill(0)), f), {length: 6}),
    part('Малюнок повторюється в другому такті — слух уже знає, чого чекати.', strip(AA), f => board(AA, f), {length: 7}),
    part('А тепер кінець змінено. Почуй, де саме.', strip(AB), f => board(AB, f, {focus: [9, 10, 11, 12]}), {length: 7}),
    part('Тримай пульс від першого такту — і кінець легко відновити.', null, () => board(AB, null, {caption: 'Другий такт починається так само, а закінчується по-іншому'}), {length: 5})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('entertainer');
  const ev = score.events;
  // Sixteenth cells: two bars of 2/4 = 16 cells; a cell is on where a note begins.
  const pattern = Array.from({length: 16}, (_, i) => (ev.some(e => Math.abs(e.q - i / 4) < 1e-6) ? 1 : 0));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'С. Джоплін, 1902',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай вступ до регтайму «The Entertainer».',
    feature: {
      text: 'Другий такт повторює ритм першого — лише на октаву нижче.',
      cells: {pattern, per: 4, bpm: meta.bpm, barEvery: 8, group: 2, numbers: false},
      caption: 'Ля звучить між долями й тягнеться через долю — це синкопа.'
    },
    again: 'Почуй ще раз: повтор ритму робить вступ упізнаваним.'
  });
}

/* ---------------- laboratory ---------------- */

const ENDINGS = {
  same: {label: 'Як у першому такті', bar: A, after: 'Другий такт повторює перший. Спокійно й передбачувано.'},
  eighths: {label: 'Дві восьмі в кінці', bar: [1, 0, 1, 1, 0, 0, 1, 1], after: 'Остання доля поділилася на два звуки — кінець ніби підштовхує вперед.'},
  rest: {label: 'Тиша в кінці', bar: [1, 0, 1, 1, 0, 0, 0, 0], after: 'Остання доля мовчить: малюнок обривається, як крапка.'},
  other: {label: 'Інша група', bar: B, after: 'Другий такт пішов іншою групою: тепер дві восьмі на початку.'}
};

const LAB = [
  {
    id: 'RC-L1', kind: 'explore', need: 3,
    title: 'Зміни кінець другого такту.',
    lead: 'Перший такт сталий. Обери закінчення й порівняй.',
    prompt: 'Почни з повтору, потім зміни кінець.',
    options: Object.entries(ENDINGS).map(([id, o]) => ({id, label: o.label, build: () => strip(two(A, o.bar)), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = ENDINGS[choice ?? 'same'];
      const changed = o.bar.map((v, i) => (v !== A[i] ? 8 + i : -1)).filter(i => i >= 0);
      return board(two(A, o.bar), frame, {focus: choice ? changed : null, caption: 'Перший такт — сталий; другий — твій вибір'});
    }
  },
  {
    id: 'RC-L2', kind: 'pattern', mode: 'edit', bpm: BPM, per: 2, cells: 16, group: 4, start: two(A, A),
    title: 'Склади своє закінчення.',
    lead: 'Змінюй лише останні дві долі другого такту, потім послухай.',
    prompt: 'Торкнися клітинок у кінці другого такту.',
    after: (api, pattern) => (pattern.slice(12).join('') === A.slice(4).join('') ? 'Кінець такий самий, як у першому такті. Спробуй змінити його.' : 'Новий кінець! Перший такт той самий, тому зміну чути одразу.'),
    picture: (api, frame, {pattern}) => board(pattern, frame, {caption: 'Останні дві долі — місце для варіації'})
  },
  {
    id: 'RC-L3', kind: 'echo', pattern: two(A, ENDINGS.eighths.bar), bpm: BPM, grid: 'show', scene: SCENE,
    title: 'Тепер відстукай обидва такти.',
    lead: 'Послухай, потім після відліку відстукай кожен звук.'
  }
];

/* ---------------- practice: restore the ending ---------------- */

const BEAT = {q: [1, 0], ee: [1, 1], r: [0, 0]};
const bar = beats => beats.flatMap(b => BEAT[b]);

/** A dictation of the last two beats: everything else is given. */
function ending(id, task, {graded, pulse = true, lead}) {
  const target = two(task.first, task.second);
  const start = [...target.slice(0, 12), 0, 0, 0, 0];
  return {
    id, kind: 'pattern', mode: 'dictation', graded, bpm: BPM, per: 2, cells: 16, group: 4, pulse,
    target, start,
    title: graded ? 'Віднови кінець малюнка.' : 'Допиши кінець другого такту.',
    lead: graded ? 'Почуй обидва такти. Зараховується перша перевірка.' : lead,
    hint: 'Перший такт і початок другого вже записано. Заповни останні дві долі.',
    explain: (api, r) => (r.correct ? 'Кінець відновлено точно.' : 'Не всі клітинки в кінці збіглися. Послухай ще раз і порівняй із першим тактом.'),
    picture: (api, frame, {result}) => board(result ? target : start, frame, {caption: result ? 'Правильний малюнок' : 'Порожні клітинки — закінчення, яке треба відновити', hide: false})
  };
}

const guided = p => [
  {
    id: 'RC-G1', kind: 'echo', pattern: two(p.guided[0].first, p.guided[0].second), bpm: BPM, grid: 'show', scene: SCENE,
    title: 'Повтори два такти із сіткою.', lead: 'Почни рахувати з першого такту. Сітка видна весь час.'
  },
  ending('RC-G2', p.guided[1], {graded: false, lead: 'Пульс звучить разом із ритмом. Рахуй від першого такту.'}),
  ending('RC-G3', p.guided[2], {graded: false, lead: 'Тепер без звукового пульсу — тримай його самостійно.', pulse: false})
];

const independent = p => p.items.map((t, i) => ending('RC-I0' + (i + 1), t, {graded: true}));

/* ---------------- mission: rhythm for an interval melody ---------------- */

const MELODY = [[60, 1], [64, 1], [67, 1], [64, 1], [65, 1], [62, 1], [67, 1], [60, 1]];

const mission = () => [{
  id: 'RC-M1', kind: 'sketch', mode: 'rhythm', need: 2, start: MELODY, bpm: BPM,
  title: 'Дай ритм інтервальній мелодії.',
  lead: 'Висоти лишаються: терції, кварти, квінта. Зміни тривалість щонайменше двох звуків.',
  prompt: 'Спробуй дві восьмі там, де мелодія крокує, і довгий звук у кінці.',
  picture: (api, frame, {before, after, sel, playing}) => {
    const meterOf = notes => [Math.max(4, Math.ceil(notes.reduce((t, n) => t + n[1], 0))), 4];
    const marks = Object.fromEntries(after.map((n, i) => [i, before[i]?.[1] !== n[1] || sel === i ? 'focus' : null]).filter(x => x[1]));
    return picture({
      id: 'v5rcm', course: C, scene: 'table', frame: playing ? frame : null,
      minis: {items: [
        {label: 'Мелодія рівними долями', events: sketchScore(before, BPM).events, line: false, meter: meterOf(before)},
        {label: 'Твій ритм', events: sketchScore(after, BPM).events, line: false, meter: meterOf(after), marks}
      ]}
    });
  },
  reaction: notes => (notes.at(-1)[1] >= 2 ? 'Довгий останній звук ставить крапку. Ритм збережено в профілі.' : 'Ритм змінено. Спробуй подовжити останній звук — фраза завершиться. Ритм збережено в профілі.')
}];

/* ---------------- plan ---------------- */

const FIRSTS = [['q', 'ee', 'q', 'q'], ['ee', 'q', 'ee', 'q'], ['q', 'q', 'ee', 'q'], ['q', 'ee', 'ee', 'q'], ['ee', 'ee', 'q', 'q']];
const TAILS = [['q', 'q'], ['ee', 'q'], ['q', 'ee'], ['ee', 'ee'], ['q', 'r'], ['ee', 'r']];

function task(r, used) {
  for (;;) {
    const f = FIRSTS[Math.floor(r() * FIRSTS.length)];
    const tail = TAILS[Math.floor(r() * TAILS.length)];
    if (tail.join() === f.slice(2).join()) continue; // the ending must vary
    const key = f.join() + '|' + tail.join();
    if (used.has(key)) continue;
    used.add(key);
    return {first: bar(f), second: bar([...f.slice(0, 2), ...tail])};
  }
}

export function plan(seed) {
  const {r} = picker(seed, 0x29a);
  const used = new Set();
  return {
    guided: [task(r, used), task(r, used), task(r, used)],
    items: [task(r, used), task(r, used), task(r, used)]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'закінчення ритму', missionGraded: false,
  creativeLabel: 'Ритм для мелодії',
  piece: {title: 'The Entertainer', by: 'С. Джоплін'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Змінювати кінець малюнка й чути різницю.',
    guided: 'Відновлювати закінчення: спершу з пульсом, потім без нього.',
    independent: 'Три нові малюнки на два такти. Зараховується перша перевірка.',
    mission: 'Дати власний ритм мелодії з інтервалів.',
    outro: 'Почути, як повтор ритму будує вступ регтайму.'
  },
  help: {
    default: 'Почни рахувати з першого такту. Другий такт починається так само — слухай, де він змінюється.',
    mission: 'Висоти не змінюються. Слухай, де хочеться поспішити, а де зупинитися.'
  },
  adviceWeak: 'Порада: відстукуй пульс ногою весь час, навіть у паузах. Так кінець такту не загубиться.'
});
