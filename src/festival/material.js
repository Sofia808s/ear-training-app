// Music of the festival concerts and the daily box (V10).
//
// A «piece» is one arrangement the stage can play: voices of events in beats, the bar length,
// melody phrases and the harmony. Two kinds:
//  - fund carols (UA08 «Добрий вечір тобі», UA07 «Нова радість стала», UA01 «Щедрик», UA05
//    Баркарола Лисенка): every melody and choir note is taken from the V6 timeline of the build.
//    Where a score has no bass or bells (UA08), the app adds them (p.arranged; not shown to the reader);
//  - tunes written for the app (own: true): they play when the release gate keeps a fund work out
//    of this build, and they fill the daily box. The UI marks them as the app's own music.
//
// Events: {beat, dur, midi, vel, kind?}. Chords: [beat, dur, bassMidi, quality].
import {tx} from './lang.js';

export const ev = (beat, dur, midi, vel = 0.62, extra = {}) => ({beat, dur, midi, vel, ...extra});
const rows = (list, vel) => list.map(([b, d, m]) => ev(b, d, m, vel));

export const QUALITY = Object.freeze({M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6]});

// ───────── arrangement helpers ─────────

/** Bass line from chords: the root on the first beat of each chord, held. */
export function bassFrom(chords, {vel = 0.46, octave = 0} = {}) {
  return chords.map(([beat, dur, root]) => ev(beat, dur * 0.95, root + octave, vel));
}
/** Star bells from chords: two chord tones high above, on the beats of each chord. */
export function bellsFrom(chords, {vel = 0.3, step = 1} = {}) {
  const out = [];
  chords.forEach(([beat, dur, root, q]) => {
    const tones = QUALITY[q].map(i => ((root + i) % 12));
    const high = tones.map(pc => 72 + ((pc - 72 % 12 + 12) % 12)).map(m => (m < 77 ? m + 12 : m)).sort((a, b) => b - a);
    for (let t = 0, k = 0; t < dur - 1e-6; t += step, k++) out.push(ev(beat + t, Math.min(step * 1.6, dur - t + 0.6), high[k % high.length], vel * (t ? 0.8 : 1)));
  });
  return out;
}
/** Inner voice from chords: the third (or the seventh of a dominant) in the middle register. */
export function innerFrom(chords, {vel = 0.34} = {}) {
  return chords.map(([beat, dur, root, q]) => {
    const third = root + (q === 'M' || q === '7' ? 4 : 3);
    let m = third; while (m < 57) m += 12; while (m > 67) m -= 12;
    return ev(beat, dur * 0.95, m, vel);
  });
}
/** Festive drum: a low stroke on the first beat, jingles on the others. */
export function drumFor(bar, length, {vel = 0.55} = {}) {
  const out = [];
  for (let b = 0; b < length - 1e-6; b += bar) {
    out.push(ev(b, 0.3, 0, vel, {kind: 'drum'}));
    for (let k = 1; k < bar; k++) out.push(ev(b + k, 0.2, 0, vel * 0.6, {kind: 'jingle'}));
    if (bar === 2) out.push(ev(b + 1.5, 0.2, 0, vel * 0.42, {kind: 'jingle'}));
  }
  return out;
}

// ───────── tunes written for the app ─────────

