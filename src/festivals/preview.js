// Explicit local preview of a festival, never a public activation:
// ?festival-preview=christmas&festival-day=YYYY-MM-DD[&festival-start=…&festival-end=…]
// Only the preview channel (dev server and the video-preview build) accepts it; the public
// build ignores the parameter, so the festival cannot be opened there by address (FINAL CLOSURE).
import {MUSIC_CHANNEL} from '../music/registry.js';
import {devMode} from '../core/dev-mode.js';

// FINAL V9: the festival follows the real dates everywhere; only the author's ?dev=1 opens all three
// weeks (in the preview channel), so the whole route can be shown and recorded.
const DEFAULT_PREVIEW = {id: 'christmas', day: '2027-01-06'};

export function previewFromLocation(search = globalThis.location?.search || '', channel = MUSIC_CHANNEL) {
  if (channel !== 'preview') return null;
  const q = new URLSearchParams(search);
  if (!q.get('festival-preview') && !devMode(search)) return null;
  const id = q.get('festival-preview') || DEFAULT_PREVIEW.id;
  if (q.get('festival-preview') === 'off') return null;
  const day = q.get('festival-day');
  return {id, dates: {start: q.get('festival-start') || '2026-12-11', end: q.get('festival-end') || '2027-01-07'}, now: new Date((day || DEFAULT_PREVIEW.day) + 'T12:00:00')};
}

