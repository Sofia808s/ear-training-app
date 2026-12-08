/**
 * 5.2 «Розвиток мелодії» (melody-development) — V5 contract LESSONS/5_2.
 * Goal: hear repetition, variation and change. Explanation: sequence (the
 * same shape a step higher or lower), rhythmic change, inversion (the same
 * steps in the opposite direction). S01: C D E G / D E F A / C D E F —
 * a motif, its sequence, the motif with a new ending.
 * Typical error: taking any change for a new motif — the practice keeps
 * «Новий мотив» as an option and plays real variants that keep the motif.
 * Composition: two lines one above the other (the motif and its answer), so
 * the same shape can be seen moved.
 *
 * Close-up: K. 265 theme (verified, bars 1–8). Mozart's Variation I is not
 * verified in this build, so the feature is the development inside the theme
 * (registry blocker for the variation).
 */
import {defineLesson} from '../define.js';
import {picker, line, compare} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'melody-development';
const C = 5;
const SCENE = 'atlas';
const BPM = 80;

/* ---------------- material ---------------- */

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const TONIC = {C: 60, G: 55, F: 53, D: 62};
const midiOf = (key, deg) => {
  const d = deg - 1, oct = Math.floor(d / 7);
  return TONIC[key] + 12 * oct + SCALE[((d % 7) + 7) % 7];
};

/** Motifs as [degree, quarters]. */
const MOTIFS = {
  a: [[1, 1], [2, 1], [3, 1], [5, 1]],
  b: [[3, 0.5], [4, 0.5], [5, 1], [3, 1]],
  c: [[5, 1], [4, 0.5], [3, 0.5], [2, 1]],
  d: [[1, 0.5], [3, 0.5], [5, 1], [4, 1]],
  e: [[2, 1], [3, 0.5], [2, 0.5], [5, 1]]
};

/** The transformations; each changes one thing. */
const T = {
  repeat: {label: 'Точний повтор', short: 'повтор', of: m => m.map(x => [...x])},
  up: {label: 'Вище', short: 'секвенція вгору', of: m => m.map(([d, q]) => [d + 1, q])},
  down: {label: 'Нижче', short: 'секвенція вниз', of: m => m.map(([d, q]) => [d - 1, q])},
  rhythm: {label: 'Інший ритм', short: 'інший ритм', of: m => {
    const qs = m.map(x => x[1]);
    let alt = [...qs.slice(1), qs[0]];
    if (alt.join() === qs.join()) alt = [...qs].reverse();
    if (alt.join() === qs.join()) alt = qs.map((q, i) => (i === 0 ? q + 0.5 : i === qs.length - 1 ? q - 0.5 : q));
    return m.map(([d], i) => [d, alt[i]]);
  }},
  inversion: {label: 'Обернення', short: 'обернення', of: m => m.map(([d, q]) => [2 * m[0][0] - d, q])},
  ending: {label: 'Нове закінчення', short: 'нове закінчення', of: m => m.map(([d, q], i) => [i === m.length - 1 ? d - 1 : d, q])}
};

const scoreOf = (key, notes, {bpm = BPM, from = 0} = {}) => line(notes.map(([d, q]) => [midiOf(key, d), q]), {bpm, from});
const beatsOf = m => m.reduce((s, [, q]) => s + q, 0);

