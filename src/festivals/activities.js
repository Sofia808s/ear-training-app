// «Різдвяна мандрівка»: the musical activity of each evening (V5, app/04 §2, F11–F75).
//
// Every evening has a short demonstration, then its own action. Compared fragments are
// separate examples with their own buttons («Приклад A», «Приклад B», «Оригінал»,
// «Завдання»), never one long autoplay. Answers are one tap; the first answer is final,
// a short explanation follows, and «Далі» is always available: nothing demands 3/3.
// The festival never gives course XP.
//
// Music: the «Щедрик» motif comes from the verified excerpt (REPERTOIRE.shchedryk). Evening 2
// uses the app's own phrases labelled «Навчальний приклад» until a verified variant of
// «Нова радість стала» exists (blocker M07); they are never called a carol.
//
// Tasks are rebuilt from a seed, so a resumed evening continues with exactly the same material;
// a new attempt gets a new seed.

import {rng} from '../explore/random.js';
import {carol, voiceTasks, voiceDemo, phraseTasks, phraseWindows, clip, walkMelody} from './carols.js';

/** Audio score in seconds from [midi | midi[], quarters] steps. */
export function phrase(steps, {bpm = 80, velocity = .62, start = 0} = {}) {
  const k = 60 / bpm;
  let at = start;
  const events = steps.map(([notes, quarters]) => {
    const e = {at: at * k, duration: quarters * k * .92, notes: Array.isArray(notes) ? notes : [notes], velocity};
    at += quarters;
    return e;
  });
  return {events, duration: at * k + .3};
}

// The verified «Щедрик» motif: Сі♭4–Ля4–Сі♭4–Соль4 (crotchet, two quavers, crotchet), 3/4.
export const SHCHEDRYK_MOTIF = Object.freeze([[70, 1], [69, .5], [70, .5], [67, 1]]);
const motifScore = motif => phrase(motif, {bpm: 80});
const withNotes = (notes, rhythm = SHCHEDRYK_MOTIF) => notes.map((n, i) => [n, rhythm[i][1]]);

const tone = (a, b) => phrase([[a, 1.2], [null, .3], [b, 1.6]].filter(([n]) => n !== null), {bpm: 72});
const together = (a, b) => phrase([[[a, b], 2.5]], {bpm: 72, velocity: .6});

/** Evening 1 «Перша зірка»: three pairs (F13–15), in seeded order. */
function starTasks(r) {
  const label = {up: 'Вище', down: 'Нижче', same: 'Так само'};
  const pairs = r.shuffle([[64, 60, 'down'], [62, 67, 'up'], [65, 65, 'same']]);
  return pairs.map(([a, b, answer]) => ({
    prompt: 'Зірка ковзає небом. Вона злетіла вище, спустилася нижче чи завмерла на місці?',
    examples: [{id: 'task', label: 'Завдання', score: tone(a, b)}],
    options: ['up', 'down', 'same'].map(id => ({id, label: label[id]})),
    answer, pair: [a, b],
    why: `${answer === 'up' ? 'Зірка злетіла: другий звук вищий.' : answer === 'down' ? 'Зірка спустилася: другий звук нижчий.' : 'Зірка завмерла: обидва звуки однакові.'}`
  }));
}

