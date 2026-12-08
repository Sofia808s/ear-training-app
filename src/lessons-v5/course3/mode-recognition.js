/**
 * 3.5 «Розпізнавання ладів» (mode-recognition) — V5 contract LESSONS/3_5.
 * Goal: recognise the mode in any key. The mode is a relation to the tonic,
 * not a height: the same phrase moved to another tonic keeps its mode.
 * Composition: two tonal routes (major and minor ladders side by side).
 *
 * Practice moves from a sounded tonic to the bare phrase; the mission sorts
 * real fragments (major and minor) into two groups with the sort kind.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, chain, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {degrees, keyName, tonicName, tonalView, fifthsOf, degreeMidi, MINOR_MARKS} from '../tonal.js';

const ID = 'mode-recognition';
const C = 3;
const SCENE = 'window';
const OPTIONS = [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}];
const view = (sc, tonic, mode, o = {}) => tonalView(sc, tonic, mode, {scene: SCENE, id: 'v5mr', ...o});
const third = (tonic, mode) => nameOf(degreeMidi(tonic, 3, mode));
const modeMarks = mode => (mode === 'minor' ? {1: 'stable', ...MINOR_MARKS} : {1: 'stable', 3: 'focus'});

/** The lesson phrase (degrees, quarter lengths): rises to V and returns to the tonic. */
const PHRASE = [1, 2, 3, 5, 4, 3, 2, [1, 2]];
/** Where the minor half of a major+minor chain of PHRASE starts (0.8 s gap). */
const SPLIT = degrees(PHRASE, 67, 'major').duration + 0.8;

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('Ре мажор: тоніка Ре, над нею Фа♯.', degrees(PHRASE, 62, 'major'), f => view(degrees(PHRASE, 62, 'major'), 62, 'major', {frame: f, marks: modeMarks('major')}), {length: 7}),
    part('Ре мінор: тоніка та сама, над нею Фа.', degrees(PHRASE, 62, 'minor'), f => view(degrees(PHRASE, 62, 'minor'), 62, 'minor', {frame: f, marks: modeMarks('minor')}), {length: 7}),
    part('Соль мажор і соль мінор: інша висота, ті самі два маршрути.', chain([degrees(PHRASE, 67, 'major'), degrees(PHRASE, 67, 'minor')], 0.8), f => {
      const m = f.time < SPLIT ? 'major' : 'minor';
      return view(degrees(PHRASE, 67, m), 67, m, {frame: m === 'major' ? f : {...f, time: f.time - SPLIT}, marks: modeMarks(m)});
    }, {length: 9}),
    part('Лад — це відстані від тоніки, а не висота звуків.', null, () => view(degrees(PHRASE, 67, 'minor'), 67, 'minor', {marks: {1: 'stable', 3: 'focus'}, caption: 'Мажор: велика терція над тонікою · мінор: мала'}), {length: 6})
  ]);
}

