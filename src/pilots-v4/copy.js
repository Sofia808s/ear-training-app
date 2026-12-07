/**
 * Shared texts of the V4 pilot runtime. Lesson-specific texts live in the
 * scenarios; everything here is reused by more than one lesson.
 */

/** Tap feedback with the V4 priority: no taps → counts → tempo/evenness. */
export function tapVerdictText(r) {
  if (!r || r.verdict === 'none' || !r.taps?.length) return 'Не було натискань. Почни після чотирьох вступних ударів.';
  if (r.verdict === 'count') {
    // V5: when taps were there but landed between the beats, the main text says so;
    // the counts become a secondary diagnosis and never call every tap «extra».
    const n = r.expected?.length ?? (r.matched?.length ?? 0) + (r.missed ?? 0);
    const offBeat = r.taps.length >= Math.max(2, n - 1) && r.missed > 0 && r.extras > 0 && (r.matched?.length ?? 0) < n / 2;
    if (offBeat) return r.rhythm ? 'Натискання не збіглися зі звуками ритму. Тримай пульс і спробуй ще раз.' : 'Натискання не збіглися з пульсом. Спробуй рівніше.';
    const parts = [];
    if (r.missed) parts.push(`${r.rhythm ? 'Пропущено звуків' : 'Пропущено долей'}: ${r.missed}.`);
    if (r.extras) parts.push(`Зайвих натискань: ${r.extras}.`);
    return parts.join(' ') + ' ' + (r.rhythm ? 'Натискай один раз на кожен звук, паузи пропускай.' : 'Натискай один раз на кожну долю.');
  }
  if (r.rhythm && r.verdict === 'pass') return 'Ритм повторено: кожне натискання збіглося зі звуком.';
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

/** Secondary numbers under the main tap text (V5: diagnostics stay second). */
export function tapDiagnosis(r) {
  if (!r || r.verdict !== 'count' || !r.taps?.length) return '';
  const parts = [`${r.rhythm ? 'Збіглося звуків' : 'Збіглося долей'}: ${r.matched?.length ?? 0} із ${r.expected?.length ?? 0}`];
  if (r.missed) parts.push(`пропущено: ${r.missed}`);
  if (r.extras) parts.push(`зайвих: ${r.extras}`);
  return parts.join(' · ');
}

export const LISTEN_TEXT = {
  listening: 'Слухай',
  example: 'Приклад',
  a: 'Варіант А',
  b: 'Варіант Б',
  c: 'Варіант В'
};
