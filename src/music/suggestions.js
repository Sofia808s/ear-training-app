// Works the learner would like to find in the library (FINAL V9).
// A suggestion is sent to the project's author through Formspree (POST, JSON: songTitle, artist).
// Without internet it is kept on this device (`sent: false`) and sent again once the browser is online.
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

export const FORMSPREE_URL = 'https://formspree.io/f/mnpvpggw';

function mark(storage, entry, change) {
  try {
    const list = readSuggestions(storage).map(x => (x.title === entry.title && (x.author || '') === (entry.author || '') ? {...x, ...change} : x));
    storage.setItem(SUGGESTIONS_KEY, JSON.stringify(list));
  } catch { /* private mode */ }
}

async function post({title, author}, fetcher) {
  const response = await fetcher(FORMSPREE_URL, {
    method: 'POST',
    headers: {'Accept': 'application/json', 'Content-Type': 'application/json'},
    body: JSON.stringify({songTitle: title, artist: author || ''})
  });
  if (!response?.ok) throw Error('send');
}

/**
 * Saves the suggestion on the device and sends it. Returns {ok, sent, reason?}:
 * sent: true when Formspree accepted it, false when it waits on the device for the network.
 */
export async function sendSuggestion({title, author}, {storage = globalThis.localStorage, fetcher = (...a) => fetch(...a), online = globalThis.navigator?.onLine !== false} = {}) {
  const saved = addSuggestion({title, author}, storage);
  if (!saved.ok) return {ok: false, sent: false, reason: saved.reason};
  const entry = readSuggestions(storage).find(x => x.title.toLowerCase() === String(title).trim().replace(/\s+/g, ' ').toLowerCase()) || {title, author};
  if (!online) { mark(storage, entry, {sent: false}); return {ok: true, sent: false}; }
  try {
    await post(entry, fetcher);
    mark(storage, entry, {sent: true});
    return {ok: true, sent: true};
  } catch {
    mark(storage, entry, {sent: false});
    return {ok: true, sent: false};
  }
}

/** Sends the suggestions that waited for the network. Returns how many were sent. */
let flushing = null;
export function flushSuggestions(options = {}) {
  // One flush at a time: an «online» event and a mount at the same moment never send twice.
  flushing ??= flushNow(options).finally(() => { flushing = null; });
  return flushing;
}
async function flushNow({storage = globalThis.localStorage, fetcher = (...a) => fetch(...a)} = {}) {
  let sent = 0;
  for (const entry of readSuggestions(storage).filter(x => x.sent === false)) {
    try { await post(entry, fetcher); mark(storage, entry, {sent: true}); sent++; } catch { break; }
  }
  return sent;
}