const OWN = {
  // «Колядковий наспів» (D minor, 2/4): the tune week 1 used before V10.
  'own-carol': {
    title: {uk: 'Колядковий наспів', en: 'Carol tune'},
    bpm: 96, bar: 2, tonic: 62, mode: 'minor',
    melody: [[0, .5, 69], [.5, .5, 69], [1, 1, 74], [2, .5, 72], [2.5, .5, 70], [3, .5, 69], [3.5, .5, 67], [4, .5, 65], [4.5, .5, 67], [5, 1, 69], [6, 2, 62],
      [8, .5, 65], [8.5, .5, 67], [9, .5, 69], [9.5, .5, 70], [10, 1, 72], [11, 1, 69], [12, .5, 67], [12.5, .5, 65], [13, .5, 64], [13.5, .5, 67], [14, 2, 62]],
    second: [[0, 2, 65], [2, 1, 64], [3, 1, 61], [4, 1, 62], [5, 1, 65], [6, 2, 57], [8, 2, 62], [10, 2, 65], [12, 1, 58], [13, 1, 61], [14, 2, 50]],
    chords: [[0, 2, 50, 'm'], [2, 1, 48, 'M'], [3, 1, 45, '7'], [4, 2, 50, 'm'], [6, 2, 50, 'm'], [8, 1, 46, 'M'], [9, 1, 50, 'm'], [10, 2, 41, 'M'], [12, 2, 45, '7'], [14, 2, 38, 'm']],
    phrases: [[0, 4], [4, 8], [8, 12], [12, 16]]
  },
  // «Вертепна хода» (A minor, 3/4): a stately tune in three.
  'own-procession': {
    title: {uk: 'Вертепна хода', en: 'Nativity procession'},
    bpm: 72, bar: 3, tonic: 69, mode: 'minor',
    melody: [[0, 2, 69], [2, 1, 72], [3, 1, 71], [4, 1, 69], [5, 1, 68], [6, 2, 69], [8, 1, 64], [9, 3, 69],
      [12, 2, 72], [14, 1, 74], [15, 1, 76], [16, 1, 74], [17, 1, 72], [18, 1, 71], [19, 1, 72], [20, 1, 68], [21, 3, 69]],
    chords: [[0, 3, 45, 'm'], [3, 3, 40, 'M'], [6, 3, 45, 'm'], [9, 3, 45, 'm'], [12, 3, 50, 'm7'], [15, 3, 48, 'M'], [18, 3, 40, 'M'], [21, 3, 45, 'm']],
    phrases: [[0, 6], [6, 12], [12, 18], [18, 24]]
  },
  // «Чотири голоси» (G minor, 3/4): an ostinato that the choir voices join one by one.
  'own-ostinato': {
    title: {uk: 'Хорове остинато', en: 'Choir ostinato'},
    bpm: 104, bar: 3, tonic: 67, mode: 'minor',
    melody: [0, 6, 12, 18].flatMap(b => [[b, 1, 74], [b + 1, 1, 72], [b + 2, 1, 70], [b + 3, 2, 69], [b + 5, 1, 66]]),
    voices: {
      alto: [[6, 3, 67], [9, 3, 66], [12, 3, 67], [15, 3, 66], [18, 3, 67], [21, 3, 66]],
      tenor: [[12, 3, 62], [15, 3, 62], [18, 3, 62], [21, 3, 57]],
      bass: [[18, 3, 43], [21, 3, 50]]
    },
    chords: [[0, 3, 43, 'm'], [3, 3, 50, 'M'], [6, 3, 43, 'm'], [9, 3, 50, 'M'], [12, 3, 43, 'm'], [15, 3, 50, 'M'], [18, 3, 43, 'm'], [21, 3, 50, 'M']],
    phrases: [[0, 6], [6, 12], [12, 18], [18, 24]]
  },
  // «Вальс у вітальні» (C, 3/4): the salon waltz that avoids the third, so major and minor both fit.
  'own-salon': {
    title: {uk: 'Вальс у вітальні', en: 'Drawing-room waltz'},
    bpm: 92, bar: 3, tonic: 60, mode: 'minor',
    melody: [[0, 2, 67], [2, 1, 72], [3, 1.5, 75], [4.5, .5, 74], [5, 1, 72], [6, 2, 80], [8, .5, 79], [8.5, .5, 77], [9, 1, 74], [10, 1, 71], [11, 1, 67],
      [12, 2, 75], [14, 1, 72], [15, 1.5, 72], [16.5, .5, 75], [17, 1, 80], [18, 1, 79], [19, 1, 74], [20, 1, 71], [21, 3, 72]],
    chords: [[0, 3, 48, 'm'], [3, 3, 48, 'm'], [6, 3, 41, 'm'], [9, 3, 43, '7'], [12, 3, 48, 'm'], [15, 3, 44, 'M'], [18, 3, 43, '7'], [21, 3, 48, 'm']],
    phrases: [[0, 6], [6, 12], [12, 18], [18, 24]]
  },
  // «Санний передзвін» (G major, 2/4).
  'own-sleigh': {
    title: {uk: 'Санний передзвін', en: 'Sleigh bells'},
    bpm: 104, bar: 2, tonic: 67, mode: 'major',
    melody: [[0, .5, 67], [.5, .5, 71], [1, .5, 74], [1.5, .5, 71], [2, 1, 72], [3, 1, 69], [4, .5, 71], [4.5, .5, 74], [5, .5, 79], [5.5, .5, 74], [6, 2, 74],
      [8, .5, 76], [8.5, .5, 74], [9, .5, 72], [9.5, .5, 71], [10, 1, 69], [11, 1, 72], [12, .5, 71], [12.5, .5, 69], [13, .5, 67], [13.5, .5, 66], [14, 2, 67]],
    chords: [[0, 2, 43, 'M'], [2, 2, 45, 'm'], [4, 2, 43, 'M'], [6, 2, 50, 'M'], [8, 2, 48, 'M'], [10, 2, 50, '7'], [12, 2, 43, 'M'], [14, 2, 43, 'M']],
    phrases: [[0, 4], [4, 8], [8, 12], [12, 16]]
  },
  // «Зимова колискова» (A minor, 3/4).
  'own-lullaby': {
    title: {uk: 'Зимова колискова', en: 'Winter lullaby'},
    bpm: 76, bar: 3, tonic: 69, mode: 'minor',
    melody: [[0, 2, 76], [2, 1, 72], [3, 1, 74], [4, 1, 72], [5, 1, 71], [6, 2, 72], [8, 1, 69], [9, 3, 71],
      [12, 1, 72], [13, 1, 74], [14, 1, 76], [15, 2, 77], [17, 1, 74], [18, 1, 72], [19, 1, 71], [20, 1, 68], [21, 3, 69]],
    chords: [[0, 3, 45, 'm'], [3, 3, 43, 'M'], [6, 3, 45, 'm'], [9, 3, 40, 'M'], [12, 3, 45, 'm'], [15, 3, 50, 'm'], [18, 3, 40, 'M'], [21, 3, 45, 'm']],
    phrases: [[0, 6], [6, 12], [12, 18], [18, 24]]
  },
  // «Тихий сніг» (F major, 4/4).
  'own-snowfall': {
    title: {uk: 'Тихий сніг', en: 'Quiet snow'},
    bpm: 84, bar: 4, tonic: 65, mode: 'major',
    melody: [[0, 1, 69], [1, 1, 72], [2, 1, 77], [3, 1, 76], [4, 2, 74], [6, 2, 72], [8, 1, 70], [9, 1, 69], [10, 1, 67], [11, 1, 72], [12, 4, 65],
      [16, 1, 69], [17, 1, 72], [18, 1, 77], [19, 1, 79], [20, 2, 81], [22, 2, 79], [24, 1, 77], [25, 1, 74], [26, 1, 72], [27, 1, 76], [28, 4, 77]],
    chords: [[0, 4, 41, 'M'], [4, 2, 46, 'M'], [6, 2, 41, 'M'], [8, 2, 43, 'm'], [10, 2, 48, '7'], [12, 4, 41, 'M'],
      [16, 4, 41, 'M'], [20, 2, 41, 'M'], [22, 2, 48, 'M'], [24, 2, 46, 'M'], [26, 2, 48, '7'], [28, 4, 41, 'M']],
    phrases: [[0, 8], [8, 16], [16, 24], [24, 32]]
  }
};

