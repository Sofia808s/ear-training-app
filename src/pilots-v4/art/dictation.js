/**
 * «Мелодичний диктант»: the learner's music notebook.
 *
 * Artistic layer: an open manuscript notebook on the lesson desk.
 * Teaching layer: one treble staff with a column per note of the melody.
 *   - a given note is engraved in ink with its name;
 *   - a written note is engraved in lavender pencil at its real staff position;
 *   - an empty place is a dashed frame across the staff — it has no height,
 *     so the picture never hints at the answer;
 *   - while the melody plays only the current column glows (position, not pitch).
 * After «Перевірити» two rows share the same x: «Твій запис» above with ✓/×,
 * «Мелодія» below with the needed notes named under the wrong places.
 */
import {wall, desk, paperSheet} from '../../lesson-art/materials.js';
import {staff, trebleClef, note, barline, ukName, pitch} from '../../lesson-art/notation.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {svgFrame, nameOf} from '../../pilots-v1/art/common.js';
import {narrowScreen} from './pulse.js';

const P = 'v4d';
const spelled = midi => pitch(nameOf(midi));
const name = (midi, octave = false) => ukName(spelled(midi), {octave});

/** Rhythm values drawn on the page: 2 beats → half, 1 → quarter, 0.5 → eighth (quarter with a flag). */
const shapeOf = beats => (beats >= 2 ? 'half' : 'quarter');

function flag(st, p, cx) {
  const y = st.yOf(p), rx = st.space * 0.66, up = p.step < 34;
  if (up) {
    const x = cx + rx - 1, tip = y - st.space * 3.4;
    return `<path class="flag" d="M${x} ${tip} c${st.space * 0.2} ${st.space * 1.1} ${st.space * 1.4} ${st.space * 1.2} ${st.space * 0.9} ${st.space * 2.6}" fill="none" stroke-width="2.2"/>`;
  }
  const x = cx - rx + 1, tip = y + st.space * 3.4;
  return `<path class="flag" d="M${x} ${tip} c${st.space * 0.2} ${-st.space * 1.1} ${st.space * 1.4} ${-st.space * 1.2} ${st.space * 0.9} ${-st.space * 2.6}" fill="none" stroke-width="2.2"/>`;
}

/** Dotted values (1.5 → dotted quarter, 3 → dotted half): a dot right of the head, in a space. */
function dot(st, p, cx) {
  const y = st.yOf(p) - (p.step % 2 === 0 ? st.space * 0.5 : 0);
  return `<circle class="dot" cx="${cx + st.space * 1.35}" cy="${y}" r="${Math.max(2.6, st.space * 0.2)}"/>`;
}

function engraved(st, midi, x, beats, cls) {
  const p = spelled(midi);
  const dotted = Math.abs(beats - 1.5) < 1e-6 || Math.abs(beats - 3) < 1e-6;
  return `<g class="note-wrap ${cls}">${note(st, p, x, {kind: shapeOf(beats), cls})}${beats < 1 ? `<g class="note ${cls}">${flag(st, p, x)}</g>` : ''}${dotted ? `<g class="note ${cls}">${dot(st, p, x)}</g>` : ''}</g>`;
}

function emptyPlace(st, x, number, active) {
  const top = st.y - st.space * 1.2, h = st.space * 6.4;
  return `<g class="dict-empty${active ? ' is-active' : ''}">
    <rect x="${x - st.space * 1.25}" y="${top}" width="${st.space * 2.5}" height="${h}" rx="${st.space * 0.6}" fill="${active ? '#f3ebfd' : 'none'}" stroke="${active ? '#8950db' : '#b9a3d3'}" stroke-width="${active ? 3 : 2}" stroke-dasharray="${active ? '0' : '7 6'}"/>
    <text x="${x}" y="${st.y + st.space * 2 + 7}" text-anchor="middle" font-size="${st.space * 1.15}" font-weight="800" fill="${active ? '#5b2fa6' : '#a08dbb'}">${number}</text></g>`;
}

