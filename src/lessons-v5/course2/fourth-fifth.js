/**
 * 2.5 «Кварта і квінта» (fourth-fifth) — V5 contract LESSONS/2_5 (ред. 2).
 * Goal: tell a perfect fourth from a perfect fifth. Both are perfect
 * consonances and sound «transparent». A fifth splits into two thirds
 * (До–Мі–Соль), a fourth does not; the fifth sounds wider and more open,
 * the fourth tighter and more «calling».
 * Composition: two stretched strings and brackets on the staff.
 *
 * Typical error: direction. До↑Фа is a fourth, До↓Фа a fifth — inversions
 * complete each other to an octave. The lab shows it; practice mixes directions.
 */
import {defineLesson} from '../define.js';
import {line, picker, balanced, makeScore} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {ivScore, ivView, IV, pairName, spellPair, keyWindow} from '../intervals.js';

const ID = 'fourth-fifth';
const C = 2;
const SCENE = 'shelf';
const OPTIONS = [{id: 5, label: 'Кварта'}, {id: 7, label: 'Квінта'}];
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5ff', ...o});

/** The fifth filled with its third: До–Мі–Соль, brackets for both thirds and the whole fifth. */
function filledFifth(root, frame = null, {harmonic = false} = {}) {
  const notes = [root, root + 4, root + 7];
  const names = [spellPair(root, root + 4)[0], spellPair(root, root + 4)[1], spellPair(root, root + 7)[1]];
  const sc = harmonic
    ? makeScore([{at: 0, duration: 1.4, notes, names, velocity: 0.72, q: 0, qd: 2, index: 0}], 1.6)
    : makeScore(line(notes, {bpm: 70}).events.map((e, i) => ({...e, names: [names[i]]})), 2.8);
  return picture({
    id: 'v5fff', course: C, scene: SCENE, frame, events: sc.events,
    staff: {events: sc.events, meter: [4, 4], bars: 1, showMeter: false, names: true,
      brackets: harmonic ? [] : [{a: 0, b: 1, label: 'терція', below: true}, {a: 1, b: 2, label: 'терція', below: true}, {a: 0, b: 2, label: 'квінта'}]},
    keys: {...keyWindow(notes), marked: notes, labelled: null}
  });
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До і Фа: прозорий, тісніший інтервал. Це *кварта*.', ivScore(60, 65), f => view(60, 65, {frame: f, names: true}), {length: 6}),
    part('До і Соль: ширший і «порожній». Це *квінта*.', ivScore(60, 67), f => view(60, 67, {frame: f, names: true}), {length: 6}),
    part('Квінта ділиться на дві терції: До–Мі–Соль.', line([60, 64, 67], {bpm: 70}), f => filledFifth(60, f), {length: 7}),
    part('Кварта на дві терції не ділиться: між До і Фа поміщається лише одна.', ivScore(60, 65), f => view(60, 65, {frame: f, names: true, label: 'ч.4'}), {length: 7}),
    part('Разом обидва звучать чисто, без напруги.', ivScore(60, 67, {harmonic: true}), f => view(60, 67, {frame: f, harmonic: true, label: 'ч.5'}), {length: 5})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('twinkle', {bpm: 84});
  const ev = score.events;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'тема K. 265, В. А. Моцарт',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему, на яку Моцарт написав варіації.',
    feature: {
      text: 'Тема відкривається квінтою: До → Соль.',
      staff: {brackets: [{a: 1, b: 2, label: 'ч.5'}]},
      keys: {low: 60, high: 71, marked: [60, 67], labelled: null},
      caption: 'Між До і Соль поміщається Мі: квінта ділиться на дві терції.'
    },
    again: 'Почуй тему ще раз: широкий прозорий стрибок на початку.'
  });
}

/* ---------------- laboratory ---------------- */

