// A small engraver for lesson scores.
//
// It turns the same timed events that the audio engine plays into real notation:
// measures, time signature, key signature, note values, beams, flags, dots, rests,
// accidentals and ledger lines. Positions of every event are returned so that
// interval brackets, playheads and highlights can be attached to concrete notes.
//
// Durations are measured in quarter notes (whole = 4, eighth = .5, sixteenth = .25).
// Pitches are spelled from MIDI with the key's preference, or from an explicit `name`
// on the event when the musical spelling matters (Мі♭ rather than Ре♯ in a minor third).

import {pitch, staff, trebleClef, bassClef, accidental, barline} from './notation.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
// Staff positions of key-signature accidentals (standard engraving).
const SIG_PITCHES = {
  treble: {sharp: ['F5', 'C5', 'G5', 'D5', 'A4', 'E5', 'B4'], flat: ['B4', 'E5', 'A4', 'D5', 'G4', 'C5', 'F4']},
  bass: {sharp: ['F3', 'C3', 'G3', 'D3', 'A2', 'E3', 'B2'], flat: ['B2', 'E3', 'A2', 'D3', 'G2', 'C3', 'F2']}
};

/** Spells a MIDI number; `fifths` > 0 prefers sharps, < 0 flats. */
export function spell(midi, fifths = 0) {
  const names = fifths < 0 ? FLAT_NAMES : SHARP_NAMES;
  const name = names[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return pitch(name + octave);
}

/** Letters altered by a key signature: {F: 1, C: 1} for D major, {B: -1} for F major. */
export function keyAlterations(fifths) {
  const out = {};
  if (fifths > 0) SHARP_ORDER.slice(0, fifths).forEach(l => { out[l] = 1; });
  if (fifths < 0) FLAT_ORDER.slice(0, -fifths).forEach(l => { out[l] = -1; });
  return out;
}

/**
 * How long an event really lasts on the beat grid. A tuplet note ({value: .5, tuplet: 3}: a triplet
 * eighth) is written with its plain value and lasts value × 2 / 3.
 */
const realLength = e => (e.tuplet ? (e.value ?? .5) * 2 / e.tuplet : e.value ?? noteLength(e.duration));

/** Splits a duration into engraveable values (no ties across beats are drawn here). */
export function noteValue(d) {
  const table = [[4, 'whole', 0], [3, 'half', 1], [2, 'half', 0], [1.5, 'quarter', 1], [1, 'quarter', 0],
    [.75, 'eighth', 1], [.5, 'eighth', 0], [.375, 'sixteenth', 1], [.25, 'sixteenth', 0]];
  const hit = table.find(([v]) => Math.abs(v - d) < .02);
  if (hit) return {kind: hit[1], dots: hit[2]};
  // Shortened articulations (e.g. .46 of a half beat) are written with the nearest value below.
  const lower = table.find(([v]) => v <= d + .02) || table.at(-1);
  return {kind: lower[1], dots: lower[2]};
}

/** Rest values that fill `length` quarters starting at `offset` inside a beat grid. */
function restValues(length, offset, beat, compound = false) {
  const out = [];
  let at = offset, left = length;
  // Simple meters avoid dotted rests (a half + a quarter rest, not a dotted half).
  const values = compound ? [4, 3, 2, 1.5, 1, .75, .5, .25] : [4, 2, 1, .5, .25];
  while (left > .01) {
    const room = beat - ((at % beat) + beat) % beat || beat;
    const v = values.find(x => x <= left + .001 && (x <= room + .001 || (at % beat < .001 && x <= left + .001 && x % beat < .001))) || .25;
    out.push({at, value: v});
    at += v;
    left -= v;
  }
  return out;
}

function restGlyph(st, cx, value, cls) {
  const s = st.space, k = s / 10;
  const dot = [3, 1.5, .75].includes(value) ? `<circle class="dot" cx="${cx + s * 1.1}" cy="${st.y + s * 2.5}" r="${s * .16}"/>` : '';
  const base = value >= 3.9 ? 'whole' : value >= 2 ? 'half' : value >= 1 ? 'quarter' : value >= .5 ? 'eighth' : 'sixteenth';
  let g = '';
  if (base === 'whole') g = `<rect x="${cx - s * .6}" y="${st.y + s}" width="${s * 1.2}" height="${s * .5}"/>`;
  else if (base === 'half') g = `<rect x="${cx - s * .6}" y="${st.y + s * 1.5}" width="${s * 1.2}" height="${s * .5}"/>`;
  else if (base === 'quarter') g = `<path transform="translate(${cx} ${st.y + s * .6}) scale(${k})" d="M-2 0 L4 7 C1 10 0 13 4 17 C0 15 -4 17 -1 23 C-6 19 -4 14 0 14 L-4 9 C-1 6 0 4 -2 0Z"/>`;
  else {
    // Eighth / sixteenth rest: flag-dots with hooks on a slanted stem, drawn in 10-unit space.
    const hooks = base === 'eighth' ? 1 : 2, top = st.y + s * (hooks === 1 ? 1.5 : 1.5);
    let d = `M5 0 L${hooks === 1 ? 0.5 : -1} ${hooks === 1 ? 17 : 26}`;
    let dots = '';
    for (let i = 0; i < hooks; i++) {
      const hx = -i * 1.6, hy = i * 9;
      dots += `<circle cx="${hx - 1.5}" cy="${hy + 1.2}" r="2.4"/>`;
      d += ` M${hx - 1.5} ${hy + 3} Q${hx + 2} ${hy + 4.2} ${hx + 5.2 - i * 1.6} ${hy}`;
    }
    g = `<g transform="translate(${cx - s * .2} ${top}) scale(${k})">${dots}<path class="hook" d="${d}" fill="none" stroke-width="1.7" stroke-linecap="round"/></g>`;
  }
  return `<g class="rest ${cls}">${g}${dot}</g>`;
}

/**
 * Engraves one staff.
 *
 * options:
 *  events: [{at, duration, notes:[midi], name?, names?}] in quarter notes from the start of the first bar
 *          (a pickup bar is expressed with `pickup` quarters before bar 1, i.e. events may start at 0 = pickup start)
 *  meter: [3, 8]; fifths: key; clef; x, y, width, space; pickup (quarters, default 0)
 *  bars: number of bars to show (default: enough for the events)
 *  cls(i): extra classes per event index; labels(i): text under a note
 *  showRests: fill silence with rests (default true); finalBar: true
 */
/** Minimal spacing of one onset, in staff spaces (head ≈ 1.32 spaces + air). */
export const MIN_STEP = 2.05;

/**
 * How much room an engraving needs, in staff spaces: the header plus every bar's onsets.
 * {bars: [spaces per bar], header, spaces: total}. Multiply by `space` for viewBox units.
 */
export function engravingNeeds({events, meter = [4, 4], fifths = 0, pickup = 0, bars: count = null, showMeter = true, spacingEvents = null}) {
  const barLength = meter[0] * 4 / meter[1];
  const all = spacingEvents || events;
  const end = Math.max(...all.map(e => e.at + e.duration), pickup, 0);
  const bars = count ?? Math.max(1, Math.ceil((end - pickup - .01) / barLength) + (pickup ? 1 : 0));
  const header = 3.4 + Math.abs(fifths) * .95 + (showMeter ? 2.4 : 0) + .8;
  const per = Array.from({length: bars}, (_, b) => {
    const start = pickup && b === 0 ? 0 : pickup + (b - (pickup ? 1 : 0)) * barLength;
    const length = pickup && b === 0 ? pickup : barLength;
    const inBar = all.filter(e => e.at >= start - 1e-6 && e.at < start + length - 1e-6);
    const onsets = new Set(inBar.map(e => Math.round(e.at * 96))).size;
    const chromatic = inBar.filter(e => e.notes?.some(m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12))).length;
    return 2.6 + Math.max(1, onsets) * MIN_STEP + Math.min(onsets, chromatic) * .5;
  });
  return {bars: per, header, spaces: header + per.reduce((a, n) => a + n, 0)};
}

