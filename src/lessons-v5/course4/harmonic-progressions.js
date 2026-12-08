/**
 * 4.8 «Гармонічні послідовності» (harmonic-progressions) — V5 contract LESSONS/4_8.
 * Goal: hear T–S–D–T against T–S–D–D. Explanation: the functions T–S–D–T.
 * S01: C F G C / C F G G. Typical error: listening only to the melody — so
 * both progressions carry the same top line (it ends on the fifth, a tone of
 * both T and D); only the bass and the harmony tell them apart.
 * Composition: three functions as three stations — the cards are the
 * picture, the staves show the bass under them.
 *
 * Close-up: a Ukrainian folk song with a simple T–S–D harmonisation is the
 * owner's choice (not made yet), so the close-up is an authored
 * question-and-answer chorale, labelled as such (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line, makeScore, VELOCITY} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {functionsOf, fromFunctions, progression, harmonyView, keyTitle, voice} from '../harmony.js';

const ID = 'harmonic-progressions';
const C = 4;
const SCENE = 'shelf';
const OPTIONS = [{id: 'T', label: 'T–S–D–T'}, {id: 'D', label: 'T–S–D–D'}];
const view = (sc, items, o = {}) => harmonyView(sc, items, {scene: SCENE, id: 'v5hp', ...o});

/**
 * Top lines that end on the fifth of the key in both progressions (tone
 * indices per chord: T, S, D, last T | last D).
 */
const PATTERNS = {
  a: {T: 2, S: 1, D: 0, lastT: 2, lastD: 0},
  b: {T: 1, S: 0, D: 2, lastT: 2, lastD: 0}
};
const pair = (tonic, end, pattern = 'a') => {
  const pt = PATTERNS[pattern];
  return fromFunctions(tonic, ['T', 'S', 'D', end], [pt.T, pt.S, pt.D, end === 'T' ? pt.lastT : pt.lastD]);
};
const cardsOf = tonic => {
  const F = functionsOf(tonic);
  return {T: {label: 'T', sub: F.T.uk[0]}, S: {label: 'S', sub: F.S.uk[0]}, D: {label: 'D', sub: F.D.uk[0]}};
};

/* ---------------- stories ---------------- */

function intro() {
  const a = pair('C', 'T'), b = pair('C', 'D');
  const sa = progression(a), sb = progression(b);
  return story(ID, 'intro', [
    part('До — Фа — Соль — До: T, S, D і знову T.', sa, f => view(sa, a, {frame: f}), {length: 8}),
    part('До — Фа — Соль — Соль: остання станція — D.', sb, f => view(sb, b, {frame: f}), {length: 8}),
    part('Мелодія однакова: Соль — Ля — Соль — Соль. Різниться бас і останній акорд.', sb, f => view(sb, b, {frame: f, marks: {bass: {3: 'focus'}, upper: {3: 'focus'}}, caption: 'Бас: До чи Соль?'}), {length: 9})
  ]);
}

/** Authored chorale: a question T–S–D–D, an answer T–S–D–T (melody Мі–Фа–Ре–Ре | Мі–Фа–Ре–До). */
const Q = {fns: ['T', 'S', 'D', 'D', 'T', 'S', 'D', 'T'], tops: [1, 0, 2, 2, 1, 0, 2, 0]};
function chorale() {
  const items = fromFunctions('C', Q.fns, Q.tops).map((it, i) => ({...it, near: [76, 77, 74, 74, 76, 77, 74, 72][i]}));
  return {items, sc: progression(items, {length: 1.05, gap: 0.14, last: 2.2})};
}

