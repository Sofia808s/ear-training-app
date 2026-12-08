/**
 * 6.9 «Фінальна місія» (final-mission) — V5 contract LESSONS/6_9.
 * Goal: apply every skill. Explanation: listen to the whole first, then
 * check one feature at a time («Яку ознаку перевіряєш зараз?»).
 * S01: new material from the learned categories only — a generated phrase
 * with accompaniment (mode, meter, ending), no unknown signs.
 * Composition: the final gallery — a passport card beside the phrase.
 * Lab: the passport of one phrase layer by layer; then a short refresher of
 * one weak skill (it never shows the test material).
 * Guided: one layer each (mode, meter, ending), the support fades.
 * Independent: six mixed questions on new phrases, short blocks (fatigue).
 * Mission: one new phrase in separate states — analysis (mode, meter),
 * dictation (the first four sounds), pulse (tap the beats under the melody
 * alone) and a creative answer (not graded).
 * Close-up: a gallery of the course's real pieces — «До Елізи», Інвенція №1,
 * Гімнопедія №1 — each with its passport. The owner's choice of one symbol
 * piece is still open (registry).
 */
import {defineLesson} from '../define.js';
import {picker, balanced, line, makeScore, VELOCITY, CLICK_NOTE, chain} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {triadScore, scaleScore} from '../tonal.js';
import {accompanied, melodyOf, downbeatMarks, generated} from '../meter.js';
import {IV, ivScore} from '../intervals.js';
import {chord, brokenThenBlock} from '../chords.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'final-mission';
const C = 6;
const SCENE = 'stand';
const BARS = {2: 6, 3: 4, 4: 3};
const BPM = {2: 96, 3: 92, 4: 84};
const TONIC = {major: 60, minor: 57};
const MODE_UK = {major: 'мажор', minor: 'мінор'};
const KEY_UK = {major: 'До мажор', minor: 'ля мінор'};
const ROWS = ['mode', 'meter', 'interval', 'ending'];
const ROW_UK = {mode: 'Лад', meter: 'Розмір', interval: 'Перший інтервал', ending: 'Закінчення'};
const OPTIONS = {
  mode: [{id: 'major', label: 'Мажор'}, {id: 'minor', label: 'Мінор'}],
  meter: [2, 3, 4].map(b => ({id: b, label: `${b}/4`})),
  ending: [{id: 'closed', label: 'Завершене'}, {id: 'open', label: 'Відкрите'}]
};

/* ---------------- phrases ---------------- */

/**
 * A phrase: {mode, beats, end, seed} → bars, score and passport.
 * `low` keeps the melody in До4–До5 for the dictation (minor: degrees 1–2
 * move up an octave, so the melody stays on white keys from До4).
 */
function phrase(spec) {
  const {r} = picker(spec.seed, 0x69f);
  const bars = generated(r, spec.beats, BARS[spec.beats], {mode: spec.mode, end: spec.end});
  if (spec.mode === 'minor') bars.forEach(b => { b.notes = b.notes.map(([d, q]) => [d !== null && d < 3 ? d + 7 : d, q]); });
  const sc = accompanied(bars, {beats: spec.beats, bpm: BPM[spec.beats], tonic: TONIC[spec.mode], mode: spec.mode});
  const mel = melodyOf(sc);
  const s = Math.abs(mel[1].notes[0] - mel[0].notes[0]);
  return {
    ...spec, bars, score: sc, melody: mel,
    passport: {
      mode: MODE_UK[spec.mode], meter: `${spec.beats}/4`,
      interval: IV[s]?.short ?? '', ending: spec.end === 1 || spec.end === 8 ? 'на тоніці' : 'відкрите'
    },
    answers: {mode: spec.mode, meter: spec.beats, interval: s, ending: spec.end === 1 || spec.end === 8 ? 'closed' : 'open'}
  };
}