function outro() {
  const major = fromRepertoire('twinkle', {until: 8});
  const minor = fromRepertoire('furElise', {staves: ['treble', 'bass'], until: 2.75});
  const minorTop = minor.score.events.filter(e => e.staff === 'treble');
  const both = chain([major.score, minor.score], 1.2);
  const split = major.score.duration + 1.2;
  const base = {id: 'v5omr', course: C, scene: 'stand'};
  const minis = (frame, marked) => ({items: [
    {label: 'Моцарт, тема K. 265 · До мажор', events: major.score.events, meter: [2, 4], bars: 4, fifths: 0, line: false,
      frame: frame && frame.time < split ? frame : null, marks: marked ? {0: 'focus', 9: 'focus'} : null},
    {label: 'Бетховен, «До Елізи» · ля мінор', events: minorTop, meter: [3, 8], pickup: 0.5, bars: 2, fifths: 0, line: false,
      frame: frame && frame.time >= split ? {...frame, time: frame.time - split} : null, marks: marked ? {8: 'focus', 7: 'focus'} : null}
  ]});
  return story(ID, 'outro', [
    part('Тема Моцарта K. 265 спирається на До–Мі–Соль.', major.score, f => picture({...base, frame: f, events: major.score.events, title: 'Ah, vous dirai-je, maman', subtitle: 'В. А. Моцарт, K. 265',
      staff: {events: major.score.events, meter: [2, 4], bars: 4, fifths: 0, progressive: true}}), {length: 6, tail: 1.4}),
    part('«До Елізи» Бетховена спочиває на Ля, з До над ним.', minor.score, f => picture({...base, frame: f, events: minor.score.events, title: 'До Елізи', subtitle: 'Л. ван Бетховен, WoO 59',
      staff: {events: minorTop, meter: [3, 8], pickup: 0.5, fifths: 0, progressive: true}}), {length: 6, tail: 1.4}),
    part('До–Мі — велика терція, мажор. Ля–До — мала терція, мінор.', null, () => picture({...base, events: [], minis: minis(null, true),
      caption: 'Над тонікою До — Мі (в.3) · над тонікою Ля — До (м.3)'}), {length: 7}),
    part('Тепер обидва фрагменти поспіль: два лади, дві тоніки.', both, f => picture({...base, frame: f, events: both.events, minis: minis(f, true)}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const MOVE = {
  C: {label: 'Від До', tonic: 60}, G: {label: 'Від Соль', tonic: 67},
  D: {label: 'Від Ре', tonic: 62}, A: {label: 'Від Ля', tonic: 57}
};

const LAB = [
  {
    id: 'MR-L1', kind: 'explore', need: 3,
    title: 'Перенеси фразу на іншу тоніку.',
    lead: 'Та сама мажорна фраза від різних звуків.',
    prompt: 'Почни від До.',
    options: Object.entries(MOVE).map(([id, o]) => ({id, label: o.label, build: () => degrees(PHRASE, o.tonic, 'major'),
      after: `${keyName(o.tonic, 'major')}: над тонікою ${third(o.tonic, 'major')} — велика терція. Висота інша, лад той самий.`})),
    picture: (api, frame, {choice}) => {
      const t = MOVE[choice ?? 'C'].tonic;
      return view(degrees(PHRASE, t, 'major'), t, 'major', {frame, marks: modeMarks('major'), names: {1: tonicName(t, 'major'), 3: third(t, 'major')}});
    }
  },
  {
    id: 'MR-L2', kind: 'explore', need: 4,
    title: 'Два маршрути від однієї тоніки.',
    lead: 'Ре мажор і ре мінор, соль мажор і соль мінор.',
    prompt: 'Почни з ре мажору.',
    options: [[62, 'major'], [62, 'minor'], [67, 'major'], [67, 'minor']].map(([t, m]) => ({
      id: `${t}${m}`, label: keyName(t, m), build: () => degrees(PHRASE, t, m),
      after: `${keyName(t, m)}: III — ${third(t, m)}, ${m === 'major' ? 'велика' : 'мала'} терція над тонікою.`
    })),
    picture: (api, frame, {choice}) => {
      const [t, m] = choice ? [Number(choice.slice(0, 2)), choice.slice(2)] : [62, 'major'];
      return view(degrees(PHRASE, t, m), t, m, {frame, marks: modeMarks(m), names: {1: tonicName(t, m), 3: third(t, m)}});
    }
  },
  {
    id: 'MR-L3', kind: 'choice', neutral: true,
    title: 'Без нот: та сама фраза, нова тоніка.',
    lead: 'Знайди тоніку, потім III ступінь.',
    listen: {label: 'Послухати', build: () => degrees(PHRASE, 65, 'minor', {bpm: 100})},
    options: OPTIONS, answer: 'minor',
    explain: () => `Тоніка Фа, над нею ${third(65, 'minor')} — мала терція. Мінор, хоч темп швидкий.`,
    art: (api, frame, {answered}) => (answered ? view(degrees(PHRASE, 65, 'minor'), 65, 'minor', {marks: modeMarks('minor'), names: {1: 'Фа', 3: third(65, 'minor')}})
      : picture({id: 'v5mrn', course: C, scene: SCENE, frame, neutral: 'Фраза без нот'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Спершу звучить тоніка. Сходинки видно.', tonic: true, show: true},
  {lead: 'Спершу звучить тоніка. Сходинки сховано.', tonic: true, show: false},
  {lead: 'Лише фраза. Знайди тоніку самостійно.', tonic: false, show: false}
];

function modeItem(id, it, {graded, mode: m}) {
  const t = it.tonic;
  const body = m.tonic ? [[1, 2], ...it.body] : it.body;
  const sc = degrees(body, t, it.mode, {bpm: it.bpm});
  return {
    id, kind: 'choice', graded, title: 'Мажор чи мінор?',
    lead: graded ? 'Нова тональність. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.mode,
    explain: () => `${keyName(t, it.mode)}: над тонікою ${tonicName(t, it.mode)} звучить ${third(t, it.mode)} — ${it.mode === 'major' ? 'велика' : 'мала'} терція.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, t, it.mode, {marks: modeMarks(it.mode), names: {1: tonicName(t, it.mode), 3: third(t, it.mode)}, caption: keyName(t, it.mode)});
      if (!graded && m.show) return view(sc, t, it.mode, {frame, staff: false, marks: {1: 'stable'}});
      return picture({id: 'v5mrn', course: C, scene: SCENE, frame, neutral: m.tonic && !graded ? 'Тоніка, потім фраза' : 'Фраза без нот'});
    }
  };
}

const guided = p => p.guided.map((it, i) => modeItem('MR-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => modeItem('MR-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: sort real fragments by mode ---------------- */

const FRAGMENTS = {
  ode: {key: 'odeToJoy', until: 8, title: 'Ода до радості', by: 'Л. ван Бетховен', mode: 'major', note: 'ре мажор: Ре–Фа♯'},
  mozart: {key: 'twinkle', until: 8, title: 'Тема K. 265', by: 'В. А. Моцарт', mode: 'major', note: 'до мажор: До–Мі'},
  frere: {key: 'frereJacques', until: 8, title: 'Frère Jacques', by: 'народна пісня', mode: 'major', note: 'до мажор: До–Мі'},
  elise: {key: 'furElise', staves: ['treble', 'bass'], until: 2.75, title: 'До Елізи', by: 'Л. ван Бетховен', mode: 'minor', note: 'ля мінор: Ля–До'},
  shchedryk: {key: 'shchedryk', until: 6, title: 'Щедрик', by: 'М. Леонтович', mode: 'minor', note: 'мінор: Соль–Сі♭'}
};
const LETTERS = ['А', 'Б', 'В', 'Г'];
const fragment = k => {
  const f = FRAGMENTS[k];
  return {...f, ...fromRepertoire(f.key, {staves: f.staves, until: f.until})};
};

function mission(p) {
  const items = p.fragments.map((k, i) => ({id: k, label: `Фрагмент ${LETTERS[i]}`, build: () => fragment(k).score}));
  return [{
    id: 'MR-M1', kind: 'sort', graded: true,
    title: 'Розклади справжні фрагменти за ладом.',
    lead: 'Послухай кожен фрагмент і поклади його до мажору чи мінору. Тоді перевір.',
    items,
    groups: [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}],
    answer: Object.fromEntries(p.fragments.map(k => [k, FRAGMENTS[k].mode])),
    explain: () => p.fragments.map((k, i) => `${LETTERS[i]} — «${FRAGMENTS[k].title}», ${FRAGMENTS[k].note}`).join('; ') + '.',
    picture: (api, frame, {result, playing}) => {
      if (!result) {
        const f = playing ? fragment(playing) : null;
        return picture({id: 'v5mrm', course: C, scene: 'stand', frame: f ? frame : null, events: f ? f.score.events : [], neutral: f ? 'Слухай тоніку і III' : 'Чотири фрагменти'});
      }
      return picture({id: 'v5mrm', course: C, scene: 'stand', events: [], minis: {items: p.fragments.map((k, i) => {
        const f = fragment(k);
        const top = f.score.events.filter(e => e.staff === 'treble');
        return {label: `${LETTERS[i]} · ${f.title}`, events: top, meter: f.meta.meter, bars: Math.max(1, Math.ceil(Math.max(...top.map(e => e.q + e.qd)) / (f.meta.meter[0] * 4 / f.meta.meter[1]))),
          fifths: f.meta.fifths, pickup: f.meta.pickup ?? 0, line: false, state: result.rows[k] ? 'right' : 'wrong'};
      })}});
    }
  }];
}

/* ---------------- plan ---------------- */

const BODIES = [[1, 2, 3, 2, 1, 3, 5, [1, 2]], [5, 4, 3, 2, 3, 1, [1, 2]], [1, 3, 5, 4, 3, 2, [1, 2]], [3, 4, 5, 3, 2, 3, [1, 2]]];
/** Six keys whose major and minor are both spelled without double accidentals. */
const TONICS = [62, 67, 64, 65, 69, 60];

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x35a);
  const minors = balanced(seed, 6, 0x35b);
  const tonics = shuffle(TONICS);
  const items = minors.map((minor, i) => ({
    tonic: tonics[i], mode: minor ? 'minor' : 'major', body: pick(BODIES),
    bpm: minor ? (r() < 0.5 ? 104 : 80) : (r() < 0.5 ? 54 : 80)
  }));
  return {
    items,
    guided: [{tonic: 62, mode: 'minor', body: BODIES[0], bpm: 80}, {tonic: 67, mode: 'major', body: BODIES[1], bpm: 60}, {tonic: 64, mode: 'minor', body: BODIES[2], bpm: 96}],
    fragments: shuffle([...shuffle(['ode', 'mozart', 'frere']).slice(0, 2), 'elise', 'shchedryk'])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'mode', practiceLabel: 'лад у різних тональностях', missionGraded: true,
  missionText: r => (r.missionCorrect ? 'усе розкладено правильно' : 'є помилки в розкладі'),
  piece: {title: 'K. 265 і «До Елізи»', by: 'В. А. Моцарт, Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перенести фразу на іншу тоніку й почути, що лад зберігається.',
    guided: 'Визначати лад спершу від почутої тоніки, потім без неї.',
    independent: 'Шість фраз у нових тональностях. Зараховується перша відповідь.',
    mission: 'Розкласти справжні фрагменти за ладом.',
    outro: 'Почути мажор і мінор у двох справжніх творах.'
  },
  help: {
    default: 'Знайди тоніку, звук спочинку фрази. Потім III ступінь: велика терція над тонікою — мажор, мала — мінор.',
    mission: 'Для кожного фрагмента: на якому звуці він спочиває, і який звук звучить на терцію вище?'
  },
  adviceWeak: 'Порада: не визначай лад за настроєм. Заспівай тоніку й третю сходинку над нею.'
});
