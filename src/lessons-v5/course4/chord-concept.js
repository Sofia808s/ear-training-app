/**
 * 4.1 «Поняття акорду» (chord-concept) — V5 contract LESSONS/4_1.
 * Goal: hear three sounds together and broken. A chord is several pitches at
 * once; an arpeggio is the same pitches one after another.
 * Composition: an unfolded chord — blocks stacked from the bass with the
 * staff above them.
 * Typical error: two and three sounds confused (a full fifth sounds «rich»).
 */
import {defineLesson} from '../define.js';
import {picker, chain, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {chord, blocks, brokenThenBlock, chordView} from '../chords.js';

const ID = 'chord-concept';
const C = 4;
const SCENE = 'stand';
const OPTIONS = [1, 2, 3].map(n => ({id: n, label: n === 1 ? 'Один звук' : n === 2 ? 'Два звуки' : 'Три звуки'}));

/** A sounding set of 1–3 notes as a «chord-like» object for the picture. */
const one = (name, midi) => ({notes: [midi], names: [name], uk: [name.startsWith('C') ? 'До' : name], gaps: [], frame: ''});
const view = (sc, list, o = {}) => chordView(sc, list, {scene: SCENE, id: 'v5cc', ...o});

/** Growing chord C → C E → C E G (S01). */
const C1 = {notes: [60], names: ['C4'], uk: ['До'], gaps: [], frame: ''};
const C2 = {notes: [60, 64], names: ['C4', 'E4'], uk: ['До', 'Мі'], gaps: ['в.3'], frame: ''};
const C3 = chord('C4', 'major');

/* ---------------- stories ---------------- */

function intro() {
  const grow = blocks([C1, C2, C3], {length: 1.6, gap: 0.8});
  return story(ID, 'intro', [
    part('Один звук: До.', blocks([C1], {length: 2}), f => view(blocks([C1], {length: 2}), [C1], {frame: f, gaps: false}), {length: 5}),
    part('Додаємо Мі — два звуки разом.', blocks([C2], {length: 2}), f => view(blocks([C2], {length: 2}), [C2], {frame: f, gaps: false}), {length: 5}),
    part('Ще Соль — три звуки разом. Це *акорд*.', blocks([C3], {length: 2.2}), f => view(blocks([C3], {length: 2.2}), [C3], {frame: f, gaps: false}), {length: 6}),
    part('Ті самі звуки по черзі — *арпеджіо*.', blocks([C3], {arpeggio: true}), f => view(blocks([C3], {arpeggio: true}), [C3], {frame: f, gaps: false}), {length: 6}),
    part('Акорд — разом, арпеджіо — по черзі. Висоти ті самі.', grow, f => view(grow, [C1, C2, C3], {frame: f, gaps: false}), {length: 8})
  ]);
}

/** Chopin, Prelude op. 28 No. 20, bars 1–2: a new four- or five-voice chord on every beat. */
function outro() {
  const {score, meta} = fromRepertoire('chopinPrelude20', {staves: ['upper', 'inner', 'lower']});
  const ev = score.events;
  const upper = ev.filter(e => e.staff !== 'lower');
  const beatChord = b => ({
    notes: [...new Set(ev.filter(e => e.q >= b && e.q < b + 1 && !(e.staff === 'upper' && e.q > b)).flatMap(e => e.notes))].sort((x, y) => x - y),
    names: [], uk: [], gaps: [], frame: ''
  });
  const bar1 = [0, 1, 2, 3].map(beatChord).map(c => ({...c, uk: c.notes.map(() => '')}));
  const base = {id: 'v5occ', course: C, scene: 'stand', title: meta.title, subtitle: 'Ф. Шопен, op. 28 №20'};
  const staff = extra => ({events: upper, meter: [4, 4], fifths: -3, clef: 'bass', ...extra});
  return story(ID, 'outro', [
    part('Шопен, Прелюдія до мінор. Послухай два такти.', score, f => picture({...base, frame: f, events: ev, staff: staff({progressive: true})}), {length: 12, tail: 1.6}),
    part('На кожну долю — новий акорд: у правій руці чотири звуки, у лівій — октава.', score,
      f => picture({...base, frame: f, events: ev, staff: staff({}), stack: {chords: bar1.map((c, k) => ({...c, label: ['1', '2', '3', '4'][k]}))}}), {length: 12, tail: 1.2}),
    part('Акорди звучать разом, не розкладом: це акордова фактура.', null, () => picture({...base, events: ev, staff: staff({}), caption: 'Такт 1: до мінор · фа мінор · соль мажор (D7) · до мінор'}), {length: 6}),
    part('Почуй ще раз: кожна доля — вертикаль із кількох звуків.', score, f => picture({...base, frame: f, events: ev, staff: staff({})}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const GROW = {
  1: {label: 'Один звук', c: C1, after: 'Один звук: До. Ще не акорд.'},
  2: {label: 'Додай Мі', c: C2, after: 'До і Мі: два звуки, спершу по черзі, потім разом.'},
  3: {label: 'Додай Соль', c: C3, after: 'До, Мі, Соль: три звуки разом — акорд. По черзі — арпеджіо.'}
};
const BUILD = {
  ceg: {label: 'До–Мі–Соль', c: chord('C4', 'major')},
  dfa: {label: 'Ре–Фа–Ля', c: chord('D4', 'minor')},
  gbd: {label: 'Соль–Сі–Ре', c: chord('G3', 'major')}
};

const LAB = [
  {
    id: 'CC-L1', kind: 'explore', need: 3,
    title: 'Додавай по одному звуку.',
    lead: 'Кожна кнопка грає звуки спершу по черзі, потім разом.',
    prompt: 'Почни з одного звуку.',
    options: Object.entries(GROW).map(([id, o]) => ({id, label: o.label, build: () => (o.c.notes.length > 1 ? brokenThenBlock(o.c) : blocks([o.c], {length: 1.8})), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = GROW[choice ?? 1];
      const sc = o.c.notes.length > 1 ? brokenThenBlock(o.c) : blocks([o.c], {length: 1.8});
      return view(sc, [o.c], {frame, gaps: false});
    }
  },
  {
    id: 'CC-L2', kind: 'explore', need: 3,
    title: 'Склади акорд на нотному стані.',
    lead: 'Три ноти через одну: лінія над лінією або проміжок над проміжком.',
    prompt: 'Почни з До–Мі–Соль.',
    options: Object.entries(BUILD).map(([id, o]) => ({id, label: o.label, build: () => brokenThenBlock(o.c),
      after: `${o.label}: три ноти одна над одною через терцію. Разом вони звучать як одна вертикаль.`})),
    picture: (api, frame, {choice}) => {
      const c = BUILD[choice ?? 'ceg'].c;
      return view(brokenThenBlock(c), [c], {frame, gaps: false, keys: true});
    }
  },
  {
    id: 'CC-L3', kind: 'choice', neutral: true,
    title: 'Скільки звуків разом?',
    lead: 'Звучить повно. Послухай, чи є звук посередині.',
    listen: {label: 'Послухати', build: () => blocks([{notes: [48, 55], names: ['C3', 'G3']}], {length: 2.4})},
    options: OPTIONS, answer: 2,
    explain: () => 'Два звуки: До і Соль, квінта. Звучить повно, але посередині немає Мі.',
    after: [{label: 'Додати Мі посередині', build: () => blocks([{notes: [48, 52, 55], names: ['C3', 'E3', 'G3']}], {length: 2.4})}],
    art: (api, frame, {answered}) => (answered
      ? view(blocks([{notes: [48, 55], names: ['C3', 'G3']}], {length: 2.4}), [{notes: [48, 55], names: ['C3', 'G3'], uk: ['До', 'Соль'], gaps: ['ч.5'], frame: ''}])
      : picture({id: 'v5ccn', course: C, scene: SCENE, frame, neutral: 'Звуки разом'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Ноти видно на нотному стані.', show: 'staff'},
  {lead: 'Видно лише блоки, без назв.', show: 'stack'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', show: null}
];

/** A set of `count` simultaneous notes from the plan. */
function soundSet(it) {
  if (it.count === 3) return chord(it.root, it.quality, {inversion: it.inversion});
  const c = chord(it.root, it.quality);
  if (it.count === 1) return {notes: [c.notes[0]], names: [c.names[0]], uk: [c.uk[0]], gaps: [], frame: ''};
  const pick = it.pair; // [0,1], [0,2] or [1,2]
  return {notes: pick.map(i => c.notes[i]), names: pick.map(i => c.names[i]), uk: pick.map(i => c.uk[i]), gaps: [''], frame: ''};
}

function countItem(id, it, {graded, mode: m}) {
  const set = soundSet(it);
  const sc = blocks([set], {length: 2.2, velocity: it.velocity});
  return {
    id, kind: 'choice', graded, title: 'Скільки звуків разом?',
    lead: graded ? 'Нова висота й розташування. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: set.notes.length,
    explain: () => `${set.notes.length === 1 ? 'Один звук' : set.notes.length === 2 ? 'Два звуки' : 'Три звуки'}: ${set.uk.join(', ')}.`,
    after: graded ? null : [{label: 'Почути по черзі', build: () => blocks([set], {arpeggio: true})}],
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, [set], {gaps: false});
      if (!graded && m.show === 'staff') return view(sc, [set], {frame, gaps: false, stack: false});
      if (!graded && m.show === 'stack') return view(sc, [set], {frame, gaps: false, names: false, staffHidden: true});
      return picture({id: 'v5ccn', course: C, scene: SCENE, frame, neutral: 'Звуки разом'});
    }
  };
}

const guided = p => p.guided.map((it, i) => countItem('CC-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => countItem('CC-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: where does the chord sound? ---------------- */

/** Phrases of single notes and two-note intervals with one three-note chord. */
const PHRASES = [
  {events: [[67], [64], [62, 65], [60, 64, 67], [65], [64]], at: 3},
  {events: [[60], [64, 67], [62], [65, 69], [64, 67, 72], [72]], at: 4},
  {events: [[55, 59, 62], [62], [60], [59, 62], [57], [55]], at: 0},
  {events: [[65], [64], [62, 67], [60], [59, 62, 67], [60, 64]], at: 4}
];

function phraseScore(ph, bpm = 66) {
  const T = 60 / bpm;
  return makeScore(ph.events.map((notes, i) => ({at: i * T, duration: T * 0.9, notes, velocity: VELOCITY.melody, q: i, qd: 1, index: i})), ph.events.length * T + 0.3);
}

function mission(p) {
  return p.phrases.map((k, n) => {
    const ph = PHRASES[k];
    const sc = phraseScore(ph);
    return {
      id: 'CC-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще одна фраза: де акорд?' : 'Де у фразі звучить акорд?',
      lead: 'Шість моментів: окремі звуки, двозвуччя й один акорд із трьох звуків.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: ph.events.map((_, i) => ({id: i, label: String(i + 1)})), answer: ph.at,
      explain: () => `Момент ${ph.at + 1}: три звуки разом. Поруч — окремі звуки й двозвуччя.`,
      after: [{label: 'Почути акорд окремо', build: () => blocks([{notes: ph.events[ph.at], names: []}], {length: 2})}],
      art: (api, frame, {answered}) => picture({id: 'v5ccm', course: C, scene: 'stand', frame, events: sc.events,
        staff: {events: sc.events, meter: [6, 4], bars: 1, showMeter: false, hide: !answered, marks: answered ? {[ph.at]: 'focus'} : {}},
        caption: answered ? 'Позначено акорд' : 'Ноти з’являться після відповіді'})
    };
  });
}

/* ---------------- plan ---------------- */

const ROOTS = ['C4', 'D4', 'F4', 'G3', 'A3', 'E4', 'Bb3'];

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x41a);
  const counts = shuffle([1, 2, 2, 3, 3, 2]);
  const roots = shuffle(ROOTS);
  const item = (count, root) => ({
    count, root, quality: pick(['major', 'minor']), inversion: count === 3 ? Math.floor(r() * 3) : 0,
    pair: pick([[0, 1], [0, 2], [1, 2]]), velocity: 0.55 + r() * 0.3
  });
  return {
    items: counts.map((c, i) => item(c, roots[i])),
    guided: [item(3, 'C4'), item(2, 'F4'), item(3, 'G3')],
    phrases: shuffle([0, 1, 2, 3]).slice(0, 2)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'chords', practiceLabel: 'кількість звуків разом', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Прелюдія до мінор', by: 'Ф. Шопен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Скласти акорд звук за звуком і почути його разом і розкладом.',
    guided: 'Рахувати звуки разом, коли ноти зникають.',
    independent: 'Шість співзвуч у різних регістрах. Зараховується перша відповідь.',
    mission: 'Знайти у фразі момент, де звучить акорд.',
    outro: 'Почути акордову фактуру в прелюдії Шопена.'
  },
  help: {
    default: 'Послухай, чи є звук посередині. Можна заспівати знизу вгору кожен звук, який чуєш.',
    mission: 'Слухай, де звук раптом стає ширшим і повнішим, ніж двозвуччя.'
  },
  adviceWeak: 'Порада: після кожного співзвуччя проспівай його звуки знизу вгору. Скільки вийшло — стільки й звуків.'
});
