/**
 * Pictures of the 54 lessons (V5 §2): an artistic layer and a teaching layer.
 *
 * Artistic layer — the course's own corner of the music room: a lit wall in
 * the course colour, a desk, paper, an instrument. Each lesson picks its own
 * composition (`scene`), so lessons of one course do not look alike.
 *
 * Teaching layer — real notation engraved from the very events that sound
 * (lesson-art/engraver.js), brackets between concrete notes, piano keys,
 * duration ribbons, rhythm cells, contour lines. Highlights follow the audio
 * frame ({time, active}) only; before an answer the picture never shows it.
 */
import {svgFrame} from '../pilots-v1/art/common.js';
import {wall, desk, paperSheet, pencil} from '../lesson-art/materials.js';
import {engrave, engravingNeeds, noteSpan} from '../lesson-art/engraver.js';
import {keyboard} from '../lesson-art/keyboard.js';
import {metronome, pendulumAngle} from '../lesson-art/instruments.js';
import {esc} from '../pilots-v4/html.js';
import {nameOf} from './music.js';
import {pitch, ukName} from '../lesson-art/notation.js';

/** The name under a note: its written spelling when the event carries one (Мі♭, not Ре♯). */
const spelledName = e => {
  const n = e.names?.[0] ?? e.name;
  return n ? ukName(pitch(n), {octave: false}) : nameOf(e.notes[0]);
};

/** Course colours (curriculum accents) and a deeper ink for each. */
export const COURSE = {
  1: {accent: '#bce1d4', ink: '#2f6f5e', glow: '#dff2ea'},
  2: {accent: '#bfc4f0', ink: '#3f4ea6', glow: '#e4e6fb'},
  3: {accent: '#e4c292', ink: '#8a5a1c', glow: '#f6e8d2'},
  4: {accent: '#d7b4cd', ink: '#7d3f6e', glow: '#f2e3ee'},
  5: {accent: '#a9cce0', ink: '#2b6489', glow: '#e1eef6'},
  6: {accent: '#d9d49d', ink: '#6e6a1f', glow: '#f2f0dc'}
};

export const narrow = () => typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches;
const f = n => Math.round(n * 10) / 10;

/** Indices of events sounding at frame time (or listed as active by the engine). */
export function soundingSet(frame, events) {
  if (!frame || !(frame.time >= 0) || frame.sounding === false) return new Set();
  if (frame.active?.length) return new Set(frame.active);
  return new Set(events.map((e, i) => (frame.time >= e.at && frame.time < e.at + e.duration ? i : -1)).filter(i => i >= 0));
}

/** Has the event been heard already at frame time (null frame = still picture, all shown)? */
export const heard = (e, frame) => !frame || !(frame.time >= 0) || frame.time >= e.at - 0.01;

/* ---------------- backdrops ---------------- */

/**
 * The room. `variant` changes the composition so neighbouring lessons differ:
 * 'desk' (paper on a desk), 'stand' (a music stand), 'shelf' (instrument on a shelf),
 * 'window' (morning light), 'table' (top view, creative desk), 'atlas' (open book).
 */
function backdrop(p, W, H, course, variant) {
  const c = COURSE[course] ?? COURSE[1];
  const floor = variant === 'table' ? H * 0.06 : H * 0.8;
  let room = `<rect width="${W}" height="${H}" fill="${c.glow}"/>`;
  room += `<radialGradient id="${p}-cg" cx="${variant === 'window' ? '.2' : '.5'}" cy="0" r="1"><stop offset="0" stop-color="#fffdf7" stop-opacity=".95"/><stop offset=".55" stop-color="${c.accent}" stop-opacity=".35"/><stop offset="1" stop-color="${c.accent}" stop-opacity=".7"/></radialGradient>`;
  room += `<rect width="${W}" height="${H}" fill="url(#${p}-cg)"/>`;
  if (variant === 'window') room += `<g opacity=".55"><rect x="${W * 0.06}" y="${H * 0.08}" width="${W * 0.16}" height="${H * 0.5}" rx="10" fill="#fffaf0" stroke="${c.accent}" stroke-width="6"/><path d="M${W * 0.14} ${H * 0.08} V${H * 0.58} M${W * 0.06} ${H * 0.33} H${W * 0.22}" stroke="${c.accent}" stroke-width="5"/></g><path d="M${W * 0.06} ${H * 0.58} L${W * 0.42} ${H} L${W * 0.1} ${H}Z" fill="#fff6dc" opacity=".35"/>`;
  if (variant === 'shelf') room += `<rect x="0" y="${H * 0.7}" width="${W}" height="16" fill="url(#${p}-walnut)"/><rect x="0" y="${H * 0.7 + 16}" width="${W}" height="8" fill="#3c2414" opacity=".14"/>`;
  if (variant !== 'table') room += `<rect x="0" y="${floor}" width="${W}" height="${H - floor}" fill="url(#${p}-walnut)" opacity=".9"/><rect x="0" y="${floor}" width="${W}" height="${H - floor}" fill="url(#${p}-grain)"/><rect x="0" y="${floor}" width="${W}" height="5" fill="#fff" opacity=".25"/>`;
  else room += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${p}-grain)" opacity=".35"/>`;
  return room;
}

