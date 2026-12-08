/**
 * 3.6 «Ступені гами: перші опори» (degrees-one-three) — V5 contract LESSONS/3_6.
 * Goal: name I, II and III after the key is set. A degree number is the place
 * counted from the tonic, not a height: the same answer sounds high in one key
 * and low in another.
 * Composition: three wide steps (a close-up of the bottom of the ladder).
 *
 * Practice: cadence → (reference turn 1–3–5–1) → the note. The reference turn
 * and the ladder fade out. Mission: the first three sounds of a theme are
 * placed on I, II or III with the sort kind; each sound is heard as «the theme
 * up to this sound», so the answer is always made inside the music.
 */
import {defineLesson} from '../define.js';
import {picker, chain, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire, AUTHORED} from '../pieces.js';
import {cadence, degrees, keyName, tonicName, tonalView, degreeMidi} from '../tonal.js';

const ID = 'degrees-one-three';
const C = 3;
const SCENE = 'shelf';
const ROMAN = {1: 'I', 2: 'II', 3: 'III'};
const OPTIONS = [1, 2, 3].map(d => ({id: d, label: ROMAN[d]}));
const view = (sc, tonic, o = {}) => tonalView(sc, tonic, 'major', {scene: SCENE, id: 'v5d13', count: 3, labels: ROMAN, ...o});
const noteName = (tonic, d) => nameOf(degreeMidi(tonic, d));
const names3 = tonic => ({1: noteName(tonic, 1), 2: noteName(tonic, 2), 3: noteName(tonic, 3)});

/** The cadence, then (optionally) the reference turn 1–3–5–1, then the asked note. */
function example(tonic, degree, {turn = false} = {}) {
  const melody = turn ? [1, 3, 5, [1, 2], [null, 1], [degree, 2]] : [[degree, 2]];
  return chain([cadence(tonic), degrees(melody, tonic, 'major', {bpm: 96})], 0.8);
}

/* ---------------- stories ---------------- */

