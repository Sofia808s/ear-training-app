/**
 * Template A configs by work id. Only the internal preview channel carries them: in a public
 * build the branch is a constant false, so no config (and no chunk) reaches the bundle.
 */
const PREVIEW = typeof __MUSIC_CHANNEL__ !== 'undefined' && __MUSIC_CHANNEL__ === 'preview';
const LOADERS = PREVIEW ? import.meta.glob('./*.json', {import: 'default'}) : {};

export function hasExploration(workId) {
  return Boolean(LOADERS[`./${workId}.json`]);
}

export async function loadExploration(workId) {
  const load = LOADERS[`./${workId}.json`];
  if (!load) throw Error('Для цього твору дослідження ще немає.');
  return load();
}