function outro() {
  const {items, sc} = chorale();
  const base = {id: 'v5ohp', scene: 'stand', title: 'Питання й відповідь', subtitle: AUTHORED};
  const blank = Q.fns.map(() => '');
  return story(ID, 'outro', [
    part('Навчальний хорал із двох фраз. Послухай цілком.', sc, f => harmonyView(sc, items, {...base, frame: f, fns: blank, names: false}), {length: 11, tail: 1.6}),
    part('Мелодія двічі та сама: Мі — Фа — Ре… Перша фраза зупиняється на D, друга — на T.', null, () => harmonyView(sc, items, {...base,
      marks: {bass: {3: 'focus', 7: 'focus'}}, caption: 'Питання: T–S–D–D · Відповідь: T–S–D–T'}), {length: 9}),
    part('Почуй ще раз: питання — і відповідь удома.', sc, f => harmonyView(sc, items, {...base, frame: f, pull: {from: 6, to: 7, label: 'D → T'}}), {length: 11, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const STATIONS = {
  T: {label: 'T — тоніка', after: 'T — дім. Після встановлення тональності вона звучить як спокій.'},
  S: {label: 'S — субдомінанта', after: 'S — крок від дому: м’яке віддалення, ще без напруги.'},
  D: {label: 'D — домінанта', after: 'D — напруга: акорд тягне назад до T.'}
};
const station = (tonic, fn) => fromFunctions(tonic, ['T', 'T', fn], [0, 1, null]);

const ENDING = (prev, last) => {
  if (last === 'D') return 'Закінчення на D: фраза відкрита, чекає продовження.';
  if (last === 'S') return 'Закінчення на S: м’яко зависає, ще не вдома.';
  if (prev === 'D') return 'D → T: повне завершення.';
  if (prev === 'S') return 'S → T: м’яке завершення.';
  return 'Закінчення на T: фраза вдома.';
};
const describe = picks => {
  const start = picks[0] === 'T' ? '' : ' Почалося не з T, тому тональність установилася не одразу.';
  return `Твоя послідовність: ${picks.join('–')}. ${ENDING(picks.at(-2), picks.at(-1))}${start}`;
};

function freeBuild(id, tonic, {fixedFirst = false} = {}) {
  const cards = cardsOf(tonic);
  const items = picks => fromFunctions(tonic, picks.map(x => x ?? 'T'));
  return {
    id, kind: 'harmonize',
    title: fixedFirst ? `Тепер у ${keyTitle(tonic).replace(' мажор', ' мажорі')}.` : 'Склади прогресію з карток.',
    lead: fixedFirst ? 'Перша картка — T. Обери три наступні й послухай.' : 'Чотири місця, три картки. Будь-яка послідовність — дослід, не тест.',
    hint: 'Поклади картку на кожне місце. Кожен акорд звучить одразу.',
    cards,
    slots: [1, 2, 3, 4].map(n => ({label: `Акорд ${n}`, cards: ['T', 'S', 'D'], ...(fixedFirst && n === 1 ? {fixed: 'T'} : {})})),
    preview: (api, i, fn) => {
      const v = voice(functionsOf(tonic)[fn], 0, 70);
      return makeScore([{at: 0, duration: 1.2, notes: [v.bass.midi, ...v.upper.map(x => x.midi)], velocity: VELOCITY.melody, chord: i, q: 0, qd: 2, index: 0}], 1.4);
    },
    build: (api, picks) => progression(items(picks)),
    explain: (api, picks) => describe(picks),
    picture: (api, frame, {picks}) => {
      const it = items(picks), sc = progression(it);
      return view(sc, it, {frame, fns: picks.map(x => x ?? '?'), names: true, hideNotes: picks.some(x => !x)});
    }
  };
}

const LAB = [
  {
    id: 'HP-L1', kind: 'explore', need: 3,
    title: 'Три станції в До мажорі.',
    lead: 'Спершу двічі звучить T — тональність. Потім станція, яку ти обереш.',
    prompt: 'Обери станцію.',
    options: Object.entries(STATIONS).map(([fn, o]) => ({id: fn, label: o.label, build: () => progression(station('C', fn)), after: o.after})),
    picture: (api, frame, {choice}) => {
      const items = station('C', choice ?? 'T'), sc = progression(items);
      return view(sc, items, {frame, fns: ['T', 'T', choice ?? '?'], hideNotes: !choice});
    }
  },
  freeBuild('HP-L2', 'C'),
  freeBuild('HP-L3', 'G', {fixedFirst: true})
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Перші три станції підписано. Остання — під знаком питання.', show: 'cards'},
  {lead: 'Видно лише ноти. Порівняй бас останнього акорду з першим.', show: 'notes'},
  {lead: 'Лише слух. Станції покажемо після відповіді.', show: null}
];

function progressionItem(id, it, {graded, mode: m}) {
  const items = pair(it.key, it.end, it.pattern), sc = progression(items);
  const last = items.at(-1).c;
  const topName = items.at(-1).c.uk[[PATTERNS[it.pattern].lastT, PATTERNS[it.pattern].lastD][it.end === 'T' ? 0 : 1]];
  return {
    id, kind: 'choice', graded, title: `${keyTitle(it.key)}: яка послідовність?`,
    lead: graded ? 'Нова тональність. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer: it.end,
    explain: () => `T–S–D–${it.end}: останній акорд — ${last.uk[0]}${it.end === 'T' ? ', як перший' : ', а не тоніка'}. Мелодія в обох закінчується на ${topName}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, items, {marks: {bass: {3: 'focus'}}});
      if (!graded && m.show === 'cards') return view(sc, items, {frame, fns: ['T', 'S', 'D', '?']});
      if (!graded && m.show === 'notes') return view(sc, items, {frame, fns: ['', '', '', ''], names: false});
      return view(sc, items, {frame, fns: ['', '', '', ''], names: false, hideNotes: true});
    }
  };
}

const guided = p => p.guided.map((it, i) => progressionItem('HP-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => progressionItem('HP-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: harmonise a melody ---------------- */

/** Melodies as scale degrees; each degree lists the functions whose triad contains it. */
const MELODIES = [[5, 6, 5, 1], [1, 1, 7, 1], [1, 6, 5, 5], [3, 4, 5, 5]];
const HOLDS = {1: ['T', 'S'], 2: ['D'], 3: ['T'], 4: ['S'], 5: ['T', 'D'], 6: ['S'], 7: ['D']};
const SEMI = [0, 2, 4, 5, 7, 9, 11];
const TONIC_MIDI = {C: 60, G: 67, F: 65, D: 62};

/** Melody heights: each degree placed in E4–F5, nearest the previous note. */
function melodyMidi(tonic, degrees) {
  let prev = 70;
  return degrees.map(d => {
    const pc = (TONIC_MIDI[tonic] + SEMI[d - 1]) % 12;
    let best = null;
    for (let m = 64; m <= 77; m++) if (m % 12 === pc && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m;
    prev = best;
    return best;
  });
}

function harmonizeStep(id, tonic, degrees, n) {
  const F = functionsOf(tonic), cards = cardsOf(tonic);
  const mel = melodyMidi(tonic, degrees);
  const noteName = (d, i) => {
    const c = F[HOLDS[d][0]];
    return c.uk[c.notes.findIndex(m => m % 12 === mel[i] % 12)];
  };
  const toneOf = (fn, i) => F[fn].notes.findIndex(m => m % 12 === mel[i] % 12);
  const items = picks => picks.map((fn, i) => ({c: F[fn ?? HOLDS[degrees[i]][0]], fn: fn ?? HOLDS[degrees[i]][0], top: toneOf(fn ?? HOLDS[degrees[i]][0], i), near: mel[i]}));
  const melody = line(mel.map(m => [m, 2]), {bpm: 66});
  return {
    id, kind: 'harmonize',
    title: n === 1 ? `Гармонізуй мелодію (${keyTitle(tonic)})` : `Ще одна мелодія (${keyTitle(tonic)})`,
    lead: 'Під кожною нотою — лише ті функції, що її містять. Обери, послухай і збережи свій варіант.',
    hint: 'Обери функцію під кожною нотою. Акорд звучить разом із нотою мелодії.',
    melody: {label: 'Послухати мелодію', build: () => melody, hint: 'Спершу послухай мелодію: чотири ноти.'},
    cards,
    slots: degrees.map((d, i) => ({label: `Нота ${i + 1} · ${noteName(d, i)}`, cards: HOLDS[d]})),
    preview: (api, i, fn) => {
      const v = voice(F[fn], toneOf(fn, i), mel[i]);
      return makeScore([{at: 0, duration: 1.3, notes: [v.bass.midi, ...v.upper.map(x => x.midi)], velocity: VELOCITY.melody, chord: i, q: 0, qd: 2, index: 0}], 1.5);
    },
    build: (api, picks) => progression(items(picks), {length: 1.25}),
    explain: (api, picks) => `${describe(picks)} Мелодія та сама — гармонію обрано тобою.`,
    picture: (api, frame, {picks, playing}) => {
      if (playing === 'melody') {
        return picture({id: 'v5hpml', course: C, scene: 'table', frame, events: melody.events, title: 'Мелодія',
          staff: {events: melody.events, meter: [8, 4], bars: 1, showMeter: false}});
      }
      const it = items(picks), sc = progression(it, {length: 1.25});
      return harmonyView(sc, it, {id: 'v5hpm', scene: 'table', frame, fns: picks.map(x => x ?? '?'), marks: {}, hideNotes: false,
        caption: picks.some(x => !x) ? 'Ноти мелодії вже на місці; акорди — твій вибір' : ''});
    }
  };
}

const mission = p => p.mission.map((m, i) => harmonizeStep(`HP-M${i + 1}`, m.key, MELODIES[m.melody], i + 1));

/* ---------------- plan ---------------- */

const KEYS = ['A', 'Bb', 'Eb', 'E', 'Ab', 'B'];  // guided uses G, F, D; independent keys are new

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x48b);
  const keys = shuffle(KEYS);
  const ends = shuffle(['T', 'T', 'T', 'D', 'D', 'D']);
  const g = shuffle(['T', 'D']);
  const mel = shuffle([0, 1, 2, 3]);
  return {
    items: ends.map((end, i) => ({key: keys[i], end, pattern: pick(['a', 'b'])})),
    guided: [{key: 'G', end: 'D', pattern: 'a'}, {key: 'F', end: g[0], pattern: 'b'}, {key: 'D', end: g[1], pattern: pick(['a', 'b'])}],
    mission: [{key: 'C', melody: mel[0]}, {key: pick(['G', 'F', 'D']), melody: mel[1]}]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'harmony', practiceLabel: 'гармонічні послідовності', missionGraded: false,
  creativeLabel: 'Гармонізація мелодії',
  piece: {title: 'Питання й відповідь', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути три станції T, S, D і скласти з них власну прогресію.',
    guided: 'Розрізняти T–S–D–T і T–S–D–D, коли підписи зникають.',
    independent: 'Шість прогресій у нових тональностях. Зараховується перша відповідь.',
    mission: 'Гармонізувати мелодію функціями T, S, D. Творчість без балів.',
    outro: 'Почути питання й відповідь у гармонії: D і T наприкінці фраз.'
  },
  help: {
    default: 'Послухай останній акорд відносно першого. Той самий — T. Інший і напружений — D.',
    mission: 'Під нотою може стояти кілька функцій. Послухай обидві й обери ту, що тобі ближча.'
  },
  adviceWeak: 'Порада: слухай не мелодію, а бас. Заспівай першу басову ноту й порівняй з останньою.'
});
