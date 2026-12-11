// Week 1 of «Різдвяна мандрівка Україною» (FINAL V9): «Колядницька площа під зорями».
// Eight concert numbers of 3–4 minutes, each with its own staging and musical mechanic, and the
// «Святкова скринька дня» with quick daily mini-challenges.
//
// Music: «Добрий вечір тобі» (UA08) and «Нова радість стала» (UA07) come from the V6 fund
// timelines, «Щедрик» (UA01) appears in the daily box; every note of a carol is cut from its
// timeline. Intervals, bell chimes and bell motifs are short phrases written for the app.
// Events are in beats: {beat, dur, midi, vel}.
import {rng} from './acts-music.js';

const note = (beat, dur, midi, vel = 0.6) => ({beat, dur, midi, vel});

// ───────── Number 1 · «Перша зірка над містом»: the star follows the pitch ─────────

/** Width of a melodic step in the stories of the carols: narrow = seconds and thirds, wide = fourth to octave. */
export const NARROW = Object.freeze([1, 2, 3, 4]);
export const WIDE = Object.freeze([5, 7, 9, 12]);
const STAR_LOW = 60, STAR_HIGH = 81;

function pair(r, semitones, direction) {
  const span = Math.abs(semitones);
  const low = STAR_LOW + Math.floor(r.next() * (STAR_HIGH - STAR_LOW - span));
  return direction > 0 ? [low, low + span] : [low + span, low];
}

/**
 * Five stages, three questions each, growing in difficulty:
 * 1 up or down (wide leaps), 2 narrow or wide (clear contrast), 3 narrow or wide (third against fourth/fifth),
 * 4 direction and width together, 5 the star's path over three notes.
 */
export function starStages(seed = 1, {questions = 3} = {}) {
  const r = rng(seed);
  const dir = () => (r.next() < 0.5 ? 1 : -1);
  // Both answers appear in every width stage, in a fresh order.
  const balanced = () => r.shuffle(['wide', 'narrow', r.pick(['wide', 'narrow'])]);
  const clear = balanced(), close = balanced();
  const stage = (kind, make) => ({kind, items: Array.from({length: questions}, (_, i) => make(i))});
  return [
    stage('direction', () => {
      const d = dir(), notes = pair(r, r.pick(WIDE), d);
      return {notes, options: [{id: 'up', label: 'Зірка злетіла вгору'}, {id: 'down', label: 'Зірка опустилася'}], answer: d > 0 ? 'up' : 'down'};
    }),
    stage('width', i => {
      const wide = clear[i % clear.length] === 'wide';
      const notes = pair(r, wide ? r.pick([7, 9, 12]) : r.pick([1, 2]), dir());
      return {notes, options: [{id: 'narrow', label: 'Вузький крок'}, {id: 'wide', label: 'Широкий стрибок'}], answer: wide ? 'wide' : 'narrow'};
    }),
    stage('width', i => {
      const wide = close[i % close.length] === 'wide';
      const notes = pair(r, wide ? r.pick([5, 7]) : r.pick([3, 4]), dir());
      return {notes, options: [{id: 'narrow', label: 'Вузький крок'}, {id: 'wide', label: 'Широкий стрибок'}], answer: wide ? 'wide' : 'narrow'};
    }),
    stage('both', () => {
      const d = dir(), wide = r.next() < 0.5;
      const notes = pair(r, wide ? r.pick(WIDE) : r.pick(NARROW), d);
      return {notes, answer: `${d > 0 ? 'up' : 'down'}-${wide ? 'wide' : 'narrow'}`,
        options: [{id: 'up-narrow', label: 'Угору, вузько'}, {id: 'up-wide', label: 'Угору, широко'}, {id: 'down-narrow', label: 'Униз, вузько'}, {id: 'down-wide', label: 'Униз, широко'}]};
    }),
    stage('path', () => {
      // Three notes: the star makes two moves. Three drawn paths, one of them is heard.
      const moves = [[dir(), r.next() < 0.5], [dir(), r.next() < 0.5]];
      const start = 67;
      const notes = [start];
      moves.forEach(([d, wide]) => notes.push(notes.at(-1) + d * (wide ? r.pick([7, 9]) : r.pick([2, 3]))));
      const key = moves.map(([d, wide]) => `${d > 0 ? 'u' : 'd'}${wide ? 'W' : 'n'}`).join('');
      const all = ['unuW', 'uWdn', 'dnuW', 'dWun', 'unun', 'dndn', 'uWuW', 'dWdW', 'undW', 'dWdn', 'uWun', 'dnun'];
      const options = r.shuffle([key, ...r.shuffle(all.filter(k => k !== key)).slice(0, 2)]).map(id => ({id, path: id.match(/[ud][nW]/g)}));
      return {notes, options, answer: key};
    })
  ];
}
/** Vertical position (0 = bottom, 1 = top) of a pitch in the night sky of number 1. */
export const skyHeight = midi => Math.max(0, Math.min(1, (midi - 55) / 34));

