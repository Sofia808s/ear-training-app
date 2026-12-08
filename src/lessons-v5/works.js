/**
 * The learner's saved works («Мої мелодії», Explore → Experiments), read for
 * a lesson's closing story (6.7 hears the learner's own answer, 6.8 its phrase).
 * Read-only: saving goes through the lesson API (store.saveMelody).
 */
const KEY = 'ear-training-app-v1';

/** The latest saved melody whose id starts with `prefix`, or null. */
export function latestWork(prefix) {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    const list = raw ? JSON.parse(raw)?.creations?.melodies : null;
    if (!Array.isArray(list)) return null;
    const mine = list.filter(m => typeof m?.id === 'string' && m.id.startsWith(prefix) && Array.isArray(m.notes));
    mine.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return mine[0] ?? null;
  } catch {
    return null;
  }
}
