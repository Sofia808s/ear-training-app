// Explore → Music: the "music microscope" — the excerpt engraved as a real score,
// one staff per layer, aligned bar by bar; every note carries data-staff/data-event so the
// player can light exactly the notes that sound.
//
// Layout (FINAL V9): the width of every bar comes from the notes inside it. Each distinct onset
// of a bar (across all staves, so simultaneous notes stay aligned) gets at least MIN_STEP px, the
// bars are packed into systems that fit the available width, and a bar that cannot fit alone
// widens the score, which then scrolls sideways at 1:1 scale. Staves and systems are stacked by
// their real ink extents (stems, beams, ledger lines), so nothing leaves the paper or collides.

import {engrave} from '../lesson-art/engraver.js';
import {toScore} from '../lesson-art/repertoire.js';

const CLEF = {treble: 'treble', bass: 'bass'};

/** Minimum horizontal room of one onset, in screen pixels (the score is drawn at 1:1). */
export const MIN_STEP = 24;
const SPACE = 10, MARGIN = 16, HEADER = SPACE * 7.2, BAR_PAD = SPACE * 3;

/** Number of bars needed by all staves together. */
function barsOf(excerpt) {
  const barLength = excerpt.meter[0] * 4 / excerpt.meter[1];
  const end = excerpt.endAt ?? Math.max(...Object.values(excerpt.staves).flat().map(e => e.at + e.duration));
  const pickup = excerpt.pickup || 0;
  return Math.max(1, Math.ceil((end - pickup - .01) / barLength) + (pickup ? 1 : 0));
}

/** Start and length (quarters) of bar `b`, with an optional pickup bar first. */
function barSpan(b, barLength, pickup) {
  if (pickup && b === 0) return {start: 0, length: pickup};
  return {start: pickup + (b - (pickup ? 1 : 0)) * barLength, length: barLength};
}

/** Pixel width each bar needs so that every onset keeps MIN_STEP. */
export function barNeeds(excerpt, step = MIN_STEP) {
  const barLength = excerpt.meter[0] * 4 / excerpt.meter[1], pickup = excerpt.pickup || 0;
  const all = Object.values(excerpt.staves).flat();
  const needs = Array.from({length: barsOf(excerpt)}, (_, b) => {
    const {start, length} = barSpan(b, barLength, pickup);
    const onsets = new Set(all.filter(e => e.at >= start - 1e-6 && e.at < start + length - 1e-6).map(e => Math.round((e.at - start) * 1000)));
    return Math.max(onsets.size, 1) * step * 1.25 + BAR_PAD;
  });
  return needs;
}

/** Bars grouped into systems that fit `width` (each system repeats clef and key). */
export function systemsOf(excerpt, width, step = MIN_STEP) {
  const needs = barNeeds(excerpt, step), room = width - 2 * MARGIN - HEADER;
  const systems = [];
  let current = [], used = 0;
  needs.forEach((need, b) => {
    if (current.length && used + need > room) { systems.push(current); current = []; used = 0; }
    current.push(b);
    used += need;
  });
  if (current.length) systems.push(current);
  return systems.map(bars => ({bars, need: bars.reduce((s, b) => s + needs[b], 0)}));
}

/** Vertical ink extent of an engraved staff, from its note positions and its five lines. */
function extentOf(out) {
  const st = out.staff;
  let top = st.y - st.space * 1.5, bottom = st.bottomY + st.space * 1.5;
  for (const p of out.positions) {
    if (!p) continue;
    top = Math.min(top, p.top - st.space, p.stem?.tip ?? Infinity);
    bottom = Math.max(bottom, p.bottom + st.space, p.stem?.tip ?? -Infinity);
  }
  return {top: top - st.space * .8, bottom: bottom + st.space * .8};
}

/**
 * SVG of the excerpt. `hidden` lists layers drawn faintly (muted in the audio too).
 * `width` is the room available on screen in px; the result may be wider (then it scrolls).
 * Every note keeps its index in its staff, so the player lights the right note on any line.
 * Returns {svg, width, height, systems}.
 */
