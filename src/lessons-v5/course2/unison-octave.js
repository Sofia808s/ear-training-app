/**
 * 2.2 «Прима та октава» (unison-octave) — V5 contract LESSONS/2_2.
 * Goal: tell the same pitch (a unison) from an octave repetition.
 * An octave is «the same note» higher: the name repeats, the place on the
 * staff and on the keyboard is different.
 * Composition: two octaves of one instrument — a wide keyboard under the staff.
 *
 * Typical error: an octave and a fifth get confused in the low register, so the
 * independent set contains low fifths as the «other distance».
 */
import {defineLesson} from '../define.js';
import {line, picker, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {ivScore, ivView, keyWindow} from '../intervals.js';

const ID = 'unison-octave';
const C = 2;
const SCENE = 'window';
const OPTIONS = [{id: 'same', label: 'Той самий звук'}, {id: 'octave', label: 'Октава'}, {id: 'other', label: 'Інша відстань'}];
const kindOf = (a, b) => (a === b ? 'same' : Math.abs(a - b) === 12 ? 'octave' : 'other');
const view = (a, b, o = {}) => ivView(a, b, {scene: SCENE, id: 'v5uo', ...o, keys: o.keys ?? true});
const withOctave = m => nameOf(m, {octave: true});

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('До і ще раз той самий До. Однаковий звук — це *прима*.', ivScore(60, 60), f => view(60, 60, {frame: f, names: true}), {length: 6}),
    part('До і До вище. Назва та сама, але звук вищий. Це *октава*.', ivScore(60, 72), f => view(60, 72, {frame: f, names: true}), {length: 7}),
    part('На клавіатурі між ними сім білих клавіш. На стані — інше місце.', ivScore(60, 72), f => view(60, 72, {frame: f, names: true, label: 'октава'}), {length: 7}),
    part('Разом октава зливається майже в один звук.', ivScore(60, 72, {harmonic: true}), f => view(60, 72, {frame: f, harmonic: true, label: 'октава разом'}), {length: 6}),
    part('Слухай: чи звучать обидві ноти як одна назва?', null, () => view(55, 67, {names: true}), {length: 4})
  ]);
}

/** «Вечірні дзвони»: an authored phrase where the bells answer each other an octave apart. */
const BELLS = [72, 60, 64, 67, [72, 2], 67, 79, 77, 65, 64, 62, [60, 4]];

function outro() {
  const score = line(BELLS, {bpm: 76});
  const ev = score.events;
  const octaves = ev.slice(1).map((e, i) => ({a: i, b: i + 1, d: Math.abs(e.notes[0] - ev[i].notes[0])})).filter(m => m.d === 12);
  return closeUp({
    lesson: ID, course: C, scene: 'window', title: 'Вечірні дзвони', subtitle: AUTHORED,
    score, staff: {events: ev, meter: [4, 4]},
    listen: 'Послухай вечірні дзвони.',
    feature: {
      text: 'Тричі дзвін відповідає тією самою нотою на октаву нижче або вище.',
      staff: {brackets: octaves.map(m => ({a: m.a, b: m.b, label: 'октава', below: m.b % 2 === 0}))},
      caption: 'До–До, Соль–Соль, Фа–Фа: назва повторюється.'
    },
    again: 'Почуй дзвони ще раз: октави звучать як луна.'
  });
}

/* ---------------- laboratory ---------------- */

const MOVES = {
  same: {label: 'Повтори До4', a: 60, b: 60, after: 'До4 і До4: той самий звук, та сама клавіша. Прима.'},
  up: {label: 'Перенеси До на октаву вгору', a: 60, b: 72, after: 'До4 → До5: та сама назва, сім білих клавіш вище. Октава.'},
  down: {label: 'Перенеси Соль на октаву вниз', a: 67, b: 55, after: 'Соль4 → Соль3: звук нижчий, але це знову Соль. Октава вниз.'},
  both: {label: 'Зіграй До4 і До5 разом', a: 60, b: 72, harmonic: true, after: 'Разом октава зливається: здається, що звучить один До, тільки повніший.'}
};