/** Column x positions; a barline sits after `barAfter` (mission). */
function columns(st, n, {narrow, barAfter = -1}) {
  const left = st.x + st.space * (narrow ? 5.2 : 6.5);
  const room = st.x + st.width - st.space * 2 - left;
  const units = n - 1 + (barAfter >= 0 ? 0.6 : 0);
  const step = Math.min(narrow ? 110 : 130, room / Math.max(1, units));
  // A short melody sits in the middle of the line, not crowded at the clef.
  const start = left + Math.max(0, (room - step * units) / 2) * 0.6;
  return Array.from({length: n}, (_, i) => start + step * i + (barAfter >= 0 && i > barAfter ? step * 0.6 : 0));
}

/** Horizontal bracket between two written notes (a melodic interval). */
function span(st, x1, x2, ys, label, level = 0) {
  const s = st.space, y = Math.min(st.y - s * 2.2, ...ys.map(v => v - s * 4)) - level * s * 2.4;
  return `<g class="interval-bracket span"><path d="M${x1 - s * 0.6} ${y + s * 0.6} V${y} H${x2 + s * 0.6} V${y + s * 0.6}" fill="none"/>
    <text x="${(x1 + x2) / 2}" y="${y - s * 0.5}" text-anchor="middle">${label}</text></g>`;
}

/** Arrow between two columns: only the direction, no height (lab D08). */
function directionArrow(st, x1, x2, dir) {
  const yA = st.y + st.space * (dir === 'up' ? 3 : 1), yB = st.y + st.space * (dir === 'up' ? 1 : 3);
  return `<g class="dict-direction"><path d="M${x1 + st.space} ${yA} L${x2 - st.space * 1.4} ${yB}" stroke="#8950db" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M${x2 - st.space * 1.4} ${yB} l${-st.space * 0.9} ${dir === 'up' ? st.space * 0.15 : -st.space * 0.15} M${x2 - st.space * 1.4} ${yB} l${-st.space * 0.25} ${dir === 'up' ? st.space * 0.85 : -st.space * 0.85}" stroke="#8950db" stroke-width="4" stroke-linecap="round" fill="none"/></g>`;
}

/** Which column sounds now: events carry `index` (slot) and `role` (target / mine). */
function soundingIndex(frame, role = null) {
  if (!frame || !(frame.time >= 0)) return -1;
  const e = frame.events?.find(ev => (role === null || ev.role === role) && frame.time >= ev.at && frame.time < ev.at + ev.duration);
  return e ? e.index : -1;
}

/**
 * @param {object} o
 * @param {number[]} o.target      the melody (for its length and, after a check, the lower row)
 * @param {(number|null)[]} o.notes current page: given and written notes, null for empty
 * @param {number[]} o.given        indices of given notes
 * @param {number[]} o.beats        rhythm in beats (given, not graded)
 * @param {number} o.active         active place (edit), -1 when none
 * @param {object|null} o.frame     engine frame
 * @param {boolean} o.checked       draw the two rows (after «Перевірити»)
 * @param {object[]} o.spans        [{a, b, label}] interval brackets between written notes
 * @param {object|null} o.direction {from, to, dir} lab arrow without height
 * @param {number} o.barAfter       barline after this index (mission), -1 none
 * @param {boolean} o.hideAll       neutral page: every place empty (listening before writing)
 * @param {string} o.caption
 */
