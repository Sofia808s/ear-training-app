/**
 * 2.7 «Тритон» (tritone) — V5 contract LESSONS/2_7.
 * Goal: hear the tritone between the fourth and the fifth. It sounds
 * unstable and wants to resolve. The laboratory resolves it into a third or a
 * sixth so the release of tension is heard.
 * Composition: three arcs of different width over one lower note.
 *
 * Typical error: guessing by emotion; the help points to the width instead:
 * wider than a fourth, narrower than a fifth.
 */
import {defineLesson} from '../define.js';
import {line, picker, balanced, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {ivScore, ivView, IV, pairName, spellPair, keyWindow} from '../intervals.js';

const ID = 'tritone';
const C = 2;
const SCENE = 'atlas';
const OPTIONS = [{id: 5, label: 'Кварта'}, {id: 6, label: 'Тритон'}, {id: 7, label: 'Квінта'}];
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5tt', ...o});

/** Two-note chords one after another, each held 1.3 s (a tension and its resolution). */
function dyads(list, {length = 1.3, gap = 0.25} = {}) {
  const events = list.map(([a, b], i) => {
    const names = spellPair(a, b);
    return {at: i * (length + gap), duration: length, notes: [a, b], names, velocity: VELOCITY.melody, q: i * 2, qd: 2, index: i};
  });
  return makeScore(events, list.length * (length + gap));
}

function dyadView(list, {frame = null, labels = null, id = 'v5ttd', scene = SCENE, hide = false, caption = ''} = {}) {
  const sc = dyads(list);
  return picture({
    id, course: C, scene, frame, events: sc.events,
    staff: {events: sc.events, meter: [list.length * 2, 4], bars: 1, showMeter: false, hide,
      brackets: labels ? labels.map((label, i) => ({a: i, b: i, label})).filter(b => b.label) : []},
    keys: hide ? null : {...keyWindow(list.flat()), marked: list.at(-1), labelled: null},
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До і Фа — кварта. До і Соль — квінта. Обидві звучать спокійно.', ivScore(60, 65), f => view(60, 65, {frame: f, names: true, label: 'ч.4'}), {length: 6}),
    part('А посередині — До і Фа♯. Це *тритон*.', ivScore(60, 66), f => view(60, 66, {frame: f, names: true, label: 'тритон'}), {length: 6}),
    part('Він ширший за кварту, але вужчий за квінту.', ivScore(60, 67), f => view(60, 67, {frame: f, names: true, label: 'ч.5'}), {length: 6}),
    part('Разом тритон звучить нестійко — йому хочеться рухатися далі.', dyads([[65, 71]]), f => dyadView([[65, 71]], {frame: f, labels: ['тритон']}), {length: 6}),
    part('Крок кожного звука — і напруга знімається.', dyads([[65, 71], [64, 72]]), f => dyadView([[65, 71], [64, 72]], {frame: f, labels: ['тритон', 'спокій']}), {length: 7})
  ]);
}

/**
 * «Північ на вежі» — an authored waltz phrase: twice a tritone sounds and
 * resolves (Фа–Сі → Мі–До, Сі–Фа → До–Мі).
 */
const MIDNIGHT = [72, 71, 69, [[65, 71], 3], [[64, 72], 3], 74, 72, 71, [[71, 77], 3], [[72, 76], 3]];

function outro() {
  const score = line(MIDNIGHT, {bpm: 92});
  const ev = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'atlas', title: 'Північ на вежі', subtitle: AUTHORED,
    score, staff: {events: ev, meter: [3, 4]},
    listen: 'Послухай нічний вальс годинникової вежі.',
    feature: {
      text: 'Двічі звучить тритон — і щоразу розв’язується в спокійний інтервал.',
      staff: {brackets: [{a: 3, b: 3, label: 'тритон'}, {a: 4, b: 4, label: 'в.6'}, {a: 8, b: 8, label: 'тритон'}, {a: 9, b: 9, label: 'в.3'}]},
      caption: 'Фа–Сі → Мі–До; Сі–Фа → До–Мі.'
    },
    again: 'Почуй ще раз: напруга — і відповідь.'
  });
}

/* ---------------- laboratory ---------------- */

const MOVE = {
  fa: {label: 'Верхня: Фа', b: 65, after: 'До–Фа: кварта. Стійко й прозоро.'},
  fis: {label: 'Вище на півтон: Фа♯', b: 66, after: 'До–Фа♯: тритон. Звук ніби завис і чекає.'},
  sol: {label: 'Ще на півтон: Соль', b: 67, after: 'До–Соль: квінта. Напруга зникла.'}
};

const RESOLVE = {
  hold: {label: 'Фа і Сі разом', list: [[65, 71]], labels: ['тритон'], after: 'Фа і Сі разом: нестійко. Хочеться, щоб звуки рушили.'},
  out: {label: 'Фа–Сі → Мі–До', list: [[65, 71], [64, 72]], labels: ['тритон', 'в.6'], after: 'Звуки розійшлися на крок: Фа → Мі, Сі → До. Вийшла секста — спокій.'},
  in: {label: 'Сі–Фа → До–Мі', list: [[71, 77], [72, 76]], labels: ['тритон', 'в.3'], after: 'Звуки зійшлися на крок: Сі → До, Фа → Мі. Вийшла терція — спокій.'}
};