const LAB = [
  {
    id: 'UO-L1', kind: 'explore', need: 3,
    title: 'Перенеси ноту в іншу октаву.',
    lead: 'Обери дію. Подивись, де нота на стані й на клавіатурі.',
    prompt: 'Почни з повтору До, потім переносити.',
    options: Object.entries(MOVES).map(([id, o]) => ({id, label: o.label, build: () => ivScore(o.a, o.b, {harmonic: o.harmonic}), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = MOVES[choice ?? 'same'];
      return view(o.a, o.b, {frame, harmonic: o.harmonic, names: true, label: choice ? (o.a === o.b ? 'прима' : 'октава') : null});
    }
  },
  labItem('UO-L2', 48, 55, true, 'Низько звучить порожньо, як октава. Але це До і Соль — різні назви. Це квінта.', 'Низький регістр. Октава чи ні?'),
  labItem('UO-L3', 48, 60, true, 'До3 і До4: та сама назва. Це октава — у низькому регістрі вона звучить густо.', 'А ця пара?')
];

function labItem(id, a, b, harmonic, text, lead) {
  return {
    id, kind: 'choice', neutral: true, title: 'Що ти чуєш?', lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b, {harmonic})},
    options: OPTIONS, answer: kindOf(a, b),
    explain: () => text,
    art: (api, frame, {answered}) => (answered ? view(a, b, {harmonic, names: true, label: kindOf(a, b) === 'other' ? 'не октава' : 'октава'}) : picture({id: 'v5uon', course: C, scene: SCENE, frame, neutral: 'Два звуки разом'}))
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Ноти видно разом із назвами.', view: (a, b, h) => view(a, b, {harmonic: h, names: true, keys: false})},
  {lead: 'Ноти видно, назв немає.', view: (a, b, h) => view(a, b, {harmonic: h, keys: false})},
  {lead: 'Лише слухом. Ноти з’являться після відповіді.', view: null}
];

const explainOf = (a, b) => {
  const k = kindOf(a, b);
  if (k === 'same') return `${withOctave(a)} і ${withOctave(b)}: той самий звук. Прима.`;
  if (k === 'octave') return `${withOctave(a)} і ${withOctave(b)}: назва та сама, звук на октаву ${b > a ? 'вищий' : 'нижчий'}. Октава.`;
  return `${withOctave(a)} і ${withOctave(b)}: різні назви. Це не октава.`;
};

function pairItem(id, it, {graded, mode}) {
  const {a, b, harmonic} = it;
  return {
    id, kind: 'choice', graded, title: harmonic ? 'Два звуки разом: що це?' : 'Два звуки один за одним: що це?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => ivScore(a, b, {harmonic})},
    options: OPTIONS, answer: kindOf(a, b),
    explain: () => explainOf(a, b),
    art: (api, frame, {answered}) => (answered ? view(a, b, {harmonic, names: true, label: kindOf(a, b) === 'octave' ? 'октава' : kindOf(a, b) === 'same' ? 'прима' : null})
      : mode.view ? mode.view(a, b, harmonic) : picture({id: 'v5uon', course: C, scene: SCENE, frame, neutral: 'Два звуки'}))
  };
}

const guided = p => p.guided.map((it, i) => pairItem('UO-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => pairItem('UO-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the octave leap in a phrase ---------------- */

const PHRASES = [
  [67, 69, 67, 55, 60],
  [64, 67, 72, 60, 62],
  [65, 64, 62, 74, 72],
  [57, 60, 64, 69, 57]
];

function mission(p) {
  return p.phrases.map((notes, n) => {
    const sc = line([...notes.slice(0, -1), [notes.at(-1), 2]]);
    const at = notes.slice(1).findIndex((m, i) => Math.abs(m - notes[i]) === 12);
    return {
      id: 'UO-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще одна фраза: де октава?' : 'Познач октавний перехід у фразі.',
      lead: 'Один із переходів — стрибок на ту саму ноту вище або нижче.',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [0, 1, 2, 3].map(i => ({id: i, label: `${i + 1}–${i + 2}`})), answer: at,
      explain: () => `Октава між звуками ${at + 1} і ${at + 2}: ${withOctave(notes[at])} → ${withOctave(notes[at + 1])}.`,
      art: (api, frame, {answered}) => picture({
        id: 'v5uom', course: C, scene: 'shelf', frame, events: sc.events,
        staff: answered ? {events: sc.events, meter: [6, 4], bars: 1, showMeter: false, names: true, brackets: [{a: at, b: at + 1, label: 'октава', below: false}]} : null,
        keys: {...keyWindow(notes), marked: answered ? [notes[at], notes[at + 1]] : [], labelled: answered ? null : []},
        caption: answered ? '' : 'Ноти з’являться після відповіді'
      })
    };
  });
}

/* ---------------- plan ---------------- */

const POOL = {
  same: [[60, 60, false], [67, 67, false], [52, 52, false], [71, 71, false]],
  octave: [[60, 72, true], [55, 43, false], [64, 76, false], [50, 62, true], [69, 57, false], [53, 65, true]],
  other: [[48, 55, true], [45, 52, false], [43, 50, true]]
};

export function plan(seed) {
  const {shuffle} = picker(seed, 0x22a);
  const same = shuffle(POOL.same), octave = shuffle(POOL.octave), other = shuffle(POOL.other);
  const pick = ([a, b, harmonic]) => ({a, b, harmonic});
  const items = shuffle([same[0], same[1], octave[0], octave[1], octave[2], other[0]]).map(pick);
  const guided = [{a: 62, b: 74, harmonic: false}, {a: 65, b: 65, harmonic: false}, {a: 47, b: 54, harmonic: true}];
  return {items, guided, phrases: shuffle([0, 1, 2, 3]).slice(0, 2).map(i => PHRASES[i])};
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'прима і октава', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Вечірні дзвони', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перенести ноту в іншу октаву й почути, що назва та сама.',
    guided: 'Розрізняти приму, октаву й іншу відстань.',
    independent: 'Шість пар у різних регістрах: разом і по черзі. Зараховується перша відповідь.',
    mission: 'Знайти октавний стрибок у фразі.',
    outro: 'Почути, як октави звучать мов луна.'
  },
  help: {
    default: 'Чи звучать обидві ноти як одна назва? Якщо так, але одна вища, — це октава.',
    mission: 'Шукай перехід, після якого звучить «та сама нота», тільки вище або нижче.'
  },
  adviceWeak: 'Порада: заспівай перший звук, а потім той самий звук вище. Октава звучить як луна, квінта — як інша нота.'
});
