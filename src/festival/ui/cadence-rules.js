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