// Evening 2: the app's own phrases in C major (until M07 is verified). Each task compares the
// same phrase with two endings: on the tonic До, or on Ре / Соль, so it stays open.
const PRACTICE_PHRASES = [
  {notes: [67, 67, 69, 67, 65, 64, 62, 60], value: [1, 1, 1, 1, .5, .5, 1, 2]},
  {notes: [64, 65, 67, 67, 65, 64, 62, 60], value: [1, 1, 1, 1, 1, 1, 1, 2]},
  {notes: [60, 64, 67, 65, 64, 62, 64, 60], value: [1, 1, 1, .5, .5, 1, 1, 2]}
];
function carolTasks(r) {
  return r.shuffle(PRACTICE_PHRASES).map(base => {
    const homeFirst = r.next() < .5, open = r.pick([62, 67]);
    const build = last => phrase(base.notes.map((n, k) => [k === base.notes.length - 1 ? last : n, base.value[k]]), {bpm: 80});
    const home = build(60), away = build(open);
    return {
      prompt: 'Колядник стоїть під вікном. Яка фраза закінчується так, що можна відчинити двері: пісня прийшла додому?',
      examples: [{id: 'A', label: 'Приклад A', score: homeFirst ? home : away}, {id: 'B', label: 'Приклад B', score: homeFirst ? away : home}],
      options: [{id: 'A', label: 'A'}, {id: 'B', label: 'B'}],
      answer: homeFirst ? 'A' : 'B',
      notes: base.notes, open,
      why: `Двері відчиняє фраза ${homeFirst ? 'A' : 'B'}: вона закінчується на опорі До. Інша зупиняється на ${open === 62 ? 'Ре' : 'Соль'} і ніби чекає, що колядник заспіває далі.`
    };
  });
}

/** Evening 4 «Дзвони»: three harmonic thirds (F43–45), seeded order. */
function bellTasks(r) {
  const pairs = r.shuffle([[62, 65], [65, 69], [67, 70]]);
  return pairs.map(([a, b]) => {
    const size = b - a;
    return {
      prompt: 'Над селом вдарили два дзвони разом. Звучання ширше й світле — чи тісніше й темне?',
      examples: [{id: 'task', label: 'Завдання', score: together(a, b)}],
      options: [{id: '3', label: 'Мала'}, {id: '4', label: 'Велика'}],
      answer: String(size), pair: [a, b],
      why: size === 4 ? 'Дзвони розійшлися ширше: це велика терція, звучання світле.' : 'Дзвони стоять тісніше: це мала терція, звучання темніше.'
    };
  });
}

// Evening 5: the author's two changed variants (F53–55): the 2nd or the 4th note differs.
export const SHCHEDRYK_VARIANTS = Object.freeze([[70, 68, 70, 67], [70, 69, 70, 65]]);
function shchedrykTasks(r) {
  const kinds = r.shuffle(['same', 'same', 'changed']);
  const variant = r.pick(SHCHEDRYK_VARIANTS);
  return kinds.map(kind => {
    const notes = kind === 'same' ? SHCHEDRYK_MOTIF.map(([n]) => n) : variant;
    return {
      prompt: 'Щедрівку заспівали двічі. У другому разі господар почув той самий мотив чи інший?',
      examples: [{id: 'A', label: 'Приклад A', score: motifScore(SHCHEDRYK_MOTIF)}, {id: 'B', label: 'Приклад B', score: motifScore(withNotes(notes))}],
      options: [{id: 'same', label: 'Той самий мотив'}, {id: 'changed', label: 'Інший'}],
      answer: kind, motif: withNotes(notes),
      why: kind === 'same' ? 'Мотив той самий: Сі♭, Ля, Сі♭, Соль у обох разах.' : `У прикладі B змінився ${notes[1] !== 69 ? 'другий' : 'четвертий'} звук.`
    };
  });
}

/** A motif with exactly one changed note at `position`, the rhythm unchanged. */
export function changedMotif(position, shift) {
  const motif = SHCHEDRYK_MOTIF.map(([n, v]) => [n, v]);
  motif[position][0] += shift || 1;
  return motif;
}

/** Evening 6: four rounds, the changed position differs every time (F63–66). */
function detectiveTasks(r) {
  const positions = r.shuffle([0, 1, 2, 3]);
  return positions.map(position => {
    const motif = changedMotif(position, r.pick([-2, -1, 1, 2]));
    return {
      prompt: 'Через океан мотив «Щедрика» переписали з помилкою. Послухай оригінал і копію та торкнися звука, що змінився.',
      kind: 'note',
      examples: [{id: 'original', label: 'Оригінал', score: motifScore(SHCHEDRYK_MOTIF)}, {id: 'task', label: 'Завдання', score: motifScore(motif)}],
      options: [0, 1, 2, 3].map(i => ({id: String(i), label: `${i + 1}-й звук`})),
      answer: String(position),
      motif,
      why: `Змінився ${position + 1}-й звук: в оригіналі на цьому місці ${['Сі♭', 'Ля', 'Сі♭', 'Соль'][position]}.`
    };
  });
}

