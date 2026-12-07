// Musical objects drawn as SVG for the artistic layer: metronome, time line, music stand,
// window, lamp. They take a material prefix `p` (see materials.js) so several drawings can
// live in one document without id clashes.

/** Weight height on the rod: a higher weight means a slower tempo, as on a real metronome. */
export const metronomeWeight = bpm => Math.max(.12, Math.min(.98, 0.38 + (96 - bpm) / 32 * 0.36));

/**
 * A wooden pyramid metronome. `angle` is the pendulum angle in degrees,
 * `weight` the relative height of the brass weight (0..1), `label` a caption under it.
 */
export function metronome(p, {x, base, h, w}, {angle = 0, weight = .5, label = '', scale = true} = {}) {
  const top = base - h, half = w / 2, topHalf = w * .16;
  const pivotY = base - h * .2, rod = h * .74, wy = pivotY - rod * weight;
  const marks = [];
  if (scale) for (let t = 40; t <= 208; t += 8) {
    const r = metronomeWeight(t);
    if (r <= .12 || r >= .98) continue;
    const y = pivotY - rod * r, major = [60, 72, 80, 96, 120].includes(t);
    marks.push(`<line x1="${x + 8}" x2="${x + (major ? 22 : 16)}" y1="${y}" y2="${y}" stroke="#7b5a35" stroke-width="${major ? 1.6 : 1}"/>`
      + (major ? `<text x="${x + 26}" y="${y + 4}" font-size="${Math.max(10, h * .03)}" font-weight="800" fill="#6d4c2b">${t}</text>` : ''));
  }
  return `<g class="metronome">
    <ellipse cx="${x}" cy="${base + 6}" rx="${half * 1.25}" ry="${h * .04}" fill="#3c2414" opacity=".25"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x + topHalf} ${top} L${x + half} ${base}Z" fill="url(#${p}-walnut)"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x + topHalf} ${top} L${x + half} ${base}Z" fill="url(#${p}-grain)"/>
    <path d="M${x + half} ${base} L${x + topHalf} ${top} L${x + topHalf + w * .07} ${top + 10} L${x + half + w * .08} ${base - 4}Z" fill="url(#${p}-walnut-side)"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x - topHalf + 8} ${top} L${x - half + 12} ${base}Z" fill="#d9a66e" opacity=".35"/>
    <path d="M${x - topHalf} ${top} L${x + topHalf} ${top} L${x + topHalf - 4} ${top - h * .033} L${x - topHalf + 4} ${top - h * .033}Z" fill="#a8723f"/>
    <path d="M${x - half * .62} ${base - h * .06} L${x - topHalf * .7} ${top + h * .07} L${x + topHalf * .7} ${top + h * .07} L${x + half * .62} ${base - h * .06}Z" fill="#2c1a0e" opacity=".9"/>
    <path d="M${x - half * .5} ${base - h * .08} L${x - topHalf * .55} ${top + h * .09} L${x + topHalf * .55} ${top + h * .09} L${x + half * .5} ${base - h * .08}Z" fill="#f4ead6"/>
    ${marks.join('')}
    <rect x="${x - half - 10}" y="${base - 8}" width="${w + 20}" height="16" rx="4" fill="url(#${p}-walnut)"/>
    <g transform="rotate(${angle} ${x} ${pivotY})">
      <line x1="${x}" y1="${pivotY}" x2="${x}" y2="${pivotY - rod}" stroke="#8f9198" stroke-width="${Math.max(3, w * .02)}" stroke-linecap="round"/>
      <line x1="${x - 1}" y1="${pivotY}" x2="${x - 1}" y2="${pivotY - rod}" stroke="#eef0f3" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M${x - w * .065} ${wy - w * .05} h${w * .13} l${-w * .02} ${w * .1} h${-w * .09}z" fill="url(#${p}-brass)" stroke="#8a6421" stroke-width="1"/>
    </g>
    <circle cx="${x}" cy="${pivotY}" r="${Math.max(4, w * .026)}" fill="url(#${p}-brass)" stroke="#8a6421"/>
    ${label ? `<text x="${x}" y="${base + h * .1}" text-anchor="middle" font-size="${Math.max(14, h * .045)}" font-weight="800">${label}</text>` : ''}
  </g>`;
}

/**
 * Pendulum angle that swings once per beat and reaches an extreme exactly on each click.
 * `beats` are onset times in seconds; between beats the pendulum travels from one side to the other.
 */
export function pendulumAngle(beats, time, amplitude = 22) {
  if (!beats.length || time === null || time === undefined) return 0;
  if (time < beats[0]) return -amplitude;
  let i = beats.length - 1;
  while (i > 0 && beats[i] > time) i--;
  const from = beats[i], to = beats[i + 1] ?? from + (beats[1] - beats[0] || .75);
  const k = Math.min(1, (time - from) / Math.max(.05, to - from));
  const side = i % 2 === 0 ? -1 : 1;
  return side * amplitude * Math.cos(Math.PI * k);
}

/**
 * A paper strip with a seconds scale. `lanes` are drawn one under another:
 * {label, marks:[{at, len?, kind:'beat'|'note'|'tap'|'intro', text?}], color}.
 * `now` draws a playhead; `bracket` = [a, b, text] draws a span between two times on the first lane.
 */
