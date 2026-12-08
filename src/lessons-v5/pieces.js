/**
 * Pieces of the final stories (V5 §4): each piece states its source and status.
 * Real works come from lesson-art/repertoire.js (sources listed there). Where a
 * real work could not be checked against a score, the lesson uses an authored
 * complete teaching phrase and says so («Навчальна композиція»); it is never
 * attributed to a composer. The open requirements are listed in the V5 report.
 */
import {REPERTOIRE} from '../lesson-art/repertoire.js';
import {makeScore, VELOCITY} from './music.js';

/** A repertoire staff as a score with q/qd (quarters) for the engraver. */
export function fromRepertoire(key, {staves = ['treble'], bpm = null, until = null} = {}) {
  const r = REPERTOIRE[key];
  const k = 60 / (bpm ?? r.bpm);
  const events = [];
  for (const name of staves) for (const e of r.staves[name] ?? []) {
    if (until !== null && e.at >= until) continue;
    events.push({at: e.at * k, duration: Math.max(0.08, e.duration * k * 0.92), notes: e.notes, velocity: VELOCITY.melody, q: e.at, qd: e.duration, name: e.name, names: e.names, staff: name});
  }
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  const end = Math.max(...events.map(e => e.at + e.duration));
  return {score: makeScore(events, end + 0.4), meta: r};
}

export const AUTHORED = 'Навчальна композиція для уроку';
