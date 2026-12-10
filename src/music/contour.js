/**
 * Pitch/time contour of a prepared timeline: one rounded bar per note, x = beats, y = pitch.
 * It is honest basic graphics for material without accepted engraving (LISTENING_CONTRACT):
 * the page labels it «Звуковий контур», never notation.
 *
 * Returns an SVG string plus the geometry the player needs to move the view with the
 * audio clock. Bars carry data-id (note id), so the player highlights exactly the notes
 * the transport reports, including two notes of the same pitch.
 */
export const BEAT_PX = 30;
const HEIGHT = 220;
const PAD_Y = 16;
const BAR_HEIGHT = 7;

/** Layer colours: lavender first, then warm and cool accents with enough contrast on ivory. */
export const LAYER_COLORS = ['#7a3fd6', '#b7791f', '#2c7a7f', '#b24a72', '#4a6fc2', '#6b7f2a'];

function measureStarts(timeline) {
  const map = timeline.map;
  const starts = [];
  if (!map.meters.length) {
    for (let beat = 0; beat < timeline.durationBeat; beat += 4) starts.push(beat);
    return {starts, real: false};
  }
  for (let i = 0; i < map.meters.length; i++) {
    const m = map.meters[i];
    const length = m.numerator * 4 / m.denominator;
    const end = map.meters[i + 1]?.beat ?? timeline.durationBeat;
    for (let beat = m.beat; beat < end - 1e-6; beat += length) starts.push(beat);
  }
  return {starts, real: true};
}

const round = value => Math.round(value * 10) / 10;
const escape = text => String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[ch]);

export function contourSvg(timeline, {title = ''} = {}) {
  const [low, high] = timeline.pitchRange;
  const span = Math.max(12, high - low + 4);
  const bottom = low - Math.floor((span - (high - low)) / 2);
  const width = Math.ceil(timeline.durationBeat * BEAT_PX) + 2;
  const y = pitch => round(HEIGHT - PAD_Y - ((pitch - bottom) / span) * (HEIGHT - 2 * PAD_Y) - BAR_HEIGHT / 2);
  const colorOf = new Map(timeline.layers.map((layer, i) => [layer.id, LAYER_COLORS[i % LAYER_COLORS.length]]));
  const {starts, real} = measureStarts(timeline);

  const grid = starts.map(beat => `<line class="cg-bar${real ? '' : ' is-soft'}" x1="${round(beat * BEAT_PX)}" x2="${round(beat * BEAT_PX)}" y1="4" y2="${HEIGHT - 4}"/>`).join('');
  const bars = timeline.events.map(e => {
    const x = round(e.startBeat * BEAT_PX);
    const w = Math.max(3, round((e.endBeat - e.startBeat) * BEAT_PX - 1.5));
    return `<rect class="cn" data-id="${escape(e.id)}" data-layer="${escape(e.layer)}" x="${x}" y="${y(e.midi)}" width="${w}" height="${BAR_HEIGHT}" rx="3.5" fill="${colorOf.get(e.layer)}"/>`;
  }).join('');

  const svg = `<svg class="contour-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}" width="${width}" height="${HEIGHT}" role="img" aria-label="${escape(title)}">`
    + `<g class="cg">${grid}</g><g class="cnotes">${bars}</g></svg>`;
  return {svg, width, height: HEIGHT, colorOf};
}
