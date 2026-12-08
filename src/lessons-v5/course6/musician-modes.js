/**
 * 6.2 «Ладовий слух» (musician-modes) — V5 contract LESSONS/6_2.
 * Goal: major, minor, Dorian, Mixolydian.
 * Explanation: the characteristic degree — VI in Dorian (higher than in
 * minor), VII in Mixolydian (lower than in major).
 * S01: Ре дорійський / Ре натуральний мінор, Соль міксолідійський / Соль мажор.
 * Every example sounds over a quiet drone (tonic + fifth): a cadence I–IV–V–I
 * would itself impose major or minor, the drone only states the tonic.
 * Lab: one degree changes over a common tonic (VI up, VII down), then
 * phrases are compared; a neutral question in Соль.
 * Guided: the characteristic degree marked → not marked → hidden.
 * Independent: new tonics, all four modes. Typical error: Dorian heard as
 * major — the help points to the sixth degree, and both appear twice.
 * Mission: in a new phrase mark the notes on the characteristic degree, then
 * name the mode. Close-up: «Scarborough Fair» is not checked against a source
 * in this build, so the close-up is an authored Dorian song (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'musician-modes';
const C = 6;
const SCENE = 'window';
const BPM = 92;

/* ---------------- modes ---------------- */

const MODES = {
  major: {label: 'Мажор', steps: [0, 2, 4, 5, 7, 9, 11], parent: 0, mark: 7, text: 'III велика, VII вступний — під самою тонікою'},
  minor: {label: 'Мінор', steps: [0, 2, 3, 5, 7, 8, 10], parent: 3, mark: 6, text: 'III мала і VI низька, як у натуральному мінорі'},
  dorian: {label: 'Дорійський', steps: [0, 2, 3, 5, 7, 9, 10], parent: -2, mark: 6, text: 'III мала, як у мінорі, але VI висока — світла пляма'},
  mixolydian: {label: 'Міксолідійський', steps: [0, 2, 4, 5, 7, 9, 10], parent: -7, mark: 7, text: 'III велика, як у мажорі, але VII низька — на тон під тонікою'}
};
const ORDER = ['major', 'minor', 'dorian', 'mixolydian'];
const OPTIONS = ORDER.map(id => ({id, label: MODES[id].label}));

const TONICS = {C: 60, D: 62, E: 64, G: 55, A: 57};
const TONIC_UK = {C: 'До', D: 'Ре', E: 'Мі', G: 'Соль', A: 'Ля'};
const FIFTHS = {0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 5: -1, 10: -2, 3: -3};
const pcOf = m => ((m % 12) + 12) % 12;
/** Modal key signature: the signature of the parent major (Ре дорійський — без знаків). */
const fifthsOf = (key, mode) => FIFTHS[pcOf(TONICS[key] + MODES[mode].parent)] ?? 0;

function midiOf(key, mode, deg) {
  const d = deg - 1, oct = Math.floor(d / 7);
  return TONICS[key] + 12 * oct + MODES[mode].steps[((d % 7) + 7) % 7];
}
const norm = d => ((d - 1) % 7 + 7) % 7 + 1;

/** A phrase in degrees over a drone (tonic + fifth, quiet, an octave below). */
function phraseScore(key, mode, degs, {bpm = BPM, drone = true} = {}) {
  const items = degs.map(it => (Array.isArray(it) ? it : [it, 1]));
  const mel = line(items.map(([d, q]) => [midiOf(key, mode, d), q]), {bpm});
  const events = mel.events.map((e, i) => ({...e, degree: items[i][0]}));
  if (drone) {
    const t = TONICS[key] - 12;
    events.unshift({at: 0, duration: mel.duration - 0.2, notes: [t, t + 7], velocity: VELOCITY.context * 0.8, role: 'context', q: 0, qd: 0});
  }
  return makeScore(events, mel.duration + 0.2);
}

const SCALE = [1, 2, 3, 4, 5, 6, 7, [8, 2]];
const PHRASES = {
  p1: [5, 6, 7, 8, 7, 6, 5, 3, 2, [1, 2]],
  p2: [1, 3, 5, 6, 5, 7, [8, 2]],
  p3: [8, 7, 6, 5, 6, 4, 3, [1, 2]],
  p4: [1, 2, 3, 4, 5, 6, 7, [8, 2]],
  p5: [3, 5, 6, 5, 7, 5, 3, [1, 2]]
};

