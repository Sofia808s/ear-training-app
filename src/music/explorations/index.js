/**
 * Template A / B configs by work id. The table comes from the music plugin
 * (tools/vite-music-plugin.js, virtual:music-explorations): the preview channel carries every
 * config, a public build only the configs of works its release gate opened, so a closed work
 * leaves no chunk in the public bundle. Educational derived timelines (derived/*.timeline.json,
 * e.g. the W12 canon lab) follow their parent work.
 */
import {LOADERS, DERIVED} from 'virtual:music-explorations';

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