/* ---------------- teaching layers ---------------- */

/**
 * A staff engraved from score events (q/qd in quarters).
 * o: {events, meter, fifths, clef, pickup, frame, hide, names, brackets:[{a,b,label,below}],
 *     marks: {index: 'right'|'wrong'|'focus'}, upTo (show events with index < upTo), labels(i)}
 */
function staffLayer(p, box, o) {
  const evs = o.events.map((e, i) => ({at: e.q, duration: e.qd, value: e.qd, notes: e.notes, name: e.name, names: e.names, i}));
  const on = soundingSet(o.frame, o.events);
  const visible = (e, i) => !o.hide && (o.upTo === undefined || i < o.upTo) && (!o.progressive || heard(o.events[i], o.frame));
  const shown = evs.filter((e, i) => visible(e, i));
  const space = o.space ?? (narrow() ? 16 : 14);
  const y = box.y + box.h / 2 - space * 2;
  const meter = o.meter ?? [4, 4];
  const barQ = meter[0] * 4 / meter[1];
  const end = Math.max(...evs.map(e => e.at + e.duration), barQ);
  const bars = o.bars ?? Math.max(1, Math.ceil(end / barQ - 1e-6));
  const cls = i => {
    const idx = shown[i]?.i;
    const m = o.marks?.[idx];
    return [on.has(idx) ? 'is-sounding' : '', m ? 'is-' + m : '', o.dim?.includes(idx) ? 'is-dim' : ''].join(' ');
  };
  const labels = i => (o.names ? spelledName(shown[i]) : o.labels ? o.labels(shown[i].i) ?? '' : '');
  const list = shown.length ? shown : [{at: 0, duration: barQ, value: barQ, notes: [71], i: -1}];
  const eng = engrave({events: list, spacingEvents: o.spacingEvents ?? null, meter, fifths: o.fifths ?? 0, clef: o.clef ?? 'treble', x: box.x, y, width: box.w, space, pickup: o.pickup ?? 0, bars, cls, labels, showRests: shown.length > 0 && !o.progressive, showMeter: o.showMeter ?? true});
  let svg = eng.svg;
  if (!shown.length) svg = svg.replace(/<g class="note[^"]*"[^>]*>[\s\S]*?<\/g>/, '');
  const pos = idx => eng.positions[shown.findIndex(e => e.i === idx)];
  for (const b of o.brackets ?? []) {
    const a = pos(b.a), c = pos(b.b);
    if (a && c) svg += noteSpan(eng.staff, a, c, esc(b.label), {below: b.below, level: b.level ?? 0, cls: b.cls ?? ''});
  }
  if (o.line) {
    // A pencil line through the heads of the heard notes: the melody's contour on the staff.
    const pts = shown.map(e => pos(e.i)).filter(Boolean).map(q => `${f(q.x)} ${f(q.ys[0])}`);
    if (pts.length > 1) svg += `<path class="v5-pencil-line" d="M${pts.join(' L')}" fill="none" stroke="${o.lineColor ?? '#7a6a8e'}" stroke-width="${o.lineWidth ?? 3.2}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${o.lineDash ?? 'none'}" opacity=".8"/>`;
  }
  for (const [idx, mark] of Object.entries(o.marks ?? {})) {
    const q = pos(Number(idx));
    if (!q || !['right', 'wrong'].includes(mark)) continue;
    svg += `<text class="v5-mark ${mark}" x="${q.x}" y="${eng.staff.y - space * 2.4}" text-anchor="middle" font-size="${space * 1.6}">${mark === 'right' ? '✓' : '×'}</text>`;
  }
  return {svg: `<g class="v5-staff">${svg}</g>`, eng, pos};
}

/**
 * Miniature staves side by side (contour candidates, «як у диктанті»).
 * o: {items: [{label, events, line, marks, caption}], space}
 */