const BUILDERS = {star: starTasks, koliadka: carolTasks, bells: bellTasks, shchedryk: shchedrykTasks, 'carol-of-bells': detectiveTasks};

/** Tasks of an evening for a seed (the tap and the creative evenings have their own screens). */
export function chapterTasks(chapterId, seed) {
  const build = BUILDERS[chapterId];
  if (!build) return [];
  // Evenings 2 and 5 use the real carols when they are in this build; otherwise the own tasks stay.
  if (chapterId === 'koliadka' && carol('UA08')) { const real = phraseTasks(carol('UA08'), rng(seed)); if (real) return real; }
  if (chapterId === 'shchedryk' && carol('UA01')) { const real = voiceTasks(carol('UA01'), rng(seed)); if (real) return real; }
  return build(rng(seed));
}

/** True when the evening is built on a real carol (so the screen can name it). */
export function realCarolOf(chapterId) {
  if (chapterId === 'koliadka' && carol('UA08') && phraseTasks(carol('UA08'), rng(1))) return 'Добрий вечір тобі';
  if (chapterId === 'shchedryk' && carol('UA01') && voiceTasks(carol('UA01'), rng(1))) return 'Щедрик';
  if (chapterId === 'vertep' && carol('UA07') && walkMelody(carol('UA07')).length >= 3) return 'Нова радість стала';
  return null;
}

/** The guided mini example of an evening: the real carol's own demonstration when it is there. */
export function demoFor(chapterId) {
  if (chapterId === 'koliadka' && carol('UA08')) {
    const wins = phraseWindows(carol('UA08')), tl = carol('UA08'), sec = b => b * 60 / (tl.tempo?.[0]?.bpm ?? 96);
    const first = wins.find((w, i) => wins.slice(i + 1).some(x => x.signature === w.signature)), again = first && wins.slice(wins.indexOf(first) + 1).find(w => w.signature === first.signature);
    if (again) {
      const part = w => clip({events: tl.events.filter(e => e.layer === '1')}, {from: sec(w.b), to: sec(w.b + 4)});
      return {text: 'Колядник співає «Добрий вечір тобі». Послухай: ця фраза повертається точно такою самою.', examples: [{id: 'a', label: 'Перша фраза', score: part(first)}, {id: 'b', label: 'Повтор', score: part(again)}]};
    }
  }
  if (chapterId === 'shchedryk' && carol('UA01')) return voiceDemo(carol('UA01'));
  if (chapterId === 'vertep' && carol('UA07') && walkMelody(carol('UA07')).length >= 3) return {text: 'Вертеп іде під мелодію «Нова радість стала». Один крок на кожну долю.', examples: [{id: 'demo', label: 'Послухати мелодію', score: clip(carol('UA07'), {from: 0, to: 6})}]};
  return DEMOS[chapterId];
}

