// «Різдвяна мандрівка»: the festival's own musical activities, one per chapter.
//
// Every activity asks only for skills taught in the first pilots: direction of a sound,
// steady pulse, major or minor third, the tonic, memory of a short motif. Answers are one
// tap; the first answer is final and is followed by a short explanation. The creative
// chapter has no right answer. The festival never gives course XP.
//
// Music: the «Щедрик» motif comes from the verified excerpt (REPERTOIRE.shchedryk). All other
// melodies are the app's own short phrases «у характері колядки», named as such; no folk
// tune is presented as verified notation before it has been checked.
//
// Tasks are rebuilt from a seed, so a resumed chapter continues with exactly the same material;
// a new attempt gets a new seed.

import {rng} from '../explore/random.js';

export const TASKS_PER_CHAPTER = 4;

/** Audio score in seconds from [midi | midi[], quarters] steps. */
export function phrase(steps, {bpm = 84, velocity = .62, start = 0} = {}) {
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

const DIRECTION = {up: 'Вище', down: 'Нижче'};

/** Chapter 1 «Перша зірка»: is the second star-signal higher or lower? */
function starTasks(r) {
  const directions = r.shuffle(['up', 'up', 'down', 'down']);
  return directions.map(direction => {
    const first = r.int(62, 72), step = r.int(3, 7) * (direction === 'up' ? 1 : -1);
    return {
      prompt: 'Друга зірка засвітилася вище чи нижче за першу?',
      options: [{id: 'up', label: DIRECTION.up}, {id: 'down', label: DIRECTION.down}],
      answer: direction,
      score: phrase([[first, 1.5], [first + step, 2]]),
      why: direction === 'up' ? 'Другий звук вищий: мелодія піднялася.' : 'Другий звук нижчий: мелодія спустилася.'
    };
  });
}

// Chapter 2: short phrases in the character of a carol (the app's own), in C major.
// "home" ends on the tonic До; "open" ends on Ре or Соль, so the phrase still waits.
const CAROL_PHRASES = [
  {notes: [67, 67, 69, 67, 65, 64, 62], value: [1, 1, 1, 1, .5, .5, 2]},
  {notes: [64, 65, 67, 67, 65, 64, 62], value: [1, 1, 1, 1, 1, 1, 2]},
  {notes: [60, 64, 67, 65, 64, 62, 64], value: [1, 1, 1, .5, .5, 1, 2]},
  {notes: [67, 65, 64, 62, 64, 65, 62], value: [1, .5, .5, 1, 1, 1, 2]}
];

/** Chapter 2 «Колядники»: does the phrase come home to the tonic or stay open? */
function carolTasks(r) {
  const endings = r.shuffle(['home', 'home', 'open', 'open']);
  return r.shuffle(CAROL_PHRASES).map((base, i) => {
    const ending = endings[i], notes = [...base.notes];
    notes[notes.length - 1] = ending === 'home' ? 60 : r.pick([62, 67]);
    const context = [[[48, 52, 55], 2]];   // До-мажорний тризвук задає тональність
    return {
      prompt: 'Колядка повернулася додому, до тоніки, чи залишилася відкритою?',
      options: [{id: 'home', label: 'Повернулася додому'}, {id: 'open', label: 'Залишилася відкритою'}],
      answer: ending,
      score: phrase([...context, ...notes.map((n, k) => [n, base.value[k]])]),
      notes,
      why: ending === 'home' ? 'Остання нота — До, тоніка до мажору: фраза спокійно завершилася.' : 'Остання нота не тоніка: фраза ніби чекає продовження.'
    };
  });
}

/** Chapter 3 «Вертеп»: is the procession's step steady or does it stumble? */
function vertepTasks(r) {
  const kinds = r.shuffle(['steady', 'steady', 'uneven', 'uneven']);
  return kinds.map(kind => {
    const beat = r.pick([.6, .66, .72]), count = 8, wrong = r.int(4, 6);
    const events = Array.from({length: count}, (_, i) => {
      const shift = kind === 'uneven' && i >= wrong ? beat * .38 : 0;
      return {at: i * beat + shift, duration: .14, notes: [i % 4 === 0 ? 45 : 52], velocity: i % 4 === 0 ? .7 : .5};
    });
    return {
      prompt: 'Вертепна хода йде рівно чи збилася з кроку?',
      options: [{id: 'steady', label: 'Рівно'}, {id: 'uneven', label: 'Збилася'}],
      answer: kind,
      score: {events, duration: count * beat + 1},
      why: kind === 'steady' ? 'Усі кроки на однаковій відстані: пульс рівний.' : 'Після кількох рівних кроків один запізнився — пульс зламався.'
    };
  });
}

/** Chapter 4 «Дзвони над селом»: two bells together, a major or a minor third? */
function bellTasks(r) {
  const sizes = r.shuffle([4, 4, 3, 3]);
  return sizes.map(size => {
    const low = r.int(57, 69);
    return {
      prompt: 'Два дзвони вдарили разом. Між ними велика чи мала терція?',
      options: [{id: '4', label: 'Велика терція'}, {id: '3', label: 'Мала терція'}],
      answer: String(size),
      score: phrase([[low, 1], [low + size, 1], [[low, low + size], 3]], {velocity: .6}),
      why: size === 4 ? 'Велика терція світліша й ширша: чотири півтони.' : 'Мала терція темніша й тісніша: три півтони.'
    };
  });
}

/** Variants of the «Щедрик» motif with one changed note (never the same as the original). */
function changedMotif(r) {
  const position = r.int(0, 3), motif = SHCHEDRYK_MOTIF.map(([n, v]) => [n, v]);
  const shift = r.pick([-2, -1, 1, 2]);
  motif[position][0] += shift;
  if (motif[position][0] === SHCHEDRYK_MOTIF[position][0]) motif[position][0] += 1;
  return {motif, position};
}

/** Chapter 5 «Щедрий вечір»: is this the «Щедрик» motif exactly? */
function shchedrykTasks(r) {
  const kinds = r.shuffle(['same', 'same', 'changed', 'changed']);
  return kinds.map(kind => {
    const {motif} = kind === 'same' ? {motif: SHCHEDRYK_MOTIF} : changedMotif(r);
    return {
      prompt: 'Це мотив «Щедрика» чи в ньому щось змінилося?',
      options: [{id: 'same', label: 'Мотив «Щедрика»'}, {id: 'changed', label: 'Щось змінилося'}],
      answer: kind,
      score: phrase([...SHCHEDRYK_MOTIF, [null, 1], ...motif].filter(([n]) => n !== null), {bpm: 92}),
      reference: true,
      why: kind === 'same' ? 'Сі♭, Ля, Сі♭, Соль — точно як у «Щедрику».' : 'Один звук інший, тому мотив звучить уже не так.'
    };
  });
}

/** Chapter 6 «Як "Щедрик" облетів світ»: which of the four notes changed? (tap the note) */
function detectiveTasks(r) {
  return Array.from({length: TASKS_PER_CHAPTER}, () => {
    const {motif, position} = changedMotif(r);
    return {
      prompt: 'Послухай мотив і знайди звук, який змінився. Торкнися його в нотах.',
      kind: 'note',
      options: [0, 1, 2, 3].map(i => ({id: String(i), label: `${i + 1}-й звук`})),
      answer: String(position),
      motif,
      score: phrase(motif, {bpm: 92}),
      why: `Змінився ${position + 1}-й звук: у «Щедрику» на цьому місці ${['Сі♭', 'Ля', 'Сі♭', 'Соль'][position]}.`
    };
  });
}

const BUILDERS = {star: starTasks, koliadka: carolTasks, vertep: vertepTasks, bells: bellTasks, shchedryk: shchedrykTasks, 'carol-of-bells': detectiveTasks};

/** Tasks of a chapter for a seed (the creative chapter has none: it is a composer). */
export function chapterTasks(chapterId, seed) {
  const build = BUILDERS[chapterId];
  return build ? build(rng(seed)).slice(0, TASKS_PER_CHAPTER) : [];
}

export const GIFT_KEYS = Object.freeze([60, 62, 64, 65, 67, 69, 71, 72]);
export const GIFT_LENGTH = 6;

/** A wish-motif from the creative chapter, played on the 8 keys До4–До5. */
export function giftScore(notes) {
  return phrase(notes.map((n, i) => [n, i === notes.length - 1 ? 2 : 1]), {bpm: 96});
}
