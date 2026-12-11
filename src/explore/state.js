// Explore state in its own localStorage key, so course progress is never touched.
// version 1: {favorites[], discovered{pieceId: [feature]}, games{id: {record, session}}, motifs[]}
// Optional, additive (V6.2): explorations{explorationId: {step, steps{stepId: status}, finished}}.
// Older saved data without it stays valid; nothing is converted.
// Optional, additive (PACKAGE 06): works[] (creative works of the four workshops), seen{} (one-time
// intros), trainer{history[]}. Game records made under the PACKAGE 06 rules use the key `<level>@2`.

export const EXPLORE_KEY = 'ear-training-explore-v1';
const empty = () => ({version: 1, favorites: [], discovered: {}, games: {}, motifs: []});

export function validExplore(value) {
  return Boolean(value && value.version === 1 && Array.isArray(value.favorites) && value.discovered && typeof value.discovered === 'object'
    && value.games && typeof value.games === 'object' && Array.isArray(value.motifs));
}

export function createExploreStore(storage = globalThis.localStorage) {
  let cache = null;
  const read = () => {
    if (cache) return cache;
    try { const v = JSON.parse(storage?.getItem(EXPLORE_KEY) || 'null'); cache = validExplore(v) ? v : empty(); }
    catch { cache = empty(); }
    return cache;
  };
  const write = next => { cache = next; try { storage?.setItem(EXPLORE_KEY, JSON.stringify(next)); } catch {} return next; };
  const update = fn => write(fn(structuredClone(read())));
  return {
    read,
    toggleFavorite: id => update(s => { s.favorites = s.favorites.includes(id) ? s.favorites.filter(x => x !== id) : [...s.favorites, id]; return s; }),
    discover: (id, feature) => update(s => { const list = s.discovered[id] || []; if (!list.includes(feature)) s.discovered[id] = [...list, feature]; return s; }),
    saveSession: (game, session) => update(s => { s.games[game] = {...(s.games[game] || {}), session}; return s; }),
    clearSession: game => update(s => { if (s.games[game]) delete s.games[game].session; return s; }),
    /** Keeps the better record; `better(a, b)` says whether a beats b. */
    record: (game, level, result, better) => update(s => {
      const g = s.games[game] || {}, records = g.records || {};
      if (!records[level] || better(result, records[level])) records[level] = {...result, at: new Date().toISOString()};
      s.games[game] = {...g, records};
      return s;
    }),
    /** Like record(), and says whether this result became the new record. */
    recordBest(game, key, result, better) {
      const previous = read().games[game]?.records?.[key];
      const isNew = !previous || better(result, previous);
      if (isNew) update(s => { const g = s.games[game] || {}; s.games[game] = {...g, records: {...(g.records || {}), [key]: {...result, at: new Date().toISOString()}}}; return s; });
      return {isNew, first: !previous};
    },
    readExploration: id => read().explorations?.[id] || null,
    saveExploration: (id, value) => update(s => { s.explorations = {...(s.explorations || {}), [id]: {...value, at: new Date().toISOString()}}; return s; }),
    saveMotif: motif => update(s => { s.motifs = [{...motif, at: new Date().toISOString()}, ...s.motifs].slice(0, 12); return s; }),
    removeMotif: at => update(s => { s.motifs = s.motifs.filter(m => m.at !== at); return s; })
  };
}
