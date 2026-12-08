/**
 * 6.6 «Комплексний диктант» (combined-dictation) — V5 contract LESSONS/6_6.
 * Goal: pitches + rhythm. Explanation: first the pitches, then the
 * durations — one layer at a time, each with its own check and score.
 * S01: До Мі Ре До, durations ♩ ♪ ♪ 𝅗𝅥 (1, .5, .5, 2).
 * The notebook has two layers on one fragment: the pitch layer (the record
 * editor: a column per note, rhythm given) and the time layer (rhythm cells,
 * two a beat; a sound lasts until the next one).
 * Lab: pitches first (heard in even quarters), then the rhythm of the real
 * melody, then both layers together.
 * Guided: pitches shown → the rhythm only; then the reverse; then the rhythm
 * with no support. Independent: two new fragments, each layer graded apart.
 * Typical error: overload — the help «Зосередься на одному шарі».
 * Mission: two bars of «Frère Jacques» (bars 5–6) — the rhythm, then the
 * pitches, two separate scores. Close-up: the whole song.
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {fromRepertoire} from '../pieces.js';

const ID = 'combined-dictation';
const C = 6;
const SCENE = 'desk';
const BPM = 76;

/* ---------------- fragments ---------------- */

const S01 = [[60, 1], [64, 0.5], [62, 0.5], [60, 2]];
const FRAGMENTS = [
  [[67, 0.5], [65, 0.5], [64, 1], [62, 1], [60, 1]],
  [[64, 1.5], [65, 0.5], [67, 1], [64, 1]],
  [[72, 1], [71, 0.5], [69, 0.5], [67, 2]],
  [[60, 0.5], [62, 0.5], [64, 0.5], [65, 0.5], [67, 2]],
  [[69, 1], [67, 1], [65, 0.5], [64, 0.5], [62, 1]],
  [[65, 1.5], [64, 0.5], [62, 1], [60, 1]],
  [[67, 1], [69, 0.5], [71, 0.5], [72, 2]],
  [[64, 0.5], [64, 0.5], [65, 1], [67, 1.5], [65, 0.5]],
  [[62, 1], [65, 1], [64, 0.5], [62, 0.5], [60, 1]]
];

const notesOf = fr => fr.map(([m]) => m);
const beatsOf = fr => fr.map(([, b]) => b);
/** Rhythm cells (two a beat): 1 where a sound begins. */
function cellsOf(fr) {
  const total = beatsOf(fr).reduce((a, b) => a + b, 0);
  const cells = Array(Math.round(total * 2)).fill(0);
  let at = 0;
  for (const [, b] of fr) { cells[Math.round(at * 2)] = 1; at += b; }
  return cells;
}
const melody = (fr, bpm = BPM) => line(fr, {bpm});
const even = fr => line(fr.map(([m]) => [m, 1]), {bpm: BPM});
const onePitch = fr => line(fr.map(([, b]) => [67, b]), {bpm: BPM});