/**
 * The modal picture: the phrase on a staff with the modal key signature and
 * the ladder of degrees; `mark` highlights the characteristic degree (notes
 * and step).
 */
function view(sc, key, mode, o = {}) {
  const mel = sc.events.filter(e => e.role !== 'context');
  const end = Math.max(...mel.map(e => e.q + e.qd));
  const beats = Math.max(4, Math.ceil(end / 4) * 4);
  const markDeg = o.mark ? MODES[mode].mark : null;
  const marks = {};
  if (markDeg) mel.forEach((e, i) => { if (norm(e.degree) === markDeg) marks[i] = 'focus'; });
  Object.assign(marks, o.marks ?? {});
  return picture({
    id: o.id ?? 'v5mo', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    staff: o.hide ? null : {events: mel, meter: [4, 4], bars: beats / 4, showMeter: false, fifths: fifthsOf(key, mode), marks},
    ladder: o.ladder === false ? null : {count: 8, marks: markDeg ? {[markDeg]: 'focus'} : {}, names: {1: TONIC_UK[key], ...(o.names ?? {})}, labels: o.labels},
    neutral: o.hide ? (o.neutral ?? 'Нова мелодія') : undefined,
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const minor = phraseScore('D', 'minor', SCALE), dorian = phraseScore('D', 'dorian', SCALE);
  const major = phraseScore('G', 'major', SCALE), mixo = phraseScore('G', 'mixolydian', SCALE);
  return story(ID, 'intro', [
    part('Ре мінор, натуральний. Послухай звукоряд над тихою тонікою.', minor, f => view(minor, 'D', 'minor', {frame: f}), {length: 8, tail: 1}),
    part('Ре дорійський: усе як у мінорі, лише шостий ступінь вищий — Сі.', dorian, f => view(dorian, 'D', 'dorian', {frame: f, mark: true}), {length: 8, tail: 1}),
    part('Соль мажор: сьомий ступінь — Фа♯, під самою тонікою.', major, f => view(major, 'G', 'major', {frame: f}), {length: 8, tail: 1}),
    part('Соль міксолідійський: сьомий ступінь нижчий — Фа.', mixo, f => view(mixo, 'G', 'mixolydian', {frame: f, mark: true}), {length: 8, tail: 1.2})
  ]);
}

/** Authored Dorian song in Ре (4/4, 4 bars): Фа (low III) and Сі (high VI) both sound. */
const SONG = [[62, 1], [65, 1], [67, 1], [69, 1], [71, 1.5], [69, 0.5], [67, 2], [69, 1], [71, 1], [72, 1], [71, 1], [69, 1], [67, 0.5], [65, 0.5], [62, 2]];
function outro() {
  const mel = line(SONG, {bpm: 84});
  const degs = SONG.map(([m]) => ({62: 1, 65: 3, 67: 4, 69: 5, 71: 6, 72: 7}[m]));
  const events = [{at: 0, duration: mel.duration - 0.2, notes: [50, 57], velocity: VELOCITY.context * 0.8, role: 'context', q: 0, qd: 0},
    ...mel.events.map((e, i) => ({...e, degree: degs[i]}))];
  const sc = makeScore(events, mel.duration + 0.2);
  const base = {id: 'v5omo', scene: 'stand', title: 'Дорійська пісня', subtitle: AUTHORED};
  return story(ID, 'outro', [
    part('Навчальна пісня в Ре дорійському. Послухай її цілком.', sc, f => view(sc, 'D', 'dorian', {...base, frame: f}), {length: 12, tail: 1.6}),
    part('Фа — мала терція, як у мінорі. Сі — висока секста: це і є дорійський колір.', null,
      () => view(sc, 'D', 'dorian', {...base, mark: true, caption: 'Сі замість Сі♭ — характерний VI ступінь'}), {length: 9}),
    part('Почуй ще раз і стеж за Сі.', sc, f => view(sc, 'D', 'dorian', {...base, frame: f, mark: true}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const CHANGE = {
  minor: {label: 'Ре мінор', after: 'Натуральний мінор: Сі♭ на шостому ступені, До на сьомому.'},
  dorian: {label: 'Підняти VI', after: 'Сі♭ → Сі: шостий ступінь вищий. Це вже дорійський.'},
  major: {label: 'Ре мажор', after: 'Мажор: III велика, VII — До♯, під самою тонікою.'},
  mixolydian: {label: 'Знизити VII', after: 'До♯ → До: сьомий ступінь нижчий. Це міксолідійський.'}
};

const LAB = [
  {
    id: 'MO-L1', kind: 'explore', need: 4,
    title: 'Зміни один ступінь над тією самою тонікою.',
    lead: 'Тоніка Ре не змінюється. Послухай, як один ступінь змінює лад.',
    prompt: 'Почни з Ре мінору.',
    options: Object.entries(CHANGE).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => phraseScore('D', id, SCALE)})),
    picture: (api, frame, {choice}) => (choice
      ? view(phraseScore('D', choice, SCALE), 'D', choice, {frame, mark: choice === 'dorian' || choice === 'mixolydian', caption: MODES[choice].label})
      : view(phraseScore('D', 'minor', SCALE), 'D', 'minor', {hide: true, neutral: 'Тоніка Ре чекає'}))
  },
  {
    id: 'MO-L2', kind: 'explore', need: 2,
    title: 'Та сама мелодія, два лади.',
    lead: 'Мелодія з тоніки Мі: спершу мінор, потім дорійський. Слухай шостий ступінь.',
    prompt: 'Порівняй два варіанти.',
    options: ['minor', 'dorian'].map(id => ({id, label: id === 'minor' ? 'Мі мінор' : 'Мі дорійський',
      after: id === 'minor' ? 'До на шостому ступені — темний мінор.' : 'До♯ на шостому ступені — світліше, але терція так само мала.',
      build: () => phraseScore('E', id, PHRASES.p3)})),
    picture: (api, frame, {choice}) => (choice ? view(phraseScore('E', choice, PHRASES.p3), 'E', choice, {frame, mark: true}) : view(phraseScore('E', 'minor', PHRASES.p3), 'E', 'minor', {hide: true}))
  },
  {
    id: 'MO-L3', kind: 'choice', neutral: true,
    title: 'Який лад?',
    lead: 'Тоніка — Соль. Слухай терцію, а потім сьомий ступінь.',
    listen: {label: 'Послухати', build: () => phraseScore('G', 'mixolydian', PHRASES.p2)},
    options: OPTIONS, answer: 'mixolydian',
    explain: () => 'Міксолідійський: терція велика, а сьомий ступінь — Фа, на тон нижче тоніки.',
    art: (api, frame, {answered}) => view(phraseScore('G', 'mixolydian', PHRASES.p2), 'G', 'mixolydian', {frame, hide: !answered, mark: answered})
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Характерний ступінь позначено на нотах і на драбині.', support: 'mark'},
  {lead: 'Ноти й драбина без позначок. Знайди характерний ступінь на слух.', support: 'plain'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', support: null}
];

function item(id, it, {graded, mode: m}) {
  const sc = phraseScore(it.key, it.mode, PHRASES[it.phrase]);
  const md = MODES[it.mode];
  return {
    id, kind: 'choice', graded, title: `Тоніка ${TONIC_UK[it.key]}: який лад?`,
    lead: graded ? 'Нова мелодія. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.mode,
    explain: () => `${md.label}: ${md.text}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, it.key, it.mode, {frame, mark: true, caption: md.label});
      if (!graded && m.support === 'mark') return view(sc, it.key, it.mode, {frame, mark: true});
      if (!graded && m.support === 'plain') return view(sc, it.key, it.mode, {frame});
      return view(sc, it.key, it.mode, {frame, hide: true, ladder: false});
    }
  };
}

const guided = p => p.guided.map((it, i) => item('MO-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('MO-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the folk-style phrase ---------------- */

/** New phrases for the mission (not in practice): degrees with the characteristic degree twice. */
const MISSION = {
  dorian: [1, 3, 4, 5, 6, 5, 4, 3, 4, 6, 5, [1, 2]],
  mixolydian: [5, 3, 5, 7, 8, 7, 5, 4, 3, 2, 7, [8, 2]]
};

function mission(p) {
  const out = [];
  for (const [i, {mode, key}] of p.mission.entries()) {
    const degs = MISSION[mode];
    const sc = phraseScore(key, mode, degs);
    const mel = sc.events.filter(e => e.role !== 'context');
    const answer = mel.map((e, k) => (norm(e.degree) === MODES[mode].mark ? String(k + 1) : null)).filter(Boolean);
    const stepWord = MODES[mode].mark === 6 ? 'шостий' : 'сьомий';
    const n = i * 2;
    out.push({
      id: `MO-M${n + 1}`, kind: 'mark', graded: true,
      title: `Тоніка ${TONIC_UK[key]}: знайди ${stepWord} ступінь.`,
      lead: `Послухай мелодію. Познач усі звуки, що стоять на ${stepWord === 'шостий' ? 'шостому' : 'сьомому'} ступені.`,
      hint: 'Рахуй ступені від тоніки, яку тримає бурдон.',
      listen: {label: 'Послухати мелодію', build: () => sc},
      segments: mel.map((_, k) => ({id: String(k + 1), label: String(k + 1)})), answer, yes: `${stepWord === 'шостий' ? 'VI' : 'VII'}`, no: 'інший',
      explain: () => `${stepWord[0].toUpperCase() + stepWord.slice(1)} ступінь звучить у звуках ${answer.join(', ')}.`,
      picture: (api, frame, {marked, result, playing}) => {
        const marks = {};
        mel.forEach((_, k) => {
          const id = String(k + 1);
          if (result) { if (answer.includes(id)) marks[k] = marked.includes(id) ? 'right' : 'focus'; else if (marked.includes(id)) marks[k] = 'wrong'; }
          else if (marked.includes(id)) marks[k] = 'focus';
        });
        return view(sc, key, mode, {id: 'v5mom', frame: playing === 'fragment' ? frame : null, marks, ladder: Boolean(result), caption: result ? '' : 'Познач звуки на потрібному ступені'});
      }
    });
    out.push({
      id: `MO-M${n + 2}`, kind: 'choice', graded: true,
      title: 'Тепер назви лад цієї мелодії.',
      lead: `Ти вже знаєш, як звучить ${stepWord} ступінь. Послухай ще раз і послухай терцію.`,
      listen: {label: 'Послухати мелодію', build: () => sc},
      options: OPTIONS, answer: mode,
      explain: () => `${MODES[mode].label}: ${MODES[mode].text}.`,
      art: (api, frame, {answered}) => view(sc, key, mode, {id: 'v5mom', frame, mark: answered, ladder: answered})
    });
  }
  return out;
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x62a);
  // Dorian and Mixolydian twice (they are the ones confused with minor and major).
  const modes = shuffle(['major', 'minor', 'dorian', 'mixolydian', 'dorian', 'mixolydian']);
  const keys = shuffle(['C', 'D', 'E', 'G', 'A', pick(['C', 'E', 'A'])]);
  const phrases = shuffle(['p1', 'p2', 'p3', 'p4', 'p5', pick(['p1', 'p3', 'p5'])]);
  const missionKeys = shuffle(['C', 'E', 'A']);
  return {
    guided: [
      {key: 'D', mode: 'dorian', phrase: 'p1'},
      {key: 'G', mode: pick(['mixolydian', 'major']), phrase: 'p5'},
      {key: 'A', mode: pick(['minor', 'dorian']), phrase: 'p4'}
    ],
    items: modes.map((mode, i) => ({mode, key: keys[i], phrase: phrases[i]})),
    mission: shuffle([{mode: 'dorian', key: missionKeys[0]}, {mode: 'mixolydian', key: missionKeys[1]}])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'mode', practiceLabel: 'чотири лади', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Дорійська пісня', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Змінити один ступінь над тією самою тонікою й почути новий лад.',
    guided: 'Знаходити характерний ступінь, коли позначки зникають.',
    independent: 'Шість мелодій на нових тоніках: мажор, мінор, дорійський, міксолідійський.',
    mission: 'Знайти характерний ступінь у новій мелодії й назвати лад.',
    outro: 'Почути дорійський колір у цілій пісні.'
  },
  help: {
    default: 'Порівняй шостий ступінь. Терція мала, а шостий світлий — це дорійський.',
    mission: 'Порівняй шостий і сьомий ступені з тонікою, яку тримає бурдон.'
  },
  adviceWeak: 'Порада: спершу визнач терцію (мажор чи мінор), потім перевір шостий або сьомий ступінь.'
});
