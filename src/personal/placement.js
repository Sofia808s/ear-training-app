// First-run orientation (V5, app/01 A05–A07): eight short listening examples and a
// conservative recommendation of where to start. No XP, no lesson is marked as passed,
// and «Не знаю» means "not checked", never a hearing error.
//
// The bank follows the proposal in app/01 §1: 2 direction, 2 pulse, 2 interval size,
// 1 tonic ending, 1 chord comparison. Every question is answerable from its instruction
// alone: no note names, interval names or mode names are required.
import {tones, line, rhythm, chordScore, rng} from '../lessons-v5/music.js';

export const UNKNOWN = 'unknown';

const STEADY = [0, 1, 2, 3, 4, 5, 6, 7];
const UNEVEN = [0, 1, 1.6, 3, 3.45, 5, 5.7, 7];

/** The eight items in a fixed skill order; A/B order and pulse order come from the seed. */
export function placementItems(seed = 1) {
  const random = rng(seed);
  const flip = () => random() < 0.5;
  const pulseFirstSteady = flip();
  const pulse = steady => ({
    skill: 'pulse',
    prompt: 'Удари йдуть рівно чи нерівно?',
    hint: 'Слухай відстані між ударами: чи вони однакові.',
    examples: [{id: 'task', label: 'Завдання', score: rhythm(steady ? STEADY : UNEVEN, {bpm: 80, midi: 72, beats: 8})}],
    options: [{id: 'even', label: 'Рівно'}, {id: 'uneven', label: 'Нерівно'}],
    answer: steady ? 'even' : 'uneven'
  });
  const ab = (skill, prompt, hint, a, b, answerIsA, options) => {
    const [first, second] = answerIsA ? [a, b] : [b, a];
    return {
      skill, prompt, hint,
      examples: [{id: 'A', label: 'Приклад A', score: first}, {id: 'B', label: 'Приклад B', score: second}],
      options: options || [{id: 'A', label: 'A'}, {id: 'B', label: 'B'}],
      answer: options ? null : 'A'
    };
  };
  const intervalA = flip(), intervalB = flip(), tonicA = flip();
  const items = [
    {skill: 'pitch', prompt: 'Другий звук вищий чи нижчий за перший?', hint: 'Порівняй тільки два звуки: другий піднявся чи опустився.',
      examples: [{id: 'task', label: 'Завдання', score: tones([60, 64])}],
      options: [{id: 'up', label: 'Вищий'}, {id: 'down', label: 'Нижчий'}], answer: 'up'},
    {skill: 'pitch', prompt: 'Другий звук вищий чи нижчий за перший?', hint: 'Порівняй тільки два звуки: другий піднявся чи опустився.',
      examples: [{id: 'task', label: 'Завдання', score: tones([67, 62])}],
      options: [{id: 'up', label: 'Вищий'}, {id: 'down', label: 'Нижчий'}], answer: 'down'},
    pulse(pulseFirstSteady),
    pulse(!pulseFirstSteady),
    {...ab('interval', 'У якому прикладі звуки далі один від одного?', 'Кожен приклад — два звуки. Послухай обидва й порівняй, наскільки далеко стрибає другий звук.',
      tones([60, 67]), tones([60, 62]), intervalA), answer: intervalA ? 'A' : 'B'},
    {...ab('interval', 'У якому прикладі звуки далі один від одного?', 'Різниця тут невелика. Послухай кожен приклад стільки разів, скільки потрібно.',
      tones([60, 64]), tones([60, 63]), intervalB), answer: intervalB ? 'A' : 'B'},
    {...ab('tonic', 'Яка фраза закінчується спокійно, ніби повернулася додому?', 'Обидві фрази починаються однаково. Слухай лише останній звук.',
      line([60, 64, 67, 65, 64, 62, [60, 2]]), line([60, 64, 67, 65, 64, 60, [62, 2]]), tonicA), answer: tonicA ? 'A' : 'B'},
    {skill: 'chord', prompt: 'Два акорди звучать однаково чи по-різному?', hint: 'Кожен приклад — три звуки разом. Порівняй загальне забарвлення.',
      examples: [{id: 'A', label: 'Приклад A', score: chordScore([60, 64, 67])}, {id: 'B', label: 'Приклад B', score: chordScore([60, 63, 67])}],
      options: [{id: 'same', label: 'Однаково'}, {id: 'different', label: 'По-різному'}], answer: 'different'}
  ];
  return items;
}

/** Counts per skill: {skill: {correct, checked, total}}. «Не знаю» is not checked. */
export function placementScore(items, answers) {
  const skills = {};
  items.forEach((item, i) => {
    const s = skills[item.skill] ??= {correct: 0, checked: 0, total: 0};
    s.total++;
    const a = answers[i];
    if (a && a !== UNKNOWN) {
      s.checked++;
      if (a === item.answer) s.correct++;
    }
  });
  return skills;
}

const sure = s => Boolean(s && s.total > 0 && s.correct === s.total);

/**
 * Where to start. Conservative: only skills that were actually confirmed move the start,
 * never beyond the first lesson of course 2, and nothing is marked as completed.
 * `lessons` is the catalogue in course order.
 */
export function placementAdvice(skills, lessons) {
  const course = n => lessons.filter(l => l.level === n);
  const c1 = course(1), c2 = course(2);
  if (['pitch', 'pulse', 'interval', 'tonic', 'chord'].every(k => sure(skills[k])) && c2.length)
    return {lessonId: c2[0].id, level: 2,
      reason: 'Ти впевнено розрізняєш напрям звуку, рівний пульс, відстані між звуками й завершення фрази.',
      note: 'Курс 1 лишається відкритим: там вводяться нотний запис і тривалості.'};
  if (sure(skills.pitch) && sure(skills.pulse) && c1[2])
    return {lessonId: c1[2].id, level: 1, reason: 'Ти впевнено розрізняєш напрям звуку і рівний пульс.', note: 'Перші два уроки можна відкрити будь-коли.'};
  if (sure(skills.pitch) && c1[1])
    return {lessonId: c1[1].id, level: 1, reason: 'Ти впевнено розрізняєш напрям звуку.', note: 'Перший урок можна відкрити будь-коли.'};
  return {lessonId: c1[0]?.id, level: 1, reason: 'Найзручніше почати з першого уроку: він пояснює все з самого початку.', note: 'Вільний тренажер у «Відкритті» доступний завжди.'};
}


/**
 * Advice after the express check for experienced learners (FINAL V9). It keeps the approved
 * ceiling of the first-run advice: never beyond the first lesson of course 2.
 */
export function expressAdvice(skills, lessons) {
  const course = n => lessons.filter(l => l.level === n);
  const c1 = course(1), c2 = course(2);
  const right = Object.values(skills).reduce((n, s) => n + s.correct, 0);
  if (right === 4 && c2.length)
    return {lessonId: c2[0].id, level: 2, reason: 'Усі чотири завдання — точно: інтервал, акорд, лад і мелодична пам’ять.',
      note: 'Курс 1 лишається відкритим: там вводяться нотний запис і тривалості.'};
  if (right >= 2 && c1[2])
    return {lessonId: c1[2].id, level: 1, reason: `Точно ${right} із 4: слух уже тримає основу.`, note: 'Перші два уроки можна відкрити будь-коли.'};
  return {lessonId: c1[0]?.id, level: 1, reason: 'Найзручніше почати з першого уроку: він швидко пройдеться основою і покаже, як усе влаштовано.', note: 'Вільний тренажер у «Відкритті» доступний завжди.'};
}
