/**
 * Study timelines for guided explorations (Package 02.A.3–03.B.1).
 *
 * An exploration usually studies the work's own full timeline. Two adapters give it another,
 * runtime-only view of the same music. Both return a prepared timeline in the shape of
 * src/music/timeline.js (events, map, layers, byId…), so the shared transport and scene play it
 * with no second scheduler. Neither adapter changes the canonical data.
 *
 *  - deriveTimeline (W12 «Frère Jacques»): a separate educational score built from the
 *    canonical one-voice melody (three entries of the same tune). It is checked note by note
 *    against the canonical melody: same pitch, duration and velocity, start = original + offset,
 *    and every note names its source note. It is never a new work or a new library card.
 *
 *  - projectRoles (W03 «Місячна соната», template B): a copy of the chosen canonical notes with
 *    only `layer` changed to a musical role (melody / arpeggio / bass). Ids, pitch, velocity,
 *    beats, tempo and meter stay; every note belongs to exactly one role; the copy covers
 *    exactly the notes that start inside its window and ends at the window end.
 */
import {prepareTimeline, polyphonyOf} from './timeline.js';

const EPSILON = 1e-6;
const same = (a, b) => Math.abs(a - b) < EPSILON;

function refuse(problems) {
  if (problems.length) throw Error(problems.join('; '));
}

/**
 * raw: the educational timeline JSON; canonical: the prepared full timeline of the source work;
 * spec: config.derivedTimeline {sourceWorkId, offsetBeats, kind}.
 * Returns a prepared timeline with kind 'derived' and the source work's id.
 */
export function deriveTimeline(raw, canonical, spec) {
  const problems = [];
  if (spec?.kind !== 'educational-derived') problems.push('похідна партитура: очікується kind educational-derived');
  if (canonical?.id !== spec?.sourceWorkId) problems.push(`похідна партитура: джерело ${spec?.sourceWorkId}, а завантажено ${canonical?.id}`);
  refuse(problems);

  const prepared = prepareTimeline(raw, 'derived');
  const layers = prepared.layers.map(layer => layer.id);
  const offsets = spec.offsetBeats || [];
  if (layers.length !== offsets.length) problems.push(`похідна партитура: ${layers.length} голоси, а зміщень ${offsets.length}`);

  // Every voice is the canonical melody, note for note, shifted by its offset.
  const source = canonical.events;
  const sourceIds = new Set(source.map(e => e.id));
  const notesOf = layer => raw.notes.filter(n => String(n.layer) === layer).sort((a, b) => a.startBeat - b.startBeat);
  layers.forEach((layer, index) => {
    const offset = offsets[index];
    const notes = notesOf(layer);
    if (notes.length !== source.length) {
      problems.push(`голос ${layer}: ${notes.length} нот, а в мелодії ${source.length}`);
      return;
    }
    notes.forEach((note, k) => {
      const original = source[k];
      const ok = note.sourceNoteId === original.id
        && note.pitch === original.midi
        && same(note.startBeat, original.startBeat + offset)
        && same(note.startBeat + note.durationBeat, original.endBeat + offset)
        && same(note.velocity / 127, original.velocity);
      if (!ok) problems.push(`голос ${layer}: нота ${note.id} не збігається з ${original.id} + ${offset}`);
    });
  });
  for (const note of raw.notes) if (!sourceIds.has(note.sourceNoteId)) problems.push(`нота ${note.id}: невідоме джерело ${note.sourceNoteId}`);
  refuse(problems);

  return Object.freeze({
    ...prepared,
    id: canonical.id,
    derivedId: raw.id,
    derived: Object.freeze({sourceWorkId: canonical.id, offsetBeats: [...offsets], notes: raw.notes.length})
  });
}

/**
 * full: the prepared canonical full timeline; projection: config.roleProjection
 * {sourceWindow: [start, end], sourceLayers, noteIdsByRole: {role: [noteId]}};
 * roles: [{key, label}] in display order.
 * Returns a prepared timeline with kind 'projection', one layer per role, durationBeat = end.
 */
