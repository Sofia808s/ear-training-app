/**
 * Tempo and meter map of one V6 timeline (schema eartraining.music.timeline.v1).
 *
 * Units:
 *  - a "beat" is always a quarter note (the timeline's startBeat/durationBeat);
 *  - `bpm` counts quarter notes per minute;
 *  - "seconds" are score seconds at speed 1. Playback speed never changes this map:
 *    the transport divides real time by speed, so pitch and the map stay untouched.
 *
 * Several tempo entries on the same beat are allowed in the data (W11 has two at beat 0);
 * the last one wins, as in a MIDI file read in order.
 */

function cleanTempo(tempo) {
  const byBeat = new Map();
  for (const entry of tempo || []) {
    const beat = Number(entry?.beat);
    const bpm = Number(entry?.bpm);
    if (!Number.isFinite(beat) || beat < 0 || !Number.isFinite(bpm) || bpm <= 0) {
      throw Error('Некоректний темп у партитурі.');
    }
    byBeat.set(beat, bpm);
  }
  if (!byBeat.size) throw Error('У партитурі немає темпу.');
  const sorted = [...byBeat].sort((a, b) => a[0] - b[0]).map(([beat, bpm]) => ({beat, bpm}));
  // A first tempo after beat 0 also governs the opening.
  if (sorted[0].beat > 0) sorted.unshift({beat: 0, bpm: sorted[0].bpm});
  return sorted;
}

function cleanMeter(meter) {
  const list = (meter || [])
    .filter(m => Number.isFinite(m?.beat) && m.numerator > 0 && m.denominator > 0)
    .map(m => ({beat: m.beat, numerator: m.numerator, denominator: m.denominator}))
    .sort((a, b) => a.beat - b.beat);
  const byBeat = new Map(list.map(m => [m.beat, m]));
  return [...byBeat.values()];
}

/**
 * Sections are measures when they carry `writtenMeasure` or are labelled «Такт N».
 * Phrase sections («Такт фрагмента 1», «full-score») are not measures.
 */
function writtenMeasureOf(section) {
  if (Number.isInteger(section.writtenMeasure)) return section.writtenMeasure;
  const match = /^Такт (\d+)$/.exec(String(section.label || '').trim());
  return match ? Number(match[1]) : null;
}

/** Binary search: index of the last item whose `key` is <= value. */
function lastAtOrBefore(items, key, value) {
  let low = 0;
  let high = items.length - 1;
  let found = 0;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (items[middle][key] <= value) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return found;
}

export function createTempoMap({tempo, meter = [], sections = [], durationBeat = null}) {
  const segments = cleanTempo(tempo);
  let seconds = 0;
  for (let i = 0; i < segments.length; i++) {
    segments[i].seconds = seconds;
    const next = segments[i + 1];
    if (next) seconds += (next.beat - segments[i].beat) * 60 / segments[i].bpm;
  }
  const meters = cleanMeter(meter);
  const bars = (sections || [])
    .filter(s => Number.isFinite(s?.startBeat) && Number.isFinite(s?.endBeat) && s.endBeat > s.startBeat)
    .map(s => ({startBeat: s.startBeat, endBeat: s.endBeat, written: writtenMeasureOf(s), label: s.label}))
    .sort((a, b) => a.startBeat - b.startBeat);
  const barsAreMeasures = bars.length > 0 && bars.every(b => b.written !== null);

  function beatToSeconds(beat) {
    const b = Math.max(0, Number(beat) || 0);
    const segment = segments[lastAtOrBefore(segments, 'beat', b)];
    return segment.seconds + (b - segment.beat) * 60 / segment.bpm;
  }

  function secondsToBeat(time) {
    const s = Math.max(0, Number(time) || 0);
    const segment = segments[lastAtOrBefore(segments, 'seconds', s)];
    return segment.beat + (s - segment.seconds) * segment.bpm / 60;
  }

  function bpmAt(beat) {
    return segments[lastAtOrBefore(segments, 'beat', Math.max(0, beat))].bpm;
  }

  function meterAt(beat) {
    if (!meters.length) return null;
    return meters[lastAtOrBefore(meters, 'beat', Math.max(0, beat))];
  }

  /**
   * The measure a beat belongs to. Written-measure sections from the score win (they know
   * repeats and pickups); otherwise the meter map counts bars from beat 0. Null when the
   * timeline has neither (MIDI-only material without meter).
   */
  function measureAt(beat) {
    const b = Math.max(0, beat);
    if (barsAreMeasures) {
      const bar = bars[lastAtOrBefore(bars, 'startBeat', b)];
      return b < bar.endBeat || bar === bars.at(-1) ? bar.written : null;
    }
    if (!meters.length) return null;
    let measure = 1;
    for (let i = 0; i < meters.length; i++) {
      const m = meters[i];
      const length = m.numerator * 4 / m.denominator;
      const end = meters[i + 1]?.beat ?? Infinity;
      if (b < end) return measure + Math.floor((b - m.beat) / length);
      measure += Math.round((end - m.beat) / length);
    }
    return measure;
  }

  const totalBeats = Number.isFinite(durationBeat) ? durationBeat : null;
  return {
    segments: segments.map(s => ({...s})),
    meters,
    beatToSeconds,
    secondsToBeat,
    bpmAt,
    meterAt,
    measureAt,
    durationBeat: totalBeats,
    durationSeconds: totalBeats === null ? null : beatToSeconds(totalBeats)
  };
}