function minisLayer(p, area, o, frame) {
  // Side by side on wide screens; stacked on phones so each staff stays readable.
  // Dense staves that would not get MIN_STEP per note side by side are stacked as well (FINAL V9).
  const n = o.items.length, space = o.space ?? 15;
  const engraved = it => it.events.map(e => ({at: e.q, duration: e.qd, notes: e.notes}));
  const needOf = it => engravingNeeds({events: engraved(it), meter: it.meter ?? [it.events.length, 4], bars: it.bars ?? null, showMeter: false, fifths: it.fifths ?? 0, pickup: it.pickup ?? 0}).spaces * space * .75;
  const sideW = (area.w - 40 * (n - 1)) / n - 36;
  const stack = narrow() || (n > 1 && o.items.some(it => it.events.length && needOf(it) > sideW) && area.h / n >= 120), gap = stack ? 16 : 40;
  // Staves of one piece (same meter and bars) share their note spacing, so stacked voices line up.
  const same = n > 1 && o.items.every(it => String(it.meter) === String(o.items[0].meter) && (it.bars ?? 0) === (o.items[0].bars ?? 0) && it.meter);
  const shared = same ? o.items.flatMap(engraved) : null;
  const w = stack ? area.w : (area.w - gap * (n - 1)) / n;
  const h = stack ? (area.h - gap * (n - 1)) / n : area.h;
  let svg = '';
  o.items.forEach((it, k) => {
    const x = stack ? area.x : area.x + k * (w + gap);
    const box = {...area, y: stack ? area.y + k * (h + gap) : area.y, h};
    const sel = it.state ? ` is-${it.state}` : '';
    svg += `<g class="v5-mini${sel}"><rect x="${f(x)}" y="${box.y}" width="${f(w)}" height="${box.h}" rx="16" fill="#fffdf8" stroke="${it.state === 'right' ? '#397b79' : it.state === 'wrong' ? '#b2473f' : '#d8cbe6'}" stroke-width="${it.state ? 3.5 : 2}"/>`;
    svg += `<text x="${f(x + 22)}" y="${box.y + 38}" class="v5-mini-label">${esc(it.label)}</text>`;
    if (it.caption) svg += `<text x="${f(x + w - 18)}" y="${box.y + 36}" text-anchor="end" class="v5-subtitle">${esc(it.caption)}</text>`;
    svg += staffLayer(p, {x: x + 18, y: box.y + 34, w: w - 36, h: box.h - 40}, {events: it.events, frame: it.frame ?? (o.followFrame ? frame : null), showMeter: false, line: it.line ?? true, lineColor: '#8950db', marks: it.marks, space, bars: it.bars, meter: it.meter ?? [it.events.length, 4], clef: it.clef, fifths: it.fifths, pickup: it.pickup, brackets: it.brackets, hide: it.hide, spacingEvents: shared}).svg + '</g>';
  });
  return svg;
}

/** Piano keys; `sounding` from the frame, `marked` keys stay lit softly. */
function keysLayer(p, box, o, events, frame) {
  const kb = keyboard(p, {x: box.x, y: box.y, width: box.w, height: box.h, low: o.low ?? 60, high: o.high ?? 72, labels: o.labels ?? true});
  const on = soundingSet(frame, events);
  const sounding = o.silent ? [] : [...on].flatMap(i => events[i]?.notes ?? []);
  return `<g filter="url(#${p}-shadow)"><rect x="${box.x - 12}" y="${box.y - 14}" width="${box.w + 24}" height="${box.h + 26}" rx="14" fill="#2a2030"/></g>` + kb.svg({sounding, marked: o.marked ?? [], labelled: o.labelled ?? null});
}

/** Duration ribbons on a beat grid: [{start, length, label, tone}] in beats. */
function ribbonsLayer(p, box, o, frame) {
  const beats = o.beats ?? 4, unit = box.w / beats;
  let svg = '';
  for (let b = 0; b <= beats; b++) svg += `<line x1="${f(box.x + b * unit)}" x2="${f(box.x + b * unit)}" y1="${box.y}" y2="${box.y + box.h}" stroke="#bfae9a" stroke-width="${b % (o.group ?? 4) === 0 ? 2.5 : 1.2}" ${o.scale === false ? 'opacity="0"' : ''}/>`;
  if (o.scale !== false && o.numbers !== false) for (let b = 0; b < beats; b++) svg += `<text x="${f(box.x + b * unit + unit / 2)}" y="${box.y + box.h + 26}" text-anchor="middle" class="v5-beat">${(b % (o.group ?? 4)) + 1}</text>`;
  const rows = o.ribbons.length, rowH = Math.min(58, box.h / Math.max(1, rows) - 10);
  o.ribbons.forEach((r, i) => {
    const y = box.y + (box.h - rows * (rowH + 10)) / 2 + i * (rowH + 10);
    const T = 60 / (o.bpm ?? 72);
    let grow = 1;
    if (frame && frame.time >= 0 && r.at !== undefined) grow = Math.max(0, Math.min(1, (frame.time - r.at) / (r.length * T)));
    if (frame && frame.time >= 0 && r.at !== undefined && frame.time < r.at) grow = 0;
    const w = r.length * unit * grow;
    svg += `<rect x="${f(box.x + r.start * unit + 3)}" y="${f(y)}" width="${f(Math.max(0, w - 6))}" height="${f(rowH)}" rx="${f(rowH / 2)}" fill="${r.tone ?? '#b08af7'}" opacity="${r.dim ? 0.35 : 0.9}"/>`;
    if (r.label && grow >= 1) svg += `<text x="${f(box.x + r.start * unit + 18)}" y="${f(y + rowH / 2 + 7)}" class="v5-ribbon-label">${esc(r.label)}</text>`;
  });
  return `<g class="v5-ribbons">${svg}</g>`;
}