// ───────── Number 2 · «Колядники під вікном»: call and response, longer phrases ─────────

export const ECHO_LENGTHS = Object.freeze({guest: [2, 3, 3, 4, 4], soloist: [3, 4, 5, 5, 6]});

// ───────── Number 3 · «Хода з вертепом»: the conductor's entry and the pulse without a metronome ─────────

export const PROCESSION_BPM = 65;
/** The carol aligned to its first note (the MIDI source starts 1/8 of a beat late), all four layers. */
export function processionMix(timeline, {beats = 16} = {}) {
  const first = Math.min(...timeline.events.filter(e => e.layer === '1').map(e => e.startBeat));
  return timeline.events
    .filter(e => e.startBeat - first >= -1e-6 && e.startBeat - first < beats - 1e-6)
    .map(e => note(Math.round((e.startBeat - first) * 8) / 8, Math.max(0.12, e.endBeat - e.startBeat), e.midi, Math.min(0.75, e.velocity * (e.layer === '1' ? 1 : 0.7))));
}
/** Beats the visitor should tap: every beat from `from` for `count` beats. */
export const pulseTargets = (from, count) => Array.from({length: count}, (_, i) => from + i);

// ───────── Number 4 · «Передзвін трьох дзвонів»: major or minor, then build the triad ─────────

export function bellRiddles(seed = 1, count = 4) {
  const r = rng(seed);
  const roots = [62, 65, 67, 60];
  const modes = r.shuffle(['major', 'minor', 'major', 'minor', r.pick(['major', 'minor'])]).slice(0, count);
  return modes.map((mode, i) => {
    const root = roots[i % roots.length];
    const triad = [root, root + (mode === 'major' ? 4 : 3), root + 7];
    return {mode, triad, events: chime(triad)};
  });
}
/** Three bells: one after another, then together, then the top bell answers. */
export function chime(triad) {
  const [a, b, c] = triad;
  return [note(0, 1.6, a + 12, 0.5), note(0.75, 1.6, b + 12, 0.48), note(1.5, 1.8, c + 12, 0.5),
    note(2.5, 2.4, a, 0.42), note(2.5, 2.4, b, 0.4), note(2.5, 2.4, c, 0.4), note(2.5, 2.4, a - 12, 0.35)];
}
/** Build rounds: the low bell is given; pick the middle bell, then the top one. */
export function bellBuilds(seed = 1) {
  const r = rng(seed + 3);
  return r.shuffle([{root: 62, mode: 'minor'}, {root: 65, mode: 'major'}]).map(({root, mode}) => ({
    root, mode,
    middle: {answer: root + (mode === 'major' ? 4 : 3), options: r.shuffle([root + 3, root + 4, root + 5])},
    top: {answer: root + 7, options: r.shuffle([root + 6, root + 7, root + 8])}
  }));
}

// ───────── Number 5 · «Луна в зимовому лісі»: bell motifs from memory ─────────

