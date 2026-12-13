/**
 * Release gate of V6 music (Package 01 §10).
 *
 * Two channels:
 *  - 'preview' — internal development preview (dev server, `npm run build:preview`).
 *    All 35 materials are allowed here under the transferred contract.
 *  - 'public'  — `npm run build`. A work is allowed only when a person has set
 *    releaseReady=true AND cleared rights AND nothing holds it AND its notBefore date passed.
 *    Technical readiness alone never opens the gate; the code never sets releaseReady.
 *
 * The gate decides which files exist in the build at all (tools/vite-music-plugin.js), not
 * only which cards are shown.
 */
export const CHANNELS = Object.freeze(['preview', 'public']);

export function todayISO(date = new Date()) {
  // Kyiv calendar day: the release dates in the contract are Ukrainian dates.
  return new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit'}).format(date);
}

/** Reasons why a work may not be public; empty means public release is allowed. */
export function publicBlockers(work, today = todayISO()) {
  const reasons = [];
  if (work?.release?.releaseReady !== true) reasons.push('releaseReady не встановлено людиною');
  if (work?.release?.rightsClearedForPublicRelease !== true) reasons.push('права для публічного релізу не підтверджено');
  if (work?.rights?.hold) reasons.push('правовий статус HOLD');
  const notBefore = work?.release?.notBefore;
  if (notBefore && today < notBefore) reasons.push(`не раніше ${notBefore}`);
  return reasons;
}

export function isAvailable(work, {channel, today = todayISO()} = {}) {
  if (!work) return false;
  if (channel === 'preview') return true;
  return publicBlockers(work, today).length === 0;
}

/** The registry as one channel may see it: blocked works are removed, not hidden. */
export function registryForChannel(registry, {channel, today = todayISO()}) {
  if (!CHANNELS.includes(channel)) throw Error(`Невідомий канал музики: ${channel}`);
  const open = registry.works.filter(work => isAvailable(work, {channel, today}));
  const allowed = new Set(open.map(w => w.id));
  const isPublic = channel === 'public';
  return {
    schema: registry.schema,
    channel,
    editorialRevisions: isPublic ? {} : registry.editorialRevisions,
    libraryOrder: registry.libraryOrder.filter(id => allowed.has(id)),
    works: isPublic ? open.map(publicWork) : open,
    // The lesson-binding table is an internal QA register: it never leaves the preview channel.
    bindings: isPublic ? [] : registry.bindings.filter(b => allowed.has(b.workId))
  };
}

/**
 * A work as the public build carries it: what a listener needs (title, author, licence, credit,
 * source, cover, timelines), without the editorial and rights working notes of the registry
 * (review statuses, «звірити», HOLD history, check descriptions).
 */
export function publicWork(work) {
  const pub = work.rights?.public || {};
  const {description, editorialRevision, edition, contentStatus, quality, scoreVerified, technicalReady, rights, release, ...rest} = work;
  return {
    ...rest,
    full: {...work.full, windows: (work.full?.windows || []).map(({status, ...w}) => w)},
    focus: work.focus && (({requiresReview, ...f}) => f)(work.focus),
    origin: work.origin && {melody: work.origin.melody, arrangement: work.origin.arrangement},
    rights: {hold: false, license: pub.license || '', credit: pub.credit || '', source: rights?.r5?.source || work.sourceUrl || ''},
    release: {releaseReady: true, rightsClearedForPublicRelease: true, notBefore: release?.notBefore || null}
  };
}

/** Package files a channel may serve: playable timelines and covers of allowed works only. */
export function servedFiles(channelRegistry) {
  const files = [];
  for (const work of channelRegistry.works) {
    files.push(work.full.path);
    if (work.excerpt) files.push(work.excerpt.path);
    if (work.cover) files.push(work.cover.path);
  }
  return files;
}