function ownPiece(id) {
  const o = OWN[id];
  const length = Math.max(...o.melody.map(([b, d]) => b + d));
  const voices = [{id: 'melody', role: 'melody', events: rows(o.melody, 0.66)}];
  if (o.second) voices.push({id: 'second', role: 'second', events: rows(o.second, 0.48)});
  if (o.voices) Object.entries(o.voices).forEach(([v, list]) => voices.push({id: v, role: v, events: rows(list, v === 'bass' ? 0.48 : 0.44)}));
  if (!o.voices?.bass) voices.push({id: 'bass', role: 'bass', events: bassFrom(o.chords)});
  if (!o.second && !o.voices) voices.push({id: 'inner', role: 'inner', events: innerFrom(o.chords)});
  voices.push({id: 'bells', role: 'bells', events: bellsFrom(o.chords, {step: o.bar === 2 ? 1 : o.bar === 4 ? 2 : 1.5})});
  return finish({id, own: true, title: o.title, bpm: o.bpm, bar: o.bar, tonic: o.tonic, mode: o.mode, length, voices, chords: o.chords, phrases: o.phrases});
}

// ───────── fund carols ─────────

/** Events of one timeline layer, shifted and (optionally) aligned to a 1/8 grid, inside [from, to). */
function layerEvents(timeline, layer, {from = 0, to = Infinity, shift = 0, grid = 0, vel = null} = {}) {
  const q = b => (grid ? Math.round(b / grid) * grid : b);
  return timeline.events
    .filter(e => String(e.layer) === String(layer) && e.startBeat >= from - 1e-6 && e.startBeat < to - 1e-6)
    .map(e => ev(q(e.startBeat - shift) , Math.max(0.12, q(e.endBeat - shift) - q(e.startBeat - shift)), e.midi, vel ?? Math.min(0.8, e.velocity)));
}

