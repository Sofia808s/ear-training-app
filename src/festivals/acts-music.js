// Musical material of the nine festival acts. Real pieces come from the V6 fund timelines
// (UA08, UA07, UA05, UA01); every note is taken from the timeline, every answer is computed from
// the notes. Two acts of the salon use short phrases written for the app (marked as such in the UI):
// a tune that avoids the third so that both major and minor accompaniments fit it, and a piano
// question with three possible closings.
//
// Events are in beats: {beat, dur, midi, vel}.

const note = (beat, dur, midi, vel = 0.6) => ({beat, dur, midi, vel});
const fromTimeline = (timeline, {layers = null, from = 0, to = Infinity, shift = 0, vel = null} = {}) =>
  timeline.events
    .filter(e => e.startBeat >= from - 1e-6 && e.startBeat < to - 1e-6 && (!layers || layers.includes(e.layer)))
    .map(e => note(e.startBeat - from + shift, Math.max(0.12, e.endBeat - e.startBeat), e.midi, vel ?? Math.min(0.8, e.velocity)));

/** Small deterministic generator for the order of rounds and options. */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return {next, pick: list => list[Math.floor(next() * list.length)], shuffle: list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }};
}

export const NOTE_NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Сі♭', 'Сі'];
export const noteName = midi => NOTE_NAMES[midi % 12];

// ───────── Scene 1 · «Добрий вечір тобі» (UA08, 2/4, D minor) ─────────

export const ENTER = {bpm: 96, bar: 2, keys: [60, 62, 64, 65, 67, 69, 70]};

/** Bells and a drone on D–A: the ensemble that is already playing when the act begins. */
export function bells(bar = 2, {soft = false} = {}) {
  const v = soft ? 0.35 : 0.55;
  return [note(0, 1.6, 74, v), note(1, 0.8, 69, v * 0.6)].concat(bar > 2 ? [] : []);
}
export const drone = () => [note(0, 1.9, 50, 0.38), note(0, 1.9, 57, 0.3)];

/** The carol itself (melody and the second voice), one strophe. */
export function carolStrophe(timeline) {
  const events = fromTimeline(timeline, {layers: ['1', '2']});
  const length = Math.ceil(Math.max(...timeline.events.map(e => e.endBeat)) / 2) * 2;
  return {events, length};
}

/** A tap on beat `b` (beats from the start): is it on a strong beat? ±0.20 of a beat, as in the lessons. */
export function strongBeatTap(b, bar = 2, tolerance = 0.2) {
  const nearest = Math.round(b / bar) * bar;
  const error = b - nearest;
  return {good: Math.abs(error) <= tolerance + 1e-9, nearest, error, early: error < 0};
}

/** Call-and-response phrases: N consecutive melody notes that start on a beat and hold at least two pitches. */
export function echoPhrases(timeline, size, seed = 1, rounds = 3) {
  const melody = timeline.events.filter(e => e.layer === '1');
  const found = [];
  for (let i = 0; i + size <= melody.length; i++) {
    const slice = melody.slice(i, i + size);
    if (Math.abs(slice[0].startBeat - Math.round(slice[0].startBeat)) > 1e-6) continue;
    if (new Set(slice.map(e => e.midi)).size < 2) continue;
    if (slice.at(-1).endBeat - slice[0].startBeat > 4.01) continue;
    found.push(slice);
  }
  const unique = [...new Map(found.map(s => [s.map(e => e.midi).join(','), s])).values()];
  return rng(seed).shuffle(unique).slice(0, rounds).map(slice => {
    const from = slice[0].startBeat, to = Math.ceil(slice.at(-1).endBeat);
    return {
      midis: slice.map(e => e.midi),
      from,
      length: Math.max(2, Math.ceil((to - from) / 2) * 2),
      events: fromTimeline(timeline, {layers: ['1', '2'], from, to: slice.at(-1).startBeat + 1e-3})
    };
  });
}
/** Checks the visitor's answer note by note: 'continue' | 'wrong' | 'done'. */
export function echoCheck(played, target) {
  for (let i = 0; i < played.length; i++) if (played[i] !== target[i]) return 'wrong';
  return played.length >= target.length ? 'done' : 'continue';
}