export function projectRoles(full, projection, roles) {
  const problems = [];
  const [start, end] = projection?.sourceWindow || [];
  if (!(Number.isFinite(start) && Number.isFinite(end) && start === 0 && end > start && end <= full.durationBeat + EPSILON)) {
    problems.push(`проєкція: вікно ${start}–${end}`);
  }
  const byRole = projection?.noteIdsByRole || {};
  const roleKeys = roles.map(r => r.key);
  for (const key of Object.keys(byRole)) if (!roleKeys.includes(key)) problems.push(`проєкція: невідома роль ${key}`);
  refuse(problems);

  const sourceLayers = new Set((projection.sourceLayers || []).map(String));
  const owner = new Map();
  for (const key of roleKeys) {
    const ids = byRole[key] || [];
    if (!ids.length) problems.push(`роль ${key} порожня`);
    for (const id of ids) {
      const event = full.byId.get(id);
      if (!event) problems.push(`роль ${key}: ноти ${id} немає в партитурі`);
      else if (owner.has(id)) problems.push(`нота ${id} одночасно в ролях ${owner.get(id)} і ${key}`);
      else if (sourceLayers.size && !sourceLayers.has(event.layer)) problems.push(`нота ${id}: шар ${event.layer} поза проєкцією`);
      else if (!(event.startBeat >= start - EPSILON && event.startBeat < end - EPSILON)) problems.push(`нота ${id} починається поза вікном`);
      owner.set(id, key);
    }
  }
  // Complete: every canonical note that starts in the window has a role (nothing dropped).
  const starting = full.events.filter(e => e.startBeat >= start - EPSILON && e.startBeat < end - EPSILON);
  for (const e of starting) if (!owner.has(e.id)) problems.push(`нота ${e.id} у вікні без ролі`);
  refuse(problems);

  // Copies: only the layer changes. A note held past the window end would be cut to the end
  // (runtime only, counted in `clipped`); in W03 0–32 there are none.
  let clipped = 0;
  const events = starting.map(e => {
    const endBeat = Math.min(e.endBeat, end);
    if (endBeat < e.endBeat - EPSILON) clipped += 1;
    return Object.freeze({...e, layer: owner.get(e.id), endBeat, end: full.map.beatToSeconds(endBeat), sourceLayer: e.layer});
  });
  const labels = new Map(roles.map(r => [r.key, r.label]));
  return Object.freeze({
    id: full.id,
    kind: 'projection',
    edition: full.edition,
    map: full.map,
    events,
    byId: new Map(events.map(e => [e.id, e])),
    layers: roleKeys.map(key => ({id: key, label: labels.get(key)})),
    // Inherited study windows of the whole score do not belong to this 0–end copy.
    windows: [],
    durationBeat: end,
    duration: full.map.beatToSeconds(end),
    polyphony: polyphonyOf(events),
    pitchRange: [Math.min(...events.map(e => e.midi)), Math.max(...events.map(e => e.midi))],
    projection: Object.freeze({sourceWindow: [start, end], counts: Object.fromEntries(roleKeys.map(k => [k, (byRole[k] || []).length])), clipped})
  });
}

/** The roles of a template-B config in display order: projection layer = voice.layer. */
export function rolesOf(config) {
  const order = config.visualization?.voiceOrder || Object.keys(config.voices || {});
  return order.map(key => ({key: String(config.voices?.[key]?.layer ?? key), label: config.voices?.[key]?.label || key}));
}

/**
 * The timeline an exploration studies. full: the prepared canonical full timeline.
 * loadDerived(file) → raw JSON of an educational timeline (preview channel only);
 * isAllowed(workId) → the parent work passes the release gate of this channel.
 */
export async function studyTimelineFor(config, full, {loadDerived, isAllowed} = {}) {
  if (config.derivedTimeline) {
    const spec = config.derivedTimeline;
    // The educational score follows its parent's release gate: no parent, no derived score.
    if (!isAllowed || !(await isAllowed(spec.sourceWorkId))) throw Error('Навчальна побудова недоступна в цьому каналі.');
    if (!loadDerived) throw Error('Навчальна побудова недоступна.');
    return deriveTimeline(await loadDerived(spec.file), full, spec);
  }
  if (config.roleProjection) return projectRoles(full, config.roleProjection, rolesOf(config));
  return full;
}
