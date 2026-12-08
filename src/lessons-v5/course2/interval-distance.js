/**
 * 2.1 «Знайомство з інтервалами» (interval-distance) — V5 contract LESSONS/2_1.
 * Goal: compare a smaller and a larger distance between two concrete notes.
 * An interval is the distance between two notes; a bracket joins exactly them.
 * Composition: two arcs (brackets) over the keys — a staff on the music desk
 * and the keyboard under it.
 *
 * Typical error: a higher first note seems a «bigger» interval. The A/B pairs
 * start from different heights on purpose: in half of them the wider pair
 * starts lower.
 */
import {defineLesson} from '../define.js';
import {line, picker, balanced, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {ivScore, ivView, pairsView, comparePairs, keyWindow, isWhite} from '../intervals.js';

const ID = 'interval-distance';
const C = 2;
const SCENE = 'stand';

/** Width in plain words: how many white keys the bracket covers (both ends included). */
const whiteSpan = (a, b) => {
  let n = 0;
  for (let m = Math.min(a, b); m <= Math.max(a, b); m++) if (isWhite(m)) n++;
  return n;
};
const spanText = (a, b) => `${nameOf(a)}–${nameOf(b)}`;
const WORDS = {2: 'дві білі клавіші', 3: 'три білі клавіші', 4: 'чотири білі клавіші', 5: 'п’ять білих клавіш', 6: 'шість білих клавіш', 7: 'сім білих клавіш'};

/* ---------------- stories ---------------- */

function intro() {
  const near = ivScore(60, 62), far = ivScore(60, 67);
  return story(ID, 'intro', [
    part('Два звуки: До і Ре. Відстань між ними маленька.', near, f => ivView(60, 62, {frame: f, names: true, scene: SCENE, id: 'v5id1'}), {length: 6}),
    part('До і Соль: відстань набагато більша.', far, f => ivView(60, 67, {frame: f, names: true, scene: SCENE, id: 'v5id1'}), {length: 6}),
    part('Відстань між двома нотами — це *інтервал*. Дужка з’єднує саме ці ноти.', far, f => ivView(60, 67, {frame: f, names: true, label: 'інтервал', scene: SCENE, id: 'v5id1'}), {length: 7}),
    part('Ширша дужка — ширший інтервал. Порівняй обидві.', null, () => pairsView(comparePairs([{label: 'А', a: 60, b: 62}, {label: 'Б', a: 60, b: 67}]), {labels: ['вузько', 'широко'], keys: true, scene: SCENE}), {length: 6}),
    part('Слухай відстань, а не висоту першого звука.', null, () => pairsView(comparePairs([{label: 'А', a: 67, b: 69}, {label: 'Б', a: 60, b: 65}]), {labels: ['вузько', 'ширше'], keys: true, scene: SCENE}), {length: 6})
  ]);
}

function outro() {
  // Frère Jacques: the widest moves are the falls and rises До–Соль at the end («дін-дан-дон»).
  const {score, meta} = fromRepertoire('frereJacques', {bpm: 100});
  const ev = score.events;
  const moves = ev.slice(1).map((e, i) => ({a: i, b: i + 1, d: Math.abs(e.notes[0] - ev[i].notes[0])}));
  const widest = Math.max(...moves.map(m => m.d));
  return closeUp({
    lesson: ID, course: C, scene: 'window', title: meta.title, subtitle: 'французька народна пісня',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай пісню «Frère Jacques» до кінця.',
    feature: {
      text: 'Найширші переходи — у самому кінці: До → Соль униз і назад.',
      staff: {brackets: moves.filter(m => m.d === widest).map(m => ({a: m.a, b: m.b, label: 'найширше', below: true}))},
      caption: 'Решта переходів вужчі: сусідні звуки або через одну ноту.'
    },
    again: 'Почуй, як широкі «дзвони» завершують пісню.'
  });
}

/* ---------------- laboratory ---------------- */

const STRETCH = [
  {id: 're', b: 62, label: 'Верхня нота: Ре'},
  {id: 'mi', b: 64, label: 'Вище: Мі'},
  {id: 'sol', b: 67, label: 'Ще вище: Соль'},
  {id: 'la', b: 69, label: 'Найвище: Ля'}
];

const LAB = [
  {
    id: 'ID-L1', kind: 'explore', need: 3,
    title: 'Розтягни інтервал.',
    lead: 'Нижня нота — До. Піднімай верхню й дивись, як розтягується дужка.',
    prompt: 'Почни з Ре, потім піднімай верхню ноту.',
    options: STRETCH.map(o => ({
      id: o.id, label: o.label, build: () => ivScore(60, o.b),
      after: `До–${nameOf(o.b)}: дужка охоплює ${WORDS[whiteSpan(60, o.b)]}. ${o.b > 64 ? 'Відстань широка.' : 'Відстань невелика.'}`
    })),
    picture: (api, frame, {choice}) => {
      const o = STRETCH.find(x => x.id === choice) ?? STRETCH[0];
      return ivView(60, o.b, {frame, names: true, label: choice ? spanText(60, o.b) : null, scene: SCENE, id: 'v5idl'});
    }
  },
  labCompare('ID-L2', {a: [62, 64], b: [62, 69]}, {
    title: 'Яка пара ширша?',
    lead: 'Дужки показують обидві відстані. Послухай пару А і пару Б.',
    brackets: true,
    text: 'Пара Б ширша: від Ре до Ля дужка охоплює набагато більше клавіш.'
  }),
  labCompare('ID-L3', {a: [69, 71], b: [60, 65]}, {
    title: 'А тепер без дужок.',
    lead: 'Пара А звучить вище. Але чи вона ширша?',
    brackets: false,
    text: 'Ширша пара Б: До–Фа. Пара А вища, але її звуки — сусіди.'
  })
];

function labCompare(id, {a, b}, o) {
  const pairs = [{label: 'Пара А', a: a[0], b: a[1]}, {label: 'Пара Б', a: b[0], b: b[1]}];
  const answer = Math.abs(a[1] - a[0]) > Math.abs(b[1] - b[0]) ? 'A' : 'B';
  return {
    id, kind: 'choice', neutral: true, title: o.title, lead: o.lead,
    listen: {label: 'Послухати', build: () => comparePairs(pairs), split: true},
    options: [{id: 'A', label: 'Ширша пара А'}, {id: 'B', label: 'Ширша пара Б'}], answer,
    explain: () => o.text,
    art: (api, frame, {answered}) => pairsView(comparePairs(pairs), {frame, keys: true, scene: SCENE, id: 'v5idc', labels: o.brackets || answered ? ['А', 'Б'] : null})
  };
}

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Обидві дужки видно.', labels: true, notes: true},
  {lead: 'Ноти видно, дужок немає.', labels: false, notes: true},
  {lead: 'Лише слухом. Ноти й дужки з’являться після відповіді.', labels: false, notes: false}
];