function intro() {
  const t = 60;
  return story(ID, 'intro', [
    part('Каденція До мажор ставить тоніку До.', cadence(t), f => view(cadence(t), t, {frame: f, marks: {1: 'stable'}, names: {1: 'До'}, staff: false}), {length: 6}),
    part('Від тоніки рахуємо сходинки: До — I, Ре — II, Мі — III.', degrees([1, 2, [3, 2]], t, 'major', {bpm: 60}),
      f => view(degrees([1, 2, [3, 2]], t, 'major', {bpm: 60}), t, {frame: f, names: names3(t), degreeLabels: ROMAN}), {length: 7}),
    part('Номер сходинки — це місце від тоніки.', degrees([1, 2, [3, 2]], 67, 'major', {bpm: 60}),
      f => view(degrees([1, 2, [3, 2]], 67, 'major', {bpm: 60}), 67, {frame: f, names: names3(67), degreeLabels: ROMAN, caption: 'Соль мажор: Соль — I, Ля — II, Сі — III'}), {length: 7}),
    part('У новій тональності ті самі номери стоять на інших нотах.', null, () => view(degrees([1, 2, 3], 67), 67, {names: names3(67), degreeLabels: ROMAN}), {length: 6})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 96, until: 8});
  const DEG = {62: 1, 64: 2, 66: 3, 67: 4, 69: 5};
  const ev = score.events.map(e => ({...e, degree: DEG[e.notes[0]]}));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен, ре мажор',
    score: {...score, events: ev}, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай початок «Оди до радості».',
    feature: {
      text: 'Тема починається з III, піднімається до V і спускається до I.',
      staff: {labels: i => String(ev[i].degree)},
      ladder: {count: 5, marks: {1: 'stable', 3: 'focus'}, names: {1: 'Ре', 2: 'Мі', 3: 'Фа♯'}},
      caption: '3 3 4 5 · 5 4 3 2 · 1 1 2 3 · 3 2 2'
    },
    again: 'Тепер почуй тему й слідкуй за номерами сходинок.'
  });
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'D13-L1', kind: 'explore', need: 3,
    title: 'Зіграй сходинки I, II, III.',
    lead: 'Тоніка — До. Кожна кнопка грає каденцію, потім сходинку.',
    prompt: 'Почни з I.',
    options: [1, 2, 3].map(d => ({id: String(d), label: `${ROMAN[d]} · ${noteName(60, d)}`, build: () => example(60, d),
      after: d === 1 ? 'I — сама тоніка: звук спочинку.' : d === 2 ? 'II — на крок вище тоніки: хоче повернутися вниз.' : 'III — на дві сходинки вище: стійка, але не кінець.'})),
    picture: (api, frame, {choice}) => {
      const d = Number(choice ?? 1);
      const sc = example(60, d);
      return view(sc, 60, {frame, names: names3(60), marks: {[d]: 'focus'}, degreeLabels: ROMAN});
    }
  },
  {
    id: 'D13-L2', kind: 'explore', need: 3,
    title: 'Ті самі сходинки в Соль мажорі — без підписів нот.',
    lead: 'Порівнюй з тонікою, а не з висотою.',
    prompt: 'Почни з I.',
    options: [1, 2, 3].map(d => ({id: String(d), label: ROMAN[d], build: () => example(67, d, {turn: true}),
      after: `${ROMAN[d]} у Соль мажорі — ${noteName(67, d)}. ${d === 3 ? 'Вище, ніж Мі в До мажорі, але сходинка та сама.' : 'Місце від тоніки те саме.'}`})),
    picture: (api, frame, {choice}) => {
      const d = Number(choice ?? 1);
      return view(example(67, d, {turn: true}), 67, {frame, names: {}, marks: {[d]: 'focus'}, staff: false});
    }
  },
  {
    id: 'D13-L3', kind: 'choice', neutral: true,
    title: 'Низький звук — яка сходинка?',
    lead: 'Каденція Ре мажор, потім один звук.',
    listen: {label: 'Послухати', build: () => example(62, 3)},
    options: OPTIONS, answer: 3,
    explain: () => 'Тоніка Ре, звук — Фа♯: дві сходинки вгору, III. Він нижчий за Соль, але номер рахуємо від тоніки.',
    art: (api, frame, {answered}) => (answered ? view(example(62, 3), 62, {names: names3(62), marks: {3: 'focus'}, degreeLabels: ROMAN})
      : picture({id: 'v5d13n', course: C, scene: SCENE, frame, neutral: 'Каденція, потім звук'}))
  }
];

/* ---------------- practice ---------------- */

/** The ladder lights the reference sounds but not the asked one (that is the answer). */
const withoutTarget = sc => ({...sc, events: sc.events.map((e, i, all) => (i === all.length - 1 ? {...e, degree: undefined} : e))});

const GUIDE = [
  {lead: 'Каденція, опорний зворот 1–3–5–1, потім звук. Сходинки видно.', turn: true, ladder: true},
  {lead: 'Каденція й опорний зворот. Сходинки сховано.', turn: true, ladder: false},
  {lead: 'Лише каденція й звук.', turn: false, ladder: false}
];