export function engrave(options) {
  const {
    events, meter = [4, 4], fifths = 0, clef = 'treble', x, y, width,
    pickup = 0, cls = () => '', labels = () => '', showRests = true, finalBar = true,
    showMeter = true, stemDirection = 'auto', prefer = null, endAt = null, spacing = 'balanced', spacingEvents = null
  } = options;
  const barLength = meter[0] * 4 / meter[1];
  // Room check (FINAL V9): every onset needs at least MIN_STEP spaces, so heads, accidentals and
  // beamed sixteenths never stick together. When the caller's width is too small, the whole
  // engraving is drawn a little smaller (down to 62 %); callers with even less room ask
  // engravingNeeds() first and stack or scroll.
  const need = engravingNeeds({...options, meter, pickup});
  const space = Math.min(options.space ?? 14, Math.max((options.space ?? 14) * .62, width / need.spaces));
  const st = staff({x, y, width, space, clef});
  // Beam groups: compound meters beam by dotted quarter, x/8 simple by the whole bar, else by quarter.
  const beat = meter[1] === 8 ? (meter[0] % 3 === 0 && meter[0] > 3 ? 1.5 : barLength) : meter[1] === 4 ? 1 : 2;
  const end = Math.max(...events.map(e => e.at + e.duration), pickup);
  const bars = options.bars ?? Math.max(1, Math.ceil((end - pickup - .01) / barLength) + (pickup ? 1 : 0));
  const alter = keyAlterations(fifths);
  const sigKind = fifths > 0 ? 'sharp' : 'flat';
  const sigCount = Math.abs(fifths);

  // Header: clef, key signature, time signature.
  const clefW = space * 3.4, sigW = sigCount * space * .95, meterW = showMeter ? space * 2.4 : 0;
  const headerW = clefW + sigW + meterW + space * .8;
  const header = (clef === 'treble' ? trebleClef(st, x + space * .4) : bassClef(st, x + space * .5))
    + SIG_PITCHES[clef][sigKind].slice(0, sigCount).map((n, i) => accidental(fifths > 0 ? 1 : -1, x + clefW + i * space * .95, st.yOf(pitch(n)), space)).join('')
    + (showMeter ? `<g class="meter" font-size="${space * 2.1}">${[meter[0], meter[1]].map((n, i) => `<text x="${x + clefW + sigW + meterW / 2}" y="${st.y + space * (1.85 + i * 2)}" text-anchor="middle">${n}</text>`).join('')}</g>` : '');

  // Bar geometry: a pickup bar gets width proportional to its length.
  const bodyX = x + headerW, bodyW = width - headerW;
  // `barWeights` (optional) gives each bar its own share of the width, e.g. by how many notes it holds.
  // Without explicit weights a bar's share follows how many notes it holds: equal bars when there
  // is plenty of room, by need when the room is tight.
  const tight = Math.min(1, Math.max(0, (need.spaces * space / width - .55) / .45));
  const meanNeed = need.bars.reduce((a, n) => a + n, 0) / Math.max(1, need.bars.length);
  const weights = Array.from({length: bars}, (_, b) => options.barWeights?.[b]
    ?? ((pickup && b === 0 ? pickup / barLength + .25 : 1) * (1 - tight) + tight * (need.bars[b] ?? meanNeed) / meanNeed));
  const unitW = bodyW / weights.reduce((a, w) => a + w, 0);
  const barStarts = [];
  let cursor = bodyX;
  for (let b = 0; b < bars; b++) {
    const isPickup = pickup && b === 0;
    const w = unitW * weights[b];
    barStarts.push({x: cursor, w, start: isPickup ? 0 : pickup + (b - (pickup ? 1 : 0)) * barLength, length: isPickup ? pickup : barLength});
    cursor += w;
  }
  const barOf = at => barStarts.findIndex(b => at >= b.start - .001 && at < b.start + b.length - .001);
  // 'time': x proportional to time. 'balanced': engraving-style spacing inside each bar, where a
  // note's room grows with the square root of its duration, so short values never collide.
  // `spacingEvents` (all staves of a system) keeps simultaneous notes aligned across staves.
  const onsetMaps = new Map();
  const balancedFraction = (b, t) => {
    if (!onsetMaps.has(b)) {
      const onsets = [...new Set([0, ...(spacingEvents || events).map(e => e.at - b.start).filter(x => x > -1e-6 && x < b.length - 1e-6)])].sort((p, q) => p - q);
      const points = [...onsets, b.length], widths = points.slice(1).map((x, k) => .6 + Math.sqrt(x - points[k]));
      const total = widths.reduce((a, w) => a + w, 0);
      let acc = 0;
      onsetMaps.set(b, points.map((x, k) => { const f = {t: x, f: acc / total}; acc += widths[k] || 0; return f; }));
    }
    const map = onsetMaps.get(b);
    for (let k = 1; k < map.length; k++) if (t <= map[k].t + 1e-9) return map[k - 1].f + (t - map[k - 1].t) / (map[k].t - map[k - 1].t || 1) * (map[k].f - map[k - 1].f);
    return 1;
  };
  const xAt = at => {
    const i = Math.max(0, barOf(at));
    const b = barStarts[i] ?? barStarts.at(-1);
    const pad = space * 1.4;
    const fraction = spacing === 'balanced' ? balancedFraction(b, at - b.start) : (at - b.start) / b.length;
    return b.x + pad + fraction * (b.w - pad * 1.6);
  };

  // Spell every event and track accidentals per bar.
  const memory = new Map();
  const spelled = events.map((e, i) => {
    const names = e.names || (e.name ? [e.name] : null);
    const ps = e.notes.map((m, j) => names?.[j] ? pitch(names[j]) : spell(m, prefer === 'flat' ? -1 : prefer === 'sharp' ? 1 : fifths));
    const bar = barOf(e.at);
    const shown = ps.map(p => {
      const keyAcc = alter[p.letter] || 0, k = bar + ':' + p.letter + p.octave;
      const current = memory.has(k) ? memory.get(k) : keyAcc;
      memory.set(k, p.accidental);
      return current === p.accidental ? null : p.accidental;
    });
    return {e, i, ps, shown, value: noteValue(e.value ?? noteLength(e.duration))};
  });

  const middleStep = clef === 'treble' ? 34 : 22;
  const stemUp = item => stemDirection === 'up' ? true : stemDirection === 'down' ? false
    : item.ps.reduce((s, p) => s + p.step, 0) / item.ps.length < middleStep;

  // Beams: consecutive eighth/sixteenth notes inside the same beat group.
  const beamGroups = [];
  let group = [];
  spelled.forEach(item => {
    const beamable = ['eighth', 'sixteenth'].includes(item.value.kind);
    // Triplets beam in threes, one group for each quarter they fill.
    const groupBeat = item.e.tuplet ? realLength(item.e) * item.e.tuplet : beat;
    const g = Math.floor((item.e.at - (barStarts[Math.max(0, barOf(item.e.at))].start)) / groupBeat + 1e-6) + ':' + barOf(item.e.at) + (item.e.tuplet ? 't' : '');
    const prev = group.at(-1);
    const contiguous = prev && Math.abs(prev.e.at + realLength(prev.e) - item.e.at) < .05;
    if (beamable && prev && prev.g === g && contiguous) group.push({...item, g});
    else {
      if (group.length > 1) beamGroups.push(group);
      group = beamable ? [{...item, g}] : [];
    }
  });
  if (group.length > 1) beamGroups.push(group);
  const beamed = new Map();
  beamGroups.forEach(g => {
    const up = stemDirection === 'up' ? true : stemDirection === 'down' ? false : g.reduce((s, it) => s + it.ps[0].step, 0) / g.length < middleStep;
    g.forEach(it => beamed.set(it.i, {group: g, up}));
  });

  const rx = space * .66, ry = space * .47, stemLen = space * 3.4;
  const positions = [];
  const notesSvg = spelled.map(item => {
    const cx = xAt(item.e.at), {kind, dots} = item.value;
    const beam = beamed.get(item.i);
    const up = beam ? beam.up : stemUp(item);
    const ys = item.ps.map(p => st.yOf(p)), top = Math.min(...ys), bottom = Math.max(...ys);
    positions[item.i] = {x: cx, ys, top, bottom, up, pitches: item.ps};
    // A second inside a chord: the heads sit side by side (upper to the right of an up-stem,
    // lower to the left of a down-stem), as in engraved scores.
    const shift = item.ps.map(() => 0);
    const order = item.ps.map((p, j) => j).sort((a, b) => item.ps[a].step - item.ps[b].step);
    for (let k = 1; k < order.length; k++) {
      if (item.ps[order[k]].step - item.ps[order[k - 1]].step === 1 && !shift[order[k - 1]] && !shift[order[k]]) {
        if (up) shift[order[k]] = rx * 2 - 2; else shift[order[k - 1]] = -(rx * 2 - 2);
      }
    }
    const heads = item.ps.map((p, j) => {
      const hx = cx + shift[j];
      const acc = item.shown[j] === null ? '' : accidentalGlyph(item.shown[j], cx - space * 1.7 + Math.min(0, ...shift), ys[j], space);
      const onLine = ((p.step - (clef === 'treble' ? 30 : 18)) % 2 + 2) % 2 === 0;
      const dot = dots ? `<circle class="dot" cx="${cx + space * 1.15}" cy="${ys[j] - (onLine ? space * .5 : 0)}" r="${space * .17}"/>` : '';
      return `${st.ledgers(p, hx)}${acc}<ellipse class="head${['whole', 'half'].includes(kind) ? '' : ' filled'}" cx="${hx}" cy="${ys[j]}" rx="${rx}" ry="${ry}" transform="rotate(-18 ${hx} ${ys[j]})"/>${dot}`;
    }).join('');
    let stem = '', flag = '';
    if (kind !== 'whole') {
      const sx = up ? cx + rx - 1 : cx - rx + 1;
      const tipY = up ? top - stemLen : bottom + stemLen;
      positions[item.i].stem = {x: sx, from: up ? bottom : top, tip: tipY};
      if (!beam) {
        stem = `<line class="stem" x1="${sx}" x2="${sx}" y1="${up ? bottom : top}" y2="${tipY}"/>`;
        const hooks = kind === 'eighth' ? 1 : kind === 'sixteenth' ? 2 : 0;
        for (let h = 0; h < hooks; h++) {
          const fy = tipY + (up ? 1 : -1) * h * space * .8;
          flag += up
            ? `<path class="flag" d="M${sx} ${fy} C${sx + space * .2} ${fy + space * 1.2} ${sx + space * 1.3} ${fy + space * 1.3} ${sx + space * .9} ${fy + space * 2.6}" fill="none"/>`
            : `<path class="flag" d="M${sx} ${fy} C${sx + space * .2} ${fy - space * 1.2} ${sx + space * 1.3} ${fy - space * 1.3} ${sx + space * .9} ${fy - space * 2.6}" fill="none"/>`;
        }
      }
    }
    const label = labels(item.i);
    const text = label ? `<text class="note-label" x="${cx}" y="${st.bottomY + space * 3.2}" text-anchor="middle">${label}</text>` : '';
    return `<g class="note ${cls(item.i)}" data-event="${item.i}">${heads}${stem}${flag}${text}</g>`;
  }).join('');

  // Beams with stems ending on a straight line between the first and last stems.
  const beamsSvg = beamGroups.map(g => {
    const {up} = beamed.get(g[0].i);
    const first = positions[g[0].i], last = positions[g.at(-1).i];
    const extreme = up ? Math.min(...g.map(it => positions[it.i].top)) - stemLen : Math.max(...g.map(it => positions[it.i].bottom)) + stemLen;
    const slope = Math.max(-space, Math.min(space, ((up ? last.top : last.bottom) - (up ? first.top : first.bottom)) * .35));
    const yAt = sx => extreme + (slope * (sx - first.stem.x) / Math.max(1, last.stem.x - first.stem.x)) - (up ? Math.max(0, slope) : Math.min(0, slope));
    const thick = space * .45, dir = up ? 1 : -1;
    let out = g.map(it => {
      const p = positions[it.i], ty = yAt(p.stem.x);
      p.stem.tip = ty;
      return `<g class="note ${cls(it.i)}"><line class="stem" x1="${p.stem.x}" x2="${p.stem.x}" y1="${p.stem.from}" y2="${ty}"/></g>`;
    }).join('');
    out += `<path class="beam" d="M${first.stem.x} ${yAt(first.stem.x)} L${last.stem.x} ${yAt(last.stem.x)} l0 ${dir * thick} L${first.stem.x} ${yAt(first.stem.x) + dir * thick}Z"/>`;
    // A triplet group carries its «3» beyond the beam, in the middle.
    if (g.every(it => it.e.tuplet)) {
      const mx = (first.stem.x + last.stem.x) / 2;
      out += `<text class="tuplet" x="${mx}" y="${yAt(mx) - dir * space * .9 + (up ? 0 : space * .8)}" text-anchor="middle" font-size="${space * 1.25}" font-style="italic">${g[0].e.tuplet}</text>`;
    }
    // Secondary beams for runs of sixteenths.
    for (let k = 0; k < g.length; k++) {
      if (g[k].value.kind !== 'sixteenth') continue;
      let j = k;
      while (j + 1 < g.length && g[j + 1].value.kind === 'sixteenth') j++;
      const a = positions[g[k].i].stem.x, b = j > k ? positions[g[j].i].stem.x : a + (k > 0 ? -space * .9 : space * .9);
      const off = dir * space * .75;
      out += `<path class="beam" d="M${a} ${yAt(a) + off} L${b} ${yAt(b) + off} l0 ${dir * thick} L${a} ${yAt(a) + off + dir * thick}Z"/>`;
      k = j;
    }
    return out;
  }).join('');

  // Rests in every silent stretch of every bar.
  let restsSvg = '';
  if (showRests) {
    barStarts.forEach(b => {
      const inBar = events.filter(e => e.at >= b.start - .001 && e.at < b.start + b.length - .001).sort((p, q) => p.at - q.at);
      let t = b.start;
      const gaps = [];
      inBar.forEach(e => { if (e.at - t > .2) gaps.push([t, e.at]); t = Math.max(t, Math.min(b.start + b.length, e.at + realLength(e))); });
      if (b.start + b.length - t > .2) gaps.push([t, b.start + b.length]);
      gaps.forEach(([from, to]) => {
        if (endAt !== null && from >= endAt - .01) return;
        if (!inBar.length && Math.abs(to - from - b.length) < .01 && b.length === barLength) {
          restsSvg += restGlyph(st, b.x + b.w / 2, 4, '');
          return;
        }
        restValues(to - from, from - b.start, meter[1] === 8 ? .5 : beat, meter[1] === 8).forEach(r => {
          restsSvg += restGlyph(st, xAt(b.start + r.at) + space * .2, r.value, '');
        });
      });
    });
  }

  const bars_ = barStarts.slice(1).map(b => barline(st, b.x)).join('')
    + (endAt !== null ? '' : finalBar ? barline(st, x + width - 5, {double: true}) : barline(st, x + width));
  const svg = `<g class="ink engraved">${st.lines()}${header}${bars_}${restsSvg}${notesSvg}${beamsSvg}</g>`;
  return {svg, staff: st, positions, xAt, barStarts, headerWidth: headerW};
}

