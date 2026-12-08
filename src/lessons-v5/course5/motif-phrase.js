/**
 * 5.1 «Мотив і фраза» (motif-phrase) — V5 contract LESSONS/5_1.
 * Goal: tell a motif (a short brick of 3–6 notes) from a phrase (a finished
 * thought that comes home). S01: C D E / C D E G F E D C.
 * Lab: the learner repeats the motif and hears a phrase grow out of it;
 * then cuts the phrase and hears where its boundary is.
 * Typical error: taking the whole phrase for the motif — so the practice
 * asks both «мотив чи фраза?» and «скільки разів звучить мотив?».
 * Composition: brackets over the real notes — the brick and the sentence.
 *
 * Mission: mark the entries of a motif — in Frère Jacques (bars 5–6) and in
 * an authored fragment where the motif returns on other pitches.
 * Close-up: Beethoven's Fifth (bars 1–5) is not checked against a score in
 * this build, so the close-up is an authored «коротко-коротко-довго» tune
 * (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED, fromRepertoire} from '../pieces.js';

const ID = 'motif-phrase';
const C = 5;
const SCENE = 'desk';
const BPM = 84;

/* ---------------- material ---------------- */

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const TONIC = {C: 60, G: 55, F: 53, D: 62, A: 57};
const KEY_UK = {C: 'До мажор', G: 'Соль мажор', F: 'Фа мажор', D: 'Ре мажор', A: 'Ля мажор'};

/** Scale degree (1 = tonic, 8 = octave, 0 = the leading tone below) → MIDI in a key. */
const midiOf = (key, deg) => {
  const d = deg - 1, oct = Math.floor(d / 7);
  return TONIC[key] + 12 * oct + SCALE[((d % 7) + 7) % 7];
};

/** Motifs: [degree, quarters]; none ends on the tonic, so none sounds finished. */
const MOTIFS = {
  climb: [[1, 0.5], [2, 0.5], [3, 1]],
  fall: [[5, 1], [4, 0.5], [3, 0.5]],
  turn: [[3, 1], [4, 0.5], [5, 0.5], [3, 1]],
  repeat: [[5, 0.5], [5, 0.5], [6, 0.5], [5, 0.5], [3, 1]],
  leap: [[1, 1], [3, 1], [5, 1]],
  wave: [[2, 0.5], [3, 0.5], [4, 1], [2, 1]]
};

/** A motif moved by `shift` scale steps. */
const moved = (m, shift) => m.map(([d, q]) => [d + shift, q]);

/** Steps from the last note to the tonic (down, or up from the 7th), the tonic a half note. */
function cadence(lastDeg) {
  const out = [];
  if (lastDeg >= 7) { for (let d = lastDeg + 1; d <= 8; d++) out.push([d, d === 8 ? 2 : 1]); return out.map(([d, q]) => [d, q]); }
  for (let d = lastDeg - 1; d >= 1; d--) out.push([d, d === 1 ? 2 : 1]);
  if (!out.length) out.push([1, 2]);
  return out;
}

/** A phrase: the motif `entries` times (each a step higher), then home. Returns degrees and motif spans. */
function phraseOf(motif, entries = 2) {
  const notes = [], spans = [];
  for (let k = 0; k < entries; k++) {
    spans.push([notes.length, notes.length + motif.length - 1]);
    notes.push(...moved(motif, k));
  }
  return {notes: [...notes, ...cadence(notes.at(-1)[0])], spans};
}

const scoreOf = (key, notes, bpm = BPM) => line(notes.map(([d, q]) => [midiOf(key, d), q]), {bpm});

