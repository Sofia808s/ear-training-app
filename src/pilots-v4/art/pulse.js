/**
 * «Відчуй пульс»: teaching pictures for the practice steps.
 *
 * Artistic layer: the wooden metronome on a walnut shelf in the lesson room.
 * Teaching layer: a paper strip on one time scale with lanes for beats, the
 * rhythm line and the learner's own taps. There are no seconds on the strip:
 * equal steps are shown with equal brackets (contract 1.2, R02).
 *
 * Everything is drawn from the very events the engine plays: clicks are the
 * events with role 'beat', rhythm notes those with role 'rhythm'.
 */
import {metronome, metronomeWeight, pendulumAngle} from '../../lesson-art/instruments.js';
import {wall} from '../../lesson-art/materials.js';
import {svgFrame} from '../../pilots-v1/art/common.js';

const P = 'v4p';
const H = 400;

/** Phones get a narrower drawing (same height) so marks and labels stay readable. */
export const narrowScreen = () => typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches;

const f = n => Math.round(n * 10) / 10;

function shelf(y, W) {
  return `<rect x="0" y="${y}" width="${W}" height="18" fill="url(#${P}-walnut)"/><rect x="0" y="${y}" width="${W}" height="18" fill="url(#${P}-grain)"/><rect x="0" y="${y + 18}" width="${W}" height="10" fill="#3c2414" opacity=".16"/>`;
}

const sounding = (e, time) => time !== null && time >= e.at && time < e.at + Math.max(0.14, e.duration);
const heard = (at, time) => time === null || time >= at - 0.01;

/**
 * @param {object} o
 * @param {Array} o.events      events of the example (roles 'beat' and 'rhythm')
 * @param {number|null} o.time  playback time; null = still picture showing everything
 * @param {number} o.span       seconds covered by the strip (kept fixed inside a step)
 * @param {boolean} o.metronome draw the metronome (lab and the first guided step)
 * @param {boolean} o.beats     show beat marks while listening (visual aid)
 * @param {string|null} o.focus 'pulse' | 'rhythm' highlights one lane
 * @param {number[]} o.taps     the learner's taps (seconds on the same clock)
 * @param {number[]} o.targets  target beats of a tap run (drawn after the result or with `beats`)
 * @param {boolean} o.reveal    the attempt is over: draw reference and taps as two lines
 * @param {number} o.countIn    count-in clicks before the targets
 */
