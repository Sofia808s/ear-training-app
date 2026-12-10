/**
 * Template A / B configs by work id. Only the internal preview channel carries them: in a public
 * build the branch is a constant false, so no config (and no chunk) reaches the bundle.
 * Educational derived timelines (derived/*.timeline.json, e.g. the W12 canon lab) follow the
 * same rule: they exist only where their exploration exists.
 */
const PREVIEW = typeof __MUSIC_CHANNEL__ !== 'undefined' && __MUSIC_CHANNEL__ === 'preview';
const LOADERS = PREVIEW ? import.meta.glob('./*.json', {import: 'default'}) : {};
const DERIVED = PREVIEW ? import.meta.glob('./derived/*.timeline.json', {import: 'default'}) : {};

export function hasExploration(workId) {
  return Boolean(LOADERS[`./${workId}.json`]);
}

export async function loadExploration(workId) {
  const load = LOADERS[`./${workId}.json`];
  if (!load) throw Error('Для цього твору дослідження ще немає.');
  return load();
}

/** Raw JSON of one educational timeline named by a config's derivedTimeline.file. */
export async function loadDerivedTimeline(file) {
  const load = DERIVED[`./derived/${String(file).replace(/^.*\//, '')}`];
  if (!load) throw Error('Навчальної побудови немає.');
  return load();
}
