// Honest offline state for «Про застосунок» (V5 app/05 §4): what this browser really has saved.
// The piano samples are cached as they are first played, so a fresh install is not fully offline.
import {AUDIO_CACHE} from '../audio/sample-repository.js';

export const SAMPLE_TOTAL = 216;
// The worker names its shell cache by version (ear-training-shell-v2 in app-sw.js); any version counts.
const SHELL_PREFIX = 'ear-training-shell-';

export async function offlineStatus({cacheStorage = globalThis.caches, serviceWorker = globalThis.navigator?.serviceWorker} = {}) {
  const out = {worker: false, shell: false, samples: 0, total: SAMPLE_TOTAL};
  try { out.worker = Boolean(await serviceWorker?.getRegistration?.('/')); } catch { /* unsupported */ }
  try {
    if (!cacheStorage) return out;
    const names = await cacheStorage.keys();
    for (const name of names.filter(n => n.startsWith(SHELL_PREFIX))) {
      if (await (await cacheStorage.open(name)).match('/')) out.shell = true;
    }
    if (names.includes(AUDIO_CACHE)) {
      const keys = await (await cacheStorage.open(AUDIO_CACHE)).keys();
      out.samples = keys.filter(r => /\/audio\/pianos\/.+\.(?:ogg|mp3|m4a|flac|wav)$/i.test(r.url)).length;
    }
  } catch { /* storage unavailable: report nothing saved */ }
  return out;
}

/** What a PWA install gives, independent of this device's state (V15). */
export const OFFLINE_ABOUT = 'Ear to Ear — веб-застосунок (PWA): його можна встановити на головний екран телефона чи комп’ютера й відкривати як окрему програму. Після першого відкриття інтерфейс і уроки зберігаються в браузері, а кожен звук фортепіано — щойно прозвучить уперше. Бібліотека творів у «Відкритті» завантажується з мережі.';

export function offlineText(s) {
  if (!s.worker || !s.shell) return 'На цьому пристрої збереження ще не завершено: відкрий застосунок з інтернетом, і він підготується до роботи без мережі.';
  if (s.samples >= s.total) return `Готово до роботи без інтернету: інтерфейс і всі ${s.total} звуків фортепіано збережено.`;
  return `Інтерфейс збережено для роботи без інтернету. Звуків фортепіано в пам’яті: ${s.samples} із ${s.total}; решта збережеться, коли прозвучить уперше.`;
}
