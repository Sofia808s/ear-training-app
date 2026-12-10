/**
 * Template C — pulse and rhythm (W08 pilot, then UA05, UA09, W07).
 *
 * The specification gives `rhythm`: {pulseBeat, barBeat, subdivisionBeat, originBeat, grouping,
 * countInPulses, pulsePositionsByWindow}. Everything is in quarter beats of the full timeline;
 * seconds always come from the tempo map. This module checks that grid against the score and
 * draws what the learner sees: real attacks per voice, the even pulse as a separate row, and
 * the learner's own taps. The pulse is never derived from the notes and never replaces them.
 *
 *  - Pulse positions must be one pulse apart, in phase with originBeat, and cover the window.
 *  - barBeat = pulseBeat × grouping; the count-in is one bar (countInPulses = grouping).
 *  - When the score has a meter, its bar must equal barBeat and its measures must begin on the
 *    strong pulses: then the strong beats are the score's own. A score without a meter gets an
 *    explicitly labelled study grid (meterSource "study-grid"); nothing is invented as notation.
 *  - 6/8 (UA05): two dotted-quarter pulses per bar (1.5 + 1.5), not six beats.
 */
const EPSILON = 1e-6;
const near = (a, b) => Math.abs(a - b) < 1e-6;
const isWhole = value => Math.abs(value - Math.round(value)) < 1e-6;

/** Unique attack beats of one layer starting in [startBeat, endBeat): one marker per chord. */
export function attackBeats(timeline, layerId, startBeat, endBeat) {
  const beats = timeline.events
    .filter(e => e.layer === layerId && e.startBeat >= startBeat - EPSILON && e.startBeat < endBeat - EPSILON)
    .map(e => Math.round(e.startBeat * 1e6) / 1e6);
  return [...new Set(beats)].sort((a, b) => a - b);
}

/** Validates config.rhythm against the timeline; returns the resolved grid or null. */
export function resolveRhythm(config, timeline, windows, fail) {
  const rhythm = config.rhythm;
  if (!rhythm) return null;
  const {pulseBeat, barBeat, subdivisionBeat, originBeat = 0, grouping, countInPulses} = rhythm;
  if (!(pulseBeat > 0) || !Number.isInteger(grouping) || grouping < 2) { fail('rhythm: pulseBeat / grouping'); return null; }
  if (!near(barBeat, pulseBeat * grouping)) fail(`rhythm: такт ${barBeat} ≠ ${grouping} × ${pulseBeat}`);
  if (!(subdivisionBeat > 0) || !isWhole(pulseBeat / subdivisionBeat)) fail('rhythm: subdivisionBeat не ділить долю');
  if (countInPulses !== grouping) fail(`rhythm: відлік ${countInPulses}, а в такті ${grouping} долі`);

  const byWindow = {};
  for (const [id, positions] of Object.entries(rhythm.pulsePositionsByWindow || {})) {
    const range = windows[id];
    if (!range) { fail(`rhythm: вікна ${id} немає`); continue; }
    const beats = [...positions];
    const even = beats.every((b, i) => i === 0 || near(b - beats[i - 1], pulseBeat));
    const inPhase = beats.every(b => isWhole((b - originBeat) / pulseBeat));
    const covers = beats.length > 0
      && beats[0] >= range.startBeat - EPSILON && beats[0] < range.startBeat + pulseBeat - EPSILON
      && beats.at(-1) < range.endBeat - EPSILON && beats.at(-1) + pulseBeat >= range.endBeat - EPSILON;
    if (!even || !inPhase || !covers) fail(`rhythm: пульс у вікні ${id} нерівний, не у фазі або не покриває вікно`);
    const accents = beats.filter(b => isWhole((b - originBeat) / barBeat));
    byWindow[id] = {beats, accents};
  }

  // Strong pulses against the score's own measures, when the score has a meter.
  let meterSource = 'study-grid';
  if (timeline.map.meters?.length) {
    for (const [id, grid] of Object.entries(byWindow)) {
      const range = windows[id];
      const meter = timeline.map.meterAt(range.startBeat);
      const bar = meter.numerator * 4 / meter.denominator;
      if (!near(bar, barBeat)) fail(`rhythm: у партитурі ${meter.numerator}/${meter.denominator}, а сітка має такт ${barBeat}`);
      for (const beat of grid.accents) {
        if (beat <= EPSILON) continue;
        if (timeline.map.measureAt(beat - 0.01) === timeline.map.measureAt(beat)) fail(`rhythm: сильна доля ${beat} не на початку такту`);
      }
    }
    meterSource = 'score';
  }

  return {pulseBeat, barBeat, subdivisionBeat, originBeat, grouping, countInPulses, byWindow, meterSource};
}

/** Pulse number inside its bar, 1…grouping. */
export function pulseNumber(rhythm, beat) {
  const index = Math.round((beat - rhythm.originBeat) / rhythm.pulseBeat);
  return ((index % rhythm.grouping) + rhythm.grouping) % rhythm.grouping + 1;
}

const round = value => Math.round(value * 10) / 10;
const escape = text => String(text).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[ch]);

/**
 * The template C picture, in real pixels. Rows top to bottom: one attack row per voice (thin
 * duration bars and one mark per attack), the pulse row (strong pulses larger and numbered),
 * the learner's taps. The pulse row is left out when `showPulse` is false (independent step
 * before listening). Returns {svg, xOf, height, rows}.
 */
