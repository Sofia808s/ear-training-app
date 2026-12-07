// Lesson art component library: one stable entry point for the reusable pieces
// that the five pilots use and that the remaining 54 lessons will reuse.
//
// Two layers (docs/HANDOVER/02_ART_DIRECTION.md):
//  - artistic layer: materials, instruments, keyboard (paper, wood, metal, light);
//  - teaching layer: notation, engraver, interval brackets, spelling.
// Both layers draw from the same events {at, duration, notes, velocity} that the
// audio engine plays, so sound and graphics can never disagree.
//
// The accepted pitch-direction pilot keeps its own modules (copy.js, objects.js,
// pitch-view.js) and is intentionally not part of this library.

export {
  UK_LETTER, pitch, ukName, staff, trebleClef, bassClef, keySignature,
  accidental, note, chord, rest, barline, intervalBracket
} from './notation.js';
export {spell, keyAlterations, noteValue, engrave, accidentalGlyph, noteSpan, LETTERS} from './engraver.js';
export {keyboard} from './keyboard.js';
export {materials, desk, wall, paperSheet, pencil} from './materials.js';
export {metronome, metronomeWeight, pendulumAngle, timeLine, musicStand, nightWindow, lamp} from './instruments.js';
export {REPERTOIRE, preludeBar, toScore} from './repertoire.js';
export {svgFrame, activeAt, heardAt, nameOf, spellThird, buildStory, sceneContext} from '../pilots-v1/art/common.js';

/** Catalogue of components with their teaching purpose (used by the dev gallery and docs). */
export const COMPONENTS = Object.freeze([
  {name: 'staff', layer: 'teaching', purpose: 'П\'ятилінійний стан; yOf(pitch) дає точну діатонічну позицію.'},
  {name: 'engrave', layer: 'teaching', purpose: 'Справжня нотація з подій: такти, розмір, ключові знаки, тривалості, вʼязки, паузи.'},
  {name: 'intervalBracket', layer: 'teaching', purpose: 'Вертикальна дужка між двома конкретними нотами (гармонічний інтервал).'},
  {name: 'noteSpan', layer: 'teaching', purpose: 'Горизонтальна дужка між двома нотами мелодії (мелодичний інтервал).'},
  {name: 'spell / spellThird', layer: 'teaching', purpose: 'Правопис висот: дієзи й бемолі за тональністю, терції без подвійних знаків.'},
  {name: 'keyboard', layer: 'artistic', purpose: 'Обʼємна клавіатура; sounding — звучить зараз, marked — опорні клавіші.'},
  {name: 'metronome / pendulumAngle', layer: 'artistic', purpose: 'Метроном, синхронний з аудіо-clock; вага задає темп.'},
  {name: 'timeLine', layer: 'teaching', purpose: 'Шкала часу з доріжками ударів і дужкою інтервалу часу.'},
  {name: 'materials / desk / paperSheet / pencil / wall', layer: 'artistic', purpose: 'Папір, дерево, світло й тіні сцени.'},
  {name: 'musicStand / nightWindow / lamp', layer: 'artistic', purpose: 'Предмети, що задають місце дії окремої сцени.'},
  {name: 'buildStory / sceneContext', layer: 'story', purpose: 'Історія на одному clock: репліки, cue-події, локальний час сцени.'}
]);