function degreeItem(id, it, {graded, mode: m}) {
  const sc = example(it.tonic, it.degree, {turn: Boolean(m.turn)});
  return {
    id, kind: 'choice', graded, title: 'Яка сходинка: I, II чи III?',
    lead: graded ? `${keyName(it.tonic)}. Зараховується перша відповідь.` : `${keyName(it.tonic)}. ${m.lead}`,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.degree,
    explain: () => `Тоніка ${tonicName(it.tonic)}, звук — ${noteName(it.tonic, it.degree)}: ${ROMAN[it.degree]} сходинка.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, it.tonic, {names: names3(it.tonic), marks: {[it.degree]: 'focus'}, degreeLabels: ROMAN, caption: keyName(it.tonic)});
      if (!graded && m.ladder) return view(withoutTarget(sc), it.tonic, {frame, names: {1: tonicName(it.tonic)}, staff: false});
      return picture({id: 'v5d13n', course: C, scene: SCENE, frame, neutral: m.turn && !graded ? 'Каденція, зворот, звук' : 'Каденція, потім звук'});
    }
  };
}

const guided = p => p.guided.map((it, i) => degreeItem('D13-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => degreeItem('D13-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the first three sounds of a theme ---------------- */

/**
 * Themes whose first three sounds lie on I–III. Frère Jacques is the real
 * song (moved to G here); the others are authored teaching themes.
 */
const THEMES = {
  frere: {title: 'Frère Jacques', by: 'французька народна пісня, у Соль мажорі', tonic: 67, body: [1, 2, 3, 1, 1, 2, 3, [1, 2]]},
  a: {title: 'Тема «Сходи»', by: AUTHORED, tonic: 62, body: [3, 2, 1, 2, 3, 3, [3, 2]]},
  b: {title: 'Тема «Відповідь»', by: AUTHORED, tonic: 65, body: [1, 3, 2, 3, 5, 4, [3, 2]]},
  c: {title: 'Тема «Повернення»', by: AUTHORED, tonic: 64, body: [2, 3, 1, 3, 5, 3, [1, 2]]}
};
const SOUND = ['Звук 1', 'Звук 2', 'Звук 3'];

function themeStep(key, n) {
  const t = THEMES[key];
  const whole = inTheme(t);
  const first3 = t.body.slice(0, 3).map(x => (Array.isArray(x) ? x[0] : x));
  const upTo = i => chain([cadence(t.tonic), degrees([...t.body.slice(0, i), [first3[i], 2]], t.tonic)], 0.8);
  return {
    id: 'D13-M' + (n + 1), kind: 'sort', graded: true,
    title: `${t.title}: перші три звуки.`,
    lead: 'Кожна кнопка грає каденцію й тему до цього звуку. Постав звук на I, II чи III, тоді перевір.',
    items: first3.map((d, i) => ({id: 's' + i, label: SOUND[i], build: () => upTo(i)})),
    groups: OPTIONS.map(o => ({id: String(o.id), label: o.label})),
    answer: Object.fromEntries(first3.map((d, i) => ['s' + i, String(d)])),
    explain: () => `${t.title} (${keyName(t.tonic)}): ${first3.map(d => `${noteName(t.tonic, d)} — ${ROMAN[d]}`).join(', ')}.`,
    picture: (api, frame, {result}) => (result
      ? view(whole, t.tonic, {title: t.title, subtitle: t.by, names: names3(t.tonic), degreeLabels: ROMAN, marks: Object.fromEntries(first3.map(d => [d, 'focus']))})
      : picture({id: 'v5d13m', course: C, scene: 'stand', frame, events: [], title: t.title, subtitle: t.by, neutral: 'Тема росте звук за звуком'}))
  };
}
const inTheme = t => degrees(t.body, t.tonic);

const mission = p => p.themes.map(themeStep);

/* ---------------- plan ---------------- */

const TONICS = [60, 62, 65, 67, 57, 64];

export function plan(seed) {
  const {shuffle} = picker(seed, 0x36a);
  const tonics = shuffle(TONICS);
  const degs = shuffle([1, 1, 2, 2, 3, 3]);
  return {
    items: degs.map((degree, i) => ({degree, tonic: tonics[i]})),
    guided: [{tonic: 60, degree: 3}, {tonic: 65, degree: 2}, {tonic: 62, degree: 1}],
    themes: ['frere', shuffle(['a', 'b', 'c'])[0]]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'degrees', practiceLabel: 'сходинки I–III', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути I, II, III від тоніки в двох тональностях.',
    guided: 'Визначати сходинку, коли опорний зворот і сходинки зникають.',
    independent: 'Шість звуків у нових тональностях. Зараховується перша відповідь.',
    mission: 'Розставити перші три звуки теми по сходинках.',
    outro: 'Простежити сходинки в «Оді до радості».'
  },
  help: {
    default: 'Проспівай подумки від тоніки вгору: I, II, III. На якій сходинці зупинився звук?',
    mission: 'Перший звук часто — тоніка або III. Порівняй кожен звук із тонікою каденції.'
  },
  adviceWeak: 'Порада: після каденції проспівай До–Ре–Мі від тоніки й зупинись на почутому звуці.'
});