export function rhythmPicture(timeline, {startBeat, endBeat, voices, width, rhythm, pulse, taps = [], showPulse = true,
  focusIds = [], showMeasures = true, labels = {}}) {
  const span = endBeat - startBeat;
  const innerWidth = Math.max(160, width);
  const PAD = 14;
  const xOf = beat => round(((beat - startBeat) / span) * (innerWidth - 2 * PAD) + PAD);
  // Every row has its own name strip on top, so a name never covers an attack or a pulse.
  const AXIS = 16;
  const LABEL = 16;
  const VOICE = LABEL + 26;
  const PULSE = LABEL + 36;
  const TAPS = LABEL + 22;
  const focus = new Set(focusIds);
  const rows = [];
  let y = AXIS;

  const voiceRows = voices.map(voice => {
    const top = y;
    y += VOICE;
    rows.push({kind: 'voice', key: voice.key, top, height: VOICE});
    const notes = timeline.events.filter(e => e.layer === voice.layerId && e.startBeat < endBeat - EPSILON && e.endBeat > startBeat + EPSILON);
    const bars = notes.map(e => {
      const x1 = xOf(Math.max(e.startBeat, startBeat));
      const x2 = xOf(Math.min(e.endBeat, endBeat));
      return `<rect class="rb${focus.has(e.id) ? ' is-focus' : ''}" data-id="${escape(e.id)}" x="${x1}" y="${top + LABEL + 18}" width="${Math.max(3, round(x2 - x1 - 1))}" height="4" rx="2" fill="${voice.color}"/>`;
    }).join('');
    const marks = attackBeats(timeline, voice.layerId, startBeat, endBeat).map(beat => {
      const ids = notes.filter(e => near(e.startBeat, beat)).map(e => e.id);
      const offbeat = ids.some(id => focus.has(id));
      return `<g class="ra${offbeat ? ' is-focus' : ''}" data-beat="${beat}" data-ids="${escape(ids.join(' '))}">`
        + `<rect x="${round(xOf(beat) - 2)}" y="${top + LABEL + 2}" width="4" height="14" rx="2" fill="${voice.color}"/></g>`;
    }).join('');
    return `<g class="r-voice" data-layer="${escape(voice.layerId)}"><rect class="r-band" x="0" y="${top}" width="${innerWidth}" height="${VOICE}"/>${bars}${marks}</g>`;
  }).join('');

  const pulseTop = y;
  let pulseRow = '';
  if (showPulse && pulse) {
    y += PULSE;
    rows.push({kind: 'pulse', top: pulseTop, height: PULSE});
    const subdivisions = [];
    for (let b = pulse.beats[0]; b < endBeat - EPSILON; b += rhythm.subdivisionBeat) {
      if (b >= startBeat - EPSILON && !pulse.beats.some(p => near(p, b))) subdivisions.push(b);
    }
    const ticks = subdivisions.map(b => `<line class="r-sub" x1="${xOf(b)}" x2="${xOf(b)}" y1="${pulseTop + LABEL + 9}" y2="${pulseTop + LABEL + 17}"/>`).join('');
    const dots = pulse.beats.map(beat => {
      const strong = pulse.accents.some(a => near(a, beat));
      const n = pulseNumber(rhythm, beat);
      return `<g class="rp${strong ? ' is-strong' : ''}" data-beat="${beat}">`
        + `<circle cx="${xOf(beat)}" cy="${pulseTop + LABEL + 13}" r="${strong ? 9 : 6}"/>`
        + `<text x="${xOf(beat)}" y="${pulseTop + LABEL + 33}" text-anchor="middle">${n}</text></g>`;
    }).join('');
    pulseRow = `<g class="r-pulse"><rect class="r-band is-pulse" x="0" y="${pulseTop}" width="${innerWidth}" height="${PULSE}"/>${ticks}${dots}</g>`;
  }

  const tapTop = y;
  y += TAPS;
  rows.push({kind: 'taps', top: tapTop, height: TAPS});
  const tapMarks = taps.filter(b => b >= startBeat - EPSILON && b < endBeat + EPSILON)
    .map(b => `<line class="r-tap" x1="${xOf(b)}" x2="${xOf(b)}" y1="${tapTop + LABEL + 2}" y2="${tapTop + TAPS - 4}"/>`).join('');
  const tapRow = `<g class="r-taps"><rect class="r-band is-taps" x="0" y="${tapTop}" width="${innerWidth}" height="${TAPS}"/>${tapMarks}</g>`;

  // Measure lines and numbers only from the score's own meter.
  let measures = '';
  if (showMeasures) {
    const items = [];
    let previous = timeline.map.measureAt(startBeat);
    items.push({beat: startBeat, measure: previous});
    for (let b = startBeat + rhythm.subdivisionBeat; b < endBeat - EPSILON; b += rhythm.subdivisionBeat) {
      const m = timeline.map.measureAt(b);
      if (m !== previous) items.push({beat: b, measure: m, line: true});
      previous = m;
    }
    measures = items.map(m => (m.line ? `<line class="r-bar" x1="${xOf(m.beat)}" x2="${xOf(m.beat)}" y1="${AXIS - 2}" y2="${y}"/>` : '')
      + (m.measure !== null ? `<text class="r-measure" x="${xOf(m.beat) + 3}" y="11">${m.measure}</text>` : '')).join('');
  }

  const title = escape(labels.title || '');
  const svg = `<svg class="rhythm-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${innerWidth} ${y}" width="${innerWidth}" height="${y}" role="img" aria-label="${title}">`
    + `${voiceRows}${pulseRow}${tapRow}<g class="r-grid">${measures}</g></svg>`;
  return {svg, xOf, height: y, width: innerWidth, rows, pulseTop, tapTop};
}
