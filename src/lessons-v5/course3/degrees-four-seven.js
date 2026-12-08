/**
 * 3.7 «Ступені гами: продовження» (degrees-four-seven) — V5 contract LESSONS/3_7.
 * Goal: name IV, V, VI and VII. IV leans down to III, VII leans up to the
 * upper tonic; V is stable, VI leans to V. The typical confusion is V and VI.
 * Composition: the whole ladder of seven steps with arrows of attraction.
 *
 * Practice as in 3.6: cadence → (turn 1–3–5–8) → the note; the turn and the
 * ladder fade out. Mission: find the leading tone near the end of a phrase
 * (positions), then hear the phrase completed.
 * The contract's close-up candidate (K. 331) is not verified against a score
 * yet, so the outro is an authored complete phrase (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, chain, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cadence, degrees, keyName, tonicName, tonalView, degreeMidi, fifthsOf} from '../tonal.js';

const ID = 'degrees-four-seven';
const C = 3;
const SCENE = 'window';
const ROMAN = {0: 'VII', 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'I'};
const OPTIONS = [4, 5, 6, 7].map(d => ({id: d, label: ROMAN[d]}));
const PULLS = [{from: 4, to: 3}, {from: 7, to: 8}];
const view = (sc, tonic, o = {}) => tonalView(sc, tonic, 'major', {scene: SCENE, id: 'v5d47', labels: ROMAN, ...o});
const noteName = (tonic, d) => nameOf(degreeMidi(tonic, d));

/** Spelled note names of a major key (F♯ in G major, B♭ in F major). */
const SPELL = {
  60: ['До', 'Ре', 'Мі', 'Фа', 'Соль', 'Ля', 'Сі'],
  67: ['Соль', 'Ля', 'Сі', 'До', 'Ре', 'Мі', 'Фа♯'],
  62: ['Ре', 'Мі', 'Фа♯', 'Соль', 'Ля', 'Сі', 'До♯'],
  65: ['Фа', 'Соль', 'Ля', 'Сі♭', 'До', 'Ре', 'Мі'],
  57: ['Ля', 'Сі', 'До♯', 'Ре', 'Мі', 'Фа♯', 'Соль♯'],
  64: ['Мі', 'Фа♯', 'Соль♯', 'Ля', 'Сі', 'До♯', 'Ре♯']
};
const spell = (tonic, d) => SPELL[tonic]?.[((d - 1) % 7 + 7) % 7] ?? noteName(tonic, d);

/** The cadence, then (optionally) the turn 1–3–5–8, then the asked note. */
function example(tonic, degree, {turn = false} = {}) {
  const melody = turn ? [1, 3, 5, [8, 2], [null, 1], [degree, 2]] : [[degree, 2]];
  return chain([cadence(tonic), degrees(melody, tonic, 'major', {bpm: 96})], 0.8);
}
/** A degree and where it leans (lab pulls). */
const resolution = (tonic, from, to) => chain([cadence(tonic), degrees([[from, 2], [to, 2]], tonic, 'major', {bpm: 72})], 0.8);

/* ---------------- stories ---------------- */

function intro() {
  const t = 67;
  const top = degrees([4, 5, 6, [7, 2]], t, 'major', {bpm: 60});
  return story(ID, 'intro', [
    part('Каденція Соль мажор. Тоніка — Соль.', cadence(t), f => view(cadence(t), t, {frame: f, staff: false, marks: {1: 'stable', 8: 'stable'}, names: {1: 'Соль', 8: 'Соль'}}), {length: 6}),
    part('Далі вгору: До — IV, Ре — V, Мі — VI, Фа♯ — VII.', top,
      f => view(top, t, {frame: f, names: {4: 'До', 5: 'Ре', 6: 'Мі', 7: 'Фа♯'}, degreeLabels: ROMAN}), {length: 8}),
    part('VII тягнеться вгору до тоніки, IV — вниз до III.', degrees([[7, 1.5], [8, 2], null, [4, 1.5], [3, 2]], t, 'major', {bpm: 66}),
      f => view(degrees([[7, 1.5], [8, 2], null, [4, 1.5], [3, 2]], t, 'major', {bpm: 66}), t, {frame: f, pulls: PULLS, marks: {4: 'focus', 7: 'focus'}, degreeLabels: ROMAN}), {length: 8}),
    part('V стоїть міцно. VI хоче спуститися до V.', degrees([[5, 2], null, [6, 1.5], [5, 2]], t, 'major', {bpm: 66}),
      f => view(degrees([[5, 2], null, [6, 1.5], [5, 2]], t, 'major', {bpm: 66}), t, {frame: f, pulls: [{from: 6, to: 5}], marks: {5: 'stable', 6: 'focus'}, degreeLabels: ROMAN}), {length: 7})
  ]);
}