/** Rhythm cells: pattern of 0/1 (cells per beat `per`), cursor from frame. */
function cellsLayer(p, box, o, frame) {
  // Long patterns (mixed divisions, 6 cells a beat) need narrower gaps to keep the cells readable.
  const n = o.pattern.length, per = o.per ?? 2, gap = o.gap ?? (n > 16 ? 3 : 8);
  const w = (box.w - gap * (n - 1)) / n;
  const T = 60 / (o.bpm ?? 80);
  const cursor = frame && frame.time >= 0 && o.cursor !== false ? Math.floor((frame.time - (o.offset ?? 0) * T) / (T / per)) : -1;
  // Held cells: after a sound, until the next one (o.hold) — drawn as the sound's light tail.
  const held = new Set();
  if (o.hold && !o.hide) o.pattern.forEach((raw, i) => { if (raw) for (let k = i + 1; k < o.pattern.length && !o.pattern[k]; k++) held.add(k); });
  const cellsSvg = o.pattern.map((raw, i) => {
    const on = raw && !o.hide;
    const x = box.x + i * (w + gap), beatStart = i % per === 0;
    const now = cursor === i;
    const mark = o.marks?.[i];
    const strong = o.accents?.includes(i);
    const fill = on ? (now ? '#8950db' : strong ? '#7a45c9' : '#b08af7') : (now ? '#efe4fd' : held.has(i) ? '#e9d9ff' : '#fffdf8');
    const bar = o.barEvery && i && i % o.barEvery === 0 ? `<line x1="${f(x - gap / 2)}" x2="${f(x - gap / 2)}" y1="${box.y - 10}" y2="${box.y + box.h + 10}" stroke="#4a2f72" stroke-width="3"/>` : '';
    const accent = strong && o.showAccents !== false ? `<text x="${f(x + w / 2)}" y="${box.y - 12}" text-anchor="middle" class="v5-accent">&gt;</text>` : '';
    return bar + accent + `<rect x="${f(x)}" y="${f(strong ? box.y - 4 : o.accents ? box.y + 6 : box.y)}" width="${f(w)}" height="${f(strong ? box.h + 8 : o.accents ? box.h - 12 : box.h)}" rx="12" fill="${fill}" stroke="${mark === 'wrong' ? '#b2473f' : beatStart ? '#8a7aa0' : '#cbbfd8'}" stroke-width="${mark ? 3.5 : beatStart ? 3 : 2}"/>`
      + (o.syllables?.[i] ? `<text x="${f(x + w / 2)}" y="${f(box.y + box.h / 2 + 7)}" text-anchor="middle" class="v5-syllable${on ? ' is-on' : ''}">${esc(o.syllables[i])}</text>` : '')
      + (beatStart && o.numbers !== false ? `<text x="${f(x + w / 2)}" y="${box.y + box.h + 28}" text-anchor="middle" class="v5-beat">${i / per % (o.group ?? 4) + 1}</text>` : '');
  }).join('');
  // The learner's taps above the cells: a dot where each tap fell (time → cell position).
  let taps = '';
  if (o.taps) {
    const step = T / per, X = t => box.x + (t / step) * (w + gap) + w / 2;
    taps += `<text x="${box.x}" y="${box.y - 58}" class="v5-tap-caption">${esc(o.tapsLabel ?? 'Твої натискання')}</text>`;
    for (const t of o.taps.list) {
      const ok = o.taps.matched?.some(m => Math.abs(m - t) < 1e-6);
      taps += `<circle cx="${f(X(t))}" cy="${box.y - 38}" r="9" fill="${ok ? '#397b79' : '#b2473f'}" stroke="#fff" stroke-width="2.5"/>`;
    }
  }
  return `<g class="v5-cells">${taps}${cellsSvg}</g>`;
}