/** The notebook: the time layer (cells) and, when shown, the pitch layer (staff). */
function notebook(fr, o = {}) {
  const sc = o.score ?? melody(fr);
  const total = beatsOf(fr).reduce((a, b) => a + b, 0);
  return picture({
    id: o.id ?? 'v5cd', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    staff: o.staff === false ? null : {events: (o.staffScore ?? sc).events, meter: o.meter ?? [Math.min(4, total), 4], bars: o.bars ?? Math.max(1, Math.ceil(total / 4)), hide: o.hideNotes, brackets: o.brackets ?? []},
    cells: o.cells === false ? null : {pattern: o.pattern ?? cellsOf(fr), per: 2, bpm: o.bpm ?? BPM, hold: true, group: o.group ?? 4, hide: o.hideCells, cursor: Boolean(o.frame)},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  return story(ID, 'intro', [
    part('Чотири звуки. Послухай мелодію цілком.', melody(S01), f => notebook(S01, {frame: f, hideNotes: true, hideCells: true, caption: 'Два шари ще порожні'}), {length: 6, tail: 1}),
    part('Шар висот: До, Мі, Ре, До — рівними кроками.', even(S01), f => notebook(S01, {frame: f, score: even(S01), staffScore: even(S01), cells: false, caption: 'Висоти без ритму'}), {length: 6, tail: 1}),
    part('Шар часу: довгий, два короткі, дуже довгий. Разом — мелодія.', melody(S01), f => notebook(S01, {frame: f, caption: 'Висоти + тривалості'}), {length: 7, tail: 1.4})
  ]);
}

function frere() {
  const {score, meta} = fromRepertoire('frereJacques', {bpm: 100});
  return {score, meta};
}

function outro() {
  const {score, meta} = frere();
  const pic = (f, o = {}) => picture({id: 'v5ocd', course: C, scene: 'stand', frame: f ?? null, events: score.events, title: meta.title, subtitle: meta.composer,
    minis: {followFrame: true, items: [0, 1].map(r => {
      const ev = score.events.filter(e => e.q >= r * 16 && e.q < r * 16 + 16).map(e => ({...e, q: e.q - r * 16}));
      return {label: `Такти ${r * 4 + 1}–${r * 4 + 4}`, events: ev, meter: [4, 4], bars: 4, line: false, marks: o.marks?.[r] ?? {}};
    })}, caption: o.caption});
  return story(ID, 'outro', [
    part('Пісня, з якої був твій диктант. Послухай її цілком.', score, f => pic(f), {length: 16, tail: 1.6}),
    part('Такти 5–6 — швидкі восьмі й повернення на До: висоти й ритм разом.', null, () => pic(null, {caption: 'Твій фрагмент — у другому рядку'}), {length: 8}),
    part('Почуй ще раз і впізнай свій фрагмент.', score, f => pic(f), {length: 16, tail: 1.8})
  ]);
}

/* ---------------- steps ---------------- */

/** The pitch layer: the record editor with the rhythm given. */
const pitchStep = (id, fr, o = {}) => ({
  id, kind: 'record', target: notesOf(fr), given: [0], beats: beatsOf(fr), bpm: BPM, barAfter: o.barAfter ?? -1,
  hint: 'Зосередься на одному шарі: лише висоти. Ритм уже записано.',
  explain: (api, r) => (r.allRight ? 'Шар висот записано правильно.' : 'Не всі висоти збіглися. Порівняй два рядки й послухай різницю.'),
  ...o
});

/** The time layer: rhythm cells of the real melody (heard with its pitches). */
function rhythmStep(id, fr, o = {}) {
  const target = cellsOf(fr);
  return {
    id, kind: 'pattern', mode: 'dictation', bpm: o.bpm ?? BPM, per: 2, cells: target.length, group: o.group ?? 4, target, hold: true, pulse: o.pulse ?? true,
    source: () => melody(fr, o.bpm ?? BPM), targetLabel: o.targetLabel ?? 'Послухати мелодію',
    hint: 'Зосередься на одному шарі: лише де починається кожен звук. Довгий звук — порожні клітинки після нього.',
    explain: (api, r) => (r.correct ? 'Шар часу записано правильно.' : `Правильно ${r.right} із ${r.total} клітинок. Рахуй долі й познач лише початки звуків.`),
    picture: (api, frame, {pattern, result}) => notebook(fr, {frame, pattern: result ? target : pattern, hideNotes: o.showPitches ? false : !result, staff: o.staff, bpm: o.bpm, group: o.group,
      score: o.score, bars: o.bars, meter: o.meter, caption: result ? '' : o.showPitches ? 'Висоти задано: допиши ритм' : 'Познач початки звуків'}),
    ...o.step
  };
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    ...pitchStep('CD-L1', S01, {beats: [1, 1, 1, 1]}),
    title: 'Спершу висоти.',
    lead: 'Мелодія звучить рівними кроками — лише висоти. Запиши їх.',
    explain: (api, r) => (r.allRight ? 'До — Мі — Ре — До: шар висот готовий.' : 'Після До — стрибок на терцію вгору, далі крок униз.')
  },
  rhythmStep('CD-L2', S01, {
    showPitches: true,
    step: {title: 'Тепер тривалості.', lead: 'Та сама мелодія зі справжнім ритмом. Познач, де починається кожен звук.'}
  }),
  {
    id: 'CD-L3', kind: 'explore', need: 3,
    title: 'Об’єднай шари.',
    lead: 'Послухай кожен шар окремо, а потім разом.',
    prompt: 'Почни з висот.',
    options: [
      {id: 'pitch', label: 'Лише висоти', after: 'До — Мі — Ре — До рівними кроками.', build: () => even(S01)},
      {id: 'time', label: 'Лише ритм', after: 'Довгий — два короткі — дуже довгий, на одному звуці.', build: () => onePitch(S01)},
      {id: 'both', label: 'Разом', after: 'Висоти + тривалості: це і є мелодія.', build: () => melody(S01)}
    ],
    picture: (api, frame, {choice}) => {
      if (!choice) return notebook(S01, {hideNotes: true, hideCells: true});
      if (choice === 'pitch') return notebook(S01, {frame, score: even(S01), staffScore: even(S01), cells: false});
      if (choice === 'time') return notebook(S01, {frame, score: onePitch(S01), staff: false});
      return notebook(S01, {frame});
    }
  }
];

/* ---------------- practice ---------------- */

const guided = p => [
  rhythmStep('CD-G1', p.guided[0], {showPitches: true, step: {title: 'Висоти задано: лише ритм.', lead: 'Ноти видно. Познач, де починається кожен звук.'}}),
  {...pitchStep('CD-G2', p.guided[1]), title: 'Ритм задано: лише висоти.', lead: 'Тривалості вже записано. Віднови висоти від першого звука.'},
  rhythmStep('CD-G3', p.guided[2], {pulse: false, step: {title: 'Ритм без опор.', lead: 'Пульс не звучить, нот не видно. Тримай долю про себе.'}})
];

const independent = p => p.items.flatMap((fr, i) => [
  {...rhythmStep(`CD-I0${i * 2 + 1}`, fr, {pulse: false, step: {title: `Фрагмент ${i + 1}: шар часу.`, lead: 'Новий фрагмент. Спершу ритм. Зараховується перша перевірка.'}}), graded: true},
  {...pitchStep(`CD-I0${i * 2 + 2}`, fr), graded: true, title: `Фрагмент ${i + 1}: шар висот.`, lead: 'Той самий фрагмент: ритм уже на місці. Тепер висоти. Зараховується перша перевірка.'}
]);

/* ---------------- mission: two bars of a folk song ---------------- */

function mission() {
  const {score, meta} = frere();
  // Bars 5–6 (quarters 16–24): Соль Ля Соль Фа Мі До, twice.
  const ev = score.events.filter(e => e.q >= 16 && e.q < 24);
  const fr = ev.map(e => [e.notes[0], e.qd]);
  const sc = melody(fr, 100);
  return [
    rhythmStep('CD-M1', fr, {bpm: 100, group: 4, pulse: false, score: sc, meter: [4, 4], bars: 2, targetLabel: 'Послухати два такти',
      step: {graded: true, title: `${meta.title}, такти 5–6: шар часу.`, lead: 'Два такти народної пісні. Спершу запиши ритм — окрема оцінка.'}}),
    {...pitchStep('CD-M2', fr, {bpm: 100, barAfter: 5, parts: [{label: 'Такт 5', from: 0, to: 5}, {label: 'Такт 6', from: 6, to: 11}]}), graded: true,
      title: `${meta.title}, такти 5–6: шар висот.`, lead: 'Ритм уже записано. Тепер висоти — окрема оцінка. Такти можна слухати окремо.'}
  ];
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle} = picker(seed, 0x66a);
  const list = shuffle(FRAGMENTS);
  return {guided: list.slice(0, 3), items: list.slice(3, 5)};
}

export default defineLesson({
  id: ID, course: C, skill: 'melody', practiceLabel: 'висоти й ритм', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Frère Jacques', by: 'французька народна пісня'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Записати висоти, потім тривалості, і почути їх разом.',
    guided: 'Записувати один шар, коли другий задано.',
    independent: 'Два нові фрагменти: окремо ритм і висоти.',
    mission: 'Записати два такти народної пісні — обидва шари.',
    outro: 'Почути пісню, з якої був диктант.'
  },
  help: {
    default: 'Зосередься на одному шарі: спершу висоти або ритм, не обидва разом.',
    mission: 'Зосередься на одному шарі. Ритм — де починаються звуки; висоти — куди рухається мелодія.'
  },
  adviceWeak: 'Порада: слухай фрагмент двічі — раз заради висот, раз заради ритму.'
});
