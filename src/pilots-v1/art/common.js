// Shared plumbing for the pilot lessons' art: SVG frame, playback state, story building.
import {materials} from '../../lesson-art/materials.js';
import {pitch} from '../../lesson-art/notation.js';

/** Wraps drawing in one SVG with its own material definitions. */
export function svgFrame(p, {w = 1200, h = 400, label = 'Музична ілюстрація'}, inner) {
  return `<svg class="lesson-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${materials(p)}${inner}</svg>`;
}

/** Indices of events sounding at `time` (only while audio is actually playing). */
export function activeAt(events, time, sounding = true) {
  if (!sounding || time === null || time === undefined || !Number.isFinite(time)) return [];
  return events.map((e, i) => (time >= e.at && time < e.at + e.duration ? i : -1)).filter(i => i >= 0);
}

/** Has the event already been heard (or is everything shown)? */
export const heardAt = (e, time) => !Number.isFinite(time) || time >= e.at - .01;

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};

export function nameOf(midi, flats = false) {
  return (flats ? FLATS : SHARPS)[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

/**
 * Spells two notes a third apart (letters two steps apart), choosing the spelling of the
 * lower note that keeps both accidentals single (C–E♭, F♯–A, never D♯–F♯♯).
 */
export function spellThird(a, b) {
  const [low, high] = a <= b ? [a, b] : [b, a];
  for (const flats of [false, true]) {
    const lp = pitch(nameOf(low, flats));
    const letter = LETTERS[(LETTERS.indexOf(lp.letter) + 2) % 7];
    const octave = lp.octave + (LETTERS.indexOf(lp.letter) >= 5 ? 1 : 0);
    const natural = 12 * (octave + 1) + NATURAL[letter];
    const acc = high - natural;
    if (Math.abs(acc) <= 1) {
      const hp = pitch(letter + (acc === 1 ? '#' : acc === -1 ? 'b' : '') + octave);
      return a <= b ? [lp, hp] : [hp, lp];
    }
  }
  return [pitch(nameOf(a)), pitch(nameOf(b))];
}

/**
 * Builds a story definition for the story player from scenes:
 * {text, detail?, duration, cues:[{at, score}], draw(ctx)}.
 * Every cue's events are placed on the story's single clock; `groups` keep them per cue.
 */
export function buildStory(kind, id, scenes, validate) {
  let start = 0;
  const parts = scenes.map((scene, index) => {
    const groups = (scene.cues || []).map((cue, ci) => ({
      clipId: cue.name || `${kind}-${index}-${ci}`,
      name: cue.name || '',
      offset: start + cue.at,
      events: cue.score.events.map(e => ({...e, at: e.at + start + cue.at}))
    }));
    const part = {...scene, start, end: start + scene.duration, index, layout: `${id}-${kind}-${index}`, groups};
    start += scene.duration;
    return part;
  });
  const events = parts.flatMap(p => p.groups.flatMap(g => g.events)).sort((a, b) => a.at - b.at);
  return {kind, parts, score: validate(events, start)};
}

/** Context handed to a story scene's draw(): local time, its cues and which notes sound. */
export function sceneContext(part, time, {motion = true, sounding = false} = {}) {
  const local = time - part.start;
  const cues = part.groups.map(g => ({
    ...g,
    local: time - g.offset,
    active: activeAt(g.events, time, sounding),
    started: time >= g.offset - .01
  }));
  return {part, time, local, cues, motion, sounding, progress: Math.max(0, Math.min(1, local / (part.end - part.start)))};
}
