/**
 * V4 stories (block E): a story is a list of timed parts. Each part has its
 * own text, its own sound (events in seconds from the part's start) and its
 * own scene drawn from the absolute audio time of the story player, so
 * pause, seek and replay always show the picture of the sound heard.
 *
 * part: {id, start, end, text, detail?, events: [{at, duration, notes, velocity, role?}], scene(local, ctx)}
 *   local — seconds since the part's start (may be negative never; clamped at 0);
 *   ctx   — {events (local), motion, sounding, part}.
 */
import {makeScore} from '../music.js';
import {esc} from '../html.js';

export function buildStory(id, kind, parts) {
  // A part may give `length` instead of start/end: it then follows the previous part and
  // grows if its sound needs more time (the contract: extend the slot, never cut the sound).
  let cursor = 0;
  parts = parts.map(p => {
    if (p.start !== undefined) { cursor = p.end; return p; }
    const soundEnd = Math.max(0, ...(p.events ?? []).map(e => e.at + e.duration));
    const length = Math.max(p.length, soundEnd + (p.tail ?? 1.2));
    const placedPart = {...p, start: cursor, end: cursor + length};
    cursor += length;
    return placedPart;
  });
  const placed = parts.map((p, index) => ({
    ...p, index, layout: `${id}-${kind}-${index}`,
    absolute: (p.events ?? []).map(e => ({...e, at: e.at + p.start}))
  }));
  for (const p of placed) {
    const late = p.absolute.find(e => e.at + e.duration > p.end + 0.01);
    if (late) throw Error(`Story ${id}/${kind}: a sound of ${p.id} goes past the end of its part`);
  }
  const end = placed.at(-1).end;
  const definition = {kind, parts: placed, score: makeScore(placed.flatMap(p => p.absolute), end)};
  const scene = (p, time, {motion = true, sounding = false} = {}) => {
    const local = Math.max(0, time - p.start);
    const svg = p.scene(local, {events: p.events ?? [], motion, sounding, part: p});
    // A silent part (a summary over the picture) gets a slow light that crosses it on the story
    // clock: the scene stays alive without pretending to be sound.
    const quiet = (p.events ?? []).length ? '' : `<div class="story-quiet-light" aria-hidden="true" style="--sweep:${(((local % 6) / 6) * 140 - 20).toFixed(1)}%"></div>`;
    return `<div class="production-art lesson-story v4-story composition-${esc(id)}" data-scene="${p.index}" data-part="${esc(p.id)}">${svg}${quiet}</div>`;
  };
  return {definition, scene};
}

/** Events sounding at `time` (local seconds). */
export const soundingAt = (events, time) => events.filter(e => time >= e.at && time < e.at + e.duration);
export const heardAt = (e, time) => time >= e.at - 0.01;
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
/** A fade from 0 to 1 over `dur` seconds after `from`; instant without motion. */
export const fade = (time, from, dur, motion) => (motion ? ease(clamp01((time - from) / dur)) : time >= from ? 1 : 0);