/** Written length of a performed duration (performance often shortens notes slightly). */
function noteLength(d) {
  const values = [4, 3, 2, 1.5, 1, .75, .5, .375, .25];
  return values.find(v => d >= v * .8) ?? d;
}

/** Sharp, flat or natural sign. */
export function accidentalGlyph(kind, x, y, space) {
  if (kind === 0) {
    const k = space / 10;
    return `<g class="accidental" transform="translate(${x} ${y}) scale(${k})"><path d="M-3 -13 V6 L4 3 M4 13 V-6 L-3 -3" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>`;
  }
  return accidental(kind, x, y, space);
}

/** Letters of the musical alphabet, exported for scenes that compute steps. */
export {LETTERS};

/**
 * A horizontal bracket over (or under) two engraved notes, for melodic intervals:
 * it names the distance between those two concrete notes without covering other notes.
 * `a` and `b` are entries of engrave(...).positions.
 */
export function noteSpan(st, a, b, label, {below = false, level = 0, cls = ''} = {}) {
  const s = st.space, x1 = a.x - s * .5, x2 = b.x + s * .5;
  const marks = [a, b].flatMap(p => [p.top, p.bottom, p.stem?.tip ?? p.top]);
  const y = below
    ? Math.max(st.bottomY + s * 1.6, ...marks) + s * .9 + level * s * 2.4
    : Math.min(st.y - s * 1.6, ...marks) - s * .9 - level * s * 2.4;
  const d = below ? -s * .6 : s * .6;
  return `<g class="interval-bracket span ${cls}"><path d="M${x1} ${y + d} V${y} H${x2} V${y + d}" fill="none"/>
    <text x="${(x1 + x2) / 2}" y="${below ? y + s * 1.6 : y - s * .5}" text-anchor="middle">${label}</text></g>`;
}
