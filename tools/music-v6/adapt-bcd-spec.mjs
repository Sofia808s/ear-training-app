// Adapts the V6 B/C/D exploration specifications (V6_BCD_17_specs.zip, unpacked outside src/)
// to the exploration schema the app actually runs (src/music/exploration.js).
//
// Usage: node tools/music-v6/adapt-bcd-spec.mjs <specDir> <workId> [<workId> ...]
//
// The scenario stays as specified: steps, windows, groups, texts, evidence. Only technical
// names are adapted, and every change is listed here:
//  - edition: the specification names the package baseline («R6 baseline»); the app compares
//    the edition of the loaded timeline, so its own first word is used and the specification's
//    value is kept as `specEdition`.
//  - voices: `label` must be the layer's label in the score («Доріжка 1»); the specification's
//    pedagogical name becomes `display` (what the page shows).
//  - roleProjection: timelineKind becomes "projection" (the runtime copy, as W03).
//  - per-work additions below (OVERRIDES): short scene notes and marks that the existing
//    resolver checks against the notes (entryBeats, cycles, …). No note data is written.
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const [specDir, ...ids] = process.argv.slice(2);
if (!specDir || !ids.length) throw Error('usage: adapt-bcd-spec.mjs <specDir> <workId>…');

const NO_METER_NOTE = 'Метр у цьому MIDI-джерелі не позначено, тому номерів тактів немає.';

/** Additions per work: each one is checked by the resolver against the real notes. */
const OVERRIDES = {
  UA04: {
    steps: {inner: {entryBeats: [15]}}
  },
  // The specification says both voices repeat; the second claim is checked note by note.
  UA08: {comparisons: [{windows: ['a', 'return'], voice: 'lower', match: 'relative-start-pitch-duration'}]},
  UA06: {sceneNote: NO_METER_NOTE},
  UA07: {sceneNote: NO_METER_NOTE},
  UA12: {sceneNote: NO_METER_NOTE},
  W04: {
    laneNote: 'Верхні звуки тут — розкладені співзвуччя, а не окрема мелодія.'
  },
  W11: {
    sceneNote: 'Ролі в тактах 1–3 — навчальна класифікація нот, не авторська розмітка голосів.'
  }
};

const ORDER = ['schema', 'id', 'workId', 'edition', 'specEdition', 'editionNote', 'template', 'templateVersion', 'locale', 'title', 'question',
  'sceneNote', 'sceneInfo', 'laneNote', 'entry', 'about', 'timelineKind', 'graded', 'xp', 'meterPolicy', 'scope', 'voices', 'voiceGroups', 'windows',
  'visualization', 'roleProjection', 'roleProjectionNote', 'rhythm', 'form', 'freeWindows', 'harmonyCards', 'pedagogy', 'steps', 'controls',
  'exit', 'comparison', 'comparisons', 'evidenceChecks', 'sourceEvidence', 'focusEvidence', 'windowEvidence'];

for (const id of ids) {
  const spec = JSON.parse(readFileSync(path.join(specDir, `${id}.json`), 'utf8'));
  const timeline = JSON.parse(readFileSync(path.join(ROOT, `music/v6/package/content/${id}/timeline.json`), 'utf8'));
  const labels = new Map((timeline.layers || timeline.tracks || []).map(layer => [String(layer.id), layer.label]));
  const config = structuredClone(spec);

  config.specEdition = spec.edition;
  config.edition = String(timeline.edition || '').trim().split(/\s/)[0];

  if (spec.roleProjection) config.timelineKind = 'projection';
  else {
    for (const [key, voice] of Object.entries(config.voices)) {
      const scoreLabel = labels.get(String(voice.layer));
      if (!scoreLabel) throw Error(`${id}: шару ${voice.layer} немає`);
      config.voices[key] = {layer: String(voice.layer), label: scoreLabel, ...(scoreLabel !== voice.label ? {display: voice.label} : {})};
    }
  }

  const extra = OVERRIDES[id] || {};
  for (const [key, value] of Object.entries(extra)) if (key !== 'steps') config[key] = value;
  for (const [stepId, fields] of Object.entries(extra.steps || {})) {
    const step = config.steps.find(s => s.id === stepId);
    if (!step) throw Error(`${id}: кроку ${stepId} немає`);
    Object.assign(step, fields);
  }

  const unknown = Object.keys(config).filter(key => !ORDER.includes(key));
  if (unknown.length) throw Error(`${id}: поля ${unknown.join(', ')} не описано`);
  const out = Object.fromEntries(ORDER.filter(key => key in config).map(key => [key, config[key]]));
  writeFileSync(path.join(ROOT, `src/music/explorations/${id}.json`), `${JSON.stringify(out, null, 1)}\n`);
  console.log(id, 'ok');
}
