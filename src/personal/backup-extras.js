// Data kept outside the main learning record, added to the same backup file (S05):
// Explore (favourites, game records, saved motifs), festival progress and interface settings.
// Preview festival progress is a test record and is never exported.
import {EXPLORE_KEY, validExplore} from '../explore/state.js';
import {FESTIVAL_KEY, validFestivalData} from '../festivals/store.js';
import {PREFERENCES_KEY, validPreferences} from './preferences.js';
import {DAILY_KEY} from './daily.js';

const validDaily = v => Boolean(v && v.version === 1 && v.days && typeof v.days === 'object' && !Array.isArray(v.days));

export const EXTRA_PARTS = Object.freeze([
  {id: 'explore', key: EXPLORE_KEY, valid: validExplore},
  {id: 'festival', key: FESTIVAL_KEY, valid: validFestivalData},
  {id: 'interface', key: PREFERENCES_KEY, valid: validPreferences},
  // Daily goal, streak and reminder choice (FINAL V7, additive).
  {id: 'daily', key: DAILY_KEY, valid: validDaily}
]);

/** Valid stored parts only; a damaged part is left out rather than copied. */
export function collectExtras(storage = globalThis.localStorage) {
  const out = {};
  for (const part of EXTRA_PARTS) {
    try {
      const value = JSON.parse(storage?.getItem(part.key) || 'null');
      if (part.valid(value)) out[part.id] = value;
    } catch { /* unreadable part: not exported */ }
  }
  return out;
}

/** Throws on anything unknown or invalid, so an import never half-applies. */
export function validateExtras(extras) {
  if (extras === undefined) return {};
  if (!extras || typeof extras !== 'object' || Array.isArray(extras)) throw Error('Некоректні додаткові дані копії.');
  for (const [id, value] of Object.entries(extras)) {
    const part = EXTRA_PARTS.find(p => p.id === id);
    if (!part) throw Error('Невідомий розділ резервної копії.');
    if (!part.valid(value)) throw Error('Некоректний розділ копії: ' + ({explore: 'Відкриття', festival: 'фестиваль', interface: 'налаштування інтерфейсу'})[id] + '.');
  }
  return extras;
}

/** Writes the parts present in the copy; parts the copy lacks stay as they are. */
export function applyExtras(extras, storage = globalThis.localStorage) {
  for (const part of EXTRA_PARTS) {
    if (extras?.[part.id] === undefined) continue;
    storage?.setItem(part.key, JSON.stringify(extras[part.id]));
  }
}

/** Short, human summary of a copy for the confirmation step. */
export function extrasSummary(extras = {}) {
  return {
    favourites: extras.explore?.favorites?.length ?? 0,
    motifs: extras.explore?.motifs?.length ?? 0,
    festivalEvenings: Object.values(extras.festival?.festivals ?? {}).reduce((n, f) => n + Object.values(f.chapters ?? {}).filter(c => c.completed).length, 0),
    gift: Object.values(extras.festival?.festivals ?? {}).some(f => Array.isArray(f.gift))
  };
}
