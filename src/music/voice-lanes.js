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
 */
const LANE_PAD = 10;
const BAR_HEIGHT = 10;
const AXIS = 20;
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
export function voiceLanes(timeline, {startBeat, endBeat, voices, width, laneHeight = 60, title = ''}) {
  const span = endBeat - startBeat;
  const innerWidth = Math.max(120, width);
  const pxPerBeat = innerWidth / span;
  const xOf = beat => (beat - startBeat) * pxPerBeat;
  const height = AXIS + voices.length * laneHeight;

  const inWindow = timeline.events.filter(e => e.startBeat < endBeat - EPSILON && e.endBeat > startBeat + EPSILON);
  const lanes = voices.map((voice, index) => {
    const top = AXIS + index * laneHeight;
    const notes = inWindow.filter(e => e.layer === voice.layerId);
    const pitches = notes.map(e => e.midi);
    const low = pitches.length ? Math.min(...pitches) : 60;
    const high = pitches.length ? Math.max(...pitches) : 60;
    const range = Math.max(4, high - low);
    const usable = laneHeight - 2 * LANE_PAD - BAR_HEIGHT;
    const yOf = pitch => round(top + LANE_PAD + (high - pitch + (range - (high - low)) / 2) / range * usable);
    const bars = notes.map(e => {
      const from = Math.max(e.startBeat, startBeat);
      const to = Math.min(e.endBeat, endBeat);
      const x = round(xOf(from));
      const w = Math.max(4, round(xOf(to) - xOf(from) - 2));
      const y = yOf(e.midi);
      const attack = e.startBeat >= startBeat - EPSILON;
      const continues = e.endBeat > endBeat + EPSILON;
      const cls = `vn${attack ? '' : ' from-before'}${continues ? ' to-after' : ''}`;
      const mark = attack ? `<rect class="va" x="${x}" y="${round(y - 3)}" width="3" height="${BAR_HEIGHT + 6}" rx="1.5" fill="${voice.color}"/>` : '';
      return `<g class="${cls}" data-id="${escape(e.id)}" data-layer="${escape(voice.layerId)}">`
        + `<rect class="vb" x="${x}" y="${y}" width="${w}" height="${BAR_HEIGHT}" rx="5" fill="${voice.color}"/>${mark}</g>`;
    }).join('');
    const band = `<rect class="lane-band${index % 2 ? ' is-alt' : ''}" x="0" y="${top}" width="${round(innerWidth)}" height="${laneHeight}"/>`;
    return `<g class="lane" data-layer="${escape(voice.layerId)}">${band}${bars}</g>`;
  }).join('');

  const measures = measureLines(timeline, startBeat, endBeat);
  const firstMeasure = timeline.map.measureAt(startBeat);
  const labels = [{beat: startBeat, measure: firstMeasure}, ...measures]
    .filter(m => m.measure !== null)
    .map(m => `<text class="lane-measure" x="${round(xOf(m.beat) + 4)}" y="14">${m.measure}</text>`).join('');
  const grid = measures.map(m => `<line class="lane-bar" x1="${round(xOf(m.beat))}" x2="${round(xOf(m.beat))}" y1="${AXIS - 2}" y2="${height}"/>`).join('');

  const svg = `<svg class="lanes-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(innerWidth)} ${height}" width="${round(innerWidth)}" height="${height}" role="img" aria-label="${escape(title)}">`
    + `${lanes}<g class="lane-grid">${grid}</g><g class="lane-axis">${labels}</g></svg>`;
  return {svg, width: innerWidth, height, xOf, pxPerBeat, measures};
}
