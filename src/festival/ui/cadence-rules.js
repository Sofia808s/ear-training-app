// Act III of the daily box: how many closing notes each role plays, and which keys are shown.
import {keysFor} from '../material.js';

/** Eleven keys at most, always including every note of the answer. */
export function cadenceKeys(p, target) {
  const all = keysFor(p, {extra: 2});
  if (all.length <= 11) return all;
  const lo = Math.min(...target.map(n => n.midi)), hi = Math.max(...target.map(n => n.midi));
  const first = all.findIndex(m => m >= lo), last = all.findIndex(m => m >= hi);
  const centre = Math.round((first + last) / 2);
  const from = Math.max(0, Math.min(all.length - 11, centre - 5));
  return all.slice(from, from + 11);
}
/** Closing notes per role: the guest three (two in a very short phrase), the soloist five. */
export function cadenceCount(notesInPhrase, roleId) {
  const want = roleId === 'soloist' ? 5 : 3;
  return Math.max(2, Math.min(notesInPhrase - 1, want));
}

/**
 * The answer keyboard: every note of every phrase the visitor must play, then the piece's other keys
 * nearest to them, up to twelve keys in all (more only when the phrases themselves need more).
 */
export function echoKeys(all, needed, size = 12) {
  const sorted = [...new Set(all)].sort((a, b) => a - b);
  if (!needed.length) return sorted.slice(0, size);
  const lo = Math.min(...needed), hi = Math.max(...needed);
  const keep = sorted.filter(m => m >= lo && m <= hi);
  const below = sorted.filter(m => m < lo).reverse(), above = sorted.filter(m => m > hi);
  while (keep.length < size && (below.length || above.length)) {
    if (above.length && (keep.length % 2 === 0 || !below.length)) keep.push(above.shift());
    else keep.unshift(below.shift());
  }
  return keep.sort((a, b) => a - b);
}