const LAB = [
  {
    id: 'TT-L1', kind: 'explore', need: 3,
    title: 'Пересунь верхній звук.',
    lead: 'Нижній звук — До. Пересувай верхній на півтон і слухай.',
    prompt: 'Почни з кварти До–Фа.',
    options: Object.entries(MOVE).map(([id, o]) => ({id, label: o.label, build: () => ivScore(60, o.b), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = MOVE[choice ?? 'fa'];
      return view(60, o.b, {frame, names: true, label: choice ? IV[o.b - 60].short : null});
    }
  },
  {
    id: 'TT-L2', kind: 'explore', need: 3,
    title: 'Розв’яжи тритон.',
    lead: 'Послухай тритон разом, а потім його розв’язання.',
    prompt: 'Почни з тритону без розв’язання.',
    options: Object.entries(RESOLVE).map(([id, o]) => ({id, label: o.label, build: () => dyads(o.list), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = RESOLVE[choice ?? 'hold'];
      return dyadView(o.list, {frame, labels: choice ? o.labels : null});
    }
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Дужка підписана.', label: true},
  {lead: 'Дужка без підпису.', label: false},
  {lead: 'Лише слухом. Ноти з’являться після відповіді.', hide: true}
];

function pairItem(id, it, {graded, mode}) {
  const {a, b, harmonic} = it, d = Math.abs(a - b);
  return {
    id, kind: 'choice', graded, title: 'Кварта, тритон чи квінта?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b, {harmonic})},
    options: OPTIONS, answer: d,
    explain: () => `${pairName(a, b)}${harmonic ? ' разом' : ''}: ${IV[d].name}.${d === 6 ? ' Ширше за кварту, вужче за квінту.' : ''}`,
    art: (api, frame, {answered}) => (answered ? view(a, b, {harmonic, names: true, label: IV[d].short, keys: true})
      : mode.hide || graded ? picture({id: 'v5ttn', course: C, scene: SCENE, frame, neutral: harmonic ? 'Два звуки разом' : 'Два звуки'})
        : view(a, b, {frame, harmonic, keys: false, label: mode.label ? IV[d].short : ' '}))
  };
}

const guided = p => p.guided.map((it, i) => pairItem('TT-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('TT-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the unstable moment ---------------- */

/** Four two-note chords, one of them a tritone; `fix` is its resolution. */
const FRAGMENTS = [
  {list: [[60, 64], [62, 65], [65, 71], [64, 67]], at: 2, fix: [[65, 71], [64, 72]]},
  {list: [[64, 72], [65, 71], [64, 72], [62, 69]], at: 1, fix: [[65, 71], [64, 72]]},
  {list: [[67, 71], [71, 77], [69, 72], [67, 72]], at: 1, fix: [[71, 77], [72, 76]]},
  {list: [[60, 67], [62, 69], [64, 69], [60, 66]], at: 3, fix: [[60, 66], [59, 67]]}
];

function mission(p) {
  return p.fragments.map((k, n) => {
    const fr = FRAGMENTS[k];
    return {
      id: 'TT-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще один фрагмент: де напруга?' : 'Знайди нестійкий інтервал.',
      lead: 'Чотири співзвуччя. Одне з них — тритон.',
      listen: {label: 'Послухати фрагмент', build: () => dyads(fr.list)},
      options: fr.list.map((_, i) => ({id: i, label: String(i + 1)})), answer: fr.at,
      explain: () => `Співзвуччя ${fr.at + 1}: ${pairName(...fr.list[fr.at])} — тритон. Послухай, як він може розв’язатися.`,
      after: [{label: 'Почути розв’язання', build: () => dyads(fr.fix)}],
      art: (api, frame, {answered}) => dyadView(fr.list, {frame, id: 'v5ttm', scene: 'stand', hide: !answered,
        labels: answered ? fr.list.map((_, i) => (i === fr.at ? 'тритон' : '')) : null,
        caption: answered ? '' : 'Ноти з’являться після відповіді'})
    };
  });
}

/* ---------------- plan ---------------- */

function pairOf(r, d, harmonic) {
  for (;;) {
    const a = 55 + Math.floor(r() * 18);
    const b = harmonic || r() < 0.6 ? a + d : a - d;
    if (b >= 52 && b <= 81) return {a, b, harmonic};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x27a);
  const harm = balanced(seed, 6, 0x27b);
  const sizes = shuffle([5, 5, 6, 6, 7, 7]);
  return {
    items: sizes.map((d, i) => pairOf(r, d, harm[i])),
    guided: [{a: 62, b: 68, harmonic: false}, {a: 67, b: 72, harmonic: true}, {a: 65, b: 71, harmonic: true}],
    fragments: shuffle([0, 1, 2, 3]).slice(0, 2)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'тритон', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Північ на вежі', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Знайти тритон між квартою й квінтою та розв’язати його.',
    guided: 'Розрізняти кварту, тритон і квінту, коли дужка зникає.',
    independent: 'Шість інтервалів від нових звуків. Зараховується перша відповідь.',
    mission: 'Знайти нестійке співзвуччя у фрагменті.',
    outro: 'Почути, як тритон розв’язується у вальсі.'
  },
  help: {
    default: 'Він ширший за кварту, але вужчий за квінту. Порівнюй ширину, а не настрій.',
    mission: 'Шукай співзвуччя, після якого хочеться почути ще один крок.'
  },
  adviceWeak: 'Порада: заспівай До–Фа, потім До–Соль. Тритон лежить точно посередині між ними.'
});