export function dictationPicture({target, notes, given = [0], beats = null, active = -1, frame = null, checked = false, spans = [], direction = null, barAfter = -1, hideAll = false, caption = '', wrong = [], keys = null, givenLabel = true}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 960, H = narrow ? 560 : 400;
  const n = target.length;
  const rhythm = beats ?? target.map((_, i) => (i === n - 1 ? 2 : 1));
  // With a keyboard (stories) the notebook is shorter and the keys sit under it.
  const sheet = keys ? (narrow ? {x: 16, y: 14, w: 688, h: 370} : {x: 30, y: 10, w: 900, h: 262}) : narrow ? {x: 16, y: 14, w: 688, h: 520} : {x: 30, y: 14, w: 900, h: 364};
  const isGiven = i => given.includes(i);
  let ink = '', over = '';

  if (!checked) {
    const space = narrow ? 24 : 19;
    const st = staff({x: sheet.x + 30, y: sheet.y + (keys ? (narrow ? 150 : 104) : narrow ? 200 : 130), width: sheet.w - 60, space});
    const xs = columns(st, n, {narrow, barAfter});
    ink += st.lines() + trebleClef(st, st.x + 8);
    if (barAfter >= 0) ink += barline(st, (xs[barAfter] + xs[barAfter + 1]) / 2);
    const now = soundingIndex(frame);
    const melodyPlaying = frame && frame.time >= 0 && !['mine', 'key', 'pair'].includes(frame.name);
    xs.forEach((x, i) => {
      // While the melody plays, only the column glows: the position, never the pitch.
      if (melodyPlaying && now === i) over += `<rect x="${x - space * 1.6}" y="${st.y - space * 2}" width="${space * 3.2}" height="${space * 8}" rx="${space}" fill="#e3d2fb" opacity=".55"/>`;
      const midi = hideAll && !isGiven(i) ? null : notes[i];
      if (midi === null || midi === undefined) {
        ink += emptyPlace(st, x, i + 1, active === i);
        return;
      }
      const lit = frame && frame.time >= 0 && !melodyPlaying && now === i;
      const cls = lit ? 'sounding' : wrong.includes(i) ? 'wrong' : isGiven(i) ? '' : 'mark';
      if (active === i) over += `<rect x="${x - space * 1.25}" y="${st.y - space * 1.2}" width="${space * 2.5}" height="${space * 6.4}" rx="${space * 0.6}" fill="none" stroke="#8950db" stroke-width="3"/>`;
      ink += engraved(st, midi, x, rhythm[i], cls);
      const labelY = Math.max(st.bottomY + space * 2.6, st.yOf(spelled(midi)) + space * 2.4);
      over += `<text x="${x}" y="${labelY}" text-anchor="middle" font-size="${narrow ? 24 : 19}" font-weight="800" fill="${isGiven(i) ? '#3a2352' : '#6a3cb8'}">${isGiven(i) ? name(midi, true) : name(midi)}</text>`;
      if (isGiven(i) && i === 0 && !keys && givenLabel) over += `<text x="${x}" y="${labelY + (narrow ? 26 : 22)}" text-anchor="middle" font-size="${narrow ? 18 : 15}" fill="#6b5a7a">задано</text>`;
    });
    spans.forEach(({a, b, label}, k) => {
      if (notes[a] == null || notes[b] == null) return;
      over += span(st, xs[a], xs[b], [st.yOf(spelled(notes[a])), st.yOf(spelled(notes[b]))], label, k % 2);
    });
    for (const d of [].concat(direction ?? [])) over += directionArrow(st, xs[d.from], xs[d.to], d.dir);
  } else {
    // Two rows on the same columns: the learner's record and the melody.
    const space = narrow ? 18 : 16;
    const rows = narrow ? [sheet.y + 120, sheet.y + 350] : [sheet.y + 74, sheet.y + 240];
    const fs = narrow ? 22 : 20;
    const nowMine = frame?.time >= 0 ? soundingIndex(frame, 'mine') : -1;
    const nowTarget = frame?.time >= 0 ? soundingIndex(frame, 'target') : -1;
    rows.forEach((y, r) => {
      const st = staff({x: sheet.x + (narrow ? 20 : 140), y, width: sheet.w - (narrow ? 40 : 160), space});
      const xs = columns(st, n, {narrow, barAfter});
      ink += st.lines() + trebleClef(st, st.x + 6);
      if (barAfter >= 0) ink += barline(st, (xs[barAfter] + xs[barAfter + 1]) / 2);
      const title = r === 0 ? 'Твій запис' : 'Мелодія';
      over += narrow
        ? `<text x="${st.x}" y="${st.y - space * 2.6}" font-size="${fs}" font-weight="800" fill="#4a2f72">${title}</text>`
        : `<text x="${sheet.x + 24}" y="${st.y + space * 2 + 6}" font-size="${fs}" font-weight="800" fill="#4a2f72">${title}</text>`;
      xs.forEach((x, i) => {
        const mine = notes[i], want = target[i], right = mine === want;
        if (r === 0) {
          if (mine == null) { ink += emptyPlace(st, x, i + 1, false); return; }
          const cls = nowMine === i ? 'sounding' : isGiven(i) ? '' : right ? 'mark' : 'wrong';
          ink += engraved(st, mine, x, rhythm[i], cls);
          if (!isGiven(i)) over += `<text x="${x}" y="${st.y - space * 1.2}" text-anchor="middle" font-size="${fs + 6}" font-weight="800" fill="${right ? '#2f6967' : '#b95146'}">${right ? '✓' : '×'}</text>`;
          over += `<text x="${x}" y="${Math.max(st.bottomY + space * 2.6, st.yOf(spelled(mine)) + space * 2.4)}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${isGiven(i) || right ? '#4a2f72' : '#b95146'}">${name(mine)}</text>`;
        } else {
          const cls = nowTarget === i ? 'sounding' : !isGiven(i) && !right ? 'mark' : 'graphite';
          ink += engraved(st, want, x, rhythm[i], cls);
          if (!isGiven(i) && !right) over += `<text x="${x}" y="${Math.max(st.bottomY + space * 2.6, st.yOf(spelled(want)) + space * 2.4)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#5b2fa6">${name(want)}</text>`;
        }
      });
    });
  }
  if (caption) over += `<text x="${sheet.x + 30}" y="${sheet.y + (narrow ? 46 : 40)}" class="title-text" font-size="${narrow ? 26 : 21}" fill="#3a2352">${caption}</text>`;
  const label = checked ? 'Твій запис і мелодія' : `Нотний зошит: ${notes.map((m, i) => (m == null || (hideAll && !isGiven(i)) ? 'порожнє місце' : name(m))).join(', ')}`;
  let piano = '';
  if (keys) {
    const kb = keyboard(P, narrow ? {x: 60, y: 400, width: 600, height: 140, low: 60, high: 72} : {x: 250, y: 284, width: 460, height: 108, low: 60, high: 72});
    piano = kb.svg({sounding: keys.sounding ?? [], marked: keys.marked ?? [], labelled: [60, 72]});
  }
  return svgFrame(P, {w: W, h: H, label},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: H - 70})
    + paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h})
    + `<g class="ink">${ink}</g>${over}${piano}`);
}

