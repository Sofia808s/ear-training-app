// Real carols for the festival evenings, taken from the V6 music fund (the same prepared
// timelines the Explore section plays): «Щедрик» UA01, «Нова радість стала» UA07,
// «Добрий вечір тобі» UA08. Nothing here invents notes: fragments are cut from the timelines
// and every answer is computed from the notes themselves.
//
// Carols load once (preloadCarols). A carol that is not available in this build channel, or
// fails to load, is simply absent and the evening keeps its own safe tasks (activities.js).
import {musicRegistry} from '../music/registry.js';

export const CAROL_IDS = Object.freeze(['UA01', 'UA07', 'UA08', 'UA05']);
const cache = new Map();
let loading = null;

export function preloadCarols(registry = musicRegistry()) {
  loading ??= Promise.all(CAROL_IDS.map(async id => {
    try { cache.set(id, await registry.timeline(id, 'excerpt')); } catch { /* the carol is not in this build: fallback tasks */ }
  })).then(() => true);
  return loading;
}
export const carol = id => cache.get(id) ?? null;
/** Test hook: inject a prepared timeline. */
export function setCarolForTest(id, timeline) { if (timeline) cache.set(id, timeline); else cache.delete(id); }

/** Score events (seconds from the fragment start) of notes starting inside [fromSec, toSec). */
export function clip(timeline, {from = 0, to = Infinity, layers = null, velocity = null} = {}) {
  const picked = timeline.events.filter(e => e.start >= from - 1e-6 && e.start < to - 1e-6 && (!layers || layers.includes(e.layer)));
  const events = picked.slice(0, 250).map(e => ({at: e.start - from, duration: Math.max(.08, e.end - e.start), notes: [e.midi], velocity: velocity ?? Math.min(.8, e.velocity)}));
  const last = events.reduce((m, e) => Math.max(m, e.at + e.duration), 0);
  return {events, duration: last + .4};
}

/** Distinct voices that begin a note inside a window. */
export const voicesIn = (timeline, from, to) => new Set(timeline.events.filter(e => e.start >= from - 1e-6 && e.start < to - 1e-6).map(e => e.layer)).size;

// ───────── Evening 5 «Щедрий вечір» (UA01): how many voices sing now ─────────
const VOICE_WORDS = {1: 'Один голос', 2: 'Два голоси', 3: 'Три голоси', 4: 'Чотири голоси'};
export function voiceTasks(timeline, r) {
  const length = 4, byCount = new Map();
  const total = timeline.events.at(-1)?.end ?? 0;
  for (let t = 0; t + length <= total; t += 2) {
    const n = voicesIn(timeline, t, t + length);
    if (!byCount.has(n)) byCount.set(n, []);
    byCount.get(n).push(t);
  }
  const counts = [...byCount.keys()].sort((a, b) => a - b);
  if (counts.length < 3) return null;
  // Use the quietest, a middle and the fullest texture the fragment really has.
  const chosen = [counts[0], counts[Math.floor(counts.length / 2)], counts.at(-1)];
  return r.shuffle(chosen).map(n => {
    const from = r.pick(byCount.get(n));
    return {
      prompt: 'Хор співає «Щедрик». Скільки голосів звучить зараз?',
      examples: [{id: 'task', label: 'Послухати хор', score: clip(timeline, {from, to: from + length})}],
      options: counts.map(c => ({id: String(c), label: VOICE_WORDS[c] ?? `${c} голоси`})),
      answer: String(n), voices: n,
      why: n === 1 ? 'Співає один голос: так мотив і починається.' : `Одночасно вступили ${n} голоси: мелодія стає багатоголосою.`
    };
  });
}
export function voiceDemo(timeline) {
  const solo = clip(timeline, {from: 0, to: 4}), full = timeline.events.at(-1) ? null : null;
  const total = timeline.events.at(-1)?.end ?? 0;
  let richest = {n: 0, t: 0};
  for (let t = 0; t + 4 <= total; t += 2) { const n = voicesIn(timeline, t, t + 4); if (n > richest.n) richest = {n, t}; }
  return {
    text: 'Спершу мотив «Щедрика» співає один голос. Потім до нього долучаються інші.',
    examples: [{id: 'solo', label: `Початок: ${voicesIn(timeline, 0, 4)} голос`, score: solo}, {id: 'full', label: `Згодом: ${richest.n} голоси`, score: clip(timeline, {from: richest.t, to: richest.t + 4})}]
  };
}

// ───────── Evening 2 «Колядники під вікном» (UA08): the same phrase again? ─────────
const BAR = 4; // four beats = two bars of 2/4
export function phraseWindows(timeline) {
  const melody = timeline.events.filter(e => e.layer === '1');
  const wins = [];
  for (let b = 0; b + BAR <= timeline.events.at(-1).endBeat + 1e-6; b += BAR) {
    const notes = melody.filter(e => e.startBeat >= b - 1e-6 && e.startBeat < b + BAR - 1e-6);
    if (notes.length < 3) continue;
    wins.push({b, signature: notes.map(e => `${(e.startBeat - b).toFixed(3)}:${(e.endBeat - e.startBeat).toFixed(3)}:${e.midi}`).join('|')});
  }
  return wins;
}
export function phraseTasks(timeline, r) {
  const wins = phraseWindows(timeline);
  const same = [], diff = [];
  for (let i = 0; i < wins.length; i++) for (let j = i + 1; j < wins.length; j++) (wins[i].signature === wins[j].signature ? same : diff).push([wins[i], wins[j]]);
  if (!same.length || diff.length < 2) return null;
  const picks = r.shuffle([['same', r.pick(same)], ['different', r.pick(diff)], ['different', r.pick(diff)]]);
  const tempo = timeline.tempo?.[0]?.bpm ?? 96, sec = beats => beats * 60 / tempo;
  return picks.map(([kind, [a, b]]) => {
    const part = w => clip({events: timeline.events.filter(e => e.layer === '1')}, {from: sec(w.b), to: sec(w.b + BAR)});
    return {
      prompt: 'Колядник заспівав двічі. Друга фраза — та сама, що й перша, чи інша?',
      examples: [{id: 'A', label: 'Перша фраза', score: part(a)}, {id: 'B', label: 'Друга фраза', score: part(b)}],
      options: [{id: 'same', label: 'Та сама'}, {id: 'different', label: 'Інша'}],
      answer: kind, bars: [a.b, b.b],
      why: kind === 'same' ? 'Це та сама фраза: ті самі звуки в тому самому ритмі.' : 'Фрази різні: змінилися звуки або ритм.'
    };
  });
}

// ───────── Evening 3 «Вертеп» (UA07): walk with the tune ─────────
/** The melody voice of the first four beats, to sound under the walking steps. */
export function walkMelody(timeline, beats = 4) {
  const early = timeline.events.filter(e => e.startBeat < beats);
  const counts = new Map(early.map(e => [e.layer, 0]));
  early.forEach(e => counts.set(e.layer, counts.get(e.layer) + 1));
  const eligible = [...counts].filter(([, n]) => n >= 3).map(([l]) => l);
  const mean = l => { const v = early.filter(e => e.layer === l).map(e => e.midi); return v.reduce((a, b) => a + b, 0) / v.length; };
  const layer = eligible.sort((a, b) => mean(b) - mean(a))[0];
  return layer ? early.filter(e => e.layer === layer) : [];
}