// ───────── Scene 1 · «Нова радість стала» (UA07): the rhythm of the procession ─────────

export const PROCESSION = {bpm: 65};
/** Onsets of the melody, cleaned from the performance offset of the MIDI source (1/16 grid). */
export function processionRhythm(timeline, phrases = 1) {
  const melody = timeline.events.filter(e => e.layer === '1');
  const first = melody[0]?.startBeat ?? 0;
  const q = b => Math.round((b - first) * 4) / 4;
  const limit = phrases === 1 ? 6 : 12;
  const notes = melody.map(e => ({beat: q(e.startBeat), dur: Math.max(0.25, Math.round((e.endBeat - e.startBeat) * 4) / 4), midi: e.midi})).filter(e => e.beat < limit - 1e-6);
  return {onsets: notes.map(e => e.beat), notes, length: limit};
}

// ───────── Scene 2 · the salon (app phrases and UA05) ─────────

export const SALON = {bpm: 92, bar: 3};
/** A waltz tune on C that avoids the third: both accompaniments fit it. */
export const SALON_TUNE = Object.freeze([note(0, 2, 67), note(2, 1, 72), note(3, 1.5, 74), note(4.5, 0.5, 72), note(5, 1, 74), note(6, 2, 77), note(8, 1, 74), note(9, 3, 72)]);
/** Waltz accompaniment, bass on 1 and the chord on 2 and 3: I – V7 – IV – I. Major or minor (the third and sixth change). */
export function salonAccompaniment(mode) {
  const third = mode === 'major' ? 64 : 63, sixth = mode === 'major' ? 57 : 56;
  const bars = [[48, [55, third, 60]], [43, [53, 59, 62]], [41, [53, sixth, 60]], [48, [55, third, 60]]];
  return bars.flatMap(([bass, chord], i) => [note(i * 3, 2.8, bass, 0.42), ...[1, 2].flatMap(b => chord.map(m => note(i * 3 + b, 0.8, m, 0.3)))]);
}

/** A lyrical question (ends on the dominant) and three closings: home, unfinished, leading tone. */
export function dialogueRound(key = 0) {
  const t = m => m + key;
  const chord = (beat, notes, len = 2.8) => notes.map(m => note(beat, len, t(m), 0.28));
  const question = [note(0, 1, t(67)), note(1, 1, t(72)), note(2, 1, t(76)), note(3, 2, t(74)), note(5, 1, t(71)),
    ...chord(0, [48, 55, 64]), ...chord(3, [43, 55, 62])];
  const answer = (last, lastChord) => [note(0, 1, t(72)), note(1, 1, t(74)), note(2, 1, t(71)), note(3, 3, t(last), 0.66),
    ...chord(0, [45, 57, 64]), ...chord(3, lastChord, 3)];
  return {
    question: {events: question, length: 6},
    options: [
      {id: 'home', good: true, events: answer(72, [48, 55, 64]), why: 'Мелодія повернулася на опору, до тоніки: розмова завершена.'},
      {id: 'open', good: false, events: answer(74, [43, 55, 59]), why: 'Цей мотив зупиняється на другому ступені: звучить, ніби розмова ще триває.'},
      {id: 'lead', good: false, events: answer(71, [43, 50, 62]), why: 'Останній звук — вступний тон, він тягнеться вгору й не дає відчуття завершення.'}
    ].map(o => ({...o, length: 6}))
  };
}

/** Voices of the Barcarolle in a window where all of them sound. */
export function candleVoices(timeline) {
  const bar = 3, total = Math.max(...timeline.events.map(e => e.endBeat));
  const has = (layers, from, to) => timeline.events.some(e => layers.includes(e.layer) && e.startBeat >= from && e.startBeat < to);
  const melodyStart = Math.min(...timeline.events.filter(e => e.layer === '1').map(e => e.startBeat));
  let from = Math.floor(melodyStart / bar) * bar;
  if (from + 4 * bar > total) from = Math.max(0, Math.floor((total - 4 * bar) / bar) * bar);
  const to = from + 4 * bar;
  const voices = [
    {id: 'melody', title: 'Мелодія', events: fromTimeline(timeline, {layers: ['1'], from, to})},
    {id: 'middle', title: 'Супровід', events: fromTimeline(timeline, {layers: ['2', '4'], from, to})},
    {id: 'bass', title: 'Бас', events: fromTimeline(timeline, {layers: ['3'], from, to})}
  ].filter(v => v.events.length);
  return {from, length: to - from, voices};
}