/** «Дорога додому», authored: the phrase climbs to VI, turns, and closes VII → I. */
const HOME = [[1, 1], [3, 1], [5, 1], [6, 1], [5, 2], [4, 1], [3, 1], [2, 1], [4, 1], [3, 1], [2, 1], [0, 1], [1, 3]];

function outro() {
  const t = 62;
  const score = degrees(HOME, t, 'major', {bpm: 88});
  const ev = score.events;
  const vii = ev.findIndex(e => e.degree === 0);
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: 'Дорога додому', subtitle: AUTHORED,
    score, staff: {events: ev, meter: [4, 4], fifths: fifthsOf(t)},
    listen: 'Послухай фразу в Ре мажорі.',
    feature: {
      text: 'Перед кінцем звучить До♯ — VII. Він тягнеться на півтон угору до тоніки Ре.',
      staff: {marks: {[vii]: 'focus', [vii + 1]: 'focus'}, brackets: [{a: vii, b: vii + 1, label: 'VII → I'}]},
      ladder: {count: 8, from: 0, labels: ROMAN, marks: {0: 'focus', 1: 'stable'}, names: {0: 'До♯', 1: 'Ре'}, pulls: [{from: 0, to: 1}]},
      caption: 'Вступний тон До♯ → тоніка Ре'
    },
    again: 'Почуй фразу ще раз і чекай на вступний тон.'
  });
}

/* ---------------- laboratory ---------------- */

const LEAN = {
  fa: {label: 'IV → III', from: 4, to: 3, after: 'До → Сі: IV спускається на півтон до III.'},
  ti: {label: 'VII → I', from: 7, to: 8, after: 'Фа♯ → Соль: VII піднімається на півтон до тоніки. Це вступний тон.'},
  la: {label: 'VI → V', from: 6, to: 5, after: 'Мі → Ре: VI спускається до V.'},
  so: {label: 'V → I', from: 5, to: 8, after: 'Ре → Соль: V стійкий, він не мусить рухатися, але охоче йде до тоніки.'}
};