export function microscopeSvg(excerpt, {hidden = [], width = 900, fit = false} = {}) {
  const staves = Object.keys(excerpt.staves), pickup = excerpt.pickup || 0;
  const barLength = excerpt.meter[0] * 4 / excerpt.meter[1];
  const bars = barsOf(excerpt);
  // On a phone (fit) the notes stand closer, and a bar that still does not fit is drawn smaller
  // (fits: false → the page scales the sheet to its width) instead of scrolling sideways.
  const step = fit && width < 560 ? MIN_STEP * .75 : MIN_STEP;
  const systems = systemsOf(excerpt, width, step), needs = barNeeds(excerpt, step);
  const scoreWidth = Math.max(width, ...systems.map(s => s.need + HEADER + 2 * MARGIN));
  let y = 8, body = '', braces = '', labels = '';
  systems.forEach((system, sysIndex) => {
    const first = system.bars[0], last = system.bars.at(-1);
    const from = barSpan(first, barLength, pickup).start;
    const toSpan = barSpan(last, barLength, pickup);
    const to = toSpan.start + toSpan.length;
    const isLast = last === bars - 1;
    // The system's width follows its needs, stretched to the full line unless it is a short last line.
    const natural = system.need + HEADER;
    const lineWidth = systems.length === 1 || !isLast ? scoreWidth - 2 * MARGIN : Math.max(natural, (scoreWidth - 2 * MARGIN) * .55);
    const inSystem = e => e.at >= from - 1e-6 && e.at < to - 1e-6;
    const shift = sysIndex === 0 ? 0 : from;
    const together = staves.flatMap(name => excerpt.staves[name]).filter(inSystem).map(e => ({...e, at: e.at - shift}));
    const labelY = y + 10;
    if ((excerpt.barLabels || []).some((label, b) => system.bars.includes(b))) y += 16;
    let staffTops = [], firstBars = null;
    staves.forEach(name => {
      const indexed = excerpt.staves[name].map((e, index) => ({e, index})).filter(({e}) => inSystem(e));
      const out = engrave({
        events: indexed.map(({e}) => ({...e, at: e.at - shift})), meter: excerpt.meter, fifths: excerpt.fifths || 0,
        clef: CLEF[name] || 'treble', x: MARGIN, y: 0, width: lineWidth, space: SPACE,
        pickup: sysIndex === 0 ? pickup : 0, bars: system.bars.length,
        endAt: isLast ? excerpt.endAt ?? null : null, finalBar: false, showMeter: sysIndex === 0,
        spacing: 'balanced', spacingEvents: together, barWeights: system.bars.map(b => needs[b])
      });
      const {top, bottom} = extentOf(out);
      firstBars ??= out.barStarts;
      const dy = y - top;
      // Restore each note's index within the whole staff (engrave numbers only what it drew).
      const svg = out.svg.replace(/data-event="(\d+)"/g, (m, k) => `data-event="${indexed[Number(k)].index}"`);
      body += `<g class="microscope-staff${hidden.includes(name) ? ' is-muted' : ''}" data-staff="${name}" transform="translate(0 ${dy.toFixed(1)})">${svg}</g>`;
      staffTops.push({line: dy, bottom: dy + SPACE * 4});
      y = dy + bottom + 6;
    });
    if (staves.length > 1) braces += `<line class="system-line" x1="${MARGIN}" x2="${MARGIN}" y1="${staffTops[0].line.toFixed(1)}" y2="${staffTops.at(-1).bottom.toFixed(1)}"/>`;
    // Bar labels (e.g. «т. 1», «т. 5») sit over the bar they name, on whichever line it landed.
    (excerpt.barLabels || []).forEach((label, b) => {
      const k = system.bars.indexOf(b);
      if (k < 0 || !firstBars) return;
      labels += `<text class="bar-label" x="${(firstBars[k].x + 4).toFixed(1)}" y="${labelY.toFixed(1)}">${label}</text>`;
    });
    y += 18;
  });
  const height = Math.ceil(y);
  return {
    svg: `<svg class="lesson-svg microscope" width="${scoreWidth}" height="${height}" viewBox="0 0 ${scoreWidth} ${height}" role="img" aria-label="${excerpt.title}: нотний запис фрагмента">${braces}${labels}${body}</svg>`,
    width: scoreWidth, height, systems: systems.map(s => s.bars), fits: scoreWidth <= width
  };
}

/** Audio of the audible layers plus, per layer, the score index of each written note. */
export function excerptAudio(excerpt, {hidden = []} = {}) {
  const staves = Object.fromEntries(Object.entries(excerpt.staves).filter(([name]) => !hidden.includes(name)));
  return toScore(staves, excerpt.bpm);
}