// «Добрий вечір тобі» has two voices in the score; the harmony below is the app's arrangement.
const UA08_CHORDS = [[0, 1, 50, 'm'], [1, 1, 48, 'M'], [2, 1, 41, 'M'], [3, 1, 48, 'M'], [4, 2, 48, '7'], [6, 1.5, 50, 'm'], [7.5, 0.5, 45, '7'], [8, 1, 50, 'm'], [9, 1, 48, 'M'], [10, 2, 41, 'M'],
  [12, 2, 48, '7'], [14, 1.5, 50, 'm'], [15.5, 0.5, 45, '7'], [16, 1, 50, 'm'], [17, 1, 48, 'M'], [18, 2, 41, 'M'], [20, 2, 45, '7'], [22, 2, 38, 'm']];

const FUND = {
  UA08: tl => ({
    title: {uk: '«Добрий вечір тобі»', en: '“Good evening to you”'},
    bpm: 96, bar: 2, tonic: 62, mode: 'minor', length: 24, arranged: true,
    voices: [
      {id: 'melody', role: 'melody', events: layerEvents(tl, '1')},
      {id: 'second', role: 'second', events: layerEvents(tl, '2', {vel: 0.5})},
      {id: 'bass', role: 'bass', events: bassFrom(UA08_CHORDS)},
      {id: 'bells', role: 'bells', events: bellsFrom(UA08_CHORDS, {step: 1})}
    ],
    chords: UA08_CHORDS,
    phrases: [[0, 4], [4, 8], [8, 12], [12, 16], [16, 20], [20, 24]]
  }),
  UA07: tl => {
    // The MIDI source starts 1/8 of a beat late and drifts by a sixteenth: aligned to a 1/4-beat grid.
    const first = Math.min(...tl.events.filter(e => String(e.layer) === '1').map(e => e.startBeat));
    const opts = {shift: first, grid: 0.25, to: first + 36};
    return {
      title: {uk: '«Нова радість стала»', en: '“A new joy has come”'},
      bpm: 65, bar: 3, tonic: 66, mode: 'minor', length: 36,
      voices: [
        {id: 'melody', role: 'melody', events: layerEvents(tl, '1', opts)},
        {id: 'inner', role: 'inner', events: layerEvents(tl, '2', {...opts, vel: 0.42})},
        {id: 'bass', role: 'bass', events: layerEvents(tl, '4', {...opts, vel: 0.5})}
      ],
      chords: null,
      phrases: [[0, 6], [6, 12], [12, 18], [18, 24], [24, 30], [30, 36]]
    };
  },
  UA01: tl => ({
    title: {uk: '«Щедрик» Миколи Леонтовича', en: '“Shchedryk” by Mykola Leontovych'},
    bpm: 108, bar: 3, tonic: 67, mode: 'minor', length: 48,
    voices: [
      {id: 'soprano', role: 'melody', events: layerEvents(tl, '1', {to: 48})},
      {id: 'alto', role: 'alto', events: layerEvents(tl, '2', {to: 48, vel: 0.5})},
      {id: 'tenor', role: 'tenor', events: layerEvents(tl, '3', {to: 48, vel: 0.5})},
      {id: 'bass', role: 'bass', events: layerEvents(tl, '4', {to: 48, vel: 0.52})}
    ],
    chords: null,
    phrases: [[0, 3], [0, 6], [6, 12], [36, 42], [42, 48]]
  }),
  UA05: tl => ({
    title: {uk: 'Баркарола Миколи Лисенка', en: 'Barcarolle by Mykola Lysenko'},
    bpm: 72, bar: 3, tonic: 64, mode: 'minor', length: 48, compound: true,
    voices: [
      {id: 'melody', role: 'melody', events: layerEvents(tl, '1', {to: 48}).filter(e => e.dur >= 0.2)},
      {id: 'inner', role: 'inner', events: layerEvents(tl, '4', {to: 48, vel: 0.4})},
      {id: 'motion', role: 'motion', events: layerEvents(tl, '2', {to: 48, vel: 0.4})},
      {id: 'bass', role: 'bass', events: layerEvents(tl, '3', {to: 48, vel: 0.5})}
    ],
    chords: null,
    phrases: [[15, 18], [21, 24], [24, 27], [27, 30], [33, 36]]
  })
};