const LAB = [
  {
    id: 'D47-L1', kind: 'explore', need: 3,
    title: 'Куди хоче рухатися звук?',
    lead: 'Соль мажор. Кожна кнопка — каденція, нестійкий звук і його розв’язання.',
    prompt: 'Почни з IV → III.',
    options: Object.entries(LEAN).map(([id, o]) => ({id, label: o.label, build: () => resolution(67, o.from, o.to), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = LEAN[choice ?? 'fa'];
      return view(resolution(67, o.from, o.to), 67, {frame, pulls: choice ? [{from: o.from, to: o.to}] : [], marks: {[o.from]: 'focus', [o.to]: 'stable'},
        names: {[o.from]: spell(67, o.from), [o.to]: spell(67, o.to)}, degreeLabels: ROMAN});
    }
  },
  {
    id: 'D47-L2', kind: 'explore', need: 4,
    title: 'Тепер назви сходинку, не лише напрям.',
    lead: 'Каденція, потім IV, V, VI чи VII.',
    prompt: 'Почни з IV.',
    options: [4, 5, 6, 7].map(d => ({id: String(d), label: `${ROMAN[d]} · ${spell(67, d)}`, build: () => example(67, d),
      after: {4: 'IV — над III, хоче вниз.', 5: 'V — стійка опора посередині.', 6: 'VI — на крок вище за V, тягнеться до нього.', 7: 'VII — під верхньою тонікою, тягнеться вгору.'}[d]})),
    picture: (api, frame, {choice}) => {
      const d = Number(choice ?? 4);
      return view(example(67, d), 67, {frame, marks: {[d]: 'focus', 1: 'stable', 8: 'stable'}, names: {[d]: spell(67, d)}, degreeLabels: ROMAN, pulls: PULLS});
    }
  },
  {
    id: 'D47-L3', kind: 'choice', neutral: true,
    title: 'V чи VI?',
    lead: 'До мажор. Каденція, потім один звук.',
    listen: {label: 'Послухати', build: () => example(60, 6)},
    options: OPTIONS.filter(o => o.id === 5 || o.id === 6), answer: 6,
    explain: () => 'Ля — VI. Звук не спочиває, як V, а тягнеться вниз до Соль.',
    after: [{label: 'Почути VI → V', build: () => resolution(60, 6, 5)}],
    art: (api, frame, {answered}) => (answered ? view(example(60, 6), 60, {names: {6: 'Ля', 5: 'Соль'}, marks: {6: 'focus', 5: 'stable'}, pulls: [{from: 6, to: 5}], degreeLabels: ROMAN})
      : picture({id: 'v5d47n', course: C, scene: SCENE, frame, neutral: 'Каденція, потім звук'}))
  }
];

/* ---------------- practice ---------------- */

/** The ladder lights the reference sounds but not the asked one (that is the answer). */
const withoutTarget = sc => ({...sc, events: sc.events.map((e, i, all) => (i === all.length - 1 ? {...e, degree: undefined} : e))});

const GUIDE = [
  {lead: 'Каденція, зворот 1–3–5–8, потім звук. Сходинки видно.', turn: true, ladder: true},
  {lead: 'Каденція й зворот. Сходинки сховано.', turn: true, ladder: false},
  {lead: 'Лише каденція й звук.', turn: false, ladder: false}
];

function degreeItem(id, it, {graded, mode: m}) {
  const sc = example(it.tonic, it.degree, {turn: Boolean(m.turn)});
  const lean = {4: 'тягнеться вниз до III', 5: 'стійка опора', 6: 'тягнеться вниз до V', 7: 'тягнеться вгору до тоніки'}[it.degree];
  return {
    id, kind: 'choice', graded, title: 'Яка сходинка: IV, V, VI чи VII?',
    lead: graded ? `${keyName(it.tonic)}. Зараховується перша відповідь.` : `${keyName(it.tonic)}. ${m.lead}`,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.degree,
    explain: () => `Тоніка ${tonicName(it.tonic)}, звук — ${spell(it.tonic, it.degree)}: ${ROMAN[it.degree]}, ${lean}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, it.tonic, {names: {[it.degree]: spell(it.tonic, it.degree)}, marks: {[it.degree]: 'focus', 1: 'stable'}, degreeLabels: ROMAN, pulls: PULLS, caption: keyName(it.tonic)});
      if (!graded && m.ladder) return view(withoutTarget(sc), it.tonic, {frame, staff: false, names: {1: tonicName(it.tonic), 8: tonicName(it.tonic)}, marks: {1: 'stable', 8: 'stable'}});
      return picture({id: 'v5d47n', course: C, scene: SCENE, frame, neutral: m.turn && !graded ? 'Каденція, зворот, звук' : 'Каденція, потім звук'});
    }
  };
}

const guided = p => p.guided.map((it, i) => degreeItem('D47-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => degreeItem('D47-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the leading tone near the end ---------------- */

/** Authored phrases without their last sound; VII appears once (0 = VII below the tonic, 7 = above). */
const PHRASES = [
  {body: [5, 4, 3, 2, 0, 2], end: [[1, 3]]},
  {body: [3, 5, 4, 0, 2, 3], end: [[2, 1], [1, 3]]},
  {body: [3, 4, 5, 6, 7, 5], end: [[8, 3]]},
  {body: [1, 3, 2, 4, 3, 2, 0], end: [[1, 3]]},
  {body: [5, 6, 5, 4, 3, 2], end: [[0, 1], [1, 3]]}
];
// The last phrase has no VII before the end: its leading tone sounds only in the completion.
const MISSION_PHRASES = [0, 1, 2, 3];

function mission(p) {
  return p.mission.map(({phrase, tonic}, n) => {
    const ph = PHRASES[phrase];
    const at = ph.body.findIndex(d => d === 0 || d === 7);
    const body = degrees(ph.body, tonic, 'major', {bpm: 84});
    const whole = degrees([...ph.body, ...ph.end], tonic, 'major', {bpm: 84});
    return {
      id: 'D47-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Ще одна фраза: де вступний тон?' : 'Знайди вступний тон.',
      lead: `${keyName(tonic)}. Фраза зупиняється перед останнім звуком. Який звук — VII?`,
      before: [{label: 'Каденція', build: () => cadence(tonic)}],
      listen: {label: 'Послухати фразу', build: () => body},
      options: ph.body.map((_, i) => ({id: i, label: String(i + 1)})), answer: at,
      explain: () => `Звук ${at + 1} — ${spell(tonic, ph.body[at])}, VII. Послухай, як фраза завершується на тоніці.`,
      after: [{label: 'Почути завершення', build: () => whole}],
      art: (api, frame, {answered}) => view(answered ? whole : body, tonic, {frame: answered ? null : frame, hide: !answered,
        marks: answered ? {0: 'focus', 7: 'focus', 1: 'stable', 8: 'stable'} : {}, degreeLabels: answered ? ROMAN : undefined,
        names: answered ? {0: spell(tonic, 7), 7: spell(tonic, 7), 1: tonicName(tonic)} : {}, count: 9, ladderFrom: 0, ladder: answered ? undefined : false,
        caption: answered ? '' : 'Ноти з’являться після відповіді'})
    };
  });
}

/* ---------------- plan ---------------- */

const TONICS = [60, 62, 65, 67, 57, 64];

export function plan(seed) {
  const {shuffle} = picker(seed, 0x37a);
  const tonics = shuffle(TONICS);
  // V and VI twice: the confusion the lesson works on.
  const degs = shuffle([4, 5, 6, 7, 5, 6]);
  const phrases = shuffle(MISSION_PHRASES).slice(0, 2);
  const keys = shuffle([60, 65, 67, 62]);
  return {
    items: degs.map((degree, i) => ({degree, tonic: tonics[i]})),
    guided: [{tonic: 60, degree: 7}, {tonic: 65, degree: 6}, {tonic: 62, degree: 4}],
    mission: phrases.map((phrase, i) => ({phrase, tonic: keys[i]}))
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'degrees', practiceLabel: 'сходинки IV–VII', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Дорога додому', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути, куди тягнуться IV, VI і VII, а потім назвати сходинку.',
    guided: 'Визначати IV–VII, коли зворот і сходинки зникають.',
    independent: 'Шість звуків у нових тональностях. Зараховується перша відповідь.',
    mission: 'Знайти вступний тон перед кінцем фрази.',
    outro: 'Почути VII → I у завершенні фрази.'
  },
  help: {
    default: 'Куди хоче рухатися цей звук? Вгору до тоніки — VII; вниз до V — VI; спочиває — V; вниз до III — IV.',
    mission: 'Вступний тон — звук на півтон нижче тоніки. Після нього хочеться почути тоніку.'
  },
  adviceWeak: 'Порада: після каденції заспівай гаму вгору від V: V, VI, VII, I. Так V і VI легше розрізнити.'
});