/** Two motif cards (guided D12): neutral until heard, then their notes. */
export function cardsPicture({cards, order, frame = null, revealed = false}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = narrow ? 460 : 340;
  const space = narrow ? 20 : 16;
  let ink = '', over = '', paper = '';
  const now = frame?.time >= 0 ? frame.events?.find(e => frame.time >= e.at && frame.time < e.at + e.duration) : null;
  const slotW = narrow ? 320 : 470, gap = narrow ? 30 : 60, x0 = (W - (slotW * 2 + gap)) / 2;
  [0, 1].forEach(pos => {
    const x = x0 + pos * (slotW + gap), y = narrow ? 80 : 60, h = narrow ? 300 : 230;
    const card = order[pos];
    over += `<text x="${x + 14}" y="${y - 14}" font-size="${narrow ? 22 : 18}" font-weight="800" fill="#6b5a7a">${pos === 0 ? 'Перша частина' : 'Друга частина'}</text>`;
    if (card === undefined || card === null) {
      over += `<rect x="${x}" y="${y}" width="${slotW}" height="${h}" rx="18" fill="none" stroke="#b9a3d3" stroke-width="2.5" stroke-dasharray="9 7"/>`;
      return;
    }
    paper += paperSheet(P + 'c', {x, y, width: slotW, height: h});
    const st = staff({x: x + 20, y: y + (narrow ? 110 : 80), width: slotW - 40, space});
    ink += st.lines() + trebleClef(st, st.x + 4);
    over += `<text x="${x + slotW - 22}" y="${y + 36}" text-anchor="end" font-size="${narrow ? 30 : 26}" font-weight="800" fill="#5b2fa6">${cards[card].label}</text>`;
    if (!revealed) return;
    cards[card].notes.forEach((m, i) => {
      const nx = st.x + space * 5.5 + i * (narrow ? 70 : 110);
      const lit = now && now.card === card && now.index === i;
      ink += note(st, spelled(m), nx, {kind: 'quarter', cls: lit ? 'sounding' : 'graphite'});
      over += `<text x="${nx}" y="${Math.max(st.bottomY + space * 2.6, st.yOf(spelled(m)) + space * 2.4)}" text-anchor="middle" font-size="${narrow ? 22 : 17}" font-weight="700" fill="#4a2f72">${name(m)}</text>`;
    });
  });
  return svgFrame(P + 'c', {w: W, h: H, label: 'Дві частини мелодії'},
    wall(P + 'c', {width: W, height: H}) + paper + `<g class="ink">${ink}</g>${over}`);
}
