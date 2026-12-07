// Explore → Music: the "music microscope" — the excerpt engraved as a real score,
// one staff per layer, aligned bar by bar; every note carries data-staff/data-event so the
// player can light exactly the notes that sound.

import {engrave} from '../lesson-art/engraver.js';
import {toScore} from '../lesson-art/repertoire.js';

const CLEF = {treble: 'treble', bass: 'bass'};

/** Number of bars needed by all staves together. */
function barsOf(excerpt) {
  const barLength = excerpt.meter[0] * 4 / excerpt.meter[1];
  const end = excerpt.endAt ?? Math.max(...Object.values(excerpt.staves).flat().map(e => e.at + e.duration));
  const pickup = excerpt.pickup || 0;
  return Math.max(1, Math.ceil((end - pickup - .01) / barLength) + (pickup ? 1 : 0));
}

/** Bars per system: long excerpts wrap so that short values keep readable spacing. */
export const BARS_PER_SYSTEM = 4;

/**
 * SVG of the excerpt. `hidden` lists layers drawn faintly (muted in the audio too).
 * Excerpts longer than four bars (without a pickup) wrap into systems of four bars;
 * every note keeps its index in its staff, so the player lights the right note on any line.
 * Returns {svg, width, height}.
 */
export function microscopeSvg(excerpt, {hidden = [], width = 900} = {}) {
  const staves = Object.keys(excerpt.staves), space = 12, gap = 96;
  const bars = barsOf(excerpt), pickup = excerpt.pickup || 0;
  const barLength = excerpt.meter[0] * 4 / excerpt.meter[1];
  const systems = !pickup && bars > BARS_PER_SYSTEM ? Math.ceil(bars / BARS_PER_SYSTEM) : 1;
  const perSystem = systems > 1 ? BARS_PER_SYSTEM : bars;
  const top = 40, systemGap = 40, systemHeight = staves.length * gap;
  const height = top + systems * systemHeight + (systems - 1) * systemGap + 30;
  let body = '', braces = '';
  for (let sys = 0; sys < systems; sys++) {
    const from = sys * perSystem * barLength, to = from + perSystem * barLength;
    const sysBars = Math.min(perSystem, bars - sys * perSystem);
    const y0 = top + sys * (systemHeight + systemGap);
    const shift = systems > 1 ? from : 0;
    const together = staves.flatMap(name => excerpt.staves[name]).filter(e => systems === 1 || (e.at >= from - 1e-6 && e.at < to - 1e-6)).map(e => ({...e, at: e.at - shift}));
    staves.forEach((name, i) => {
      const indexed = excerpt.staves[name].map((e, index) => ({e, index}));
      const inside = systems > 1 ? indexed.filter(({e}) => e.at >= from - 1e-6 && e.at < to - 1e-6) : indexed;
      const out = engrave({
        events: inside.map(({e}) => ({...e, at: e.at - (systems > 1 ? from : 0)})), meter: excerpt.meter, fifths: excerpt.fifths || 0,
        clef: CLEF[name] || 'treble', x: 24, y: y0 + i * gap, width: (width - 48) * (systems > 1 ? sysBars / perSystem : 1), space,
        pickup, bars: systems > 1 ? sysBars : bars, endAt: systems > 1 ? null : excerpt.endAt ?? null, finalBar: false, showMeter: sys === 0, spacing: 'balanced', spacingEvents: together
      });
      // Restore each note's index within the whole staff (engrave numbers only what it drew).
      const svg = out.svg.replace(/data-event="(\d+)"/g, (m, k) => `data-event="${inside[Number(k)].index}"`);
      body += `<g class="microscope-staff${hidden.includes(name) ? ' is-muted' : ''}" data-staff="${name}">${svg}</g>`;
    });
    if (staves.length > 1) braces += `<line class="system-line" x1="24" x2="24" y1="${y0}" y2="${y0 + gap + space * 4}"/>`;
  }
  const labels = (excerpt.barLabels || []).map((label, i) => `<text class="bar-label" x="${24 + 90 + i * (width - 140) / excerpt.barLabels.length}" y="${top - 18}">${label}</text>`).join('');
  return {
    svg: `<svg class="lesson-svg microscope" viewBox="0 0 ${width} ${height}" role="img" aria-label="${excerpt.title}: нотний запис фрагмента">${braces}${labels}${body}</svg>`,
    width, height
  };
}

/** Audio of the audible layers plus, per layer, the score index of each written note. */
export function excerptAudio(excerpt, {hidden = []} = {}) {
  const staves = Object.fromEntries(Object.entries(excerpt.staves).filter(([name]) => !hidden.includes(name)));
  return toScore(staves, excerpt.bpm);
}
