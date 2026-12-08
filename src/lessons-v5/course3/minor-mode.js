/**
 * 3.4 «Мінор» (minor-mode) — V5 contract LESSONS/3_4.
 * Goal: hear the natural minor compared with major. The same tonic, another
 * III (and VI, VII). The learner switches major/minor from one tonic and
 * listens without emotional labels.
 * Composition: another configuration of the same ladder — the III, VI and VII
 * steps sit lower and are marked.
 *
 * Typical error: a slow major taken for minor; the independent set mixes
 * slow majors and quick minors.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, compare, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {degrees, inKey, keyName, tonicName, tonalView, scaleScore, brokenTriad, degreeMidi, MINOR_MARKS} from '../tonal.js';

const ID = 'minor-mode';
const C = 3;
const SCENE = 'shelf';
const OPTIONS = [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}];
const view = (sc, tonic, mode, o = {}) => tonalView(sc, tonic, mode, {scene: SCENE, id: 'v5mn', ...o});
const third = (tonic, mode) => nameOf(degreeMidi(tonic, 3, mode));

/* ---------------- stories ---------------- */

function intro() {
  const t = 60;
  return story(ID, 'intro', [
    part('Гама до мінор: та сама тоніка До, інші сходинки.', scaleScore(t, 'minor'), f => view(scaleScore(t, 'minor'), t, 'minor', {frame: f, marks: MINOR_MARKS}), {length: 8}),
    part('Третя сходинка — Мі♭: від тоніки мала терція.', brokenTriad(t, 'minor'), f => view(brokenTriad(t, 'minor'), t, 'minor', {frame: f, marks: {1: 'stable', 3: 'focus'}}), {length: 7}),
    part('Нижчі ще VI і VII: Ля♭ і Сі♭. Це *натуральний мінор*.', degrees([5, 6, 7, [8, 2]], t, 'minor'), f => view(degrees([5, 6, 7, [8, 2]], t, 'minor'), t, 'minor', {frame: f, marks: MINOR_MARKS}), {length: 7}),
    part('Мажор і мінор від До: спільна тоніка, різна III.', null, () => view(brokenTriad(t, 'minor'), t, 'minor', {marks: {3: 'focus'}, caption: 'До мажор: До–Мі–Соль · до мінор: До–Мі♭–Соль'}), {length: 6})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('shchedryk', {bpm: 84});
  const ev = score.events.map(e => ({...e, degree: {67: 1, 69: 2, 70: 3}[e.notes[0]]}));
  return closeUp({
    lesson: ID, course: C, scene: 'window', title: meta.title, subtitle: 'М. Леонтович',
    score: {...score, events: ev}, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай мотив «Щедрика».',
    feature: {
      text: 'Мотив кружляє навколо Сі♭ і спускається на Соль. Над тонікою — мала терція.',
      staff: {brackets: [{a: 3, b: 4, label: 'м.3'}]},
      ladder: {count: 8, marks: {1: 'stable', 3: 'focus'}, names: {1: 'Соль', 3: 'Сі♭'}},
      caption: 'Соль–Сі♭: мала терція над тонікою — мінорна III.'
    },
    again: 'Почуй мотив ще раз: мінор без жодного «сумного» ярлика.'
  });
}

/* ---------------- laboratory ---------------- */

const SWITCH = {
  majS: {label: 'Гама До мажор', mode: 'major', build: m => scaleScore(60, m)},
  minS: {label: 'Гама до мінор', mode: 'minor', build: m => scaleScore(60, m)},
  majT: {label: 'Тризвук мажор', mode: 'major', build: m => brokenTriad(60, m)},
  minT: {label: 'Тризвук мінор', mode: 'minor', build: m => brokenTriad(60, m)}
};
const AFTER = {
  majS: 'Мажор: III — Мі, VI — Ля, VII — Сі.',
  minS: 'Мінор: III — Мі♭, VI — Ля♭, VII — Сі♭. Тоніка та сама.',
  majT: 'До–Мі–Соль: велика терція внизу.',
  minT: 'До–Мі♭–Соль: мала терція внизу. Квінта До–Соль не змінилася.'
};

const PHRASE = [5, 3, 4, 2, 3, 1, 2, 7, [8, 2]];

const LAB = [
  {
    id: 'MN-L1', kind: 'explore', need: 4,
    title: 'Перемкни мажор і мінор.',
    lead: 'Тоніка — До. Слухай сходинки, а не настрій.',
    prompt: 'Почни з гами До мажор.',
    options: Object.entries(SWITCH).map(([id, o]) => ({id, label: o.label, build: () => o.build(o.mode), after: AFTER[id]})),
    picture: (api, frame, {choice}) => {
      const o = SWITCH[choice ?? 'majS'];
      return view(o.build(o.mode), 60, o.mode, {frame, marks: o.mode === 'minor' ? MINOR_MARKS : {1: 'stable'}});
    }
  },
  {
    id: 'MN-L2', kind: 'explore', need: 2,
    title: 'Та сама фраза — дві III.',
    lead: 'Змінюється лише третя сходинка (і нижні VI, VII).',
    prompt: 'Почни з мажорного варіанта.',
    options: [
      {id: 'major', label: 'Фраза в мажорі', build: () => degrees(PHRASE, 60, 'major'), after: 'Мажор: Мі, Ля, Сі.'},
      {id: 'minor', label: 'Фраза в мінорі', build: () => degrees(PHRASE, 60, 'minor'), after: 'Мінор: Мі♭, Ля♭, Сі♭. Контур той самий, лад інший.'}
    ],
    picture: (api, frame, {choice}) => view(degrees(PHRASE, 60, choice ?? 'major'), 60, choice ?? 'major', {frame, marks: choice === 'minor' ? MINOR_MARKS : {}})
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Третю сходинку позначено: слухай її.', show: 'ladder'},
  {lead: 'Позначено лише тоніку.', show: 'tonic'},
  {lead: 'Лише слухом.', show: null}
];

function modeItem(id, it, {graded, mode: m}) {
  const t = it.tonic;
  const sc = inKey(degrees(it.body, t, it.mode, {bpm: it.bpm}), t, it.mode);
  return {
    id, kind: 'choice', graded, title: 'Мажор чи мінор?',
    lead: graded ? `Тоніка — ${tonicName(t, it.mode)}. Зараховується перша відповідь.` : `Тоніка — ${tonicName(t, it.mode)}. ${m.lead}`,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.mode,
    explain: () => `III — ${third(t, it.mode)}: ${it.mode === 'major' ? 'велика терція над тонікою, мажор' : 'мала терція над тонікою, мінор'}${it.bpm < 60 && it.mode === 'major' ? ' — хоч і повільно' : it.bpm > 90 && it.mode === 'minor' ? ' — хоч і швидко' : ''}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, t, it.mode, {marks: it.mode === 'minor' ? MINOR_MARKS : {3: 'focus'}, caption: keyName(t, it.mode)});
      if (!graded && m.show === 'ladder') return view(sc, t, it.mode, {frame, staff: false, marks: {1: 'stable', 3: 'focus'}});
      if (!graded && m.show === 'tonic') return view(sc, t, it.mode, {frame, staff: false, numbers: false, marks: {1: 'stable'}});
      return picture({id: 'v5mnn', course: C, scene: SCENE, frame, neutral: 'Акорди, потім фраза'});
    }
  };
}

const guided = p => p.guided.map((it, i) => modeItem('MN-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => modeItem('MN-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: which variant is the minor one? ---------------- */

/** Frère Jacques (C major, verified tune) and two teaching variants: one with minor III, one with changed rhythm. */
const FRERE = [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, [5, 2], 3, 4, [5, 2]];
const FRERE_RHYTHM = [[1, 1.5], [2, 0.5], [3, 1], [1, 1], [1, 1.5], [2, 0.5], [3, 1], [1, 1], 3, 4, [5, 2], 3, 4, [5, 2]];

function mission(p) {
  const variants = {
    major: {score: degrees(FRERE, 60, 'major', {bpm: 96}), text: 'оригінал у мажорі'},
    minor: {score: degrees(FRERE, 60, 'minor', {bpm: 96}), text: 'мінорна зміна: Мі♭ замість Мі'},
    rhythm: {score: degrees(FRERE_RHYTHM, 60, 'major', {bpm: 96}), text: 'змінено ритм, лад той самий — мажор'}
  };
  const order = p.order;
  const labels = ['Варіант А', 'Варіант Б', 'Варіант В'];
  const answer = order.indexOf('minor');
  return [{
    id: 'MN-M1', kind: 'choice', graded: true,
    title: 'Frère Jacques: який варіант мінорний?',
    lead: 'Три варіанти пісні. Лише в одному змінено лад.',
    listen: {label: 'Послухати', build: () => compare(order.map((k, i) => ({label: labels[i], score: variants[k].score}))), split: true},
    options: order.map((k, i) => ({id: i, label: labels[i]})), answer,
    explain: () => order.map((k, i) => `${labels[i]} — ${variants[k].text}`).join('; ') + '.',
    art: (api, frame, {answered}) => picture({id: 'v5mnm', course: C, scene: 'stand', frame, events: [], title: 'Frère Jacques', subtitle: 'народна пісня · навчальні варіанти',
      minis: answered ? {items: order.map((k, i) => ({label: labels[i], events: variants[k].score.events, line: false, meter: [4, 4], bars: 4, fifths: 0,
        marks: Object.fromEntries(variants[k].score.events.map((e, j) => [j, k === 'minor' && e.degree === 3 ? 'focus' : null]).filter(x => x[1])),
        state: k === 'minor' ? 'right' : null}))} : null,
      neutral: answered ? undefined : 'Три варіанти'})
  }];
}

/* ---------------- plan ---------------- */

const BODIES = [[1, 2, 3, 2, 1, 3, 5, [1, 2]], [5, 4, 3, 2, 3, 1, [1, 2]], [1, 3, 5, 4, 3, 2, [1, 2]], [5, 6, 5, 3, 4, 2, [1, 2]]];
const TONICS = [60, 62, 64, 65, 67, 69, 57];

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x34a);
  const minors = balanced(seed, 6, 0x34b);
  const tonics = shuffle(TONICS);
  const items = minors.map((minor, i) => ({
    tonic: tonics[i], mode: minor ? 'minor' : 'major', body: pick(BODIES),
    bpm: minor ? (r() < 0.5 ? 100 : 76) : (r() < 0.5 ? 52 : 76)
  }));
  return {
    items,
    guided: [{tonic: 60, mode: 'minor', body: BODIES[0], bpm: 72}, {tonic: 62, mode: 'major', body: BODIES[1], bpm: 54}, {tonic: 69, mode: 'minor', body: BODIES[2], bpm: 96}],
    order: shuffle(['major', 'minor', 'rhythm'])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'mode', practiceLabel: 'мажор і мінор', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Щедрик', by: 'М. Леонтович'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Перемикати мажор і мінор від однієї тоніки.',
    guided: 'Розрізняти лад, коли позначки сходинок зникають.',
    independent: 'Шість фраз від різних тонік і в різних темпах. Зараховується перша відповідь.',
    mission: 'Знайти мінорний варіант знайомої пісні.',
    outro: 'Почути мінорну III у «Щедрику».'
  },
  help: {
    default: 'Порівняй третій ступінь з мажорним варіантом: він нижчий на півтон — це мінор.',
    mission: 'Слухай третій звук пісні: Мі чи Мі♭? Ритм не змінює лад.'
  },
  adviceWeak: 'Порада: заспівай тоніку і третю сходинку в мажорі, потім опусти її на півтон. Так звучить мінор.'
});
