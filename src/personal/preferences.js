// Interface preferences kept apart from learning data (own key, own version), so a change here
// can never damage progress: theme, language, and one-time hints already shown.
export const PREFERENCES_KEY = 'ear-training-ui-v1';
export const THEMES = ['light', 'system', 'dark'];
export const LANGUAGES = [{id: 'uk', available: true}, {id: 'en', available: false}];
const DEFAULTS = () => ({version: 1, theme: 'light', language: 'uk', hints: []});

export function validPreferences(v) {
  return Boolean(v && v.version === 1 && THEMES.includes(v.theme) && LANGUAGES.some(l => l.id === v.language && l.available) && Array.isArray(v.hints) && v.hints.every(h => typeof h === 'string'));
}

export function createPreferences(storage = globalThis.localStorage) {
  let cache = null;
  const read = () => {
    if (cache) return cache;
    try { const v = JSON.parse(storage?.getItem(PREFERENCES_KEY) || 'null'); cache = validPreferences(v) ? v : DEFAULTS(); } catch { cache = DEFAULTS(); }
    return cache;
  };
  const write = next => { if (!validPreferences(next)) return false; cache = next; try { storage?.setItem(PREFERENCES_KEY, JSON.stringify(next)); } catch {} return true; };
  return {
    read,
    setTheme: theme => write({...read(), theme}),
    setLanguage: language => write({...read(), language}),
    hintSeen: id => read().hints.includes(id),
    markHint: id => read().hints.includes(id) || write({...read(), hints: [...read().hints, id]}),
    resetHints: () => write({...read(), hints: []})
  };
}

/** Theme actually applied: 'system' follows the operating system. */
export function resolvedTheme(theme, prefersDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches) {
  return theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
}

export const preferences = createPreferences();