/** The gallery card: the melody staff and the passport rows. */
function passportView(P, o = {}) {
  const show = o.show ?? [];
  const rows = ROWS.map(k => ({label: ROW_UK[k], cells: [show.includes(k) ? P.passport[k] : o.ask === k ? '?' : ''], hidden: !show.includes(k) && o.ask !== k, state: o.states?.[k] ?? null}));
  return picture({
    id: o.id ?? 'v5fm', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: o.events ?? P.score.events, title: o.title ?? 'Паспорт фрази', subtitle: o.subtitle,
    minis: {followFrame: true, items: [{label: 'Мелодія', events: P.melody, meter: [P.beats, 4], bars: BARS[P.beats], line: false, hide: o.hideNotes, marks: o.marks ?? {}}]},
    map: {rows, columns: 1},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

const S01 = {mode: 'minor', beats: 3, end: 8, seed: 901};

function intro() {
  const P = phrase(S01);
  return story(ID, 'intro', [
    part('Нова фраза — лише з того, що ти вже знаєш. Послухай її цілком.', P.score, f => passportView(P, {frame: f, hideNotes: true}), {length: 10, tail: 1}),
    part('Тепер перевіряй по одній ознаці: лад, розмір, інтервал, закінчення.', null, () => passportView(P, {show: [], caption: 'Паспорт заповнюється по рядку'}), {length: 7}),
    part('Ля мінор, 3/4, закінчення на тоніці. Цілісне слухання — потім перевірка.', P.score, f => passportView(P, {frame: f, show: ['mode', 'meter', 'ending']}), {length: 10, tail: 1.4})
  ]);
}

/** The gallery: three real pieces of the course, each with a short passport. */
function outro() {
  const elise = fromRepertoire('furElise');
  const bach = fromRepertoire('inventionOne', {staves: ['treble', 'bass']});
  const satie = fromRepertoire('gymnopedie1', {staves: ['melody', 'chords', 'bass'], until: 15});
  const card = (piece, staves, caption, f) => picture({
    id: 'v5ofm', course: C, scene: 'stand', frame: f ?? null, events: piece.score.events, title: piece.meta.title, subtitle: piece.meta.composer,
    minis: {followFrame: true, items: staves.map(([name, label, clef]) => ({label, events: piece.score.events.filter(e => e.staff === name), meter: piece.meta.meter, fifths: piece.meta.fifths, pickup: piece.meta.pickup, bars: Math.max(1, Math.ceil(Math.max(...piece.score.events.filter(e => e.staff === name).map(e => e.q + e.qd)) / (piece.meta.meter[0] * 4 / piece.meta.meter[1]))), line: false, clef}))},
    caption
  });
  const eliseStaves = [['treble', 'Права рука', 'treble']];
  return story(ID, 'outro', [
    part('Фінальна галерея. «До Елізи»: ля мінор, 3/8, секунди й терції.', elise.score, f => card(elise, eliseStaves, 'Лад · розмір · інтервали', f), {length: 7, tail: 1}),
    part('Інвенція №1 Баха: до мажор, один мотив у двох голосах.', bach.score, f => card(bach, [['treble', 'Верхній голос', 'treble'], ['bass', 'Нижній голос', 'bass']], 'Мотив · два голоси', f), {length: 9, tail: 1}),
    part('Гімнопедія №1 Саті: 3/4, бас і акорди-септакорди під мелодією.', satie.score, f => card(satie, [['melody', 'Мелодія', 'treble'], ['chords', 'Акорди', 'treble'], ['bass', 'Бас', 'bass']], 'Розмір · акорди · мелодія', f), {length: 15, tail: 1.2}),
    part('Ти чуєш у музиці все це разом. Ще раз — «До Елізи».', elise.score, f => card(elise, eliseStaves, 'Цілісне слухання', f), {length: 7, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

function layerScore(P, k) {
  if (k === 'mode') return chain([triadScore(TONIC[P.mode], P.mode), scaleScore(TONIC[P.mode], P.mode)], 0.6);
  if (k === 'meter') return accompanied(P.bars.map(b => ({...b, notes: [[null, P.beats]]})), {beats: P.beats, bpm: BPM[P.beats], tonic: TONIC[P.mode], mode: P.mode});
  if (k === 'interval') return ivScore(P.melody[0].notes[0], P.melody[1].notes[0]);
  const last = P.bars.length - 2;
  return accompanied(P.bars.slice(last), {beats: P.beats, bpm: BPM[P.beats], tonic: TONIC[P.mode], mode: P.mode});
}

const LAYER_AFTER = {
  mode: 'Тонічний тризвук і звукоряд: ля мінор — мала терція від тоніки.',
  meter: 'Лише акомпанемент: бас на першій долі, потім два легкі акорди — 3/4.',
  interval: 'Перші два звуки мелодії окремо: цю відстань ти вже вмієш назвати.',
  ending: 'Останні два такти: мелодія спочиває на тоніці.'
};

const REFRESH = {
  intervals: {label: 'Інтервали', after: 'До–Соль: чиста квінта, порожня й світла. Порівнюй з відомими піснями.', build: () => ivScore(60, 67)},
  mode: {label: 'Лад', after: 'Мажорний і мінорний тризвук: різниця — лише в терції.', build: () => chain([triadScore(60, 'major'), triadScore(60, 'minor')], 0.8)},
  rhythm: {label: 'Ритм', after: 'Пунктир: довгий звук із крапкою і короткий. Рахуй долі, а не звуки.', build: () => cellsScore([1, 0, 0, 1, 1, 0, 1, 0], {bpm: 80, per: 2, hold: true})},
  chords: {label: 'Акорди', after: 'D7 → T: напруга й повернення додому.', build: () => chain([brokenThenBlock(chord('G3', 'dom7')), brokenThenBlock(chord('C4', 'major'))], 0.6)}
};

const LAB = [
  {
    id: 'FM-L1', kind: 'explore', need: 4,
    title: 'Паспорт фрази: шар за шаром.',
    lead: 'Кожна кнопка відкриває один рядок паспорта. Послухай усі чотири.',
    prompt: 'Яку ознаку перевіряєш зараз?',
    options: ROWS.map(k => ({id: k, label: ROW_UK[k], after: LAYER_AFTER[k], build: () => layerScore(phrase(S01), k)})),
    picture: (api, frame, {choice}) => {
      const P = phrase(S01);
      if (!choice) return passportView(P, {hideNotes: true});
      const sc = layerScore(P, choice);
      return passportView(P, {frame, events: sc.events, show: [choice], hideNotes: choice === 'mode' || choice === 'meter', marks: choice === 'interval' ? {0: 'focus', 1: 'focus'} : {}});
    }
  },
  {
    id: 'FM-L2', kind: 'explore', need: 1,
    title: 'Коротке повторення.',
    lead: 'Обери навичку, яку хочеш освіжити перед місією. Одного прикладу досить.',
    prompt: 'Що повторимо?',
    options: Object.entries(REFRESH).map(([id, o]) => ({id, label: o.label, after: o.after, build: o.build})),
    picture: (api, frame, {choice}) => picture({id: 'v5fmr', course: C, scene: 'window', frame, events: choice ? REFRESH[choice].build().events : [], neutral: choice ? REFRESH[choice].label : 'Обери навичку'})
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Перевіряєш лад. Ноти видно — шукай терцію від тоніки.', support: 'notes'},
  {lead: 'Перевіряєш розмір. Сильні долі позначено.', support: 'downbeats'},
  {lead: 'Перевіряєш закінчення. Лише слух; відповідь — потім.', support: null}
];

function intervalOptions(s) {
  const pool = [0, 1, 2, 3, 4, 5, 7, 8, 9, 12].filter(x => x !== s);
  const near = pool.sort((a, b) => Math.abs(a - s) - Math.abs(b - s)).slice(0, 2);
  return [s, ...near].sort((a, b) => a - b).map(x => ({id: x, label: IV[x].name}));
}

function item(id, it, {graded, mode: m, title}) {
  const P = phrase(it.spec);
  const k = it.feature;
  const options = k === 'interval' ? intervalOptions(P.answers.interval) : OPTIONS[k];
  const marks = !graded && m.support === 'downbeats' ? downbeatMarks(P.score, P.beats) : {};
  return {
    id, kind: 'choice', graded,
    title: title ?? `Яку ознаку перевіряєш? ${ROW_UK[k]}.`,
    lead: graded ? 'Нова фраза. Зараховується перша відповідь.' : m.lead,
    listen: {label: k === 'interval' ? 'Послухати фразу' : 'Послухати', build: () => P.score},
    options, answer: P.answers[k],
    explain: () => `${ROW_UK[k]}: ${P.passport[k]}${k === 'interval' ? ` (${IV[P.answers.interval].name})` : ''}.`,
    art: (api, frame, {answered}) => passportView(P, {frame, ask: answered ? null : k, show: answered ? [k] : [], hideNotes: answered ? false : graded || !m.support,
      marks: answered && k === 'interval' ? {0: 'focus', 1: 'focus'} : marks})
  };
}

const guided = p => p.guided.map((it, i) => item('FM-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('FM-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: four separate states ---------------- */

function pulseRun(P) {
  const T = 60 / BPM[P.beats];
  const events = [];
  for (let b = 0; b < 4; b++) events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b === 0 ? 0.62 : 0.48, role: 'beat'});
  events.push(...P.melody.map(e => ({...e, at: e.at + 4 * T})));
  events.sort((a, b) => a.at - b.at);
  const beats = BARS[P.beats] * P.beats;
  return {score: makeScore(events, (4 + beats + 0.5) * T), T, countIn: 4, targets: Array.from({length: beats}, (_, b) => (4 + b) * T)};
}

function mission(p) {
  const P = phrase(p.mission);
  const first4 = P.melody.slice(0, 4);
  const T = 60 / BPM[P.beats];
  const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
  return [
    {...item('FM-M1', {spec: p.mission, feature: 'mode'}, {graded: true, mode: {}, title: 'Аналіз: лад нової фрази.'}), lead: 'Стан 1 із 4 — аналіз. Послухай цілком, потім визнач лад.'},
    {...item('FM-M2', {spec: p.mission, feature: 'meter'}, {graded: true, mode: {}, title: 'Аналіз: розмір тієї самої фрази.'}), lead: 'Та сама фраза. Тепер лише розмір.'},
    {
      id: 'FM-M3', kind: 'record', graded: true,
      title: 'Диктант: перші чотири звуки.',
      lead: 'Стан 2 із 4 — диктант. Дано перший звук і ритм. Запиши ще три.',
      target: first4.map(e => e.notes[0]), given: [0], beats: first4.map(e => e.qd), bpm: BPM[P.beats], keys: KEYS,
      hint: 'Яку ознаку перевіряєш зараз? Лише висоти: куди рухається мелодія від першого звука.',
      explain: (api, r) => (r.allRight ? 'Початок записано правильно.' : 'Порівняй два рядки й послухай різницю.')
    },
    {
      id: 'FM-M4', kind: 'tap', graded: true,
      title: 'Пульс: тримай долі під мелодією.',
      lead: `Стан 3 із 4 — пульс. Після відліку звучить лише мелодія. Натискай на кожну долю (${P.beats}/4).`,
      run: () => pulseRun(P),
      explain: r => (r?.good ? 'Пульс рівний під усією фразою.' : 'Рахуй долі, а не звуки: довгий звук займає кілька доль.'),
      art: (api, frame, {result, running}) => {
        const tapping = frame && frame.name === 'tap';
        const taps = !running && result ? {list: result.taps.map(x => x - 4 * T), matched: (result.matched ?? []).map(x => x.tap - 4 * T)} : null;
        const beats = BARS[P.beats] * P.beats;
        return picture({id: 'v5fmp', course: C, scene: 'table', frame: tapping ? {...frame, time: frame.time - 4 * T} : null,
          cells: {pattern: Array(beats).fill(1), per: 1, bpm: BPM[P.beats], group: P.beats, barEvery: P.beats, hide: !result || running, taps, tapsLabel: 'Твій пульс', cursor: Boolean(tapping)},
          caption: tapping && frame.time < 4 * T ? 'Відлік: 1 · 2 · 3 · 4' : result ? `${beats} доль · ${P.beats}/4` : 'Натискай на кожну долю'});
      }
    },
    {
      id: 'FM-M5', kind: 'compose', keys: KEYS, slots: 4, beats: [1, 1, 1, 2], questionLabel: 'Послухати фразу',
      title: 'Творча відповідь.',
      lead: 'Стан 4 із 4 — творчість. Додай до фрази чотири власні звуки. Без балів: важливо створити й послухати.',
      question: () => P.score,
      full: (api, notes, b) => chain([P.score, line(notes.map((m, i) => [m, b[i]]), {bpm: BPM[P.beats], velocity: VELOCITY.melody})], 0.2),
      picture: (api, frame, {notes}) => passportView(P, {show: ROWS, frame: frame && frame.time >= 0 && frame.time < P.score.duration ? frame : null, caption: notes.some(Boolean) ? `Твоя відповідь: ${notes.filter(Boolean).length} із 4 звуків` : 'Паспорт заповнено — тепер твоя відповідь'}),
      reaction: notes => (notes.at(-1) % 12 === TONIC[P.mode] % 12 ? 'Відповідь спочиває на тоніці — фраза завершена.' : 'Відповідь лишилася відкритою — як нове запитання.')
    }
  ];
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {pick, shuffle, r} = picker(seed, 0x69a);
  const seedOf = () => Math.floor(r() * 1e6) + 1;
  const spec = (mode, beats, end) => ({mode, beats, end, seed: seedOf()});
  const modes = balanced(seed, 6, 0x69b).map(b => (b ? 'major' : 'minor'));
  const closedEnds = balanced(seed, 6, 0x69c);
  const meters = shuffle([2, 3, 4, 2, 3, 4]);
  const features = shuffle(['mode', 'meter', 'ending', 'interval', 'mode', 'meter']);
  const endOf = (mode, closed) => (closed ? (mode === 'minor' ? 8 : pick([1, 8])) : pick([2, 5]));
  return {
    guided: [
      {feature: 'mode', spec: spec(pick(['major', 'minor']), 4, 8)},
      {feature: 'meter', spec: spec(pick(['major', 'minor']), pick([2, 3]), 8)},
      {feature: 'ending', spec: spec('major', 4, pick([1, 5]))}
    ],
    items: features.map((feature, i) => {
      let sp = spec(modes[i], meters[i], endOf(modes[i], closedEnds[i]));
      // An interval question needs a first interval of the course's pool (up to the octave, no tritone).
      for (let k = 0; feature === 'interval' && k < 40 && ![1, 2, 3, 4, 5, 7, 8, 9, 12].includes(phrase(sp).answers.interval); k++) sp = {...sp, seed: seedOf()};
      return {feature, spec: sp};
    }),
    mission: (() => { const mode = pick(['major', 'minor']); return spec(mode, pick([3, 4]), endOf(mode, true)); })()
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'explorer', practiceLabel: 'усі навички разом', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Фінальна галерея', by: 'Бетховен · Бах · Саті'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Скласти паспорт фрази шар за шаром і освіжити одну навичку.',
    guided: 'Перевіряти по одній ознаці: лад, розмір, закінчення.',
    independent: 'Шість змішаних питань на нових фразах.',
    mission: 'Аналіз, диктант, пульс і творча відповідь на одній фразі.',
    outro: 'Фінальна галерея творів курсу.'
  },
  help: {
    default: 'Яку ознаку перевіряєш зараз? Слухай лише її: лад, розмір, інтервал чи закінчення.',
    mission: 'Яку ознаку перевіряєш зараз? Один стан — одна ознака.'
  },
  adviceGood: 'Курс завершено: ти чуєш музику цілком і перевіряєш її шар за шаром.',
  adviceWeak: 'Порада: повтори в тренажері ту ознаку, де помилок було найбільше.'
});