/** Which fallback tune plays a fund carol's part when the carol is not in this build. */
export const FALLBACK = Object.freeze({UA08: 'own-carol', UA07: 'own-procession', UA01: 'own-ostinato', UA05: 'own-salon'});

function finish(p) {
  const melody = p.voices.find(v => v.role === 'melody').events;
  const pitches = [...new Set(melody.map(e => e.midi))].sort((a, b) => a - b);
  return {...p, melody, range: [pitches[0], pitches.at(-1)], pitches};
}

/** A playable piece by id: a fund carol when its timeline is loaded, otherwise its fallback tune. */
export function piece(id, timelines = {}) {
  if (OWN[id]) return ownPiece(id);
  const tl = timelines[id];
  if (tl && FUND[id]) {
    try { return finish({id, own: false, ...FUND[id](tl)}); } catch { /* broken data: use the fallback */ }
  }
  return ownPiece(FALLBACK[id] ?? 'own-carol');
}
export const OWN_IDS = Object.freeze(Object.keys(OWN));

// ───────── views of a piece ─────────

export const voice = (p, id) => p.voices.find(v => v.id === id || v.role === id);
/** Melody notes of a phrase, re-based to beat 0. */
export function phraseNotes(p, [from, to]) {
  return p.melody.filter(e => e.beat >= from - 1e-6 && e.beat < to - 1e-6).map(e => ({...e, beat: e.beat - from}));
}
/** All voices of a window, re-based to beat 0 (for the choir that sings a phrase). */
export function windowEvents(p, [from, to], ids = null) {
  return p.voices.filter(v => !ids || ids.includes(v.id) || ids.includes(v.role))
    .flatMap(v => v.events.filter(e => e.beat >= from - 1e-6 && e.beat < to - 1e-6).map(e => ({...e, beat: e.beat - from})));
}
/** Tracks of the whole piece, looped, ready for the stage. */
export function tracksOf(p, {ids = null, gains = {}, loop = p.length, from = 0} = {}) {
  return p.voices.filter(v => !ids || ids.includes(v.id)).map(v => ({id: v.id, events: v.events, loop, from, gain: gains[v.id] ?? 1}));
}

