/**
 * 4.2 «Мажорний і мінорний тризвуки» (major-minor-chords) — V5 contract LESSONS/4_2.
 * Goal: tell the quality of a triad by its lower third. Only the middle note
 * changes; the outer fifth stays (link to the thirds pilot 2.4).
 * Composition: two thirds inside one chord — the stack with м.3 / в.3 written
 * in the gaps, the fifth as a frame.
 * Typical error: answering by mood; the lab's last example is a soft, slow
 * major chord in a low register.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, compare, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {chord, blocks, brokenThenBlock, chordView} from '../chords.js';

const ID = 'major-minor-chords';
const C = 4;
const SCENE = 'window';
const OPTIONS = [{id: 'major', label: 'Мажорний'}, {id: 'minor', label: 'Мінорний'}];
const view = (sc, list, o = {}) => chordView(sc, list, {scene: SCENE, id: 'v5mm', ...o});
const third = c => (c.quality === 'major' ? 'велика' : 'мала');

const CMAJ = chord('C4', 'major'), CMIN = chord('C4', 'minor');

/* ---------------- stories ---------------- */

function intro() {
  const pair = blocks([CMAJ, CMIN], {length: 2, gap: 0.9});
  return story(ID, 'intro', [
    part('До–Мі–Соль: внизу велика терція. Мажорний тризвук.', brokenThenBlock(CMAJ), f => view(brokenThenBlock(CMAJ), [CMAJ], {frame: f, frameLabel: true}), {length: 8}),
    part('До–Мі♭–Соль: внизу мала терція. Мінорний тризвук.', brokenThenBlock(CMIN), f => view(brokenThenBlock(CMIN), [CMIN], {frame: f, frameLabel: true}), {length: 8}),
    part('Змінився лише середній звук. Квінта До–Соль та сама.', pair, f => view(pair, [CMAJ, CMIN], {frame: f, frameLabel: true, focus: [[1], [1]], labels: ['мажорний', 'мінорний']}), {length: 8})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('chopinPrelude20', {staves: ['upper', 'inner', 'lower']});
  const ev = score.events;
  const upper = ev.filter(e => e.staff !== 'lower');
  const base = {id: 'v5omm', course: C, scene: 'stand', title: meta.title, subtitle: 'Ф. Шопен, op. 28 №20'};
  const staff = extra => ({events: upper, meter: [4, 4], fifths: -3, clef: 'bass', ...extra});
  const cMinor = chord('C4', 'minor'), abMajor = chord('Ab3', 'major');
  return story(ID, 'outro', [
    part('Шопен, Прелюдія до мінор: два такти акордів.', score, f => picture({...base, frame: f, events: ev, staff: staff({progressive: true})}), {length: 12, tail: 1.6}),
    part('Перший такт починається мінорним до–мі♭–соль, другий — мажорним ля♭–до–мі♭.', null,
      () => picture({...base, events: [], stack: {chords: [{...cMinor, names: cMinor.uk, label: 'до мінор (такт 1)'}, {...abMajor, names: abMajor.uk, label: 'ля♭ мажор (такт 2)'}]}, caption: 'Мінорний: м.3 унизу · мажорний: в.3 унизу'}), {length: 8}),
    part('Почуй ще раз: темний до мінор і світліший ля♭ мажор поруч.', score, f => picture({...base, frame: f, events: ev, staff: staff({marks: {0: 'focus', 5: 'focus'}})}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const MOVE = {
  maj: {label: 'До–Мі–Соль', c: CMAJ, after: 'Мі над До: велика терція. Мажорний тризвук.'},
  min: {label: 'Опусти Мі: До–Мі♭–Соль', c: CMIN, after: 'Мі♭ на півтон нижче: мала терція внизу. Мінорний тризвук. Квінта та сама.'},
  gmaj: {label: 'Соль–Сі–Ре', c: chord('G3', 'major'), after: 'Від Соль те саме: Сі — велика терція. Мажорний.'},
  gmin: {label: 'Опусти Сі: Соль–Сі♭–Ре', c: chord('G3', 'minor'), after: 'Сі♭ — мала терція. Мінорний.'}
};

const SOFT = chord('F3', 'major');

const LAB = [
  {
    id: 'MM-L1', kind: 'explore', need: 4,
    title: 'Зміни лише середній звук.',
    lead: 'Кожна кнопка — спершу розкладом, потім разом.',
    prompt: 'Почни з До–Мі–Соль.',
    options: Object.entries(MOVE).map(([id, o]) => ({id, label: o.label, build: () => brokenThenBlock(o.c), after: o.after})),
    picture: (api, frame, {choice}) => {
      const c = MOVE[choice ?? 'maj'].c;
      return view(brokenThenBlock(c), [c], {frame, frameLabel: true, focus: [[1]]});
    }
  },
  {
    id: 'MM-L2', kind: 'choice', neutral: true,
    title: 'Тихо й низько. Мажорний чи мінорний?',
    lead: 'Не відповідай за настроєм. Послухай нижню терцію.',
    listen: {label: 'Послухати', build: () => blocks([SOFT], {length: 3, velocity: 0.42})},
    options: OPTIONS, answer: 'major',
    explain: () => 'Фа–Ля — велика терція внизу: мажорний тризвук, хоч і тихий та низький.',
    after: [{label: 'Почути розкладом', build: () => blocks([SOFT], {arpeggio: true, velocity: 0.5})}],
    art: (api, frame, {answered}) => (answered ? view(blocks([SOFT], {length: 3}), [SOFT], {frameLabel: true}) : picture({id: 'v5mmn', course: C, scene: SCENE, frame, neutral: 'Акорд'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Терції підписано.', show: 'gaps'},
  {lead: 'Видно лише назви нот.', show: 'names'},
  {lead: 'Лише слух. Будову покажемо після відповіді.', show: null}
];

function qualityItem(id, it, {graded, mode: m}) {
  const c = chord(it.root, it.quality);
  const sc = it.broken ? brokenThenBlock(c) : blocks([c], {length: 2.4, velocity: it.velocity});
  return {
    id, kind: 'choice', graded, title: 'Мажорний чи мінорний тризвук?',
    lead: graded ? 'Нова висота. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.quality,
    explain: () => `${c.uk.join('–')}: унизу ${third(c)} терція (${c.gaps[0]}) — ${it.quality === 'major' ? 'мажорний' : 'мінорний'} тризвук.`,
    after: graded ? null : [{label: 'Почути розкладом', build: () => blocks([c], {arpeggio: true})}],
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, [c], {frameLabel: true, focus: [[0, 1]]});
      if (!graded && m.show === 'gaps') return view(sc, [c], {frame, frameLabel: true});
      if (!graded && m.show === 'names') return view(sc, [c], {frame, gaps: false, staffHidden: true});
      return picture({id: 'v5mmn', course: C, scene: SCENE, frame, neutral: 'Акорд'});
    }
  };
}

const guided = p => p.guided.map((it, i) => qualityItem('MM-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => qualityItem('MM-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: chords inside a progression ---------------- */

/** Progressions (root position) in major keys: I–vi–IV–V and I–iii–IV–V… */
const PROGRESSIONS = [
  {title: 'Послідовність у До мажорі', chords: [['C4', 'major'], ['A3', 'minor'], ['F3', 'major'], ['G3', 'major']], ask: [1, 2]},
  {title: 'Послідовність у Соль мажорі', chords: [['G3', 'major'], ['E4', 'minor'], ['C4', 'major'], ['D4', 'major']], ask: [1, 3]},
  {title: 'Послідовність у Фа мажорі', chords: [['F3', 'major'], ['D4', 'minor'], ['G3', 'minor'], ['C4', 'major']], ask: [2, 1]},
  {title: 'Послідовність у ля мінорі', chords: [['A3', 'minor'], ['F3', 'major'], ['D4', 'minor'], ['E4', 'major']], ask: [3, 1]}
];

function mission(p) {
  const pr = PROGRESSIONS[p.progression];
  const list = pr.chords.map(([r, q]) => chord(r, q));
  const parts = list.map((c, i) => ({label: `Акорд ${i + 1}`, score: blocks([c], {length: 1.8})}));
  const whole = blocks(list, {length: 1.4, gap: 0.25});
  return pr.ask.map((k, n) => {
    const c = list[k];
    return {
      id: 'MM-M' + (n + 1), kind: 'choice', graded: true,
      title: `Акорд ${k + 1}: мажорний чи мінорний?`,
      lead: n ? 'Та сама послідовність. Тепер інший акорд.' : 'Послухай послідовність цілком і кожен акорд окремо.',
      listen: {label: 'Послідовність', build: () => compare([{label: 'Уся послідовність', score: whole}, ...parts]), split: true},
      options: OPTIONS, answer: c.quality,
      explain: () => `Акорд ${k + 1} — ${c.uk.join('–')}: унизу ${third(c)} терція, ${c.quality === 'major' ? 'мажорний' : 'мінорний'}.`,
      art: (api, frame, {answered}) => chordView(whole, list, {id: 'v5mmm', scene: 'stand', title: pr.title, frame, hide: !answered, names: answered, gaps: answered,
        labels: list.map((x, i) => (i === k ? (answered ? (x.quality === 'major' ? 'мажорний' : 'мінорний') : '?') : String(i + 1))),
        focus: list.map((x, i) => (i === k ? [0, 1] : [])), dim: list.map((x, i) => (i === k ? [] : [0, 1, 2]))})
    };
  });
}

/* ---------------- plan ---------------- */

const ROOTS = ['C4', 'D4', 'E4', 'F3', 'G3', 'A3', 'Bb3', 'F4'];

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x42a);
  const majors = balanced(seed, 6, 0x42b);
  const roots = shuffle(ROOTS);
  const items = majors.map((maj, i) => ({root: roots[i], quality: maj ? 'major' : 'minor', velocity: 0.5 + r() * 0.35, broken: false}));
  return {
    items,
    guided: [{root: 'D4', quality: 'minor', velocity: 0.7, broken: true}, {root: 'F3', quality: 'major', velocity: 0.6, broken: true}, {root: 'E4', quality: 'minor', velocity: 0.7}],
    progression: Math.floor(r() * PROGRESSIONS.length)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'chords', practiceLabel: 'мажорні й мінорні тризвуки', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Прелюдія до мінор', by: 'Ф. Шопен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Опустити середній звук на півтон і почути зміну якості.',
    guided: 'Визначати якість, коли підписи терцій зникають.',
    independent: 'Шість тризвуків від нових звуків. Зараховується перша відповідь.',
    mission: 'Визначити якість акордів усередині послідовності.',
    outro: 'Почути мінорні й мажорні акорди в прелюдії Шопена.'
  },
  help: {
    default: 'Послухай нижню терцію акорду: від нижнього звуку до середнього. Велика — мажорний, мала — мінорний.',
    mission: 'Натисни кнопку потрібного акорду й заспівай його знизу: перші два звуки.'
  },
  adviceWeak: 'Порада: заспівай акорд розкладом знизу вгору. Перший крок — велика чи мала терція?'
});
