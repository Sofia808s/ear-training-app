/**
 * 4.3 «Збільшений і зменшений» (altered-triads) — V5 contract LESSONS/4_3 (ред. 2).
 * Build from the root upwards in thirds by note names. Diminished = minor
 * third + minor third, the outer notes a diminished fifth (B–D–F; natural on
 * VII of major). Augmented = major third + major third, an augmented fifth
 * (C–E–G♯, never C–E–A♭; natural on III of harmonic minor). Semitones only
 * check the spelling.
 * Lab: two separate steps — minor → lower the fifth = diminished; major →
 * raise the fifth = augmented. Lowering the fifth of a major triad is not
 * enough: the lower third stays major.
 * Composition: the outer fifth as a frame around two equal thirds.
 *
 * Close-up: Liszt's Faust Symphony and a Bach chorale VII° are not verified
 * yet, so the close-up is an authored cadence, labelled as such (register).
 */
import {defineLesson} from '../define.js';
import {picker, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {chord, blocks, brokenThenBlock, chordView, QUALITY_UK} from '../chords.js';

const ID = 'altered-triads';
const C = 4;
const SCENE = 'stand';
const OPTIONS = ['major', 'minor', 'dim', 'aug'].map(q => ({id: q, label: {major: 'Мажорний', minor: 'Мінорний', dim: 'Зменшений', aug: 'Збільшений'}[q]}));
const view = (sc, list, o = {}) => chordView(sc, list, {scene: SCENE, id: 'v5at', frameLabel: true, ...o});

/** C–E–G♭: not a triad of the four kinds (lower third major, upper diminished). */
const C_E_GB = {notes: [60, 64, 66], names: ['C4', 'E4', 'Gb4'], uk: ['До', 'Мі', 'Соль♭'], gaps: ['в.3', 'зм.3'], frame: 'зм.5', quality: 'none'};

/* ---------------- stories ---------------- */

function intro() {
  const cmaj = chord('C4', 'major'), cdim = chord('C4', 'dim'), caug = chord('C4', 'aug');
  const three = blocks([cmaj, cdim, caug], {length: 2, gap: 0.9});
  return story(ID, 'intro', [
    part('До–Мі–Соль: велика й мала терції, квінта чиста.', brokenThenBlock(cmaj), f => view(brokenThenBlock(cmaj), [cmaj], {frame: f}), {length: 8}),
    part('До–Мі♭–Соль♭: дві малі терції. Квінта зменшена.', brokenThenBlock(cdim), f => view(brokenThenBlock(cdim), [cdim], {frame: f}), {length: 8}),
    part('До–Мі–Соль♯: дві великі терції. Квінта збільшена.', brokenThenBlock(caug), f => view(brokenThenBlock(caug), [caug], {frame: f}), {length: 8}),
    part('Рамка-квінта змінилася, а терції стали *однаковими*.', three, f => view(three, [cmaj, cdim, caug], {frame: f, labels: ['мажорний', 'зменшений', 'збільшений']}), {length: 9})
  ]);
}

/** Authored cadence: I – IV – VII°6 – I in C, then C – C+ – F (G → G♯ → A). */
const CADENCE = [[48, 64, 67, 72], [53, 65, 69, 72], [50, 65, 71, 74], [48, 64, 72, 76]];
const CADENCE_NAMES = [['C3', 'E4', 'G4', 'C5'], ['F3', 'F4', 'A4', 'C5'], ['D3', 'F4', 'B4', 'D5'], ['C3', 'E4', 'C5', 'E5']];
const PASSING = [[48, 64, 67, 72], [48, 64, 68, 72], [53, 65, 69, 72]];
const PASSING_NAMES = [['C3', 'E4', 'G4', 'C5'], ['C3', 'E4', 'G#4', 'C5'], ['F3', 'F4', 'A4', 'C5']];

function outro() {
  const cad = blocks(CADENCE.map((notes, i) => ({notes, names: CADENCE_NAMES[i]})), {length: 1.4, gap: 0.15});
  const pas = blocks(PASSING.map((notes, i) => ({notes, names: PASSING_NAMES[i]})), {length: 1.4, gap: 0.15});
  const both = chain([cad, pas], 1.0);
  const base = {id: 'v5oat', course: C, scene: 'stand', title: 'Навчальний каданс', subtitle: AUTHORED};
  const staff = (sc, extra = {}) => ({events: sc.events, meter: [sc.events.length * 2, 4], bars: 1, showMeter: false, ...extra});
  const bdim = chord('B3', 'dim'), caug = chord('C4', 'aug');
  return story(ID, 'outro', [
    part('Каданс у До мажорі: перед тонікою — зменшений тризвук.', cad, f => picture({...base, frame: f, events: cad.events, staff: staff(cad, {progressive: true})}), {length: 7, tail: 1.4}),
    part('Тепер Соль піднімається через Соль♯ до Ля: збільшений тризвук.', pas, f => picture({...base, frame: f, events: pas.events, staff: staff(pas, {progressive: true})}), {length: 6, tail: 1.4}),
    part('Сі–Ре–Фа: дві малі терції. До–Мі–Соль♯: дві великі.', null, () => picture({...base, events: [],
      stack: {chords: [{...bdim, names: bdim.uk, label: 'зменшений (VII)'}, {...caug, names: caug.uk, label: 'збільшений'}]}, caption: 'Зменшена квінта Сі–Фа · збільшена квінта До–Соль♯'}), {length: 8}),
    part('Почуй обидва фрагменти ще раз.', both, f => picture({...base, frame: f, events: both.events,
      staff: {events: both.events.map((e, i) => ({...e, q: i * 2})), meter: [14, 4], bars: 1, showMeter: false, marks: {2: 'focus', 5: 'focus'}}}), {length: 12, tail: 1.6})
  ]);
}

/* ---------------- laboratory ---------------- */

const STEPS1 = {
  min: {label: 'Ре–Фа–Ля', c: chord('D4', 'minor'), after: 'Мінорний тризвук: мала терція внизу, велика вгорі, квінта чиста.'},
  dim: {label: 'Опусти Ля: Ре–Фа–Ля♭', c: chord('D4', 'dim'), after: 'Тепер обидві терції малі, а квінта Ре–Ля♭ зменшена. Це зменшений тризвук.'}
};
const STEPS2 = {
  maj: {label: 'До–Мі–Соль', c: chord('C4', 'major'), after: 'Мажорний тризвук: велика терція внизу, мала вгорі.'},
  aug: {label: 'Підніми Соль: До–Мі–Соль♯', c: chord('C4', 'aug'), after: 'Обидві терції великі, квінта До–Соль♯ збільшена. Пишемо Соль♯, бо третя нота — через терцію від Мі.'},
  wrong: {label: 'Опусти Соль: До–Мі–Соль♭', c: C_E_GB, after: 'Нижня терція лишилася великою: це не зменшений тризвук. Зменшений будуємо з мінорного.'}
};

const LAB = [
  {
    id: 'AT-L1', kind: 'explore', need: 2,
    title: 'Крок 1: з мінорного — зменшений.',
    lead: 'Опусти квінту мінорного тризвуку на півтон.',
    prompt: 'Почни з Ре–Фа–Ля.',
    options: Object.entries(STEPS1).map(([id, o]) => ({id, label: o.label, build: () => brokenThenBlock(o.c), after: o.after})),
    picture: (api, frame, {choice}) => {
      const c = STEPS1[choice ?? 'min'].c;
      return view(brokenThenBlock(c), [c], {frame, focus: [[2]]});
    }
  },
  {
    id: 'AT-L2', kind: 'explore', need: 3,
    title: 'Крок 2: з мажорного — збільшений.',
    lead: 'Підніми квінту мажорного тризвуку. І перевір, що буде, якщо її опустити.',
    prompt: 'Почни з До–Мі–Соль.',
    options: Object.entries(STEPS2).map(([id, o]) => ({id, label: o.label, build: () => brokenThenBlock(o.c), after: o.after})),
    picture: (api, frame, {choice}) => {
      const c = STEPS2[choice ?? 'maj'].c;
      return view(brokenThenBlock(c), [c], {frame, focus: [[2]]});
    }
  },
  {
    id: 'AT-L3', kind: 'choice', neutral: true,
    title: 'Напружено. Але чи зменшений?',
    lead: 'Чи однакові обидві терції?',
    listen: {label: 'Послухати', build: () => brokenThenBlock(chord('G3', 'dom7'))},
    options: [{id: 'dim', label: 'Зменшений тризвук'}, {id: 'other', label: 'Інший акорд'}], answer: 'other',
    explain: () => 'Соль–Сі–Ре–Фа: чотири звуки, а внизу велика терція. Напружений, але не зменшений тризвук.',
    art: (api, frame, {answered}) => (answered ? view(brokenThenBlock(chord('G3', 'dom7')), [chord('G3', 'dom7')], {frameLabel: false})
      : picture({id: 'v5atn', course: C, scene: SCENE, frame, neutral: 'Акорд розкладом і разом'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Обидві терції підписано.', show: 'gaps'},
  {lead: 'Видно лише рамку-квінту.', show: 'frame'},
  {lead: 'Лише слух. Будову покажемо після відповіді.', show: null}
];

function triadItem(id, it, {graded, mode: m}) {
  const c = chord(it.root, it.quality);
  const sc = brokenThenBlock(c);
  return {
    id, kind: 'choice', graded, title: 'Який тризвук?',
    lead: graded ? 'Нова висота. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.quality,
    explain: () => `${c.uk.join('–')}: ${c.gaps.join(' + ')}, квінта ${c.frame} — ${QUALITY_UK[it.quality]} тризвук.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, [c], {});
      if (!graded && m.show === 'gaps') return view(sc, [c], {frame, frameLabel: false});
      if (!graded && m.show === 'frame') return view(sc, [c], {frame, gaps: false, staffHidden: true});
      return picture({id: 'v5atn', course: C, scene: SCENE, frame, neutral: 'Акорд розкладом і разом'});
    }
  };
}

const guided = p => p.guided.map((it, i) => triadItem('AT-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => triadItem('AT-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the unusual chord ---------------- */

const PROGRESSIONS = [
  {title: 'До мажор', chords: [['C4', 'major'], ['F3', 'major'], ['B3', 'dim'], ['C4', 'major']], at: 2, where: 'VII ступінь мажору'},
  {title: 'Соль мажор', chords: [['G3', 'major'], ['C4', 'major'], ['F#3', 'dim'], ['G3', 'major']], at: 2, where: 'VII ступінь мажору'},
  {title: 'ля мінор', chords: [['A3', 'minor'], ['C4', 'aug'], ['F3', 'major'], ['E3', 'major']], at: 1, where: 'III ступінь гармонічного мінору'},
  {title: 'ре мінор', chords: [['D4', 'minor'], ['F3', 'aug'], ['G3', 'minor'], ['A3', 'major']], at: 1, where: 'III ступінь гармонічного мінору'}
];

function mission(p) {
  const out = [];
  p.progressions.forEach((k, n) => {
    const pr = PROGRESSIONS[k];
    const list = pr.chords.map(([r, q]) => chord(r, q));
    const sc = blocks(list, {length: 1.5, gap: 0.3});
    const odd = list[pr.at];
    out.push({
      id: `AT-M${n + 1}a`, kind: 'choice', graded: true, layout: 'positions',
      title: `${pr.title}: який акорд незвичний?`,
      lead: 'Чотири акорди. Три — мажорні чи мінорні, один — змінений.',
      listen: {label: 'Послухати', build: () => sc},
      options: list.map((_, i) => ({id: i, label: String(i + 1)})), answer: pr.at,
      explain: () => `Акорд ${pr.at + 1}: ${odd.uk.join('–')}. Його терції однакові.`,
      art: (api, frame, {answered}) => chordView(sc, list, {id: 'v5atm', scene: 'stand', title: pr.title, frame, hide: !answered, names: answered, gaps: false,
        labels: list.map((_, i) => String(i + 1)), states: list.map((_, i) => (answered && i === pr.at ? 'right' : null))})
    });
    out.push({
      id: `AT-M${n + 1}b`, kind: 'choice', graded: true,
      title: 'Розбери будову: який він?',
      lead: 'Послухай незвичний акорд окремо. Обидві терції малі чи великі?',
      listen: {label: `Акорд ${pr.at + 1}`, build: () => brokenThenBlock(odd)},
      options: [{id: 'dim', label: 'Зменшений'}, {id: 'aug', label: 'Збільшений'}], answer: odd.quality,
      explain: () => `${odd.uk.join('–')}: ${odd.gaps.join(' + ')}, квінта ${odd.frame}. ${odd.quality === 'dim' ? 'Зменшений' : 'Збільшений'} тризвук — ${pr.where}.`,
      art: (api, frame, {answered}) => (answered ? view(brokenThenBlock(odd), [odd], {}) : picture({id: 'v5atn', course: C, scene: SCENE, frame, neutral: 'Незвичний акорд'}))
    });
  });
  return out;
}

/* ---------------- plan ---------------- */

const ROOTS = {dim: ['B3', 'D4', 'E4', 'F#3', 'A3', 'C#4'], aug: ['C4', 'F3', 'G3', 'D4', 'Bb3', 'Eb4'], major: ['D4', 'G3', 'A3', 'F3'], minor: ['E4', 'G3', 'C4', 'A3']};

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x43a);
  const qualities = shuffle(['dim', 'aug', 'dim', 'aug', 'major', 'minor']);
  const items = qualities.map(quality => ({quality, root: pick(ROOTS[quality])}));
  return {
    items,
    guided: [{quality: 'dim', root: 'B3'}, {quality: 'aug', root: 'F3'}, {quality: pick(['dim', 'aug']), root: 'D4'}],
    progressions: shuffle([pick([0, 1]), pick([2, 3])])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'chords', practiceLabel: 'змінені тризвуки', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Навчальний каданс', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Побудувати зменшений з мінорного, а збільшений — з мажорного.',
    guided: 'Розпізнавати змінений тризвук, коли підписи зникають.',
    independent: 'Шість тризвуків від нових звуків. Зараховується перша відповідь.',
    mission: 'Знайти незвичний акорд у послідовності й розібрати його будову.',
    outro: 'Почути зменшений і збільшений тризвуки в кадансі.'
  },
  help: {
    default: 'Чи однакові обидві терції? Дві малі — зменшений, дві великі — збільшений.',
    mission: 'Слухай, де акорд звучить напружено й незвично, а потім заспівай його терції.'
  },
  adviceWeak: 'Порада: заспівай тризвук знизу вгору й порівняй два кроки. Однакові кроки — змінений тризвук.'
});