/** The guided mini example before the tasks (F12, F23, F32, F42, F52, F62, F72). */
export const DEMOS = Object.freeze({
  star: {text: 'Перший звук — До, другий — Соль: другий вищий, і зірка засвічується вище.', examples: [{id: 'demo', label: 'Послухати приклад', score: tone(60, 67)}], marks: ['До', 'Соль ↑']},
  koliadka: {text: 'Та сама фраза двічі: спершу закінчується на До й звучить завершено, потім зупиняється на Ре — відкрито.',
    examples: [{id: 'home', label: 'Завершена', score: phrase(PRACTICE_PHRASES[0].notes.map((n, k) => [n, PRACTICE_PHRASES[0].value[k]]))}, {id: 'open', label: 'Відкрита', score: phrase(PRACTICE_PHRASES[0].notes.map((n, k) => [k === 7 ? 62 : n, PRACTICE_PHRASES[0].value[k]]))}]},
  vertep: {text: 'Один крок на кожну долю: чотири рівні удари, 80 ударів за хвилину.', examples: [{id: 'demo', label: 'Послухати кроки', score: phrase([[76, 1], [76, 1], [76, 1], [76, 1]], {bpm: 80, velocity: .5})}]},
  bells: {text: 'До і Мі♭ разом — мала терція. До і Мі разом — велика: на пів тону ширше.',
    examples: [{id: 'minor', label: 'До + Мі♭', score: together(60, 63)}, {id: 'major', label: 'До + Мі', score: together(60, 64)}]},
  shchedryk: {text: 'Мотив «Щедрика»: Сі♭, Ля, Сі♭, Соль — чотири звуки на три долі.', examples: [{id: 'demo', label: 'Послухати мотив', score: motifScore(SHCHEDRYK_MOTIF)}]},
  'carol-of-bells': {text: 'Оригінал, а потім той самий мотив, де другий звук на пів тону нижчий.',
    examples: [{id: 'original', label: 'Оригінал', score: motifScore(SHCHEDRYK_MOTIF)}, {id: 'changed', label: 'Змінений', score: motifScore(changedMotif(1, -1))}]},
  gift: {text: 'Торкнися клавіші: звук пролунає, а нота стане в перше вільне місце листівки.', examples: []}
});

// Evening 3 «Вертеп»: count-in 4, four steps with the clicks, four steps alone (F33).
export const VERTEP = Object.freeze({bpm: 80, countIn: 4, together: 4, alone: 4});
/** The walk of evening 3: the real tempo of «Нова радість стала» when that carol is in the build. */
export function vertepPlan() {
  const tl = carol('UA07');
  if (tl && walkMelody(tl).length >= 3) return {...VERTEP, bpm: tl.tempo?.[0]?.bpm ?? VERTEP.bpm, carol: true};
  return VERTEP;
}
export function vertepScore(plan = vertepPlan()) {
  const {bpm, countIn, together: withClicks} = plan;
  const T = 60 / bpm, events = [];
  if (plan.carol) {
    for (let i = 0; i < countIn; i++) events.push({at: i * T, duration: .12, notes: [i === 0 ? 84 : 79], velocity: i === 0 ? .7 : .5});
    for (const e of walkMelody(carol('UA07'), withClicks)) events.push({at: (countIn + e.startBeat) * T, duration: Math.max(.1, (e.endBeat - e.startBeat) * T * .95), notes: [e.midi], velocity: Math.min(.7, e.velocity)});
    return {events, duration: (countIn + withClicks + plan.alone) * T + .3};
  }
  for (let i = 0; i < countIn; i++) events.push({at: i * T, duration: .12, notes: [i === 0 ? 84 : 79], velocity: i === 0 ? .7 : .5});
  for (let i = 0; i < withClicks; i++) events.push({at: (countIn + i) * T, duration: .12, notes: [76], velocity: .45});
  return {events, duration: (countIn + withClicks + VERTEP.alone) * T + .3};
}
export function vertepTargets({bpm, countIn, together: withClicks, alone} = vertepPlan()) {
  const T = 60 / bpm;
  return Array.from({length: withClicks + alone}, (_, i) => (countIn + i) * T);
}

export const GIFT_KEYS = Object.freeze([60, 62, 64, 65, 67, 69, 71, 72]);
export const GIFT_LENGTH = 6;

/** A wish-motif from the creative evening: 1 beat each, the last 2 beats, tempo 80 (F73). */
export function giftScore(notes) {
  return phrase(notes.map((n, i) => [n, i === notes.length - 1 ? 2 : 1]), {bpm: 80});
}

/** The one-sentence ending of each evening (F06). */
export const ENDINGS = Object.freeze({
  star: 'Перша зірка засвітилася.',
  koliadka: 'Пісня дісталася наступного вікна.',
  vertep: 'Хода рушає далі.',
  bells: 'Дзвін лунає над селом.',
  shchedryk: 'Побажання пролунало.',
  'carol-of-bells': 'Мелодія знову звучить правильно.',
  gift: 'Твій подарунок збережено.'
});
