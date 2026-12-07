// Shared presentation helpers for the five production pilots (Stage 04.7, block A).
// Kept readable on purpose: one helper per responsibility, no hidden state.
import {score, line, tonalPhrase, inversionNotes, clip} from './material.js';
import {UI, LESSON_HELP} from './copy.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const PITCH_NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];

/** Ukrainian pitch name; spelling fits the major keys used by the pilots (C, D, F, G). */
export function noteName(midi, {octave = true} = {}) {
  const name = PITCH_NAMES[((midi % 12) + 12) % 12];
  return octave ? name + (Math.floor(midi / 12) - 1) : name;
}

export const letter = index => String.fromCharCode(65 + index);

/**
 * Compact neutral listening strip (replaces the large speaker).
 * It never encodes onsets: the playing state is static, so independent tasks reveal nothing.
 */
export function listeningStrip({active = false, label = ''} = {}) {
  const text = label || (active ? UI.listeningActive : UI.listeningIdle);
  return `<div class="listening-strip${active ? ' is-active' : ''}" role="img" aria-label="${esc(text)}">`
    + '<span class="strip-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
    + `<span class="strip-label">${esc(text)}</span></div>`;
}

/** Joins labelled parts into one score and remembers where every part sits on the audio clock. */
/** Silence between compared fragments (V4 §2: A → 0.8 s → B). */
export const AB_GAP = 0.8;

export function sequence(parts, gap = AB_GAP) {
  let at = 0;
  const events = [], marks = [];
  for (const part of parts) {
    events.push(...part.score.events.map(e => ({...e, at: e.at + at})));
    marks.push({label: part.label, start: at, end: at + part.score.duration});
    at += part.score.duration + gap;
  }
  return {score: score(events, Math.max(0.1, at - gap)), marks};
}

/** The label of the part sounding at audio time `time` (gaps keep the previous label). */
export function markAt(marks, time) {
  let current = marks[0]?.label || '';
  for (const m of marks) if (time >= m.start) current = m.label;
  return current;
}

/** One automatic preview for a candidate task; listening to it is never an answer. */
export function previewOf(task) {
  if (task.preview) return sequence(task.preview, Math.max(AB_GAP, task.previewGap ?? AB_GAP));
  const parts = task.skipOriginal ? [] : [{label: task.contextLabel || UI.phrase, score: task.score}];
  task.candidates.forEach((c, i) => parts.push({label: (task.partLabels?.[i]) || UI.variant + ' ' + letter(i), score: c}));
  return sequence(parts, Math.max(AB_GAP, task.previewGap ?? AB_GAP));
}

export function choiceLabels(task) {
  const count = task.contours ? task.contours.length : task.candidates.length;
  return Array.from({length: count}, (_, i) => task.choiceLabels?.[i] || UI.variant + ' ' + letter(i));
}

/** Numbered slots for missions that complete a phrase; pitches appear only after the answer. */
export function slotStrip({count, missing, filled = null, resolved = false, notes = null}) {
  const cells = Array.from({length: count}, (_, i) => {
    const isGap = i === missing;
    const value = resolved && notes ? noteName(isGap && filled !== null ? filled : notes[i]) : isGap ? '?' : '';
    const state = isGap ? (resolved ? ' slot-filled' : ' slot-gap') : '';
    return `<li class="phrase-slot${state}"><span class="slot-index">${i + 1}</span><strong>${esc(value)}</strong></li>`;
  }).join('');
  return `<ol class="phrase-slots" aria-label="${esc(UI.slotsLabel)}">${cells}</ol>`;
}

/** Concrete help text for the current lesson and phase. */
export function helpText(id, phase) {
  const help = LESSON_HELP[id] || {};
  return help[phase] || help.default || '';
}

/** A short voluntary example that never reveals the current target. */
export function helpExample(id, {phase, task} = {}) {
  if (id === 'feel-pulse') return clip('feel-pulse', 'steady');
  if (id === 'thirds') return sequence([{label: UI.minorThird, score: line([60, 63])}, {label: UI.majorThird, score: line([60, 64])}], AB_GAP).score;
  if (id === 'tonic') {
    // Another key than the current task (A major is never generated), ending on its tonic.
    const root = task?.root === 69 ? 67 : 69;
    return tonalPhrase(root, [0, 4, 7, 5, 2, 0].map(n => root + n));
  }
  if (id === 'chord-inversions') {
    const parts = [0, 1, 2].map(kind => ({label: '', score: line(inversionNotes(62, kind), {bpm: 60, spacing: 1.1, duration: 0.9})}));
    return sequence(parts, AB_GAP).score;
  }
  if (id === 'melodic-dictation') return line([67, 65, 64, 65], {bpm: 72, duration: 0.8});
  return null;
}

/** Tempo tendency for a failed pulse attempt, from the median inter-onset interval. */
export function tempoTendency(details) {
  if (!details?.taps || details.taps.length < 3) return '';
  if (details.tempo) return details.tempo === 'slow' ? 'slower' : 'faster';
  // Attempts saved before the V4 scorer carry only the median interval.
  if (details.expected?.length < 2) return '';
  const T = details.expected[1] - details.expected[0];
  if (details.medianIOI < 0.88 * T) return 'faster';
  if (details.medianIOI > 1.12 * T) return 'slower';
  return '';
}
