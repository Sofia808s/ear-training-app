/**
 * «Звукові лінії»: one horizontal lane per voice on a shared time axis (template A).
 *
 * Everything comes from the prepared timeline: x from startBeat, length from durationBeat,
 * height inside the lane from pitch, measure lines from the tempo map's measures. A held note
 * stays one bar (never split into fake attacks); each real attack gets a small mark at its
 * start, so repeated attacks of the same pitch are visible as separate notes.
 *
 * Pitch is normalised per lane (each voice uses its own lane height), so the vertical distance
 * between lanes is not an interval. The page says so in text. This is not notation.
 *
 * Returns an SVG string in real pixels (the caller passes the measured width) plus the
 * geometry the rAF loop needs: xOf(beat).
 *
 * Optional marks, all computed and verified by src/music/exploration.js:
 *  - spans: brackets under one lane (W06 bass cycles «коло 1/2», W03 triplet groups);
 *  - chordBeats + chordLayers: a thin line through those lanes at each common attack (UA10);
 *  - heights: a lane height per voice (template B gives the melody more room);
 *  - focusIds: notes the specification highlights (UA04 held middle note, W09 long B);
 *  - showMeasures false: the source has no reliable meter, so no measure lines or numbers.
 * A lane whose brackets carry words keeps a strip under its notes for them (W06 «коло 1»).
 */
const LANE_PAD = 10;
const BAR_HEIGHT = 10;
const AXIS = 20;
const SPAN_TEXT = 14;
const EPSILON = 1e-6;

const round = value => Math.round(value * 10) / 10;
const escape = text => String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[ch]);

/** Beats inside (start, end) where a new measure begins, from the timeline's own measures. */
export function measureLines(timeline, startBeat, endBeat) {
  const lines = [];
  const map = timeline.map;
  let previous = map.measureAt(startBeat);
  // Measures in this repertoire start on a quarter or an eighth: check every eighth.
  for (let beat = startBeat + 0.5; beat < endBeat - EPSILON; beat += 0.5) {
    const measure = map.measureAt(beat);
    if (measure !== null && measure !== previous) lines.push({beat, measure});
    previous = measure;
  }
  return lines;
}

/**
 * voices: [{key, layerId, label, color}] top to bottom.
 * Notes overlapping [startBeat, endBeat) are drawn, clipped to the window.
 */