/** Motif over its answer: two staves. */
function pairView(key, motif, answer, o = {}) {
  const a = scoreOf(key, motif), b = scoreOf(key, answer);
  const meter = [Math.max(beatsOf(motif), beatsOf(answer), 3), 4];
  return picture({
    id: o.id ?? 'v5md', course: C, scene: o.scene ?? SCENE, frame: null, events: [], title: o.title,
    minis: {items: [
      {label: o.first ?? 'Мотив', events: a.events, meter, bars: 1, line: true, hide: o.hideFirst, frame: o.part === 0 ? o.frame : null},
      {label: o.second ?? 'Друга фраза', events: b.events, meter, bars: 1, line: true, hide: o.hideSecond, frame: o.part === 1 ? o.frame : null, caption: o.tag ?? ''}
    ]},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

const S01 = [[1, 1], [2, 1], [3, 1], [5, 1]];

function intro() {
  const a = scoreOf('C', S01), b = scoreOf('C', T.up.of(S01)), c = scoreOf('C', T.ending.of(S01));
  return story(ID, 'intro', [
    part('Мотив: До — Ре — Мі — Соль.', a, f => pairView('C', S01, S01, {frame: f, part: 0, hideSecond: true}), {length: 6}),
    part('Та сама форма на крок вище: Ре — Мі — Фа — Ля. Це секвенція.', b, f => pairView('C', S01, T.up.of(S01), {frame: f, part: 1, tag: 'секвенція'}), {length: 7}),
    part('А тут змінилося лише закінчення: До — Ре — Мі — Фа. Мотив той самий.', c, f => pairView('C', S01, T.ending.of(S01), {frame: f, part: 1, tag: 'нове закінчення'}), {length: 8})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('twinkle', {bpm: 88});
  const ev = score.events;
  const base = {id: 'v5omd', course: C, scene: 'stand', title: meta.title, subtitle: 'В. А. Моцарт, K. 265, тема'};
  const staff = extra => ({events: ev, meter: [2, 4], bars: 8, ...extra});
  const brackets = [{a: 0, b: 6, label: 'вгору парами'}, {a: 7, b: 13, label: 'униз тими ж парами'}];
  return story(ID, 'outro', [
    part('Моцарт, тема варіацій K. 265. Послухай тему.', score, f => picture({...base, frame: f, events: ev, staff: staff({progressive: true})}), {length: 8, tail: 1.6}),
    part('Перша половина йде вгору парами звуків, друга — тим самим ритмом униз.', null, () => picture({...base, events: ev, staff: staff({brackets}), caption: 'Ритм той самий — напрям обернено'}), {length: 8}),
    part('Почуй ще раз: один ритм, два напрями. На такому розвитку Моцарт будує варіації.', score, f => picture({...base, frame: f, events: ev, staff: staff({brackets})}), {length: 8, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const LAB_T = ['repeat', 'up', 'rhythm', 'inversion'];
const LAB_AFTER = {
  repeat: 'Точний повтор: усе однакове — і висота, і ритм.',
  up: 'Секвенція: та сама форма на крок вище. Мотив упізнається одразу.',
  rhythm: 'Висоти ті самі, змінився ритм. Мотив ще впізнається за напрямом.',
  inversion: 'Обернення: кроки ті самі, але напрям навпаки — де було вгору, тепер униз.'
};

const LAB = [
  {
    id: 'MD-L1', kind: 'explore', need: 4,
    title: 'Зміни мотив.',
    lead: 'Обери перетворення: спершу звучить мотив, потім його зміна.',
    prompt: 'Мотив: До — Ре — Мі — Соль.',
    options: LAB_T.map(t => ({id: t, label: T[t].label, after: LAB_AFTER[t],
      build: () => compare([{label: 'Мотив', score: scoreOf('C', S01)}, {label: T[t].label, score: scoreOf('C', T[t].of(S01))}]).score})),
    picture: (api, frame, {choice}) => pairView('C', S01, choice ? T[choice].of(S01) : S01, {hideSecond: !choice, tag: choice ? T[choice].short : ''})
  },
  {
    id: 'MD-L2', kind: 'choice', neutral: true,
    title: 'Новий мотив чи той самий?',
    lead: 'Послухай мотив і другу фразу окремо.',
    listen: {label: 'Послухати', build: () => compare([{label: 'Мотив', score: scoreOf('G', MOTIFS.b)}, {label: 'Друга фраза', score: scoreOf('G', T.rhythm.of(MOTIFS.b))}]), split: true},
    options: [{id: 'same', label: 'Той самий, змінений'}, {id: 'new', label: 'Новий мотив'}], answer: 'same',
    explain: () => 'Висоти й напрям ті самі, змінився лише ритм. Це варіант мотиву, а не новий.',
    art: (api, frame, {answered}) => (answered ? pairView('G', MOTIFS.b, T.rhythm.of(MOTIFS.b), {tag: 'інший ритм'})
      : picture({id: 'v5mdn', course: C, scene: SCENE, frame, neutral: 'Мотив і друга фраза'}))
  }
];

/* ---------------- practice ---------------- */

const OPTIONS = [
  {id: 'repeat', label: 'Точний повтор'},
  {id: 'sequence', label: 'Вище чи нижче'},
  {id: 'rhythm', label: 'Змінено ритм'},
  {id: 'other', label: 'Новий мотив'}
];
const GUIDE = [
  {lead: 'Обидві фрази видно нотами.', show: 'both'},
  {lead: 'Видно лише мотив. Другу фразу — на слух.', show: 'first'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', show: null}
];

/** it: {key, motif, change: 'repeat' | 'up' | 'down' | 'rhythm' | 'other', other} */
function answerOf(it) {
  return it.change === 'up' || it.change === 'down' ? 'sequence' : it.change;
}
function second(it) {
  return it.change === 'other' ? MOTIFS[it.other] : T[it.change].of(MOTIFS[it.motif]);
}

function devItem(id, it, {graded, mode: m}) {
  const motif = MOTIFS[it.motif], ans = second(it), answer = answerOf(it);
  const TEXT = {
    repeat: 'Точний повтор: ті самі звуки й ритм.',
    sequence: `Секвенція: та сама форма на крок ${it.change === 'up' ? 'вище' : 'нижче'}.`,
    rhythm: 'Висоти ті самі, ритм інший. Мотив упізнається за напрямом.',
    other: 'Новий мотив: змінилися і висоти, і напрям, і ритм.'
  };
  return {
    id, kind: 'choice', graded, title: 'Що сталося з мотивом?',
    lead: graded ? 'Новий мотив. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => compare([{label: 'Мотив', score: scoreOf(it.key, motif)}, {label: 'Друга фраза', score: scoreOf(it.key, ans)}]), split: true},
    options: OPTIONS, answer,
    explain: () => TEXT[answer],
    art: (api, frame, {answered}) => {
      if (answered) return pairView(it.key, motif, ans, {tag: answer === 'other' ? 'інший мотив' : T[it.change].short});
      if (!graded && m.show === 'both') return pairView(it.key, motif, ans, {});
      if (!graded && m.show === 'first') return pairView(it.key, motif, ans, {hideSecond: true});
      return picture({id: 'v5mdn', course: C, scene: SCENE, frame, neutral: 'Мотив і друга фраза'});
    }
  };
}

const guided = p => p.guided.map((it, i) => devItem('MD-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => devItem('MD-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission ---------------- */

const CARD_IDS = ['repeat', 'up', 'down', 'rhythm', 'inversion', 'ending'];

function buildVariation(key, motif, picks) {
  const parts = [motif, ...picks.map(t => T[t ?? 'repeat'].of(motif))];
  const notes = parts.flatMap(x => x);
  const spans = [];
  let n = 0;
  parts.forEach(x => { spans.push([n, n + x.length - 1]); n += x.length; });
  return {notes, spans, score: scoreOf(key, [...notes, [1, 2]])};
}

function createStep(key, motifId) {
  const motif = MOTIFS[motifId];
  return {
    id: 'MD-M1', kind: 'harmonize',
    title: 'Збери варіацію мотиву',
    lead: 'Мотив уже є. Для другої й третьої фрази обери одну зміну. Тут немає правильної відповіді.',
    hint: 'Обери зміну для кожної фрази. Кожна картка одразу звучить.',
    melody: {label: 'Послухати мотив', build: () => scoreOf(key, motif), hint: 'Спершу послухай мотив.'},
    cards: Object.fromEntries(CARD_IDS.map(t => [t, {label: T[t].label}])),
    slots: [{label: 'Фраза 2', cards: CARD_IDS}, {label: 'Фраза 3', cards: CARD_IDS}],
    preview: (api, i, t) => scoreOf(key, T[t].of(motif)),
    build: (api, picks) => buildVariation(key, motif, picks).score,
    explain: (api, picks) => {
      const same = picks.every(t => t === 'repeat');
      return `Твоя варіація: мотив → ${T[picks[0]].short} → ${T[picks[1]].short}. ${same ? 'Без змін мотив лише повторюється — розвитку немає.' : 'Кожна фраза змінює одне, тому мотив лишається впізнаваним.'}`;
    },
    picture: (api, frame, {picks, playing}) => {
      if (playing === 'melody') {
        const sc = scoreOf(key, motif);
        return picture({id: 'v5mdc', course: C, scene: 'table', frame, events: sc.events, title: 'Мотив', staff: {events: sc.events, meter: [4, 4], bars: 1, showMeter: false}});
      }
      const v = buildVariation(key, motif, picks);
      const labels = ['мотив', ...picks.map(t => (t ? T[t].short : '?'))];
      return picture({id: 'v5mdc', course: C, scene: 'table', frame: playing === 'result' ? frame : null, events: v.score.events, title: 'Твоя варіація',
        staff: {events: v.score.events, meter: [Math.ceil(Math.max(...v.score.events.map(e => e.q + e.qd))), 4], bars: 1, showMeter: false,
          brackets: v.spans.map(([a, b], i) => ({a, b, label: labels[i]}))}});
    }
  };
}

function findStep(id, it) {
  const theme = MOTIFS[it.motif];
  const variation = T[it.change].of(theme);
  const list = [{kind: 'variation', notes: variation}, ...it.others.map(o => ({kind: 'other', notes: MOTIFS[o]}))];
  const order = it.order.map(k => list[k]);
  const answer = order.findIndex(x => x.kind === 'variation') + 1;
  return {
    id, kind: 'choice', graded: true, layout: 'positions',
    title: 'Який фрагмент — варіація теми?',
    lead: 'Послухай тему, потім три фрагменти. Лише один виріс із теми.',
    listen: {label: 'Послухати', build: () => compare([{label: 'Тема', score: scoreOf(it.key, theme)}, ...order.map((x, i) => ({label: `Фрагмент ${i + 1}`, score: scoreOf(it.key, x.notes)}))]), split: true},
    options: order.map((_, i) => ({id: i + 1, label: `Фрагмент ${i + 1}`})), answer,
    explain: () => `Фрагмент ${answer}: ${T[it.change].short} теми. Інші два — нові мотиви з іншою формою.`,
    art: (api, frame, {answered}) => (answered
      ? picture({id: 'v5mdf', course: C, scene: 'table', frame: null, events: [], title: 'Тема і фрагменти',
        minis: {items: [{label: 'Тема', events: scoreOf(it.key, theme).events, meter: [4, 4], bars: 1, line: true},
          ...order.map((x, i) => ({label: `Фрагмент ${i + 1}`, events: scoreOf(it.key, x.notes).events, meter: [4, 4], bars: 1, line: true, state: x.kind === 'variation' ? 'right' : null}))]}})
      : picture({id: 'v5mdf', course: C, scene: 'table', frame, neutral: 'Тема і три фрагменти'}))
  };
}

const mission = p => [createStep(p.create.key, p.create.motif), ...p.find.map((it, i) => findStep(`MD-M${i + 2}`, it))];

/* ---------------- plan ---------------- */

const KEYS = ['G', 'F', 'D', 'C'];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x52b);
  const ids = Object.keys(MOTIFS);
  const changes = shuffle(['repeat', pick(['up', 'down']), pick(['up', 'down']), 'rhythm', 'rhythm', 'other']);
  const items = changes.map((change, i) => {
    const motif = pick(ids);
    return {key: pick(KEYS), motif, change, other: pick(ids.filter(x => x !== motif))};
  });
  const findOne = change => {
    const motif = pick(ids);
    return {key: pick(KEYS), motif, change, others: shuffle(ids.filter(x => x !== motif)).slice(0, 2), order: shuffle([0, 1, 2])};
  };
  return {
    items,
    guided: [
      {key: 'C', motif: 'a', change: 'up'},
      {key: 'G', motif: pick(['b', 'c']), change: pick(['rhythm', 'down'])},
      {key: 'F', motif: pick(['d', 'e']), change: pick(['other', 'repeat'])}
    ].map(it => ({...it, other: it.motif === 'a' ? 'c' : 'a'})),
    create: {key: pick(['C', 'G']), motif: pick(ids)},
    find: [findOne(pick(['up', 'down'])), findOne(pick(['rhythm', 'inversion']))]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'form', practiceLabel: 'розвиток мотиву', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ah, vous dirai-je, maman (тема)', by: 'В. А. Моцарт, K. 265'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Застосувати до мотиву повтор, секвенцію, зміну ритму й обернення.',
    guided: 'Розпізнавати зміну мотиву, коли нот уже не видно.',
    independent: 'Шість нових мотивів. Зараховується перша відповідь.',
    mission: 'Зібрати власну варіацію і впізнати варіацію теми серед нових мотивів.',
    outro: 'Почути, як у темі Моцарта ритм лишається, а напрям обертається.'
  },
  help: {
    default: 'Що залишилося з оригіналу: ритм чи напрям? Якщо щось лишилося, це той самий мотив.',
    mission: 'Слухай ритм і напрям теми. Варіація зберігає хоча б одне з них.'
  },
  adviceWeak: 'Порада: заспівай мотив, а потім другу фразу. Порівняй окремо ритм і напрям.'
});
