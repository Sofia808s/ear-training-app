// Explicit local preview of a festival, never a public activation:
// ?festival-preview=christmas&festival-day=YYYY-MM-DD[&festival-start=…&festival-end=…]
// Only the preview channel (dev server and the video-preview build) accepts it; the public
// build ignores the parameter, so the festival cannot be opened there by address (FINAL CLOSURE).
import {MUSIC_CHANNEL} from '../music/registry.js';

export function previewFromLocation(search = globalThis.location?.search || '', channel = MUSIC_CHANNEL) {
  if (channel !== 'preview') return null;
  const q = new URLSearchParams(search), id = q.get('festival-preview');
  if (!id) return null;
  const day = q.get('festival-day');
  return {id, dates: {start: q.get('festival-start') || '2026-12-20', end: q.get('festival-end') || '2027-01-02'}, now: day ? new Date(day + 'T12:00:00') : undefined};
}