export function pulsePicture({events = [], time = null, span, metronome: withMetronome = false, beats = true, focus = null, taps = [], targets = [], reveal = false, countIn = 0, bpm = null, caption = '', tapLane: withTapLane = true}) {
  const clicks = events.filter(e => e.role === 'beat');
  const rhythm = events.filter(e => e.role === 'rhythm' || e.role === 'pattern');
  const narrow = narrowScreen(), W = narrow ? 720 : 1200;
  const left = withMetronome ? (narrow ? 190 : 400) : (narrow ? 20 : 70), right = W - (narrow ? 20 : 50);
  const total = span ?? Math.max(1, ...events.map(e => e.at + e.duration)) + 0.3;
  const X = t => f(left + 30 + (t / total) * (right - left - 60));
  const tapMode = targets.length > 0;
  const lanes = [];
  // The rhythm is drawn above the pulse (R04: the beats below, the sounds over them).
  if (rhythm.length) lanes.push('rhythm');
  lanes.push('pulse');
  if (tapMode && withTapLane) lanes.push('taps');
  const top = 60, bottom = 316, laneH = (bottom - top) / lanes.length;
  const laneY = name => f(top + lanes.indexOf(name) * laneH + laneH / 2);
  const labelOf = {pulse: tapMode && withTapLane ? 'ДОЛІ' : 'ПУЛЬС', rhythm: 'РИТМ', taps: 'ТВОЇ НАТИСКАННЯ'};

  let body = '';
  for (const name of lanes) {
    const y = laneY(name), dim = focus && focus !== name;
    body += `<g class="v4-lane lane-${name}" opacity="${dim ? 0.35 : 1}"><line x1="${left + 20}" x2="${right - 10}" y1="${y}" y2="${y}" stroke="#d8cab4" stroke-width="2"/><text x="${left + 20}" y="${f(y - laneH / 2 + 18)}" font-size="${narrow ? 22 : 15}" font-weight="800" fill="#6b5a7a" letter-spacing=".06em">${labelOf[name]}</text>`;
    if (name === 'pulse') body += pulseLane({clicks, targets, countIn, X, y, time, beats, reveal, tapMode, narrow});
    if (name === 'rhythm') body += rhythm.map(e => {
      const on = sounding(e, time);
      return `<rect x="${X(e.at)}" y="${f(y - 10)}" width="${f(Math.max(8, X(e.at + e.duration) - X(e.at) - 3))}" height="20" rx="7" fill="${on ? '#8950db' : '#b08af7'}" opacity="${heard(e.at, time) ? 1 : 0.22}"/>`;
    }).join('');
    if (name === 'taps') body += tapLane({taps, targets, X, y, reveal});
    body += '</g>';
  }

  const playhead = time !== null && time >= 0 && time <= total ? `<line x1="${X(time)}" x2="${X(time)}" y1="${top - 10}" y2="${bottom}" stroke="#d07a4a" stroke-width="2" opacity=".55"/>` : '';
  const strip = `<g filter="url(#${P}-shadow)"><rect x="${left}" y="${top - 30}" width="${right - left}" height="${bottom - top + 52}" rx="14" fill="url(#${P}-paper)"/></g>${body}${playhead}`;

  let metro = '';
  if (withMetronome) {
    const beatTimes = clicks.map(e => e.at);
    const angle = time !== null && beatTimes.length ? pendulumAngle(beatTimes, time) : 0;
    const tempo = bpm ?? (beatTimes.length > 1 ? Math.round(60 / (beatTimes[1] - beatTimes[0])) : 80);
    metro = narrow
      ? metronome(P, {x: 92, base: 340, h: 250, w: 150}, {angle, weight: metronomeWeight(tempo), scale: false})
      : metronome(P, {x: 200, base: 340, h: 300, w: 196}, {angle, weight: metronomeWeight(tempo)});
  }
  const label = caption || (withMetronome ? 'Дерев’яний метроном і паперова стрічка з долями' : 'Паперова стрічка з долями');
  return svgFrame(P, {w: W, h: H, label}, wall(P, {width: W, height: H}) + shelf(352, W) + metro + strip);
}

function pulseLane({clicks, targets, countIn, X, y, time, beats, reveal, tapMode, narrow}) {
  let out = '';
  // Count-in clicks are small and light: they are heard, but they are not the learner's beats.
  const intro = tapMode ? clicks.slice(0, countIn) : [];
  const main = tapMode ? targets : clicks.map(e => e.at);
  intro.forEach((e, i) => {
    out += `<g opacity="${heard(e.at, time) ? 1 : 0.3}"><circle cx="${X(e.at)}" cy="${y}" r="${sounding(e, time) ? 11 : 8}" fill="${sounding(e, time) ? '#b08af7' : '#e3d6f6'}" stroke="#b7a7c9" stroke-width="2"/>${!narrow ? `<text x="${X(e.at)}" y="${f(y + 34)}" text-anchor="middle" font-size="14" fill="#8a7a9a">вступ ${i + 1}</text>` : i === 0 ? `<text x="${X(e.at)}" y="${f(y + 36)}" font-size="20" fill="#8a7a9a">вступ</text>` : ''}</g>`;
  });
  const show = !tapMode || beats || reveal;
  if (!show) {
    // No visual aid: a neutral active zone only, no marks for the coming beats.
    const a = X(main[0] - 0.3 * (main[1] - main[0] || 0.75)), b = X(main.at(-1) + 0.3 * (main[1] - main[0] || 0.75));
    return out + `<rect x="${a}" y="${f(y - 26)}" width="${f(b - a)}" height="52" rx="12" fill="#efe6ff" opacity=".7"/><text x="${f((a + b) / 2)}" y="${f(y + 6)}" text-anchor="middle" font-size="16" fill="#6b5a7a">тримай крок самостійно</text>`;
  }
  main.forEach((at, i) => {
    const click = clicks.find(e => Math.abs(e.at - at) < 0.01);
    const on = click ? sounding(click, time) : false;
    const silent = !click;
    const visible = reveal || heard(at, time);
    out += `<g class="v4-beat ${on ? 'is-on' : ''}" opacity="${visible ? 1 : 0.28}"><circle cx="${X(at)}" cy="${y}" r="${(on ? 22 : 17) * (narrow ? 1.25 : 1)}" fill="${silent ? 'none' : on ? '#8950db' : '#5b2fa6'}" stroke="#5b2fa6" stroke-width="3" ${silent ? 'stroke-dasharray="5 5"' : ''}/><text x="${X(at)}" y="${f(y + 7)}" text-anchor="middle" font-size="${narrow ? 21 : 16}" font-weight="800" fill="${silent ? '#5b2fa6' : '#fff'}">${(i % 4) + 1}</text></g>`;
  });
  // Equal brackets between beats: the step is the same every time (no seconds).
  for (let i = 1; i < main.length; i++) {
    if (!reveal && !heard(main[i], time)) continue;
    const a = X(main[i - 1]) + 20, b = X(main[i]) - 20;
    out += `<path d="M${a} ${f(y + 30)} q${f((b - a) / 2)} 14 ${f(b - a)} 0" fill="none" stroke="#b08af7" stroke-width="2.5"/>`;
  }
  return out;
}