function compareItem(id, it, {graded, mode}) {
  const pairs = [{label: 'Пара А', a: it.A[0], b: it.A[1]}, {label: 'Пара Б', a: it.B[0], b: it.B[1]}];
  const wa = Math.abs(it.A[1] - it.A[0]), wb = Math.abs(it.B[1] - it.B[0]);
  const answer = wa > wb ? 'A' : 'B';
  const [wide, narrowPair] = answer === 'A' ? [it.A, it.B] : [it.B, it.A];
  const higherNarrow = Math.min(...narrowPair) > Math.min(...wide);
  return {
    id, kind: 'choice', graded, title: 'Яка пара ширша?',
    lead: graded ? 'Зараховується перша відповідь.' : mode.lead,
    listen: {label: 'Послухати', build: () => comparePairs(pairs), split: true},
    options: [{id: 'A', label: 'Ширша пара А'}, {id: 'B', label: 'Ширша пара Б'}], answer,
    explain: () => `Ширша пара ${answer === 'A' ? 'А' : 'Б'}: ${spanText(...wide)}. ${higherNarrow ? `Пара ${spanText(...narrowPair)} звучить вище, але вужча.` : `${spanText(...narrowPair)} — вужча відстань.`}`,
    art: (api, frame, {answered}) => (answered || mode.notes
      ? pairsView(comparePairs(pairs), {frame, keys: answered, scene: SCENE, id: 'v5idg', labels: answered || mode.labels ? ['А', 'Б'] : null})
      : picture({id: 'v5idn', course: C, scene: SCENE, frame, neutral: 'Дві пари звуків'}))
  };
}

