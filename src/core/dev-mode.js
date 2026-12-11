// Author's demonstration mode (FINAL V9, owner decision 11.12.2026).
// By default only lesson 1.1 (and the lesson the learner's own goal points at) is open, and only
// the festival scenes whose date has come. `?dev=1` in the address opens every lesson and all three
// festival weeks for this browser tab session, e.g. to record the promo video; `?dev=0` ends it.
// Nothing in the interface shows or toggles it.
const KEY = 'ear-training-dev';
const LEGACY_KEY = 'ear-training-unlock-all';

export function devMode(search = globalThis.location?.search || '', session = globalThis.sessionStorage, storage = globalThis.localStorage) {
  const asked = new URLSearchParams(search).get('dev');
  // The old, persistent «unlock all» switch is retired: it must not keep lessons open for anyone.
  try { storage?.removeItem(LEGACY_KEY); } catch { /* private mode */ }
  if (!session) return asked === '1';
  try {
    if (asked === '1') session?.setItem(KEY, '1');
    else if (asked === '0') session?.removeItem(KEY);
    return session?.getItem(KEY) === '1';
  } catch { return asked === '1'; }
}