/** Contour: points over time (x by order, y by pitch), line drawn as notes are heard. */
function contourLayer(p, box, o, events, frame) {
  const pts = o.points ?? events.map(e => e.notes[0]);
  const lo = Math.min(...pts) - 2, hi = Math.max(...pts) + 2;
  const x = i => box.x + (pts.length === 1 ? box.w / 2 : i * box.w / (pts.length - 1));
  const y = m => box.y + box.h - (m - lo) / (hi - lo) * box.h;
  const on = soundingSet(frame, events);
  let svg = '';
  pts.forEach((m, i) => {
    const seen = o.hide ? false : !frame || !(frame.time >= 0) || heard(events[i] ?? {at: 0}, frame);
    if (i && seen && (o.lines !== false)) svg += `<path d="M${f(x(i - 1))} ${f(y(pts[i - 1]))} L${f(x(i))} ${f(y(m))}" stroke="${o.color ?? '#8950db'}" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
  });
  pts.forEach((m, i) => {
    const seen = o.hide ? false : !frame || !(frame.time >= 0) || heard(events[i] ?? {at: 0}, frame);
    const active = on.has(i);
    svg += seen ? `<circle cx="${f(x(i))}" cy="${f(y(m))}" r="${active ? 17 : 12}" fill="${active ? '#8950db' : '#5b3a8e'}" stroke="#fff" stroke-width="3"/>` : `<circle cx="${f(x(i))}" cy="${f(box.y + box.h / 2)}" r="10" fill="none" stroke="#b9a3d3" stroke-width="2.5" stroke-dasharray="4 4"/>`;
    if (o.numbers) svg += `<text x="${f(x(i))}" y="${f(box.y + box.h + 34)}" text-anchor="middle" class="v5-beat">${i + 1}</text>`;
  });
  return `<g class="v5-contour">${svg}</g>`;
}

/**
 * Scale-degree ladder (course 3): steps rising from the tonic, numbered.
 * o: {count (steps, 8), from (first degree, 1), names: {deg: text}, marks: {deg: 'stable'|'focus'|'dim'},
 *     pulls: [{from, to}] arrows of attraction, hideNumbers}
 * A step glows while an event with that `degree` sounds.
 */
function ladderLayer(p, box, o, events, frame) {
  const n = o.count ?? 8, from = o.from ?? 1, gap = 8;
  const w = (box.w - gap * (n - 1)) / n, base = 84, rise = (box.h - base - 8) / Math.max(1, n - 1);
  const on = soundingSet(frame, events);
  const active = new Set([...on].map(i => events[i]?.degree).filter(d => d !== undefined));
  const top = k => box.y + box.h - base - rise * k;
  const cx = k => box.x + k * (w + gap) + w / 2;
  let svg = '';
  for (let k = 0; k < n; k++) {
    const deg = from + k, x = box.x + k * (w + gap), y = top(k), h = box.y + box.h - y;
    const mark = o.marks?.[deg];
    const lit = active.has(deg);
    const fill = lit ? '#8950db' : mark === 'stable' ? '#e9d9ff' : mark === 'focus' ? '#f1e3c4' : '#f7efe3';
    svg += `<g class="v5-step${lit ? ' is-on' : ''}${mark ? ' is-' + mark : ''}" opacity="${mark === 'dim' ? 0.45 : 1}">`
      + `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="10" fill="${fill}" stroke="${lit ? '#5d2fa6' : '#c9b48e'}" stroke-width="${lit ? 3 : 2}"/>`
      + `<rect x="${f(x + 4)}" y="${f(y + 4)}" width="${f(w - 8)}" height="7" rx="3.5" fill="#fff" opacity="${lit ? 0.35 : 0.7}"/>`;
    if (!o.hideNumbers) svg += `<text x="${f(x + w / 2)}" y="${f(y + 46)}" text-anchor="middle" class="v5-degree${lit ? ' is-on' : ''}">${o.labels?.[deg] ?? ((deg - 1) % 7 + 7) % 7 + 1}</text>`;
    const name = o.names?.[deg];
    if (name) svg += `<text x="${f(x + w / 2)}" y="${f(y + 72)}" text-anchor="middle" class="v5-degree-name${lit ? ' is-on' : ''}">${esc(name)}</text>`;
    svg += '</g>';
  }
  for (const pull of o.pulls ?? []) {
    const a = pull.from - from, b = pull.to - from;
    if (a < 0 || b < 0 || a >= n || b >= n) continue;
    const x1 = cx(a), x2 = cx(b), y1 = top(a) - 10, y2 = top(b) - 10, ym = Math.min(y1, y2) - 34;
    svg += `<path class="v5-pull" d="M${f(x1)} ${f(y1)} Q${f((x1 + x2) / 2)} ${f(ym)} ${f(x2)} ${f(y2)}" fill="none" stroke="#8a5a1c" stroke-width="3" stroke-linecap="round" marker-end="url(#${p}-arrow)"/>`;
  }
  const defs = `<defs><marker id="${p}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#8a5a1c"/></marker></defs>`;
  return `<g class="v5-ladder">${defs}${svg}</g>`;
}

/**
 * Chord stacks: each chord a column of note blocks from the bass up, with the
 * interval between neighbours written in the gap (м.3, в.3 …) and, optionally,
 * the frame between the outer notes. A block lights while its pitch sounds.
 * o: {chords: [{notes: [midi], names: [text], gaps: [text], frame: text, label, state, dim: [i], focus: [i]}]}
 */
const stackStep = n => (n > 4 ? {bh: 32, gap: 12} : {bh: 40, gap: 30});
const stackHeight = o => { const n = Math.max(...o.chords.map(c => c.notes.length)); const {bh, gap} = stackStep(n); return 60 + n * (bh + gap); };

function stackLayer(p, box, o, events, frame) {
  const on = soundingSet(frame, events);
  const sounding = new Set([...on].flatMap(i => events[i]?.notes ?? []));
  const n = o.chords.length, colW = Math.min(230, box.w / n), x0 = box.x + (box.w - colW * n) / 2;
  let svg = '';
  o.chords.forEach((c, k) => {
    const count = c.notes.length;
    const {bh, gap} = stackStep(Math.max(...o.chords.map(x => x.notes.length)));
    const cx = x0 + colW * k + colW / 2, bw = Math.min(150, colW - 70);
    const top = box.y + box.h - 34 - count * bh - (count - 1) * gap;
    c.notes.forEach((m, i) => {
      const y = box.y + box.h - 34 - (i + 1) * bh - i * gap;
      const lit = sounding.has(m);
      const focus = c.focus?.includes(i), dim = c.dim?.includes(i);
      svg += `<g class="v5-stack-note${lit ? ' is-on' : ''}" opacity="${dim ? 0.4 : 1}"><rect x="${f(cx - bw / 2)}" y="${f(y)}" width="${f(bw)}" height="${bh}" rx="12" fill="${lit ? '#8950db' : focus ? '#f1e3c4' : '#f7f2ff'}" stroke="${lit ? '#5d2fa6' : focus ? '#b08a3e' : '#b08af7'}" stroke-width="${lit || focus ? 3 : 2}"/>`
        + `<text x="${f(cx)}" y="${f(y + bh / 2 + 7)}" text-anchor="middle" class="v5-stack-name${lit ? ' is-on' : ''}" style="font-size:${bh < 40 ? 18 : 21}px">${esc(c.names?.[i] ?? '')}</text></g>`;
      if (i < count - 1 && c.gaps?.[i]) svg += `<text x="${f(cx + bw / 2 + 10)}" y="${f(y - gap / 2 + 7)}" class="v5-stack-gap">${esc(c.gaps[i])}</text>`;
    });
    if (c.frame) {
      const yb = box.y + box.h - 34 - bh / 2, yt = top + bh / 2, xl = cx - bw / 2 - 16;
      svg += `<path d="M${f(xl + 8)} ${f(yt)} H${f(xl)} V${f(yb)} H${f(xl + 8)}" fill="none" stroke="#8a5a1c" stroke-width="3" stroke-linecap="round"/>`
        + `<text x="${f(xl - 8)}" y="${f((yt + yb) / 2 + 7)}" text-anchor="end" class="v5-stack-gap is-frame">${esc(c.frame)}</text>`;
    }
    if (c.label) svg += `<text x="${f(cx)}" y="${f(box.y + box.h - 4)}" text-anchor="middle" class="v5-stack-label${c.state ? ' is-' + c.state : ''}">${esc(c.label)}</text>`;
  });
  return `<g class="v5-stack">${svg}</g>`;
}

/**
 * Function cards T / S / D under the chords (course 4: harmony). One card per
 * chord, lit while its chord sounds (events carry `chord`). Each function has
 * its own letter and tint, so the state is never colour alone; '?' hides it.
 * o: {chords: [{fn: 'T'|'S'|'D'|'?'|'', name, state}], pull: {from, to, label}}
 */
const FN_TINT = {T: ['#fcfaf7', '#8950db'], S: ['#f6ead2', '#a0712a'], D: ['#efe4fd', '#5d2fa6'], '?': ['#ffffff', '#b8a6cc'], '': ['#ffffff', '#d8cbe6']};
function functionsLayer(p, box, o, events, frame) {
  const on = soundingSet(frame, events);
  const lit = new Set([...on].map(i => events[i]?.chord).filter(v => v !== undefined));
  const n = o.chords.length, gap = Math.min(28, box.w * 0.03);
  const cw = Math.min(170, (box.w - gap * (n - 1)) / n), total = n * cw + (n - 1) * gap, x0 = box.x + (box.w - total) / 2;
  const top = box.y + (o.pull ? 40 : 6), h = box.h - (o.pull ? 46 : 12);
  let svg = '';
  o.chords.forEach((c, k) => {
    const x = x0 + k * (cw + gap), [fill, ink] = FN_TINT[c.fn] ?? FN_TINT[''];
    const on = lit.has(k);
    const stroke = c.state === 'right' ? '#397b79' : c.state === 'wrong' ? '#b2473f' : on ? '#5d2fa6' : ink;
    svg += `<g class="v5-fn-card${on ? ' is-on' : ''}${c.state ? ' is-' + c.state : ''}"><rect x="${f(x)}" y="${f(top)}" width="${f(cw)}" height="${f(h)}" rx="18" fill="${on ? '#8950db' : fill}" stroke="${stroke}" stroke-width="${on || c.state ? 4 : 2.5}"/>`
      + `<text x="${f(x + cw / 2)}" y="${f(top + h * 0.55)}" text-anchor="middle" class="v5-fn-letter${on ? ' is-on' : ''}" style="fill:${on ? '#fff' : ink}">${esc(c.fn ?? '')}</text>`
      + (c.name ? `<text x="${f(x + cw / 2)}" y="${f(top + h - 14)}" text-anchor="middle" class="v5-fn-name${on ? ' is-on' : ''}">${esc(c.name)}</text>` : '') + '</g>';
    if (k < n - 1) svg += `<path d="M${f(x + cw + gap * 0.25)} ${f(top + h / 2)} h${f(gap * 0.5)}" stroke="#b8a6cc" stroke-width="3" stroke-linecap="round"/>`;
  });
  if (o.pull) {
    const a = x0 + o.pull.from * (cw + gap) + cw / 2, b = x0 + o.pull.to * (cw + gap) + cw / 2;
    svg += `<path d="M${f(a)} ${f(top - 4)} Q${f((a + b) / 2)} ${f(top - 44)} ${f(b)} ${f(top - 4)}" fill="none" stroke="#8a5a1c" stroke-width="3.5" stroke-dasharray="${o.pull.open ? '8 7' : ''}" marker-end="url(#${p}-fnarrow)"/>`
      + `<defs><marker id="${p}-fnarrow" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#8a5a1c"/></marker></defs>`
      + (o.pull.label ? `<text x="${f((a + b) / 2)}" y="${f(top - 30)}" text-anchor="middle" class="v5-stack-gap is-frame">${esc(o.pull.label)}</text>` : '');
  }
  return `<g class="v5-functions">${svg}</g>`;
}

/**
 * The harmonic map (4.10): rows of layers (bass, chord, top, function) over
 * the chords as columns. The column of the sounding chord lights; a hidden
 * cell shows an empty slot, a row can carry a state (right / wrong / focus).
 * o: {rows: [{label, cells: [text], hidden, state}], columns}
 */
const MAP_ROW = () => (narrow() ? 58 : 48);
function mapLayer(p, box, o, events, frame) {
  const on = soundingSet(frame, events);
  const lit = new Set([...on].map(i => events[i]?.chord).filter(v => v !== undefined));
  const n = o.columns ?? Math.max(...o.rows.map(r => r.cells.length));
  const lw = Math.min(170, box.w * 0.26), cw = (box.w - lw) / n, rh = MAP_ROW();
  let svg = '';
  for (let k = 0; k < n; k++) if (lit.has(k)) svg += `<rect x="${f(box.x + lw + k * cw + 3)}" y="${box.y}" width="${f(cw - 6)}" height="${o.rows.length * rh}" rx="12" fill="#efe4fd"/>`;
  o.rows.forEach((r, i) => {
    const y = box.y + i * rh;
    const stroke = r.state === 'right' ? '#397b79' : r.state === 'wrong' ? '#b2473f' : r.state === 'focus' ? '#8a5a1c' : '#d8cbe6';
    svg += `<rect x="${box.x}" y="${f(y + 4)}" width="${f(box.w)}" height="${rh - 8}" rx="12" fill="none" stroke="${stroke}" stroke-width="${r.state ? 3 : 1.5}"/>`;
    svg += `<text x="${f(box.x + 16)}" y="${f(y + rh / 2 + 7)}" class="v5-map-label">${esc(r.label)}${r.state === 'right' ? ' ✓' : r.state === 'wrong' ? ' ×' : ''}</text>`;
    r.cells.forEach((c, k) => {
      const cx = box.x + lw + k * cw + cw / 2;
      svg += r.hidden
        ? `<rect x="${f(cx - Math.min(40, cw * 0.35))}" y="${f(y + 14)}" width="${f(Math.min(80, cw * 0.7))}" height="${rh - 28}" rx="8" fill="none" stroke="#c7b7d6" stroke-dasharray="5 5"/>`
        : `<text x="${f(cx)}" y="${f(y + rh / 2 + 7)}" text-anchor="middle" class="v5-map-cell${lit.has(k) ? ' is-on' : ''}">${esc(c)}</text>`;
    });
  });
  return `<g class="v5-map">${svg}</g>`;
}

/** A neutral listening field (before an answer): the strip glows only while sound plays. */
function neutralLayer(p, box, label, frame) {
  const active = frame && frame.time >= 0;
  const bars = Array.from({length: 9}, (_, i) => {
    const h = 18 + ((i * 37) % 5) * 9;
    return `<rect x="${f(box.x + box.w / 2 - 110 + i * 26)}" y="${f(box.y + box.h / 2 - h / 2)}" width="12" height="${h}" rx="6" fill="${active ? '#8950db' : '#cdbbe6'}" opacity="${active ? 0.85 : 0.6}"/>`;
  }).join('');
  return `<g class="v5-neutral">${bars}<text x="${box.x + box.w / 2}" y="${box.y + box.h / 2 + 70}" text-anchor="middle" class="v5-caption">${esc(label ?? (active ? 'Слухай' : 'Музичний приклад'))}</text></g>`;
}

/* ---------------- the composer ---------------- */

/**
 * @param {object} o
 * @param {number} o.course   1–6
 * @param {string} o.scene    backdrop variant
 * @param {string} o.id       unique id prefix (gradients)
 * @param {object} o.frame    engine/story frame {time, active}
 * @param {object[]} o.events the sounding events (for highlights)
 * @param {object} o.staff    staff options (see staffLayer) or null
 * @param {object} o.keys     keyboard options or null
 * @param {object} o.ribbons  ribbon options or null
 * @param {object} o.cells    rhythm cell options or null
 * @param {object} o.contour  contour options or null
 * @param {string} o.neutral  neutral listening label (hides the teaching layer)
 * @param {string} o.caption  short caption under the picture
 * @param {string} o.title    a heading on the paper (a piece's name)
 * @param {string} o.extra    raw svg appended on top (custom objects)
 * @param {boolean} o.metronome  a metronome at the side (only when it teaches)
 */
export function picture(o) {
  const p = o.id ?? 'v5';
  const nw = narrow();
  const W = nw ? 720 : 1200;
  const layers = ['staff', 'minis', 'stack', 'functions', 'map', 'ladder', 'keys', 'ribbons', 'cells', 'contour'].filter(k => o[k]);
  const neutral = typeof o.neutral === 'string';
  let H = neutral ? 300 : 80;
  if (!neutral) {
    if (o.staff) H += nw ? 210 : 190;
    if (o.minis) H += nw ? (o.minis.items.length * 200) : 230;
    if (o.keys) H += nw ? 170 : 150;
    if (o.ribbons) H += Math.max(130, (o.ribbons.ribbons?.length ?? 1) * 70 + 50);
    if (o.cells) H += 140 + (o.cells.taps ? 70 : 0);
    if (o.contour) H += 190;
    if (o.ladder) H += nw ? 270 : 240;
    if (o.stack) H += stackHeight(o.stack) + 10;
    if (o.map) H += o.map.rows.length * MAP_ROW() + 20;
    if (o.functions) H += (nw ? 130 : 140) + (o.functions.pull ? 40 : 0);
    if (o.title) H += 40;
    if (o.caption) H += 30;
  }
  H = Math.max(H, o.minHeight ?? 300);
  const events = o.events ?? o.staff?.events ?? [];
  let inner = backdrop(p, W, H, o.course ?? 1, o.scene ?? 'desk');
  const margin = nw ? 30 : 70;
  const paperX = margin, paperW = W - margin * 2 - (o.metronome ? 190 : 0);
  let y = 30;
  const paperTop = y, paperH = H - 60;
  inner += paperSheet(p, {x: paperX, y: paperTop, width: paperW, height: paperH, rotate: o.scene === 'table' ? -0.6 : 0});
  const innerX = paperX + (nw ? 26 : 44), innerW = paperW - (nw ? 52 : 88);
  y += 18;
  if (o.title) { inner += `<text x="${innerX}" y="${y + 18}" class="v5-title">${esc(o.title)}</text>${o.subtitle ? `<text x="${innerX + innerW}" y="${y + 18}" text-anchor="end" class="v5-subtitle">${esc(o.subtitle)}</text>` : ''}`; y += 40; }
  if (neutral) {
    inner += neutralLayer(p, {x: innerX, y, w: innerW, h: H - y - 70}, o.neutral, o.frame);
  } else {
    for (const k of layers) {
      if (k === 'staff') { const h = nw ? 200 : 180; inner += staffLayer(p, {x: innerX, y, w: innerW, h}, {...o.staff, frame: o.frame}).svg; y += h + 10; }
      if (k === 'minis') { const h = nw ? o.minis.items.length * 196 : 220; inner += minisLayer(p, {x: innerX, y, w: innerW, h}, o.minis, o.frame); y += h + 10; }
      if (k === 'keys') { const h = nw ? 150 : 130; const kw = Math.min(innerW, (o.keys.width ?? (nw ? 640 : 760))); inner += keysLayer(p, {x: innerX + (innerW - kw) / 2, y: y + 6, w: kw, h: h - 20}, o.keys, events, o.frame); y += h + 10; }
      if (k === 'ribbons') { const h = Math.max(90, (o.ribbons.ribbons?.length ?? 1) * 70); inner += ribbonsLayer(p, {x: innerX + 20, y, w: innerW - 40, h}, o.ribbons, o.frame); y += h + 50; }
      if (k === 'cells') { if (o.cells.taps) y += 70; inner += cellsLayer(p, {x: innerX + 20, y, w: innerW - 40, h: 86}, o.cells, o.frame); y += 130; }
      if (k === 'stack') { const h = stackHeight(o.stack); inner += stackLayer(p, {x: innerX, y, w: innerW, h}, o.stack, events, o.frame); y += h + 10; }
      if (k === 'functions') { const h = (nw ? 120 : 130) + (o.functions.pull ? 40 : 0); inner += functionsLayer(p, {x: innerX, y, w: innerW, h}, o.functions, events, o.frame); y += h + 10; }
      if (k === 'map') { const h = o.map.rows.length * MAP_ROW(); inner += mapLayer(p, {x: innerX, y, w: innerW, h}, o.map, events, o.frame); y += h + 20; }
      if (k === 'ladder') { const h = nw ? 260 : 230; inner += ladderLayer(p, {x: innerX + 10, y: y + (o.ladder.pulls ? 40 : 6), w: innerW - 20, h: h - (o.ladder.pulls ? 40 : 6)}, o.ladder, events, o.frame); y += h + 10; }
      if (k === 'contour') { inner += contourLayer(p, {x: innerX + 40, y: y + 10, w: innerW - 80, h: 140}, o.contour, events, o.frame); y += 190; }
    }
  }
  if (o.caption) inner += `<text x="${innerX + innerW / 2}" y="${H - 44}" text-anchor="middle" class="v5-caption">${esc(o.caption)}</text>`;
  if (o.metronome) {
    const angle = o.frame && o.frame.time >= 0 ? pendulumAngle(o.metronome.beats ?? [], o.frame.time) : 0;
    inner += metronome(p, {x: W - margin - 170, base: H - 40, h: Math.min(260, H - 80), w: 150}, {angle, weight: 0.5});
  }
  if (o.extra) inner += typeof o.extra === 'function' ? o.extra({W, H, innerX, innerW}) : o.extra;
  if (o.pencil) inner += pencil(p, {x: paperX + paperW - 260, y: paperTop + paperH - 26, length: 220, angle: -8});
  return `<div class="v5-picture course-${o.course ?? 1}">${svgFrame(p, {w: W, h: H, label: o.label ?? 'Музична ілюстрація'}, inner)}</div>`;
}