function tapLane({taps, targets, X, y, reveal}) {
  let out = taps.map(t => `<path d="M${X(t)} ${f(y - 16)} l-8 30 h16z" fill="#d07a4a"/>`).join('');
  if (reveal) {
    // Reference ghosts on the taps' lane: the same scale, so the difference is visible.
    out = targets.map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="${f(y - 22)}" y2="${f(y + 22)}" stroke="#5b2fa6" stroke-width="2" stroke-dasharray="4 4" opacity=".6"/>`).join('') + out;
  }
  if (!taps.length) out += `<text x="${X(targets[0] ?? 0)}" y="${f(y + 6)}" font-size="15" fill="#8a7a9a">${reveal ? 'натискань не було' : ''}</text>`;
  return out;
}

/** The learner's own rhythm (mission): four groups of two cells, beats numbered. */
export function patternGrid(pattern, {cursor = -1, hint = false} = {}) {
  return `<div class="v4-pattern" role="group" aria-label="Твій ритм: чотири долі по дві клітинки">${[0, 1, 2, 3].map(g => `<div class="v4-pattern-group">${[0, 1].map(k => {
    const i = g * 2 + k, on = pattern[i];
    return `<button class="v4-cell ${on ? 'is-on' : ''} ${cursor === i ? 'is-now' : ''} ${hint && i === 1 ? 'is-hint' : ''}" data-prod="cell" data-value="${i}" aria-pressed="${on}" aria-label="Доля ${g + 1}${k ? ', друга половина' : ''}: ${on ? 'звук' : 'тиша'}">${k ? '' : g + 1}</button>`;
  }).join('')}</div>`).join('')}</div>`;
}

/**
 * Two short click rows on one scale for the A/B answer: equal steps get equal
 * brackets, unequal steps visibly different ones.
 */
export function pulseRows(rows) {
  const w = 1000, rowH = 120, h = rows.length * rowH + 20;
  const span = Math.max(...rows.flatMap(r => r.events.map(e => e.at + e.duration))) + 0.2;
  const X = t => f(170 + (t / span) * (w - 230));
  const body = rows.map((row, i) => {
    const y = 20 + i * rowH + rowH / 2 - 10;
    const at = row.events.filter(e => e.role === 'beat').map(e => e.at);
    const brackets = at.slice(1).map((t, k) => `<path d="M${X(at[k]) + 16} ${y + 26} q${f((X(t) - X(at[k]) - 32) / 2)} 14 ${f(X(t) - X(at[k]) - 32)} 0" fill="none" stroke="${row.even ? '#8950db' : '#d07a4a'}" stroke-width="3"/>`).join('');
    const dots = at.map(t => `<circle cx="${X(t)}" cy="${y}" r="14" fill="#5b2fa6"/>`).join('');
    return `<g><rect x="20" y="${y - 44}" width="${w - 40}" height="${rowH - 12}" rx="14" fill="url(#${P}-paper)" filter="url(#${P}-soft)"/><text x="44" y="${y - 6}" font-size="26" font-weight="800" fill="#4a2392">${row.label}</text><text x="44" y="${y + 24}" font-size="17" fill="#6b5a7a">${row.note}</text><line x1="${X(0) - 20}" x2="${w - 50}" y1="${y}" y2="${y}" stroke="#d8cab4" stroke-width="2"/>${brackets}${dots}</g>`;
  }).join('');
  return svgFrame(P, {w, h, label: rows.map(r => r.label + ': ' + r.note).join('; ')}, body);
}
