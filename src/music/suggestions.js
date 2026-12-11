// Works the learner would like to find in the library. Stored only on this device (no sending anywhere).
export const SUGGESTIONS_KEY = 'ear-training-work-suggestions';
export const MAX_SUGGESTIONS = 100;

export function readSuggestions(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage?.getItem(SUGGESTIONS_KEY) || '[]');
    return Array.isArray(list) ? list.filter(x => x && typeof x.title === 'string') : [];
  } catch { return []; }
}

/** Returns {ok, reason?}. Title is required; author is optional; both are trimmed and capped. */
export function addSuggestion({title, author}, storage = globalThis.localStorage, now = () => new Date().toISOString()) {
  const t = String(title ?? '').trim().replace(/\s+/g, ' ').slice(0, 120);
  const a = String(author ?? '').trim().replace(/\s+/g, ' ').slice(0, 120);
  if (!t) return {ok: false, reason: 'title'};
  const list = readSuggestions(storage);
  if (list.some(x => x.title.toLowerCase() === t.toLowerCase() && (x.author || '').toLowerCase() === a.toLowerCase())) return {ok: true, duplicate: true};
  try {
    storage.setItem(SUGGESTIONS_KEY, JSON.stringify([...list, {title: t, author: a, at: now()}].slice(-MAX_SUGGESTIONS)));
  } catch { return {ok: false, reason: 'storage'}; }
  return {ok: true};
}