export function timeLine(p, {x, y, w, h, seconds, lanes, now = null, bracket = null, title = ''}) {
  const left = x + 30, right = x + w - 20, scale = (right - left) / seconds;
  const X = t => left + t * scale;
  const laneH = (h - 70) / Math.max(1, lanes.length);
  const ticks = Array.from({length: Math.floor(seconds) + 1}, (_, i) =>
    `<line x1="${X(i)}" x2="${X(i)}" y1="${y + h - 34}" y2="${y + h - 26}" stroke="#a6927a"/><text x="${X(i)}" y="${y + h - 12}" text-anchor="middle" font-size="15" fill="#7d6a55">${i} с</text>`).join('');
  const body = lanes.map((lane, li) => {
    const cy = y + 40 + li * laneH + laneH / 2;
    const marks = lane.marks.map(m => {
      const mx = X(m.at), heard = now === null || now >= m.at - .01;
      const on = now !== null && now >= m.at && now < m.at + Math.max(.14, m.len || 0);
      if (m.kind === 'note') return `<rect x="${mx}" y="${cy - 9}" width="${Math.max(6, (m.len || .2) * scale - 3)}" height="18" rx="6" fill="${on ? '#8950db' : '#b08af7'}" opacity="${heard ? 1 : .25}"/>`;
      if (m.kind === 'tap') return `<path d="M${mx} ${cy + 4} l-5 24 h10z" fill="#d07a4a" opacity="${heard ? .95 : .2}"/>`;
      const intro = m.kind === 'intro';
      return `<g opacity="${heard ? 1 : .25}"><line x1="${mx}" x2="${mx}" y1="${cy - 22}" y2="${cy + 22}" stroke="${intro ? '#b7a7c9' : on ? '#8950db' : '#5b2fa6'}" stroke-width="${on ? 7 : intro ? 3 : 4}" stroke-linecap="round"/>${m.text ? `<text x="${mx}" y="${cy - 30}" text-anchor="middle" font-size="17" font-weight="800" fill="${intro ? '#9a8ab0' : '#4a2392'}">${m.text}</text>` : ''}</g>`;
    }).join('');
    const label = lane.label ? `<text x="${x + 14}" y="${cy - laneH / 2 + 16}" font-size="16" font-weight="800" fill="#6b5a7a">${lane.label}</text>` : '';
    return `<line x1="${left - 8}" x2="${right}" y1="${cy}" y2="${cy}" stroke="#d8cab4" stroke-width="2"/>${label}${marks}`;
  }).join('');
  const span = bracket ? (() => {
    const [a, b, text] = bracket, cy = y + 40 + laneH / 2 + 28;
    return `<g class="interval-bracket"><path d="M${X(a)} ${cy} v8 H${X(b)} v-8" fill="none"/><text x="${(X(a) + X(b)) / 2}" y="${cy + 24}" text-anchor="middle" font-size="18">${text}</text></g>`;
  })() : '';
  const head = now !== null && now >= 0 && now <= seconds ? `<line x1="${X(now)}" x2="${X(now)}" y1="${y + 30}" y2="${y + h - 36}" stroke="#d07a4a" stroke-width="2" opacity=".7"/>` : '';
  return `<g class="time-line" filter="url(#${p}-shadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#${p}-paper)"/>
    ${title ? `<text x="${x + 14}" y="${y + 22}" font-size="16" font-weight="800" fill="#6b5a7a">${title}</text>` : ''}
    ${ticks}${body}${span}${head}
  </g>`;
}

/** A music stand (desk of an upright piano or a standalone stand) holding a sheet. */
export function musicStand(p, {x, y, w, h}) {
  return `<g class="music-stand">
    <rect x="${x - 26}" y="${y + h - 10}" width="${w + 52}" height="26" rx="6" fill="url(#${p}-walnut)"/>
    <rect x="${x - 26}" y="${y + h - 10}" width="${w + 52}" height="26" rx="6" fill="url(#${p}-grain)"/>
    <rect x="${x - 26}" y="${y + h - 10}" width="${w + 52}" height="5" fill="#c99a6b" opacity=".6"/>
    <g filter="url(#${p}-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#${p}-paper)"/></g>
  </g>`;
}

/** A night window: deep lavender sky, a moon, frame and a warm sill. */
export function nightWindow(p, {x, y, w, h}) {
  const stars = [[.18, .2], [.32, .12], [.7, .18], [.82, .32], [.55, .3], [.25, .42]]
    .map(([a, b], i) => `<circle cx="${x + w * a}" cy="${y + h * b}" r="${i % 2 ? 1.6 : 2.2}" fill="#fff6dc" opacity=".8"/>`).join('');
  return `<g class="night-window">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#4b3a74"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#${p}-night)"/>
    ${stars}
    <circle cx="${x + w * .74}" cy="${y + h * .26}" r="${w * .07}" fill="#fff3cf"/>
    <circle cx="${x + w * .76}" cy="${y + h * .24}" r="${w * .066}" fill="#5a4886" opacity=".55"/>
    <rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="10" fill="none" stroke="#efe3d1" stroke-width="18"/>
    <line x1="${x + w / 2}" x2="${x + w / 2}" y1="${y}" y2="${y + h}" stroke="#efe3d1" stroke-width="12"/>
    <line x1="${x}" x2="${x + w}" y1="${y + h * .48}" y2="${y + h * .48}" stroke="#efe3d1" stroke-width="12"/>
    <rect x="${x - 30}" y="${y + h + 8}" width="${w + 60}" height="18" rx="4" fill="url(#${p}-walnut)"/>
  </g>`;
}

/** A small reading lamp casting warm light to the right. */
export function lamp(p, {x, y, size = 1}) {
  const s = size;
  return `<g class="lamp" transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 L220 160 L-40 160Z" fill="#fff2c8" opacity=".28"/>
    <rect x="-8" y="0" width="16" height="140" rx="6" fill="url(#${p}-brass)"/>
    <path d="M-46 -6 Q0 -60 46 -6Z" fill="#8950db"/>
    <ellipse cx="0" cy="148" rx="44" ry="10" fill="url(#${p}-brass)"/>
  </g>`;
}