// ───────── Scene 3 · «Щедрик» (UA01, 3/4) ─────────

export const SHCHEDRYK = {bpm: 108, bar: 3};
/** Beats where each choir voice enters, from the timeline itself. */
export function voiceEntries(timeline) {
  const first = new Map();
  for (const e of timeline.events) if (!first.has(e.layer) || e.startBeat < first.get(e.layer)) first.set(e.layer, e.startBeat);
  return [...first.entries()].map(([layer, beat]) => ({layer, beat})).sort((a, b) => a.beat - b.beat);
}
export function voicesExcerpt(timeline) {
  const entries = voiceEntries(timeline);
  const to = Math.min(entries.at(-1).beat + 12, Math.max(...timeline.events.map(e => e.endBeat)));
  return {entries, length: to, events: fromTimeline(timeline, {to})};
}
/** A tap at beat b catches the first not yet caught entry if it comes from just before it up to 3 beats after. */
export function catchEntry(b, entries, caught) {
  return entries.findIndex((e, i) => i > 0 && !caught.includes(i) && b >= e.beat - 0.3 && b <= e.beat + 3);
}

/** The rehearsal: the opening motif of the sopranos with one wrong note. */
export function rehearsalRound(timeline, {notes = 8, seed = 1, options = 3} = {}) {
  const r = rng(seed);
  const melody = timeline.events.filter(e => e.layer === '1').slice(0, notes);
  const index = 1 + Math.floor(r.next() * (melody.length - 1));
  const right = melody[index].midi;
  const shifts = r.shuffle([-2, -1, 1, 2]).filter(s => right + s !== melody[index - 1]?.midi && right + s !== melody[index + 1]?.midi);
  const wrong = right + shifts[0];
  const phrase = melody.map(e => note(e.startBeat, e.endBeat - e.startBeat, e.midi, 0.66));
  const withWrong = phrase.map((e, i) => i === index ? {...e, midi: wrong} : e);
  const candidates = r.shuffle([right, wrong, right + (shifts[1] ?? -shifts[0])].slice(0, options));
  return {index, right, wrong, phrase, withWrong, candidates, length: Math.ceil(melody.at(-1).endBeat)};
}

/** The encore: four voices of «Щедрик» under the improvisation; keys on G minor pentatonic notes. */
export const ENCORE_KEYS = Object.freeze([67, 70, 72, 74, 77, 79, 82, 84]);
export function encoreLoop(timeline) {
  const entries = voiceEntries(timeline);
  const from = entries.at(-1).beat, to = from + 12;
  return {from, length: 12, events: fromTimeline(timeline, {from, to}).map(e => ({...e, vel: e.vel * 0.7}))};
}
/** Score of a saved solo (seconds), for the profile: accompaniment loop plus the visitor's notes. */
export function soloScore(solo) {
  const spb = 60 / solo.bpm, cycles = Math.max(1, Math.ceil(Math.max(0, ...solo.notes.map(n => n.beat)) / solo.loop.length) + (solo.notes.length ? 0 : 1));
  const accompaniment = Array.from({length: cycles}, (_, c) => solo.loop.events.map(e => ({at: (c * solo.loop.length + e.beat) * spb, duration: e.dur * spb, notes: [e.midi], velocity: e.vel})));
  const mine = solo.notes.map(n => ({at: n.beat * spb, duration: 0.8 * spb, notes: [n.midi], velocity: 0.7}));
  const events = [...accompaniment.flat(), ...mine].sort((a, b) => a.at - b.at);
  return {duration: cycles * solo.loop.length * spb + 0.6, events};
}