/**
 * A two-bar close for any loop of the piece: the dominant seventh (harmonic in minor), then the
 * tonic chord held with the tonic on top, a soft drum on the last downbeat. Beats from 0.
 */
export function tonicEnding(p, {drum = true} = {}) {
  const bar = p.bar, t = p.tonic;
  const low = t - 24 >= 36 ? t - 24 : t - 12;
  const dom = low + 7;
  const tonicChord = (p.mode === 'major' ? QUALITY.M : QUALITY.m).map(x => low + 12 + x);
  const domChord = [dom + 12, dom + 16, dom + 19, dom + 22].map(m => (m > t + 4 ? m - 12 : m));
  const out = [ev(0, bar * 0.95, dom, 0.5), ...domChord.map(m => ev(0, bar * 0.9, m, 0.34)), ev(bar * 0.5, bar * 0.45, t + 2, 0.4)];
  out.push(ev(bar, bar * 2, low, 0.56), ...tonicChord.map(m => ev(bar, bar * 2, m, 0.38)), ev(bar, bar * 2, t, 0.52));
  if (drum) out.push(ev(bar, 0.4, 0, 0.4, {kind: 'drum'}));
  return {events: out, length: bar * 3};
}

/** Answer keys around the melody: the notes of the piece's scale from its lowest to highest note. */
export function keysFor(p, {extra = 0} = {}) {
  const pcs = new Set(p.melody.map(e => e.midi % 12));
  const lo = p.range[0] - extra, hi = p.range[1] + extra;
  const keys = [];
  for (let m = lo; m <= hi; m++) if (pcs.has(m % 12)) keys.push(m);
  return keys;
}

// ───────── mode ─────────

/** Parallel major of a minor piece: the third, sixth and seventh degrees are raised. */
export function toMajor(midi, tonic) {
  const d = ((midi - tonic) % 12 + 12) % 12;
  return [3, 8, 10].includes(d) ? midi + 1 : midi;
}
export const isColour = (midi, tonic) => [3, 8, 10].includes(((midi - tonic) % 12 + 12) % 12);
/** The whole arrangement in the parallel major (every voice through toMajor). */
export function majorVersion(p) {
  return {...p, mode: 'major', voices: p.voices.map(v => ({...v, events: v.events.map(e => (e.kind ? e : {...e, midi: toMajor(e.midi, p.tonic)}))})),
    melody: p.melody.map(e => ({...e, midi: toMajor(e.midi, p.tonic)}))};
}

// ───────── titles ─────────

export const pieceTitle = p => tx(p.title);
export const VOICE_NAMES = Object.freeze({
  melody: {uk: 'Головна мелодія', en: 'Main melody'},
  second: {uk: 'Другий голос', en: 'Second voice'},
  inner: {uk: 'Середній голос', en: 'Inner voice'},
  motion: {uk: 'Рух супроводу', en: 'Moving accompaniment'},
  bass: {uk: 'Басова опора', en: 'Bass support'},
  bells: {uk: 'Передзвін дзвіночків', en: 'Chiming bells'},
  drum: {uk: 'Бубон', en: 'Frame drum'},
  soprano: {uk: 'Сопрано', en: 'Sopranos'},
  alto: {uk: 'Альти', en: 'Altos'},
  tenor: {uk: 'Тенори', en: 'Tenors'}
});
export const voiceName = id => tx(VOICE_NAMES[id] ?? {uk: id, en: id});