const BUILD = {
  fourth: {label: 'Кварта: До–Фа', a: 60, b: 65, after: 'До–Фа: кварта. Між ними — Ре і Мі, але дві терції не поміщаються.'},
  fifth: {label: 'Квінта: До–Соль', a: 60, b: 67, after: 'До–Соль: квінта. Дужка ширша, звук відкритіший.'},
  fill: {label: 'Заповни: До–Мі–Соль', a: 60, b: 67, fill: true, after: 'До–Мі і Мі–Соль: дві терції складають квінту.'}
};

const FROM_F = {
  m4: {label: 'Фа–Сі♭ по черзі', a: 65, b: 70},
  m5: {label: 'Фа–До по черзі', a: 65, b: 72},
  h4: {label: 'Фа і Сі♭ разом', a: 65, b: 70, harmonic: true},
  h5: {label: 'Фа і До разом', a: 65, b: 72, harmonic: true}
};

const TURN = {
  up: {label: 'До ↑ Фа', a: 60, b: 65, after: 'Від До вгору до Фа — кварта.'},
  down: {label: 'До ↓ Фа', a: 60, b: 53, after: 'Від До вниз до Фа — вже квінта. Кварта і квінта разом складають октаву.'}
};

const LAB = [
  {
    id: 'FF-L1', kind: 'explore', need: 3,
    title: 'Збудуй кварту й квінту від До.',
    lead: 'Обери дію. Дужка покаже різницю.',
    prompt: 'Почни з кварти.',
    options: Object.entries(BUILD).map(([id, o]) => ({id, label: o.label, after: o.after,
      build: () => (o.fill ? line([60, 64, 67], {bpm: 70}) : ivScore(o.a, o.b))})),
    picture: (api, frame, {choice}) => {
      const o = BUILD[choice ?? 'fourth'];
      if (o.fill) return filledFifth(60, frame);
      return view(o.a, o.b, {frame, names: true, label: choice ? IV[o.b - o.a].short : null});
    }
  },
  {
    id: 'FF-L2', kind: 'explore', need: 4,
    title: 'Тепер від Фа: по черзі й разом.',
    lead: 'Порівняй кварту й квінту від іншої ноти. Разом вони звучать як одне ціле.',
    prompt: 'Почни з Фа–Сі♭.',
    options: Object.entries(FROM_F).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b, {harmonic: o.harmonic}),
      after: `${pairName(o.a, o.b)}${o.harmonic ? ' разом' : ''}: ${IV[o.b - o.a].name.replace('чиста ', '')}. ${o.b - o.a === 7 ? 'Ширше, відкритіше.' : 'Тісніше, «закличніше».'}`})),
    picture: (api, frame, {choice}) => {
      const o = FROM_F[choice ?? 'm4'];
      return view(o.a, o.b, {frame, harmonic: o.harmonic, names: true, label: choice ? IV[o.b - o.a].short : null});
    }
  },
  {
    id: 'FF-L3', kind: 'explore', need: 2,
    title: 'Напрям змінює інтервал.',
    lead: 'Та сама пара назв — До і Фа. Порівняй рух угору й униз.',
    prompt: 'Почни з руху вгору.',
    options: Object.entries(TURN).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = TURN[choice ?? 'up'];
      return view(o.a, o.b, {frame, names: true, label: choice ? IV[Math.abs(o.b - o.a)].short : null});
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
    id, kind: 'choice', graded, title: harmonic ? 'Разом: кварта чи квінта?' : 'Кварта чи квінта?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b, {harmonic})},
    options: OPTIONS, answer: d,
    explain: () => `${pairName(a, b)}${harmonic ? ' разом' : b > a ? ' вгору' : ' вниз'}: ${IV[d].name}. ${d === 7 ? 'Посередині поміщається терція й ще одна.' : 'Дві терції не поміщаються.'}`,
    art: (api, frame, {answered}) => (answered ? view(a, b, {harmonic, names: true, label: IV[d].short, keys: true})
      : mode.hide || graded ? picture({id: 'v5ffn', course: C, scene: SCENE, frame, neutral: harmonic ? 'Два звуки разом' : 'Два звуки'})
        : view(a, b, {frame, harmonic, keys: false, label: mode.label ? IV[d].short : ' '}))
  };
}

