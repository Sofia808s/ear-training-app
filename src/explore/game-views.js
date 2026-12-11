// Explore → Games: pictures drawn after an answer (never before, so nothing hints).
//
// trailRoute   — the heard phrase as a route: every note a point at its real height,
//                every transition a segment, wrong transitions marked with what was chosen.
// pulseLanes   — two lanes on one time axis: the beats and the player's taps.
// melodyStaff  — real notation of a short melody (detective A/B), with one note marked.

import {engrave} from '../lesson-art/engraver.js';

const ACCENT = '#8950DB', SOFT = '#E9D9FF', INK = '#24163B', WRONG = '#B4475E', RIGHT = '#237E70';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const ARROW = {1: '↑', '-1': '↓', 0: '='};

/** The route of one phrase. `given` are the player's arrows; `label` is the accessible name. */
export function trailRoute({notes, answer}, given, label) {
  const W = 640, H = 220, pad = 40;
  const lo = Math.min(...notes) - 1, hi = Math.max(...notes) + 1;
  const x = i => pad + i * ((W - pad * 2) / (notes.length - 1));
  const y = m => 24 + (hi - m) / (hi - lo) * (H - 80);
  const segments = answer.map((a, i) => {
    const ok = given[i] === a, color = ok ? ACCENT : WRONG;
    const mid = [(x(i) + x(i + 1)) / 2, (y(notes[i]) + y(notes[i + 1])) / 2];
    const mark = ok ? '' : `<g><rect x="${mid[0] - 30}" y="${H - 44}" width="60" height="30" rx="8" fill="#fff" stroke="${WRONG}"/>
      <text x="${mid[0]}" y="${H - 23}" text-anchor="middle" font-size="16" fill="${WRONG}">${ARROW[given[i]] ?? '·'} → ${ARROW[a]}</text></g>`;
    return `<line x1="${x(i)}" y1="${y(notes[i])}" x2="${x(i + 1)}" y2="${y(notes[i + 1])}" stroke="${color}" stroke-width="${ok ? 5 : 6}"
      stroke-linecap="round" ${ok ? '' : 'stroke-dasharray="10 6"'}/>${mark}`;
  }).join('');
  const points = notes.map((m, i) => `<circle cx="${x(i)}" cy="${y(m)}" r="9" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`).join('');
  return `<svg class="game-view trail-route" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <rect width="${W}" height="${H}" rx="16" fill="#FCFAF7"/>
    <line x1="${pad}" y1="${H - 52}" x2="${W - pad}" y2="${H - 52}" stroke="${SOFT}" stroke-width="2"/>
    ${segments}${points}</svg>`;
}

/** Beats and taps on one axis. `result.offsets` are matched taps in beats; extra taps are drawn hollow. */
export function pulseLanes(round, taps, label) {
  const W = 640, H = 150, pad = 30;
  const t0 = round.expected[0] - round.T / 2, t1 = round.expected.at(-1) + round.T / 2;
  const x = t => pad + (t - t0) / (t1 - t0) * (W - pad * 2);
  const beats = round.expected.map(t => `<line x1="${x(t)}" y1="34" x2="${x(t)}" y2="62" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`).join('');
  const window = round.expected.map(t => `<rect x="${x(t - .2 * round.T)}" y="78" width="${x(t + .2 * round.T) - x(t - .2 * round.T)}" height="40" rx="6" fill="${SOFT}"/>`).join('');
  const shown = taps.filter(t => t >= t0 && t <= t1);
  const near = t => round.expected.some(e => Math.abs(t - e) <= .2 * round.T);
  const marks = shown.map(t => near(t)
    ? `<circle cx="${x(t)}" cy="98" r="8" fill="${RIGHT}"/>`
    : `<circle cx="${x(t)}" cy="98" r="8" fill="#fff" stroke="${WRONG}" stroke-width="3"/>`).join('');
  return `<svg class="game-view pulse-lanes" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <rect width="${W}" height="${H}" rx="16" fill="#FCFAF7"/>
    <text x="${pad}" y="24" font-size="14" fill="#4F3F66">Долі</text>
    <text x="${pad}" y="140" font-size="14" fill="#4F3F66">Твої натискання</text>
    ${beats}${window}${marks}</svg>`;
}

/** One line of real notation (quarters in 4/4) with the note at `mark` highlighted. */
export function melodyStaff(notes, {mark = -1, label = '', width = 520} = {}) {
  const events = notes.map((midi, i) => ({at: i, duration: 1, notes: [midi]}));
  const bars = Math.ceil(notes.length / 4);
  const out = engrave({events, meter: [4, 4], x: 8, y: 30, width: width - 16, space: 11, bars, showRests: true,
    cls: i => i === mark ? 'is-changed' : ''});
  const ring = mark >= 0 && out.positions?.[mark]
    ? `<circle cx="${out.positions[mark].x}" cy="${out.positions[mark].ys?.[0] ?? out.positions[mark].y}" r="15" fill="none" stroke="#c9932f" stroke-width="3"/>`
    : '';
  return `<svg class="lesson-svg game-staff" viewBox="0 0 ${width} 110" role="img" aria-label="${esc(label)}">${out.svg}${ring}</svg>`;
}