export function voiceLanes(timeline, {startBeat, endBeat, voices, width, laneHeight = 60, heights = null, title = '', entries = [], entryLabel = '',
  spans = [], spanLabel = null, chordBeats = [], chordLayers = [], focusIds = [], showMeasures = true, pitchRanges = null}) {
  const span = endBeat - startBeat;
  const innerWidth = Math.max(120, width);
  const pxPerBeat = innerWidth / span;
  const xOf = beat => (beat - startBeat) * pxPerBeat;
  const laneHeights = voices.map((_, index) => heights?.[index] ?? laneHeight);
  const tops = laneHeights.map((_, index) => AXIS + laneHeights.slice(0, index).reduce((sum, h) => sum + h, 0));
  const height = AXIS + laneHeights.reduce((sum, h) => sum + h, 0);

  const focus = new Set(focusIds);
  // Lanes with labelled brackets keep room under the notes, so words never cross a note.
  const labelled = new Set(spans.filter(item => spanLabel?.(item)).map(item => item.layerId));
  const inWindow = timeline.events.filter(e => e.startBeat < endBeat - EPSILON && e.endBeat > startBeat + EPSILON);
  const lanes = voices.map((voice, index) => {
    const top = tops[index];
    const laneHeight = laneHeights[index];
    const notes = inWindow.filter(e => e.layer === voice.layerId);
    const pitches = notes.map(e => e.midi);
    // A/B rows may share one pitch scale per voice (pitchRanges), so equal pitches sit level.
    const shared = pitchRanges?.[voice.layerId];
    const low = shared ? shared[0] : pitches.length ? Math.min(...pitches) : 60;
    const high = shared ? shared[1] : pitches.length ? Math.max(...pitches) : 60;
    const range = Math.max(4, high - low);
    const usable = laneHeight - 2 * LANE_PAD - BAR_HEIGHT - (labelled.has(voice.layerId) ? SPAN_TEXT : 0);
    const yOf = pitch => round(top + LANE_PAD + (high - pitch + (range - (high - low)) / 2) / range * usable);
    const bars = notes.map(e => {
      const from = Math.max(e.startBeat, startBeat);
      const to = Math.min(e.endBeat, endBeat);
      const x = round(xOf(from));
      const w = Math.max(4, round(xOf(to) - xOf(from) - 2));
      const y = yOf(e.midi);
      const attack = e.startBeat >= startBeat - EPSILON;
      const continues = e.endBeat > endBeat + EPSILON;
      const cls = `vn${attack ? '' : ' from-before'}${continues ? ' to-after' : ''}${focus.has(e.id) ? ' is-focus' : ''}`;
      const mark = attack ? `<rect class="va" x="${x}" y="${round(y - 3)}" width="3" height="${BAR_HEIGHT + 6}" rx="1.5" fill="${voice.color}"/>` : '';
      return `<g class="${cls}" data-id="${escape(e.id)}" data-layer="${escape(voice.layerId)}">`
        + `<rect class="vb" x="${x}" y="${y}" width="${w}" height="${BAR_HEIGHT}" rx="5" fill="${voice.color}"/>${mark}</g>`;
    }).join('');
    const band = `<rect class="lane-band${index % 2 ? ' is-alt' : ''}" x="0" y="${top}" width="${round(innerWidth)}" height="${laneHeight}"/>`;
    return `<g class="lane" data-layer="${escape(voice.layerId)}">${band}${bars}</g>`;
  }).join('');

  const measures = showMeasures ? measureLines(timeline, startBeat, endBeat) : [];
  const firstMeasure = timeline.map.measureAt(startBeat);
  // Measure numbers never collide: a number is skipped when it would touch the previous one.
  let lastLabelX = -Infinity;
  const labels = (showMeasures ? [{beat: startBeat, measure: firstMeasure}, ...measures] : [])
    .filter(m => m.measure !== null)
    .filter(m => {
      const x = xOf(m.beat);
      if (x - lastLabelX < String(m.measure).length * 7 + 8 || x > innerWidth - 14) return false;
      lastLabelX = x;
      return true;
    })
    .map(m => `<text class="lane-measure" x="${round(xOf(m.beat) + 4)}" y="14">${m.measure}</text>`).join('');
  const grid = measures.map(m => `<line class="lane-bar" x1="${round(xOf(m.beat))}" x2="${round(xOf(m.beat))}" y1="${AXIS - 2}" y2="${height}"/>`).join('');

  // Later entries (template A, UA01): a mark at the real first attack of the entering voice.
  const marks = entries.map(entry => {
    const index = voices.findIndex(v => v.layerId === entry.layerId);
    if (index < 0 || entry.beat < startBeat || entry.beat >= endBeat) return '';
    const x = round(xOf(entry.beat));
    const top = tops[index];
    const laneHeight = laneHeights[index];
    // The word sits left of the mark when there is room past the lane's name, else right of it.
    const roomLeft = x - 4 - entryLabel.length * 6.5 > 84;
    const text = !entryLabel ? '' : roomLeft
      ? `<text class="entry-text" x="${round(x - 4)}" y="${top + 13}" text-anchor="end">${escape(entryLabel)}</text>`
      : `<text class="entry-text" x="${round(x + 5)}" y="${top + laneHeight - 5}">${escape(entryLabel)}</text>`;
    return `<g class="lane-entry" data-beat="${entry.beat}" data-layer="${escape(entry.layerId)}">`
      + `<line x1="${x}" x2="${x}" y1="${top + 2}" y2="${top + laneHeight - 2}" stroke="${voices[index].color}"/>${text}</g>`;
  }).join('');

  // Brackets under a lane: a repeated cycle or a group of attacks, at their real beats.
  const brackets = spans.map(item => {
    const index = voices.findIndex(v => v.layerId === item.layerId);
    if (index < 0 || item.endBeat <= startBeat || item.startBeat >= endBeat) return '';
    const x1 = round(xOf(Math.max(item.startBeat, startBeat)) + 2);
    const x2 = round(xOf(Math.min(item.endBeat, endBeat)) - 2);
    const y = tops[index] + laneHeights[index] - 4;
    const label = spanLabel?.(item);
    // The word sits in the strip kept free under the notes, just above the bracket line.
    const text = label ? `<text class="span-text" x="${round((x1 + x2) / 2)}" y="${y - 3}" text-anchor="middle">${escape(label)}</text>` : '';
    return `<g class="lane-span is-${escape(item.kind || 'span')}" data-start="${item.startBeat}" data-end="${item.endBeat}">`
      + `<path d="M${x1} ${y - 4} V${y} H${x2} V${y - 4}" fill="none" stroke="${voices[index].color}"/>${text}</g>`;
  }).join('');

  // Common attacks of the harmony voices: where the sonority changes.
  const chordIndexes = chordLayers.map(id => voices.findIndex(v => v.layerId === id)).filter(i => i >= 0);
  const chordTop = chordIndexes.length ? Math.min(...chordIndexes.map(i => tops[i])) : 0;
  const chordBottom = chordIndexes.length ? Math.max(...chordIndexes.map(i => tops[i] + laneHeights[i])) : 0;
  const chords = chordIndexes.length ? chordBeats.filter(b => b >= startBeat - EPSILON && b < endBeat - EPSILON).map(beat => {
    const x = round(xOf(beat) + 1);
    return `<line class="lane-chord" data-beat="${beat}" x1="${x}" x2="${x}" y1="${chordTop + 3}" y2="${chordBottom - 3}"/>`;
  }).join('') : '';

  const svg = `<svg class="lanes-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(innerWidth)} ${height}" width="${round(innerWidth)}" height="${height}" role="img" aria-label="${escape(title)}">`
    + `${lanes}<g class="lane-grid">${grid}</g><g class="lane-chords">${chords}</g><g class="lane-spans">${brackets}</g>`
    + `<g class="lane-entries">${marks}</g><g class="lane-axis">${labels}</g></svg>`;
  return {svg, width: innerWidth, height, xOf, pxPerBeat, measures, tops, heights: laneHeights};
}
