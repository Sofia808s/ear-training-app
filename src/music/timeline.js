/**
 * Validation and preparation of one V6 timeline (schema eartraining.music.timeline.v1).
 *
 * The data are never changed: preparation only adds derived, read-only fields (seconds at
 * speed 1, layer ids as strings, the sounding polyphony). Every note keeps its own id, so two
 * notes of the same pitch at the same time stay two events and two voices.
 */
import {createTempoMap} from './tempo-map.js';

export const TIMELINE_SCHEMA = 'eartraining.music.timeline.v1';

const MIN_MIDI = 21;
const MAX_MIDI = 108;

function fail(id, message) {
  throw Error(`Партитура ${id || '?'}: ${message}`);
}

/**
 * True for the V6 excerpt slice format: 18 listening excerpts carry no `schema` field but name
 * the full timeline they were cut from (`sourceTimelineSHA256`, `startBeat`, `endBeat`).
 */
function isExcerptSlice(timeline) {
  return !timeline.schema && typeof timeline.sourceTimelineSHA256 === 'string' && timeline.startBeat === 0;
}

/** Throws a readable error when the timeline cannot be played safely. Returns it unchanged. */
export function validateTimeline(timeline, {kind = 'full'} = {}) {
  const id = timeline?.id;
  const known = timeline && (timeline.schema === TIMELINE_SCHEMA || (kind === 'excerpt' && isExcerptSlice(timeline)));
  if (!known) fail(id, 'невідома схема.');
  if (!Array.isArray(timeline.notes) || !timeline.notes.length) fail(id, 'немає нот.');
  if (!Number.isFinite(timeline.durationBeat) || timeline.durationBeat <= 0) fail(id, 'немає тривалості.');
  if (!Array.isArray(timeline.layers) || !timeline.layers.length) fail(id, 'немає голосів.');
  const layers = new Set(timeline.layers.map(l => String(l.id)));
  const ids = new Set();
  for (const note of timeline.notes) {
    if (typeof note.id !== 'string' || !note.id) fail(id, 'нота без ідентифікатора.');
    if (ids.has(note.id)) fail(id, `повторений ідентифікатор ${note.id}.`);
    ids.add(note.id);
    if (!Number.isInteger(note.pitch) || note.pitch < MIN_MIDI || note.pitch > MAX_MIDI) fail(id, `висота поза фортепіано в ${note.id}.`);
    if (!Number.isFinite(note.startBeat) || note.startBeat < 0) fail(id, `некоректний початок ${note.id}.`);
    if (!Number.isFinite(note.durationBeat) || note.durationBeat <= 0) fail(id, `некоректна тривалість ${note.id}.`);
    if (note.startBeat + note.durationBeat > timeline.durationBeat + 1e-6) fail(id, `нота ${note.id} виходить за кінець.`);
    if (!Number.isFinite(note.velocity) || note.velocity < 0 || note.velocity > 127) fail(id, `некоректна динаміка ${note.id}.`);
    if (!layers.has(String(note.layer))) fail(id, `нота ${note.id} у невідомому голосі.`);
  }
  for (const window of timeline.studyWindows || []) {
    if (!(window.startBeat >= 0 && window.endBeat > window.startBeat && window.endBeat <= timeline.durationBeat + 1e-6)) {
      fail(id, `вікно ${window.id} має некоректні межі.`);
    }
    for (const noteId of window.noteIds || []) if (!ids.has(noteId)) fail(id, `вікно ${window.id} посилається на невідому ноту ${noteId}.`);
  }
  createTempoMap(timeline);
  return timeline;
}

/** The largest number of notes sounding at once (for a safe mix level). */
export function polyphonyOf(events) {
  const edges = [];
  for (const e of events) {
    edges.push([e.startBeat, 1]);
    edges.push([e.endBeat, -1]);
  }
  // Ends before starts at the same beat: a repeated note is not counted twice.
  edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let current = 0;
  let most = 1;
  for (const [, step] of edges) {
    current += step;
    most = Math.max(most, current);
  }
  return most;
}

/**
 * A playable view of the timeline: events sorted by start, with score seconds at speed 1.
 * `kind` is 'full' or 'excerpt'; the two are separate timelines and never share coordinates
 * at runtime even though the V6 excerpts start at beat 0 of the full score.
 */
export function prepareTimeline(timeline, kind) {
  validateTimeline(timeline, {kind});
  const map = createTempoMap(timeline);
  const events = timeline.notes
    .map(note => {
      const endBeat = note.startBeat + note.durationBeat;
      return {
        id: note.id,
        midi: note.pitch,
        layer: String(note.layer),
        velocity: note.velocity / 127,
        startBeat: note.startBeat,
        endBeat,
        start: map.beatToSeconds(note.startBeat),
        end: map.beatToSeconds(endBeat),
        measure: note.measure ?? note.writtenMeasure ?? null
      };
    })
    .sort((a, b) => a.start - b.start || a.midi - b.midi || (a.id < b.id ? -1 : 1));
  const windows = (timeline.studyWindows || []).map(w => ({
    id: w.id,
    label: w.label,
    status: w.status,
    startBeat: w.startBeat,
    endBeat: w.endBeat,
    start: map.beatToSeconds(w.startBeat),
    end: map.beatToSeconds(w.endBeat),
    noteIds: [...(w.noteIds || [])]
  }));
  return Object.freeze({
    id: timeline.id,
    kind,
    edition: timeline.edition || '',
    map,
    events,
    byId: new Map(events.map(e => [e.id, e])),
    layers: timeline.layers.map(l => ({id: String(l.id), label: l.label})),
    windows,
    durationBeat: timeline.durationBeat,
    duration: map.beatToSeconds(timeline.durationBeat),
    polyphony: polyphonyOf(events),
    pitchRange: [Math.min(...events.map(e => e.midi)), Math.max(...events.map(e => e.midi))]
  });
}
