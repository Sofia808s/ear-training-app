/**
 * 1.4 «Мелодія оживає» (living-melody) — V5 contract LESSONS/1_4.
 * Goal: hear the direction of every move in a short melody (its contour).
 * The contour is read on a real staff: a pencil line joins the note heads.
 * Composition: a melody line on clean paper on the desk (not the window room of 1.3).
 *
 * Data: melodies of 3–5 sounds in C major, C4–C5, no leap wider than a fifth.
 * A wrong candidate keeps the first and the last sound (the learner must not
 * judge only by them) and differs by exactly one move.
 */
import {defineLesson} from '../define.js';
import {line, balanced, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'living-melody';
const C = 1;
const SCENE = 'desk';
const WHITE = [60, 62, 64, 65, 67, 69, 71, 72];

const melody = notes => line(notes);
const sign = d => (d > 0 ? 1 : d < 0 ? -1 : 0);
const moves = notes => notes.slice(1).map((m, i) => sign(m - notes[i]));
const WORD = {1: 'вгору', '-1': 'вниз', 0: 'на місці'};
const describe = notes => moves(notes).map(s => WORD[s]).join(', ');

/** The main picture: a staff whose pencil line follows the heard notes. */
const staffView = (score, frame, {marks = {}, names = false, caption = '', contour = false, progressive = true} = {}) => picture({
  id: 'v5lm', course: C, scene: SCENE, frame, events: score.events, pencil: true,
  staff: {events: score.events, meter: [score.events.length, 4], bars: 1, line: true, progressive, marks, names, showMeter: false},
  contour: contour ? {points: score.events.map(e => e.notes[0])} : null,
  caption
});

/** Two contour candidates as miniature staves (as in the dictation of 1.12 / 6.x). */
function minisView(candidates, {lines = true, captions = false, answered = false, chosen = null, answer = null, frame = null, listenScore = null}) {
  return picture({
    id: 'v5lm', course: C, scene: SCENE, frame, events: listenScore?.events ?? [],
    minis: {items: candidates.map((notes, k) => ({
      label: k ? 'Б' : 'А',
      events: melody(notes).events,
      line: lines || answered,
      caption: captions ? describe(notes) : '',
      state: answered ? (k === answer ? 'right' : String(k) === String(chosen) ? 'wrong' : null) : null
    }))},
    caption: ''
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const theme = melody([60, 64, 62, 65]);
  const changed = melody([60, 64, 67, 65]);
  return story(ID, 'intro', [
    part('Чотири звуки — чотири точки.', theme, f => picture({id: 'v5lm', course: C, scene: SCENE, frame: f, events: theme.events, contour: {points: [60, 64, 62, 65], lines: false}}), {length: 6}),
    part('Разом вони малюють *шлях* мелодії.', theme, f => picture({id: 'v5lm', course: C, scene: SCENE, frame: f, events: theme.events, contour: {points: [60, 64, 62, 65]}}), {length: 6}),
    part('Нотний стан показує той самий шлях.', theme, f => staffView(theme, f, {names: true}), {length: 6}),
    part('Вгору, трохи вниз і знову *вгору*.', theme, f => staffView(theme, f, {caption: describe([60, 64, 62, 65])}), {length: 7}),
    part('Зміни одну ноту — і зміниться весь малюнок.', changed, f => staffView(changed, f, {marks: {2: 'focus'}, caption: describe([60, 64, 67, 65])}), {length: 7}),
    part('Слухай кожен звук відносно *попереднього*.', null, () => staffView(theme, null), {length: 4})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('shchedryk', {bpm: 84});
  const events = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'М. Леонтович',
    score, staff: {events, meter: meta.meter, fifths: meta.fifths, line: true},
    listen: 'Послухай мотив «Щедрика».',
    feature: {
      text: 'Мотив кружляє довкола першого звуку: *вниз, угору, вниз*.',
      staff: {line: true, marks: {0: 'focus', 2: 'focus'}, names: true},
      caption: 'Чотири звуки повторюються знову й знову'
    },
    again: 'Почуй, як цей короткий шлях повторюється.'
  });
}

/* ---------------- laboratory ---------------- */

const THIRD = {
  same: {label: 'Третя нота — як була', notes: [60, 64, 62, 65], after: 'Вгору, крок униз і знову вгору — хвиляста лінія.'},
  up: {label: 'Третю ноту вище', notes: [60, 64, 67, 65], after: 'Третя нота вище: лінія двічі йде вгору і лише в кінці спускається.'},
  down: {label: 'Третю ноту нижче', notes: [60, 64, 60, 65], after: 'Третя нота нижче: лінія падає глибше, а потім стрибає вгору.'}
};

const LAB = [
  {
    id: 'M-L1', kind: 'explore', title: 'Перенеси третю ноту.',
    lead: 'Обери положення третьої ноти й послухай, як зміниться лінія.',
    prompt: 'Почни з мелодії як вона є, потім перенеси третю ноту.',
    options: Object.entries(THIRD).map(([id, o]) => ({id, label: o.label, build: () => melody(o.notes), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = THIRD[choice ?? 'same'];
      return staffView(melody(o.notes), frame, {marks: {2: 'focus'}, progressive: Boolean(frame && frame.time >= 0)});
    }
  },
  labChoice('M-L2', [60, 64, 62], [[60, 64, 62], [60, 64, 65]], 0, 'Мелодія: вгору, потім униз. Контур А.'),
  labChoice('M-L3', [62, 65, 67], [[62, 65, 64], [62, 65, 67]], 1, 'Мелодія двічі йде вгору. Контур Б.')
];

function labChoice(id, notes, candidates, answer, text) {
  const sc = melody(notes);
  return {
    id, kind: 'choice', neutral: true, title: 'Який контур ти чуєш?',
    lead: 'Послухай мелодію й обери малюнок, що її повторює.',
    listen: {label: 'Послухати мелодію', build: () => sc},
    options: [{id: 0, label: 'Контур А'}, {id: 1, label: 'Контур Б'}], answer,
    explain: () => text,
    art: (api, frame, {answered, record}) => minisView(candidates, {lines: true, answered, chosen: record?.answer, answer, frame, listenScore: sc})
  };
}

/* ---------------- practice ---------------- */

const GUIDE_MODE = ['captions', 'lines', 'reveal'];
const GUIDE_LEAD = {
  captions: 'Під кожним малюнком підписано напрями.',
  lines: 'Підписів немає: дивись на лінію.',
  reveal: 'Лише ноти. Лінія з’явиться після відповіді.'
};

function contourItem(id, it, {mode = 'reveal', graded = false, title = 'Який контур ти чуєш?'} = {}) {
  const sc = melody(it.notes);
  const candidates = it.correctFirst ? [it.notes, it.wrong] : [it.wrong, it.notes];
  const answer = it.correctFirst ? 0 : 1;
  return {
    id, kind: 'choice', graded, title,
    lead: graded ? `${it.notes.length} звуки. Перший і останній однакові — слухай середину.` : GUIDE_LEAD[mode],
    listen: {label: 'Послухати мелодію', build: () => sc},
    options: [{id: 0, label: 'Контур А'}, {id: 1, label: 'Контур Б'}], answer,
    explain: (api, r) => {
      const base = `Мелодія звучить так: ${describe(it.notes)}.`;
      if (String(r.answer) === String(answer)) return base;
      return `${base} В іншому контурі звук ${it.changed + 1} ${it.wrong[it.changed] > it.notes[it.changed] ? 'вищий' : 'нижчий'}.`;
    },
    art: (api, frame, {answered, record}) => minisView(candidates, {
      lines: mode !== 'reveal', captions: mode === 'captions', answered, chosen: record?.answer, answer, frame, listenScore: sc
    })
  };
}

const guided = p => p.guided.map((it, i) => contourItem('M-G' + (i + 1), it, {mode: GUIDE_MODE[i]}));
const independent = p => p.items.map((it, i) => contourItem('M-I' + String(i + 1).padStart(2, '0'), it, {graded: true, mode: 'reveal'}));

/* ---------------- mission: continue the line up and back ---------------- */

const MISSION = [
  {phrase: [60, 62, 64], options: [65, 67, 69]},
  {phrase: [64, 62, 60], options: [62, 64, 65]}
];

const STEP_NAME = {1: 'на крок', 2: 'на крок', 3: 'на терцію', 4: 'на терцію', 5: 'на кварту', 7: 'на квінту'};

function mission() {
  return MISSION.map((m, n) => {
    const last = m.phrase.at(-1);
    const build = x => melody([...m.phrase, x, [last, 2]]);
    return {
      id: 'M-M' + (n + 1), kind: 'explore', need: 2,
      title: n ? 'Ще одна фраза: заверши її хвилею.' : 'Продовж мелодію вгору й назад.',
      lead: `Фраза закінчується на ${nameOf(last)}. Додай один звук вище — і мелодія повернеться.`,
      prompt: 'Обери висоту нового звуку. Спробуй щонайменше два варіанти.',
      moreText: 'Спробуй іншу висоту й порівняй хвилі.',
      options: m.options.map(x => ({
        id: x, label: `${nameOf(x)} — ${STEP_NAME[x - last] ?? 'вище'} вище`,
        build: () => build(x),
        after: `Твій варіант: ${nameOf(last)} → ${nameOf(x)} → ${nameOf(last)}. Чим вищий новий звук, тим більша хвиля контуру.`
      })),
      picture: (api, frame, {choice}) => {
        const sc = choice === null ? melody([...m.phrase, [last, 2]]) : build(choice);
        const marks = choice === null ? {} : {[m.phrase.length]: 'focus'};
        return staffView(sc, frame, {marks, progressive: Boolean(frame && frame.time >= 0), caption: choice === null ? 'Твій звук стане між двома останніми' : ''});
      }
    };
  });
}

/* ---------------- plan ---------------- */

/** A melody of n sounds: white keys C4–C5, every move a step to a fifth, never repeating a sound. */
function makeMelody(rand, n) {
  for (let guard = 0; guard < 200; guard++) {
    const out = [WHITE[Math.floor(rand() * 5)]];
    while (out.length < n) {
      const prev = WHITE.indexOf(out.at(-1));
      const options = WHITE.filter((m, i) => i !== prev && Math.abs(i - prev) <= 4 && Math.abs(m - out.at(-1)) !== 6); // no tritone F–B
      out.push(options[Math.floor(rand() * options.length)]);
    }
    if (new Set(moves(out)).size > 1) return out; // not a plain scale run
  }
  return [60, 64, 62, 65].slice(0, n);
}

/** One move flipped: a middle note moved across its left neighbour; first and last kept. */
function variant(rand, mix, notes) {
  const middles = notes.slice(1, -1).map((_, i) => i + 1);
  for (const j of mix(middles)) {
    const left = WHITE.indexOf(notes[j - 1]), right = WHITE.indexOf(notes[j + 1]);
    const dir = sign(notes[j] - notes[j - 1]);
    const choices = WHITE.map((m, i) => i).filter(i => sign(i - left) === -dir && Math.abs(i - left) <= 4 && Math.abs(i - right) <= 4 && i !== right && Math.abs(WHITE[i] - notes[j - 1]) !== 6 && Math.abs(WHITE[i] - notes[j + 1]) !== 6);
    if (choices.length) {
      const wrong = [...notes];
      wrong[j] = WHITE[choices[Math.floor(rand() * choices.length)]];
      return {wrong, changed: j};
    }
  }
  return null;
}

function contourTask(rand, mix, n, correctFirst) {
  for (let guard = 0; guard < 100; guard++) {
    const notes = makeMelody(rand, n);
    const v = variant(rand, mix, notes);
    if (v) return {notes, ...v, correctFirst};
  }
  return {notes: [62, 65, 64], wrong: [62, 60, 64], changed: 1, correctFirst};
}

export function plan(seed) {
  const {r: rand, shuffle: mix} = picker(seed, 0x14a);
  const first = balanced(seed, 6, 0x14b);
  const items = first.map((correctFirst, i) => contourTask(rand, mix, i < 3 ? 3 : 4, correctFirst));
  const guided = [
    {notes: [62, 65, 64], wrong: [62, 60, 64], changed: 1, correctFirst: true},
    {notes: [64, 67, 65, 69], wrong: [64, 62, 65, 69], changed: 1, correctFirst: false},
    {notes: [67, 65, 69, 64], wrong: [67, 65, 62, 64], changed: 2, correctFirst: true}
  ];
  return {items, guided};
}

export default defineLesson({
  id: ID, course: C, skill: 'contour', practiceLabel: 'контур мелодії',
  creativeLabel: 'Контур продовжено',
  piece: {title: 'Щедрик', by: 'М. Леонтович'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, як одна нота змінює шлях мелодії.',
    guided: 'Обирати контур, коли підказки поступово зникають.',
    independent: 'Шість мелодій. Зараховується перша відповідь.',
    mission: 'Додати до фрази хвилю вгору й назад.',
    outro: 'Почути контур у справжній музиці.'
  },
  help: {
    default: 'Слухай кожен наступний звук відносно попереднього: вище чи нижче?',
    independent: 'Слухай кожен наступний звук відносно попереднього. Перший і останній звуки в обох контурах однакові.',
    mission: 'Новий звук має бути вищим за останній: тоді мелодія піде вгору й повернеться.'
  },
  adviceWeak: 'Порада: після кожного звуку скажи про себе «вище» чи «нижче» — так складається весь контур.'
});
