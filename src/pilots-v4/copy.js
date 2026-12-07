/**
 * Shared texts of the V4 pilot runtime. Lesson-specific texts live in the
 * scenarios; everything here is reused by more than one lesson.
 */

/** Tap feedback with the V4 priority: no taps → counts → tempo/evenness. */
export function tapVerdictText(r) {
  if (!r || r.verdict === 'none' || !r.taps?.length) return 'Не було натискань. Почни після чотирьох вступних ударів.';
  if (r.verdict === 'count') {
    const parts = [];
    if (r.missed) parts.push(`Пропущено ударів: ${r.missed}.`);
    if (r.extras) parts.push(`Зайвих натискань: ${r.extras}.`);
    return parts.join(' ') + ' Натискай один раз на кожну долю.';
  }
  if (r.verdict === 'slow') return 'Натискання поступово сповільнювались.';
  if (r.verdict === 'fast') return 'Натискання поступово прискорювались.';
  if (r.verdict === 'uneven') return 'Усі долі на місці, але проміжки між натисканнями нерівні.';
  if (r.verdict === 'pass-unsteady') return 'Усі долі зараховано, хоча проміжки трохи коливались.';
  return 'Пульс залишився рівним: кожне натискання збіглося з долею.';
}

/** The kind of the most frequent tap problem in a list of results (for the summary advice). */
export function tapProblem(results) {
  const count = {};
  for (const r of results) if (r && !r.good) count[r.verdict] = (count[r.verdict] ?? 0) + 1;
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export const LISTEN_TEXT = {
  listening: 'Слухай',
  example: 'Приклад',
  a: 'Варіант А',
  b: 'Варіант Б',
  c: 'Варіант В'
};