/** The fragment on a staff with brackets over motif spans (labels optional). */
function view(sc, o = {}) {
  const beats = Math.max(...sc.events.map(e => e.q + e.qd));
  const meter = [Math.max(4, Math.ceil(beats)), 4];
  return picture({
    id: o.id ?? 'v5mp', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    staff: o.hide ? null : {events: sc.events, meter, bars: 1, showMeter: false, progressive: o.progressive,
      brackets: (o.spans ?? []).map(([a, b], i) => ({a, b, label: o.labels?.[i] ?? 'мотив', level: o.level?.[i] ?? 0})), marks: o.marks ?? {}},
    neutral: o.hide ? (o.neutral ?? 'Музичний фрагмент') : undefined,
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

const S01_MOTIF = [60, 62, 64];
const S01_PHRASE = [60, 62, 64, 67, 65, 64, 62, [60, 2]];

function intro() {
  const m = line(S01_MOTIF, {bpm: 76}), ph = line(S01_PHRASE, {bpm: 76});
  return story(ID, 'intro', [
    part('До — Ре — Мі. Три звуки: це мотив, коротка цеглина.', m, f => view(m, {frame: f, progressive: true}), {length: 6}),
    part('А тепер з тієї ж цеглини виростає фраза — і приходить додому, на До.', ph, f => view(ph, {frame: f, progressive: true}), {length: 8}),
    part('Мотив — цеглина. Фраза — ціле речення з крапкою.', ph, f => view(ph, {frame: f, spans: [[0, 2], [0, 7]], labels: ['мотив', 'фраза'], level: [0, 1]}), {length: 8})
  ]);
}

/** Authored close-up: «коротко-коротко-довго» three times, each a step higher, then home (2/4). */
const TUNE = [[64, 0.5], [64, 0.5], [67, 1], [65, 0.5], [65, 0.5], [69, 1], [67, 0.5], [67, 0.5], [72, 1], [71, 0.5], [69, 0.5], [67, 0.5], [65, 0.5], [64, 1], [62, 1], [60, 2]];
function outro() {
  const sc = line(TUNE, {bpm: 88});
  const base = {id: 'v5omp', scene: 'stand', title: 'Мотив, що росте', subtitle: AUTHORED};
  const spans = [[0, 2], [3, 5], [6, 8]];
  return story(ID, 'outro', [
    part('Навчальна п’єса. Послухай її цілком.', sc, f => view(sc, {...base, frame: f, progressive: true}), {length: 9, tail: 1.6}),
    part('Мотив «коротко-коротко-довго» звучить тричі, щоразу вище. Потім фраза спускається додому.', null, () => view(sc, {...base, spans, labels: ['мотив', 'мотив', 'мотив'],
      caption: 'Три цеглини — одне речення'}), {length: 9}),
    part('Почуй ще раз: три мотиви і крапка на До.', sc, f => view(sc, {...base, frame: f, spans, labels: ['мотив', 'мотив', 'мотив']}), {length: 9, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const GROW = {
  motif: {label: 'Мотив', notes: [60, 62, 64, [null, 1]], spans: [[0, 2]], after: 'До — Ре — Мі: мотив. Він короткий і ще нічого не завершує.'},
  again: {label: 'Повтори мотив', notes: [60, 62, 64, [null, 1], 60, 62, 64, [null, 1]], spans: [[0, 2], [3, 5]], after: 'Той самий мотив двічі: повтор робить його впізнаваним.'},
  higher: {label: 'Повтори вище', notes: [60, 62, 64, [null, 1], 62, 64, 65, [null, 1]], spans: [[0, 2], [3, 5]], after: 'Мотив на крок вище: та сама форма на іншій висоті.'},
  phrase: {label: 'Виростити фразу', notes: [60, 62, 64, [null, 1], 62, 64, 65, [null, 1], 64, 65, 67, 64, [62, 2], [60, 2]], spans: [[0, 2], [3, 5], [6, 8]], after: 'Три мотиви — і спуск на До. Тепер це фраза: думка закінчилася.'}
};
const CUT = {
  cut: {label: 'Обірви після Соль', notes: [60, 62, 64, [67, 2]], after: 'Обірвано на Соль: мотив прозвучав, а думка не закінчилася.'},
  full: {label: 'Дослухай фразу', notes: S01_PHRASE, after: 'Фраза дійшла до До — це її межа, як крапка в реченні.'}
};

const LAB = [
  {
    id: 'MP-L1', kind: 'explore', need: 4,
    title: 'Виростити фразу з мотиву.',
    lead: 'Почни з мотиву, повторюй його й дивись, що виростає.',
    prompt: 'Почни з мотиву.',
    options: Object.entries(GROW).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => line(o.notes, {bpm: 76})})),
    picture: (api, frame, {choice}) => {
      const o = GROW[choice ?? 'motif'];
      return view(line(o.notes, {bpm: 76}), {spans: choice ? o.spans : [], hide: !choice, neutral: 'Мотив чекає'});
    }
  },
  {
    id: 'MP-L2', kind: 'explore', need: 2,
    title: 'Де межа фрази?',
    lead: 'Обірви фразу посередині або дослухай до кінця.',
    prompt: 'Порівняй два варіанти.',
    options: Object.entries(CUT).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => line(o.notes, {bpm: 76})})),
    picture: (api, frame, {choice}) => {
      const o = CUT[choice ?? 'cut'];
      const sc = line(o.notes, {bpm: 76});
      return view(sc, {hide: !choice, spans: choice === 'full' ? [[0, sc.events.length - 1]] : choice === 'cut' ? [[0, 2]] : [], labels: [choice === 'full' ? 'фраза' : 'мотив']});
    }
  },
  {
    id: 'MP-L3', kind: 'choice', neutral: true,
    title: 'Мотив чи фраза?',
    lead: 'Послухай і подумай: думка закінчилася?',
    listen: {label: 'Послухати', build: () => scoreOf('G', MOTIFS.fall)},
    options: [{id: 'motif', label: 'Мотив'}, {id: 'phrase', label: 'Фраза'}], answer: 'motif',
    explain: () => 'Три звуки без повернення додому: це мотив.',
    art: (api, frame, {answered}) => view(scoreOf('G', MOTIFS.fall), {hide: !answered, spans: answered ? [[0, 2]] : []})
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Дужки показують мотиви над нотами.', show: 'all'},
  {lead: 'Підписано лише перший мотив. Знайди решту на слух.', show: 'first'},
  {lead: 'Лише слух. Дужки покажемо після відповіді.', show: null}
];

/** Practice item: {type: 'what' | 'count', key, motif, entries, isPhrase}. */
function item(id, it, {graded, mode: m}) {
  const motif = MOTIFS[it.motif];
  if (it.type === 'what') {
    const ph = it.isPhrase ? phraseOf(motif, 2) : {notes: motif, spans: [[0, motif.length - 1]]};
    const sc = scoreOf(it.key, ph.notes);
    const all = it.isPhrase ? [...ph.spans, [0, ph.notes.length - 1]] : ph.spans;
    const labels = it.isPhrase ? [...ph.spans.map(() => 'мотив'), 'фраза'] : ['мотив'];
    const level = it.isPhrase ? [...ph.spans.map(() => 0), 1] : [0];
    return {
      id, kind: 'choice', graded, title: `${KEY_UK[it.key]}: мотив чи фраза?`,
      lead: graded ? 'Новий фрагмент. Зараховується перша відповідь.' : m.lead,
      listen: {label: 'Послухати', build: () => sc},
      options: [{id: 'motif', label: 'Мотив'}, {id: 'phrase', label: 'Фраза'}], answer: it.isPhrase ? 'phrase' : 'motif',
      explain: () => (it.isPhrase
        ? `Фраза: мотив звучить двічі, а потім мелодія приходить на тоніку — думка завершена.`
        : `Мотив: лише ${motif.length} звуки, без повернення на тоніку.`),
      art: (api, frame, {answered}) => {
        if (answered) return view(sc, {spans: all, labels, level});
        if (!graded && m.show === 'all') return view(sc, {frame, spans: ph.spans});
        if (!graded && m.show === 'first') return view(sc, {frame, spans: [ph.spans[0]]});
        return view(sc, {frame, hide: true});
      }
    };
  }
  const ph = phraseOf(motif, it.entries);
  const sc = scoreOf(it.key, ph.notes);
  return {
    id, kind: 'choice', graded, title: `${KEY_UK[it.key]}: скільки разів звучить мотив?`,
    lead: graded ? 'Мотив може повторюватися вище. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати', build: () => sc},
    options: [{id: '1', label: 'Один раз'}, {id: '2', label: 'Двічі'}, {id: '3', label: 'Тричі'}], answer: String(it.entries),
    explain: () => `Мотив звучить ${it.entries === 2 ? 'двічі' : 'тричі'}, щоразу на крок вище; потім фраза йде додому.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, {spans: ph.spans});
      if (!graded && m.show === 'all') return view(sc, {frame, spans: ph.spans});
      if (!graded && m.show === 'first') return view(sc, {frame, spans: [ph.spans[0]]});
      return view(sc, {frame, hide: true});
    }
  };
}

const guided = p => p.guided.map((it, i) => item('MP-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('MP-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: mark the entries ---------------- */

/** Frère Jacques by bars (4/4): events grouped per bar for the mark kind. */
function frereBars() {
  const {score, meta} = fromRepertoire('frereJacques', {bpm: 100});
  const bars = Array.from({length: 8}, (_, b) => score.events.filter(e => e.q >= b * 4 && e.q < b * 4 + 4));
  return {score, meta, bars};
}

/** The authored sequence (4/4): the motif «three steps up» in bars 1, 2, 4; bar 5 goes down (another motif). */
const SEQ = [
  [60, 62, 64, [null, 1]], [62, 64, 65, [null, 1]], [[67, 2], [64, 2]], [64, 65, 67, [null, 1]], [64, 62, 60, [null, 1]], [[60, 4]]
];

function barsView(barsEv, {frame, marked = [], result = null, answer = [], title, subtitle, revealed = false}) {
  const perRow = 4;
  const rows = [];
  for (let r = 0; r * perRow < barsEv.length; r++) {
    const list = barsEv.slice(r * perRow, r * perRow + perRow);
    const q0 = r * perRow * 4;
    const events = list.flat().map(e => ({...e, q: e.q - q0}));
    const marks = {};
    events.forEach((e, i) => {
      const bar = Math.floor((e.q + q0) / 4) + 1;
      const id = String(bar);
      if (result) marks[i] = answer.includes(id) ? (marked.includes(id) ? 'right' : 'focus') : marked.includes(id) ? 'wrong' : null;
      else if (marked.includes(id)) marks[i] = 'focus';
      if (!marks[i]) delete marks[i];
    });
    rows.push({label: `Такти ${r * perRow + 1}–${r * perRow + list.length}`, events, meter: [4, 4], bars: list.length, line: false, marks});
  }
  // Events keep their seconds, so each row lights its own sounding notes from the frame time.
  const at = frame && frame.time >= 0 ? {time: frame.time} : null;
  return picture({id: 'v5mpm', course: C, scene: 'table', frame: null, events: [], title, subtitle,
    minis: {items: rows.map(rw => ({...rw, frame: at}))},
    caption: revealed ? '' : 'Познач такти, де звучить мотив'});
}

function mission() {
  const fj = frereBars();
  const ref1 = line([67, 69, 67, 65, 64, 60].map((m, i) => [m, i < 4 ? 0.5 : 1]), {bpm: 100});
  const seqScore = line(SEQ.flat(), {bpm: 84});
  const seqBars = Array.from({length: SEQ.length}, (_, b) => seqScore.events.filter(e => e.q >= b * 4 && e.q < b * 4 + 4));
  const ref2 = line([60, 62, 64], {bpm: 84});
  return [
    {
      id: 'MP-M1', kind: 'mark', graded: true,
      title: 'Frère Jacques: де звучить мотив?',
      lead: 'Спершу послухай мотив, потім пісню цілком. Познач такти з цим мотивом.',
      reference: {label: 'Мотив', build: () => ref1},
      listen: {label: 'Пісня цілком', build: () => fj.score},
      segments: Array.from({length: 8}, (_, b) => ({id: String(b + 1), label: `Такт ${b + 1}`})), answer: ['5', '6'],
      explain: (api, r) => `${r.correct ? 'Так: ' : ''}мотив Соль–Ля–Соль–Фа–Мі–До звучить у тактах 5 і 6. Інші такти будують інші мотиви пісні.`,
      picture: (api, frame, {marked, result, playing}) => barsView(fj.bars, {frame: playing === 'fragment' ? frame : null, marked, result, answer: ['5', '6'], title: fj.meta.title, subtitle: 'народна пісня', revealed: Boolean(result)})
    },
    {
      id: 'MP-M2', kind: 'mark', graded: true,
      title: 'Новий фрагмент: мотив на різній висоті',
      lead: 'Мотив — три кроки вгору. Він може звучати вище. Познач усі його входження.',
      reference: {label: 'Мотив', build: () => ref2},
      listen: {label: 'Фрагмент цілком', build: () => seqScore},
      segments: SEQ.map((_, b) => ({id: String(b + 1), label: `Такт ${b + 1}`})), answer: ['1', '2', '4'],
      explain: () => 'Мотив звучить у тактах 1, 2 і 4 — щоразу вище. Такт 5 іде вниз: це вже інший мотив.',
      picture: (api, frame, {marked, result, playing}) => barsView(seqBars, {frame: playing === 'fragment' ? frame : null, marked, result, answer: ['1', '2', '4'], title: 'Навчальний фрагмент', subtitle: AUTHORED, revealed: Boolean(result)})
    }
  ];
}

/* ---------------- plan ---------------- */

const KEYS = ['G', 'F', 'D', 'A', 'C'];

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x51a);
  const motifs = shuffle(Object.keys(MOTIFS));
  const keys = shuffle([...KEYS, pick(KEYS)]);
  const kinds = shuffle([{type: 'what', isPhrase: true}, {type: 'what', isPhrase: false}, {type: 'what', isPhrase: pick([true, false])},
    {type: 'count', entries: 2}, {type: 'count', entries: 3}, {type: 'count', entries: pick([2, 3])}]);
  return {
    items: kinds.map((k, i) => ({...k, key: keys[i], motif: motifs[i]})),
    guided: [
      {type: 'count', entries: 3, key: 'C', motif: 'climb'},
      {type: 'what', isPhrase: true, key: 'G', motif: pick(['turn', 'wave'])},
      {type: pick(['what', 'count']), isPhrase: false, entries: 2, key: 'F', motif: pick(['repeat', 'leap'])}
    ]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'form', practiceLabel: 'мотиви й фрази', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Мотив, що росте', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Повторити мотив і почути, як із нього виростає фраза.',
    guided: 'Знаходити мотиви, коли дужки зникають.',
    independent: 'Шість нових фрагментів: мотив чи фраза і скільки разів звучить мотив.',
    mission: 'Позначити входження мотиву в пісні та в новому фрагменті.',
    outro: 'Почути, як один мотив будує цілу фразу.'
  },
  help: {
    default: 'Що повторюється найчастіше? Це і є мотив. Фраза закінчується на тоніці.',
    mission: 'Тримай мотив у голові й слухай такт за тактом: чи впізнаєш його форму?'
  },
  adviceWeak: 'Порада: заспівай мотив кілька разів, а потім шукай його у фразі — навіть вище чи нижче.'
});