/** Bell motifs written for the app on the notes of D minor (keys Ре4–Ре5). */
export const FOREST_KEYS = Object.freeze([62, 64, 65, 67, 69, 70, 72, 74]);
const FOREST_MOTIFS = Object.freeze({
  4: [[69, 74, 72, 69], [62, 65, 69, 74], [74, 72, 70, 69], [65, 67, 69, 62]],
  5: [[69, 70, 72, 74, 69], [62, 64, 65, 69, 62], [74, 69, 70, 67, 69], [65, 69, 72, 70, 69]],
  6: [[62, 65, 69, 72, 70, 69], [74, 72, 70, 69, 67, 65], [69, 74, 69, 70, 67, 69], [62, 69, 65, 72, 69, 74]]
});
export const FOREST_LENGTHS = Object.freeze({guest: [4, 4, 5, 5, 6], soloist: [4, 5, 5, 6, 6]});
export function forestMotifs(seed = 1, lengths = FOREST_LENGTHS.soloist) {
  const r = rng(seed);
  const used = new Set();
  return lengths.map(n => {
    const pool = FOREST_MOTIFS[n].filter(m => !used.has(m.join(',')));
    const motif = r.pick(pool.length ? pool : FOREST_MOTIFS[n]);
    used.add(motif.join(','));
    return {midis: motif, events: motif.map((m, i) => note(i * 0.75, 0.7, m + 12, 0.5)).concat(motif.map((m, i) => note(i * 0.75, 0.7, m, 0.3)))};
  });
}

// ───────── Number 6 · «Двоголосий спів громади»: which voice entered or fell silent ─────────

/** The two voices of «Добрий вечір тобі» (layer 1: the melody above, layer 2: the support below). */
export function twoVoices(timeline) {
  const voice = layer => timeline.events.filter(e => e.layer === layer).map(e => note(e.startBeat, Math.max(0.12, e.endBeat - e.startBeat), e.midi, Math.min(0.78, e.velocity)));
  const length = Math.ceil(Math.max(...timeline.events.map(e => e.endBeat)) / 2) * 2;
  return {upper: voice('1'), lower: voice('2'), length};
}
/**
 * Changes on bar lines: a voice falls silent or comes back. The first change waits two bars; then
 * one change every two bars, never both voices silent. Returns [{beat, voice, on}].
 */
export function choirChanges(seed = 1, {count = 6, bar = 2, start = 4, every = 4} = {}) {
  const r = rng(seed);
  const state = {upper: true, lower: true};
  const out = [];
  for (let i = 0; i < count; i++) {
    const silent = Object.keys(state).find(v => !state[v]);
    // A silent voice comes back; while both sing, either may fall silent (never the same one three times running).
    const last2 = out.slice(-4).filter(c => !c.on).map(c => c.voice);
    const pool = last2.length === 2 && last2[0] === last2[1] ? ['upper', 'lower'].filter(v => v !== last2[0]) : ['upper', 'lower'];
    const voice = silent ?? r.pick(pool);
    state[voice] = !state[voice];
    out.push({beat: start + i * every, voice, on: state[voice]});
  }
  return out.map(c => ({...c, beat: Math.round(c.beat / bar) * bar}));
}

// ───────── Number 8 · «Великий вечірній БІС площі!» ─────────

/** Keys of the encore: the minor pentatonic of D, inside the mode of the carol, so nothing clashes. */
export const SQUARE_ENCORE_KEYS = Object.freeze([62, 65, 67, 69, 72, 74, 77, 79]);
export function squareEncoreLoop(timeline) {
  const v = twoVoices(timeline);
  return {length: v.length, events: [...v.upper.map(e => ({...e, vel: e.vel * 0.55})), ...v.lower.map(e => ({...e, vel: e.vel * 0.5})),
    ...Array.from({length: v.length / 2}, (_, b) => [note(b * 2, 1.9, 50, 0.32), note(b * 2, 1.9, 57, 0.26)]).flat()]};
}

// ───────── «Святкова скринька дня» ─────────

export const CAROLS = Object.freeze([
  {id: 'UA01', title: '«Щедрик»'}, {id: 'UA07', title: '«Нова радість стала»'}, {id: 'UA08', title: '«Добрий вечір тобі»'}
]);
/** The first notes of a carol's melody, aligned to its first note. */
export function carolOpening(timeline, count = 6) {
  const melody = timeline.events.filter(e => e.layer === '1').sort((a, b) => a.startBeat - b.startBeat).slice(0, count);
  const first = melody[0]?.startBeat ?? 0;
  return melody.map(e => note(Math.round((e.startBeat - first) * 8) / 8, Math.max(0.15, e.endBeat - e.startBeat), e.midi, 0.62));
}
export const BOX_KINDS = Object.freeze(['guess', 'tempo', 'fix']);
/**
 * One quick mini-challenge. `day` is the festival day index, `n` the challenge number of that day:
 * each visit and each «Ще один виклик» gives a fresh one, never the same kind twice in a row.
 */
