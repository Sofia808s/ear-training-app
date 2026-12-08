// Honest offline state for «Про застосунок» (V5 app/05 §4): what this browser really has saved.
// The piano samples are cached as they are first played, so a fresh install is not fully offline.
import {AUDIO_CACHE} from '../audio/sample-repository.js';

export const SAMPLE_TOTAL = 216;
const SHELL_CACHE = 'ear-training-shell-v1';

export async function offlineStatus({cacheStorage = globalThis.caches, serviceWorker = globalThis.navigator?.serviceWorker} = {}) {
  const out = {worker: false, shell: false, samples: 0, total: SAMPLE_TOTAL};
  try { out.worker = Boolean(await serviceWorker?.getRegistration?.('/')); } catch { /* unsupported */ }
  try {
    if (!cacheStorage) return out;
    const names = await cacheStorage.keys();
    if (names.includes(SHELL_CACHE)) out.shell = Boolean(await (await cacheStorage.open(SHELL_CACHE)).match('/'));
    if (names.includes(AUDIO_CACHE)) {
      const keys = await (await cacheStorage.open(AUDIO_CACHE)).keys();
      out.samples = keys.filter(r => /\/audio\/pianos\/.+\.(?:ogg|mp3|m4a|flac|wav)$/i.test(r.url)).length;
    }
  } catch { /* storage unavailable: report nothing saved */ }
  return out;
}

export function offlineText(s) {
  if (!s.worker || !s.shell) return 'Офлайн-режим ще не підготовлено: застосунок працює, поки є інтернет.';
  if (s.samples >= s.total) return `Інтерфейс і всі ${s.total} звуків фортепіано збережено: застосунок працює без інтернету.`;
  return `Інтерфейс збережено для роботи без інтернету. Звуків фортепіано в пам’яті браузера: ${s.samples} із ${s.total}; без мережі звучатимуть лише вони. Решта зберігається, коли звучить уперше.`;
}