const guided = p => p.guided.map((it, i) => compareItem('ID-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => compareItem('ID-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the widest move in a phrase ---------------- */

const PHRASES = [
  [60, 62, 64, 69, 67],
  [67, 65, 64, 62, 67],
  [64, 65, 67, 60, 62],
  [72, 71, 69, 67, 60]
];

function mission(p) {
  return p.phrases.map((notes, n) => {
    const sc = line([...notes.slice(0, -1), [notes.at(-1), 2]]);
    const d = notes.slice(1).map((m, i) => Math.abs(m - notes[i]));
    const at = d.indexOf(Math.max(...d));
    return {
      id: 'ID-M' + (n + 1), kind: 'choice', graded: true, layout: 'positions',
      title: n ? 'Нова фраза: де найширший перехід?' : 'Знайди найширший перехід у фразі.',
      lead: 'П’ять звуків — чотири переходи. Який із них найширший?',
      listen: {label: 'Послухати фразу', build: () => sc},
      options: [0, 1, 2, 3].map(i => ({id: i, label: `${i + 1}–${i + 2}`})), answer: at,
      explain: () => `Найширший перехід — між звуками ${at + 1} і ${at + 2}: ${spanText(notes[at], notes[at + 1])}.`,
      art: (api, frame, {answered}) => picture({
        id: 'v5idm', course: C, scene: 'desk', frame, events: sc.events,
        staff: answered ? {events: sc.events, meter: [6, 4], bars: 1, showMeter: false, names: true,
          brackets: [{a: at, b: at + 1, label: 'найширше', below: false}]} : null,
        keys: answered ? {...keyWindow(notes), marked: [notes[at], notes[at + 1]], labelled: null} : null,
        contour: answered ? null : {points: notes, hide: true, numbers: true}
      })
    };
  });
}

/* ---------------- plan ---------------- */

/** A pair on white keys from `lo` with a width of `span` semitones (≤ a sixth), going up or down. */
function whitePair(r, lo, hi, widths) {
  for (;;) {
    const a = lo + Math.floor(r() * (hi - lo));
    const w = widths[Math.floor(r() * widths.length)];
    const b = r() < 0.7 ? a + w : a - w;
    if (isWhite(a) && isWhite(b) && b >= 57 && b <= 81) return [a, b];
  }
}

/** One A/B item: widths differ by at least two semitones; in `trap` items the narrow pair is higher. */
function item(r, wideFirst, trap) {
  for (;;) {
    const narrowP = whitePair(r, trap ? 67 : 57, trap ? 77 : 74, [1, 2, 3, 4]);
    const wideP = whitePair(r, trap ? 57 : 60, trap ? 64 : 74, [5, 7, 8, 9]);
    const wn = Math.abs(narrowP[1] - narrowP[0]), ww = Math.abs(wideP[1] - wideP[0]);
    if (ww - wn < 2) continue;
    if (trap && Math.min(...narrowP) <= Math.max(...wideP) - 2) continue;
    return wideFirst ? {A: wideP, B: narrowP} : {A: narrowP, B: wideP};
  }
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x21a);
  const firsts = balanced(seed, 6, 0x21b);
  const traps = balanced(seed, 6, 0x21c);
  const items = firsts.map((wideFirst, i) => item(r, wideFirst, traps[i]));
  const guided = [{A: [60, 64], B: [60, 69]}, {A: [65, 72], B: [67, 69]}, {A: [71, 72], B: [62, 67]}];
  return {items, guided, phrases: shuffle([0, 1, 2, 3]).slice(0, 2).map(i => PHRASES[i])};
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'ширина інтервалу', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Frère Jacques', by: 'французька народна пісня'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Побачити й почути, як інтервал розтягується.',
    guided: 'Порівнювати дві відстані, коли дужки зникають.',
    independent: 'Шість порівнянь із різних висот. Зараховується перша відповідь.',
    mission: 'Знайти найширший перехід у фразі.',
    outro: 'Почути найширші переходи в знайомій пісні.'
  },
  help: {
    default: 'Слухай відстань, а не висоту першого звука. Чи далеко другий звук від першого?',
    mission: 'Порівнюй кожен перехід із попереднім: де другий звук «відлітає» найдалі?'
  },
  adviceWeak: 'Порада: подумки заспівай звуки між двома нотами. Чим більше їх поміщається, тим ширший інтервал.'
});
