/**
 * Music Registry V6.1: the one runtime source of V6 music data.
 *
 * - Metadata come from /music/v6/index.json, already filtered by the release gate of the
 *   build channel (tools/vite-music-plugin.js). Nothing about works is compiled into the JS
 *   bundle, so a public build without released works carries no unreleased music at all.
 * - Timelines (full score, listening excerpt) are fetched only when a work is opened and are
 *   cached per registry. Piano samples are prepared later by the transport, only for the
 *   pitches and dynamics of the loaded timeline.
 * - 24 works form the library; 11 training materials serve lessons and are not cards.
 */
import {prepareTimeline} from './timeline.js';
import {isAvailable} from './release-gate.js';

/* global __MUSIC_CHANNEL__ */
export const MUSIC_CHANNEL = typeof __MUSIC_CHANNEL__ === 'string' ? __MUSIC_CHANNEL__ : 'public';
export const MUSIC_BASE = '/music/v6/';

export const MUSIC_ERRORS = Object.freeze({
  index: 'Не вдалося відкрити музичну бібліотеку.',
  timeline: 'Не вдалося відкрити запис.',
  missing: 'Нотний матеріал ще не прийнято.'
});

export function createMusicRegistry({fetcher = (...args) => fetch(...args), base = MUSIC_BASE, channel = MUSIC_CHANNEL} = {}) {
  let indexPromise = null;
  const timelines = new Map();

  async function getJSON(url, message) {
    let response;
    try {
      response = await fetcher(url);
    } catch {
      throw Error(message);
    }
    if (!response?.ok) throw Error(message);
    try {
      return await response.json();
    } catch {
      throw Error(message);
    }
  }

  function load() {
    indexPromise ??= getJSON(`${base}index.json`, MUSIC_ERRORS.index)
      .then(index => {
        if (index?.schema !== 'eartraining.music.registry.v1' || !Array.isArray(index.works)) throw Error(MUSIC_ERRORS.index);
        if (index.channel !== channel) throw Error(MUSIC_ERRORS.index);
        // Defence in depth: the client applies the same gate as the build.
        const works = index.works.filter(work => isAvailable(work, {channel}));
        const byId = new Map(works.map(w => [w.id, w]));
        const byAlias = new Map(works.flatMap(w => (w.aliases || []).map(alias => [alias, w.id])));
        return {...index, works, byId, byAlias};
      })
      .catch(error => {
        indexPromise = null;
        throw error;
      });
    return indexPromise;
  }

  async function library() {
    const index = await load();
    return index.libraryOrder.map(id => index.byId.get(id)).filter(w => w?.kind === 'library');
  }

  async function training() {
    const index = await load();
    return index.works.filter(w => w.kind === 'training');
  }

  async function get(id) {
    const index = await load();
    return index.byId.get(id) || index.byId.get(index.byAlias.get(id)) || null;
  }

  /** Resolves a V5 piece id (e.g. 'shchedryk') or a V6 id to the canonical V6 id. */
  async function canonicalId(id) {
    return (await get(id))?.id ?? null;
  }

  /** Prepared timeline of one work: kind 'excerpt' (listening) or 'full' (study windows). */
  function timeline(id, kind = 'excerpt') {
    const key = `${id}:${kind}`;
    if (!timelines.has(key)) {
      const job = (async () => {
        const work = await get(id);
        const part = kind === 'full' ? work?.full : work?.excerpt;
        if (!part) throw Error(MUSIC_ERRORS.missing);
        const data = await getJSON(base + part.path, MUSIC_ERRORS.timeline);
        if (data?.id !== work.id) throw Error(MUSIC_ERRORS.timeline);
        return prepareTimeline(data, kind);
      })();
      job.catch(() => timelines.delete(key));
      timelines.set(key, job);
    }
    return timelines.get(key);
  }

  function coverURL(work) {
    return work?.cover ? base + work.cover.path : null;
  }

  async function bindingsFor(lessonNumber) {
    const index = await load();
    return (index.bindings || []).filter(b => b.lesson === lessonNumber);
  }

  return {channel, load, library, training, get, canonicalId, timeline, coverURL, bindingsFor};
}

let shared = null;
/** One registry per page, so timelines are fetched once. */
export function musicRegistry() {
  shared ??= createMusicRegistry();
  return shared;
}

/** Library search and segments: Усі / Українські / Світові / Народні / Обране. */
export const SEGMENTS = Object.freeze(['all', 'ua', 'world', 'folk', 'favorites']);

/**
 * Folk material by the origin of the melody (registry `origin.melody`, from
 * music/v6/work-origins.json and the source passports), never by the composer's name.
 * An arrangement of a folk song (Леонтович «Щедрик») is folk and still names its arranger.
 */
export function isFolk(work) {
  return work?.origin?.melody === 'folk';
}

/** Case and apostrophe variants (' ’ ʼ ` ′) compare equal. */
export function normalizeSearch(text) {
  return String(text || '').toLocaleLowerCase('uk').replace(/[\u2019\u02BC\u2018`\u2032\u00B4]/g, "'").replace(/\s+/g, ' ').trim();
}

export function filterLibrary(works, {query = '', segment = 'all', favorites = []} = {}) {
  const q = normalizeSearch(query);
  const favorite = work => favorites.includes(work.id) || (work.aliases || []).some(a => favorites.includes(a));
  return works.filter(work => {
    if (segment === 'ua' && work.region !== 'UA') return false;
    if (segment === 'world' && work.region === 'UA') return false;
    if (segment === 'folk' && !isFolk(work)) return false;
    if (segment === 'favorites' && !favorite(work)) return false;
    if (!q) return true;
    return normalizeSearch(`${work.title} ${work.composer} ${(work.skills || []).join(' ')}`).includes(q);
  });
}

/** Favourite state of a V6 work, honouring favourites saved under its V5 id. */
export function isFavorite(work, favorites) {
  return favorites.includes(work.id) || (work.aliases || []).some(a => favorites.includes(a));
}