export function boxChallenge(day, n, available = CAROLS.map(c => c.id)) {
  const r = rng(1000 + day * 97 + n * 13);
  const kind = BOX_KINDS[(day + n) % BOX_KINDS.length];
  const carols = CAROLS.filter(c => available.includes(c.id));
  if (kind === 'tempo' || carols.length < 2) {
    const bpm = r.pick([72, 84, 96, 108]);
    return {kind: 'tempo', bpm, title: 'Злови темп дзвіночків', text: `Дзвіночки дзвонять 4 рази й замовкають. Продовж їхній крок: 6 дотиків у тому самому темпі.`};
  }
  if (kind === 'guess') {
    const target = r.pick(carols);
    return {kind: 'guess', carol: target.id, notes: r.pick([4, 5, 6]), options: r.shuffle(carols).map(c => ({id: c.id, label: c.title})),
      title: 'Вгадай колядку за першими нотами', text: 'Звучать лише перші ноти мелодії. Яка це колядка?'};
  }
  return {kind: 'fix', carol: r.pick(carols.filter(c => c.id !== 'UA01').length ? carols.filter(c => c.id !== 'UA01') : carols).id, seed: day * 31 + n,
    title: 'Виправ ноту', text: 'У мелодії одна нота сфальшивила. Знайди її на стрічці й постав правильну.'};
}

// ───────── A carol tune written for the app (used only when a fund carol is not in this build) ─────────

/**
 * The public build keeps works with unaccepted notation out (release gate). Then the numbers of
 * week 1 play this short two-voice tune in D minor, 2/4, written for the app and marked so in the UI.
 * Upper voice: the melody; lower voice: the support.
 */
const UPPER = [[0, .5, 69], [.5, .5, 69], [1, 1, 74], [2, .5, 72], [2.5, .5, 70], [3, .5, 69], [3.5, .5, 67], [4, .5, 65], [4.5, .5, 67], [5, 1, 69], [6, 2, 62],
  [8, .5, 65], [8.5, .5, 67], [9, .5, 69], [9.5, .5, 70], [10, 1, 72], [11, 1, 69], [12, .5, 67], [12.5, .5, 65], [13, .5, 64], [13.5, .5, 67], [14, 2, 62]];
const LOWER = [[0, 2, 65], [2, 1, 64], [3, 1, 61], [4, 1, 62], [5, 1, 65], [6, 2, 57], [8, 2, 62], [10, 2, 65], [12, 1, 58], [13, 1, 61], [14, 2, 50]];
const asTimeline = (rows, layer, velocity) => rows.map(([startBeat, dur, midi]) => ({layer, startBeat, endBeat: startBeat + dur, midi, velocity}));
export const APP_CAROL = Object.freeze({id: 'app-carol', bar: 2, events: [...asTimeline(UPPER, '1', 0.66), ...asTimeline(LOWER, '2', 0.5)]});

/** Bar length (beats) of the carols of week 1: «Добрий вечір тобі» 2/4; «Нова радість стала» in three (from the rhythm of its phrases). */
export const CAROL_BAR = Object.freeze({UA08: 2, UA07: 3, 'app-carol': 2});
/** The carol a number plays: the fund timeline when it is in the build, otherwise the app tune. */
export function carolFor(timelines, id) {
  const tl = timelines?.[id];
  return tl ? {id, timeline: tl, bar: CAROL_BAR[id] ?? 2, own: false} : {id: 'app-carol', timeline: APP_CAROL, bar: 2, own: true};
}
/** Keys for answering: every pitch of the melody, low to high. */
export const melodyKeys = timeline => [...new Set(timeline.events.filter(e => e.layer === '1').map(e => e.midi))].sort((a, b) => a - b);
