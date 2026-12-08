/**
 * 4.6 «Септакорди» (seventh-chords) — V5 contract LESSONS/4_6.
 * Goal: tell D7 (major triad + minor seventh), maj7 (major triad + major
 * seventh) and m7 (minor triad + minor seventh). First the triad, then the
 * seventh above the root. Typical error: hearing maj7 as a wrong note.
 * Composition: four notes on the music stand — the triad stack with a fourth
 * block on top and the seventh frame.
 * Close-up: Satie, Gymnopédie No. 1 — G maj7 and D maj7 rocking (Mutopia text).
 */
import {defineLesson} from '../define.js';
import {picker, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {chord, blocks, brokenThenBlock, chordView} from '../chords.js';

const ID = 'seventh-chords';
const C = 4;
const SCENE = 'stand';
const TYPES = {dom7: 'Домінантсептакорд', maj7: 'Великий мажорний', min7: 'Малий мінорний'};
const OPTIONS = Object.entries(TYPES).map(([id, label]) => ({id, label}));
const TRIAD = {dom7: 'major', maj7: 'major', min7: 'minor'};
const SEVENTH = {dom7: 'мала септима', maj7: 'велика септима', min7: 'мала септима'};
const view = (sc, list, o = {}) => chordView(sc, list, {scene: SCENE, id: 'v5sc', frameLabel: true, ...o});
const describe = c => `${c.uk.join('–')}: ${TRIAD[c.quality] === 'major' ? 'мажорний' : 'мінорний'} тризвук і ${SEVENTH[c.quality]} над основою`;

/* ---------------- stories ---------------- */

function intro() {
  const d7 = chord('C4', 'dom7'), m7 = chord('C4', 'maj7'), mi7 = chord('C4', 'min7');
  const all = blocks([d7, m7, mi7], {length: 2, gap: 0.9});
  return story(ID, 'intro', [
    part('До–Мі–Соль і зверху Сі♭: домінантсептакорд.', brokenThenBlock(d7), f => view(brokenThenBlock(d7), [d7], {frame: f, focus: [[3]]}), {length: 8}),
    part('Той самий тризвук і Сі: великий мажорний септакорд.', brokenThenBlock(m7), f => view(brokenThenBlock(m7), [m7], {frame: f, focus: [[3]]}), {length: 8}),
    part('Мінорний тризвук і Сі♭: малий мінорний септакорд.', brokenThenBlock(mi7), f => view(brokenThenBlock(mi7), [mi7], {frame: f, focus: [[3]]}), {length: 8}),
    part('Спершу слухай тризвук, потім септиму над основою.', all, f => view(all, [d7, m7, mi7], {frame: f, labels: ['Д7', 'вел. маж.', 'мал. мін.']}), {length: 9})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('gymnopedie1', {staves: ['melody', 'chords', 'bass']});
  const ev = score.events;
  const mel = ev.filter(e => e.staff === 'melody').map(e => ({...e, q: e.q - 12}));
  const acc = ev.filter(e => e.staff !== 'melody' && e.q < 6);
  const base = {id: 'v5osc', course: C, scene: 'window', title: meta.title, subtitle: 'Е. Саті'};
  const g = chord('G3', 'maj7'), d = chord('D4', 'maj7');
  return story(ID, 'outro', [
    part('Саті, Гімнопедія №1. Бас і акорд гойдаються, потім вступає мелодія.', score, f => picture({...base, frame: f, events: ev,
      minis: {followFrame: true, items: [
        {label: 'Мелодія (з 5-го такту)', events: mel, meter: [3, 4], bars: 4, fifths: 2, line: false},
        {label: 'Бас і акорди, такти 1–2', events: acc, meter: [3, 4], bars: 2, fifths: 2, line: false, clef: 'bass'}
      ]}}), {length: 26, tail: 1.6}),
    part('Соль–Сі–Ре–Фа♯ і Ре–Фа♯–Ля–До♯: два великі мажорні септакорди.', null, () => picture({...base, events: [],
      stack: {chords: [{...g, names: g.uk, label: 'такт 1: Соль maj7'}, {...d, names: d.uk, label: 'такт 2: Ре maj7'}]}, caption: 'Мажорний тризвук + велика септима'}), {length: 8}),
    part('Почуй ще раз: м’яка «неправильна» нота — це септима, а не помилка.', score, f => picture({...base, frame: f, events: ev,
      stack: {chords: [{...g, names: g.uk, label: 'Соль maj7'}, {...d, names: d.uk, label: 'Ре maj7'}]}}), {length: 26, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const ADD = {
  triad: {label: 'Тризвук До–Мі–Соль', c: chord('C4', 'major'), after: 'Мажорний тризвук. Додамо четвертий звук.'},
  dom7: {label: '+ Сі♭', c: chord('C4', 'dom7'), after: 'Мала септима До–Сі♭: домінантсептакорд. Звучить і хоче рухатися далі.'},
  maj7: {label: '+ Сі', c: chord('C4', 'maj7'), after: 'Велика септима До–Сі: великий мажорний септакорд. М’яко, як «джазове» світло.'},
  min7: {label: 'Мінорний + Сі♭', c: chord('C4', 'min7'), after: 'Мінорний тризвук і мала септима: малий мінорний септакорд.'}
};

const D7_CONTEXT = chain([blocks([chord('G3', 'dom7')], {length: 1.8}), blocks([{notes: [60, 64, 67, 72], names: ['C4', 'E4', 'G4', 'C5']}], {length: 2})], 0.15);

const LAB = [
  {
    id: 'SC-L1', kind: 'explore', need: 4,
    title: 'Додай сьомий звук.',
    lead: 'Кожна кнопка — розкладом знизу, потім разом.',
    prompt: 'Почни з тризвуку.',
    options: Object.entries(ADD).map(([id, o]) => ({id, label: o.label, build: () => brokenThenBlock(o.c), after: o.after})),
    picture: (api, frame, {choice}) => {
      const c = ADD[choice ?? 'triad'].c;
      return view(brokenThenBlock(c), [c], {frame, focus: [c.notes.length > 3 ? [3] : []]});
    }
  },
  {
    id: 'SC-L2', kind: 'explore', need: 2,
    title: 'Домінантсептакорд у контексті.',
    lead: 'Соль–Сі–Ре–Фа хоче перейти в До мажор.',
    prompt: 'Почни з акорду окремо.',
    options: [
      {id: 'alone', label: 'Соль–Сі–Ре–Фа окремо', build: () => brokenThenBlock(chord('G3', 'dom7')), after: 'Мажорний тризвук Соль і мала септима Фа: домінантсептакорд.'},
      {id: 'resolve', label: 'Із переходом у До', build: () => D7_CONTEXT, after: 'Фа спускається до Мі, Сі піднімається до До. Напруга знайшла дім.'}
    ],
    picture: (api, frame, {choice}) => (choice === 'resolve'
      ? view(D7_CONTEXT, [chord('G3', 'dom7'), {notes: [60, 64, 67, 72], names: ['C4', 'E4', 'G4', 'C5'], uk: ['До', 'Мі', 'Соль', 'До'], gaps: ['в.3', 'м.3', 'ч.4'], frame: ''}], {frame, labels: ['Д7', 'тоніка']})
      : view(brokenThenBlock(chord('G3', 'dom7')), [chord('G3', 'dom7')], {frame}))
  },
  {
    id: 'SC-L3', kind: 'choice', neutral: true,
    title: 'Звучить незвично. Це помилка?',
    lead: 'Послухай тризвук під верхнім звуком.',
    listen: {label: 'Послухати', build: () => brokenThenBlock(chord('F3', 'maj7'))},
    options: [{id: 'maj7', label: 'Великий мажорний септакорд'}, {id: 'wrong', label: 'Фальшива нота'}], answer: 'maj7',
    explain: () => 'Фа–Ля–До — мажорний тризвук, а Мі над Фа — велика септима. Це не помилка, а великий мажорний септакорд.',
    art: (api, frame, {answered}) => (answered ? view(brokenThenBlock(chord('F3', 'maj7')), [chord('F3', 'maj7')], {}) : picture({id: 'v5scn', course: C, scene: SCENE, frame, neutral: 'Акорд'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Спершу тризвук, потім септакорд. Септиму підписано.', show: 'steps'},
  {lead: 'Відразу септакорд. Видно лише блоки.', show: 'blocks'},
  {lead: 'Лише слух. Будову покажемо після відповіді.', show: null}
];

function typeItem(id, it, {graded, mode: m}) {
  const c = chord(it.root, it.quality);
  const triad = chord(it.root, TRIAD[it.quality]);
  const sc = m.show === 'steps' ? chain([blocks([triad], {length: 1.6}), brokenThenBlock(c)], 0.8) : brokenThenBlock(c);
  return {
    id, kind: 'choice', graded, title: 'Який септакорд?',
    lead: graded ? 'Нова висота. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.quality,
    explain: () => `${describe(c)} — ${TYPES[it.quality].toLowerCase()}${it.quality === 'dom7' ? '' : ' септакорд'}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(brokenThenBlock(c), [c], {focus: [[3]]});
      if (!graded && m.show === 'steps') return view(sc, [c], {frame, focus: [[3]]});
      if (!graded && m.show === 'blocks') return view(sc, [c], {frame, names: false, gaps: false, frameLabel: false, staffHidden: true});
      return picture({id: 'v5scn', course: C, scene: SCENE, frame, neutral: 'Септакорд'});
    }
  };
}

const guided = p => p.guided.map((it, i) => typeItem('SC-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => typeItem('SC-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: three types, then where is the seventh ---------------- */

/** A spread voicing: root low, then fifth, seventh, third on top (the seventh is the 3rd sound). */
function spread(c) {
  const [r, t, f, s] = c.notes, [nr, nt, nf, ns] = c.names;
  const down = n => n.replace(/-?\d$/, d => String(Number(d) - 1));
  return {notes: [r - 12, f - 12, s - 12, t], names: [down(nr), down(nf), down(ns), nt], uk: [c.uk[0], c.uk[2], c.uk[3], c.uk[1]], gaps: [], frame: '', quality: c.quality};
}

function mission(p) {
  return p.mission.flatMap((it, n) => {
    const c = chord(it.root, it.quality);
    const sp = spread(c);
    const sc = blocks([sp], {arpeggio: true});
    return [
      {
        id: `SC-M${n + 1}a`, kind: 'choice', graded: true,
        title: n ? 'Новий приклад: який септакорд?' : 'Який септакорд у широкому розташуванні?',
        lead: 'Звуки розкладено широко. Знайди тризвук і септиму.',
        listen: {label: 'Послухати', build: () => chain([sc, blocks([sp], {length: 2})], 0.5)},
        options: OPTIONS, answer: it.quality,
        explain: () => `${describe(c)}.`,
        art: (api, frame, {answered}) => (answered ? view(blocks([c], {length: 2}), [c], {focus: [[3]]}) : picture({id: 'v5scm', course: C, scene: 'window', frame, neutral: 'Широкий септакорд'}))
      },
      {
        id: `SC-M${n + 1}b`, kind: 'choice', graded: true, layout: 'positions',
        title: 'Покажи септиму: який звук знизу?',
        lead: 'Звуки по черзі знизу вгору. Який із них — септима над басом?',
        listen: {label: 'Послухати знизу вгору', build: () => sc},
        options: sp.notes.map((_, i) => ({id: i, label: String(i + 1)})), answer: 2,
        explain: () => `Третій звук — ${sp.uk[2]}: ${SEVENTH[it.quality]} над басом ${sp.uk[0]}.`,
        art: (api, frame, {answered}) => chordView(sc, [sp], {id: 'v5scm2', scene: 'window', frame, hide: !answered, names: answered, gaps: false,
          focus: [answered ? [2] : []], labels: [answered ? 'септима — третій звук' : ''], clef: 'bass'})
      }
    ];
  });
}

/* ---------------- plan ---------------- */

const ROOTS = ['C4', 'D4', 'F3', 'G3', 'A3', 'Bb3', 'E4', 'Eb4'];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x46a);
  const types = shuffle(['dom7', 'maj7', 'min7', 'dom7', 'maj7', 'min7']);
  const roots = shuffle(ROOTS);
  const ok = (root, q) => { try { chord(root, q); return true; } catch { return false; } };
  const items = types.map((quality, i) => ({quality, root: ok(roots[i], quality) ? roots[i] : 'G3'}));
  const mt = shuffle(['dom7', 'maj7', 'min7']).slice(0, 2);
  return {
    items,
    guided: [{quality: 'dom7', root: 'G3'}, {quality: 'min7', root: 'D4'}, {quality: 'maj7', root: 'F3'}],
    mission: mt.map(quality => ({quality, root: pick(['C4', 'G3', 'F3', 'D4'])}))
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'chords', practiceLabel: 'три види септакордів', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Гімнопедія №1', by: 'Е. Саті'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Додати до тризвуку четвертий звук і почути нову якість.',
    guided: 'Розрізняти септакорди, коли сходинка «тризвук → септима» зникає.',
    independent: 'Шість септакордів від нових звуків. Зараховується перша відповідь.',
    mission: 'Визначити септакорд у широкому розташуванні й показати септиму.',
    outro: 'Почути великі мажорні септакорди в «Гімнопедії» Саті.'
  },
  help: {
    default: 'Який тризвук під септимою? Мажорний + мала септима — Д7; мажорний + велика — великий мажорний; мінорний + мала — малий мінорний.',
    mission: 'Слухай від баса. Септима — звук, що на тон або півтон нижчий за октаву від баса.'
  },
  adviceWeak: 'Порада: спершу визначи тризвук (мажорний чи мінорний), а тоді лише порівняй септиму з октавою.'
});