const guided = p => p.guided.map((it, i) => pairItem('FF-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('FF-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the first leap in known themes ---------------- */

const THEMES = {
  mozart: {title: 'Тема K. 265', by: 'В. А. Моцарт', build: () => fromRepertoire('twinkle', {bpm: 84, until: 4}).score, leap: [1, 2], clef: 'treble',
    text: 'До → Соль: квінта. Між ними поміщаються дві терції.'},
  frere: {title: 'Frère Jacques, кінець', by: 'французька народна пісня', build: () => line([60, 55, [60, 2]], {bpm: 100}), leap: [0, 1], clef: 'treble',
    text: 'До → Соль униз: кварта. І назад угору — та сама кварта.'},
  canon: {title: 'Канон, бас', by: 'Й. Пахельбель', build: () => line([50, 45, 47, 42], {bpm: 60}), leap: [0, 1], clef: 'bass',
    text: 'Ре → Ля униз: кварта. Бас канону починається кроком на кварту вниз.'}
};

function mission(p) {
  return p.themes.map((key, n) => {
    const t = THEMES[key];
    const sc = t.build();
    const ev = sc.events;
    const d = Math.abs(ev[t.leap[1]].notes[0] - ev[t.leap[0]].notes[0]);
    return {
      id: 'FF-M' + (n + 1), kind: 'choice', graded: true,
      title: `${t.title}: який перший стрибок?`,
      lead: 'Знайома музика. Почуй перший стрибок — кварта чи квінта?',
      listen: {label: 'Послухати', build: () => sc},
      options: OPTIONS, answer: d,
      explain: () => t.text,
      art: (api, frame, {answered}) => picture({
        id: 'v5ffm', course: C, scene: 'stand', frame, events: ev, title: t.title, subtitle: t.by,
        staff: {events: ev, meter: [Math.max(4, ev.length + 1), 4], bars: 1, showMeter: false, clef: t.clef, hide: !answered, names: answered,
          brackets: answered ? [{a: t.leap[0], b: t.leap[1], label: IV[d].short}] : []}
      })
    };
  });
}

/* ---------------- plan ---------------- */

function pairOf(r, fifth, harmonic) {
  const d = fifth ? 7 : 5;
  for (;;) {
    const a = 52 + Math.floor(r() * 24);
    const b = harmonic || r() < 0.6 ? a + d : a - d;
    if (b >= 48 && b <= 81) return {a, b, harmonic};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x25a);
  const fifths = balanced(seed, 6, 0x25b);
  const harm = balanced(seed, 6, 0x25c);
  return {
    items: fifths.map((f, i) => pairOf(r, f, harm[i])),
    guided: [{a: 62, b: 69, harmonic: false}, {a: 67, b: 72, harmonic: true}, {a: 64, b: 59, harmonic: false}],
    themes: shuffle(Object.keys(THEMES))
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'кварти й квінти', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ah, vous dirai-je, maman', by: 'В. А. Моцарт, тема K. 265'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Збудувати кварту й квінту та почути, як напрям змінює інтервал.',
    guided: 'Розрізняти кварту й квінту по черзі й разом.',
    independent: 'Шість інтервалів у різних регістрах. Зараховується перша відповідь.',
    mission: 'Впізнати перший стрибок у знайомій музиці.',
    outro: 'Почути квінту на початку теми Моцарта.'
  },
  help: {
    default: 'Уяви звук посередині. Чи ділиться інтервал на дві терції, як До–Мі–Соль? Тоді це квінта.',
    mission: 'Заспівай перші два звуки й заповни відстань: одна терція й ще трохи — кварта, дві терції — квінта.'
  },
  adviceWeak: 'Порада: заспівай До–Мі–Соль, а потім До–Фа. Квінта спирається на дві терції, кварта — ні.'
});

