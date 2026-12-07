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

/**
 * SVG of the excerpt. `hidden` lists layers drawn faintly (muted in the audio too).
 * Returns {svg, width, height}.
 */
export function microscopeSvg(excerpt, {hidden = [], width = 900} = {}) {
  const staves = Object.keys(excerpt.staves), space = 12, gap = 96;
  const bars = barsOf(excerpt);
  const top = 40, height = top + staves.length * gap + 30;
  const body = staves.map((name, i) => {
    const out = engrave({
      events: excerpt.staves[name], meter: excerpt.meter, fifths: excerpt.fifths || 0, clef: CLEF[name] || 'treble',
      x: 24, y: top + i * gap, width: width - 48, space, pickup: excerpt.pickup || 0, bars,
      endAt: excerpt.endAt ?? null, finalBar: false
    });
    return `<g class="microscope-staff${hidden.includes(name) ? ' is-muted' : ''}" data-staff="${name}">${out.svg}</g>`;
  }).join('');
  const brace = staves.length > 1 ? `<line class="system-line" x1="24" x2="24" y1="${top}" y2="${top + gap + space * 4}"/>` : '';
  const labels = (excerpt.barLabels || []).map((label, i) => `<text class="bar-label" x="${24 + 90 + i * (width - 140) / excerpt.barLabels.length}" y="${top - 18}">${label}</text>`).join('');
  return {
    svg: `<svg class="lesson-svg microscope" viewBox="0 0 ${width} ${height}" role="img" aria-label="${excerpt.title}: нотний запис фрагмента">${brace}${labels}${body}</svg>`,
    width, height
  };
}

/** Audio of the audible layers plus, per layer, the score index of each written note. */
export function excerptAudio(excerpt, {hidden = []} = {}) {
  const staves = Object.fromEntries(Object.entries(excerpt.staves).filter(([name]) => !hidden.includes(name)));
  return toScore(staves, excerpt.bpm);
}
