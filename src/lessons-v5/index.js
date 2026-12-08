/** The V5 lessons that run in the shared engine (added course by course). */
import soundDuration from './course1/sound-duration.js';
import livingMelody from './course1/living-melody.js';
import repeatRhythm from './course1/repeat-rhythm.js';
import soundMemory from './course1/sound-memory.js';
import stepOrLeap from './course1/step-or-leap.js';
import strongBeat from './course1/strong-beat.js';
import melodicEcho from './course1/melodic-echo.js';
import questionAnswer from './course1/question-answer.js';
import firstLaboratory from './course1/first-laboratory.js';
import musicExplorer from './course1/music-explorer.js';
import intervalDistance from './course2/interval-distance.js';
import unisonOctave from './course2/unison-octave.js';
import seconds from './course2/seconds.js';
import fourthFifth from './course2/fourth-fifth.js';
import sixthsSevenths from './course2/sixths-sevenths.js';
import tritone from './course2/tritone.js';
import intervalTexture from './course2/interval-texture.js';
import rhythmCombinations from './course2/rhythm-combinations.js';
import distanceMission from './course2/distance-mission.js';
import stableUnstable from './course3/stable-unstable.js';
import majorMode from './course3/major-mode.js';
import minorMode from './course3/minor-mode.js';
import modeRecognition from './course3/mode-recognition.js';
import degreesOneThree from './course3/degrees-one-three.js';
import degreesFourSeven from './course3/degrees-four-seven.js';
import meterTwoThree from './course3/meter-two-three.js';
import meterFour from './course3/meter-four.js';
import tonalityMission from './course3/tonality-mission.js';
import chordConcept from './course4/chord-concept.js';

export const V5_SCENARIOS = {
  'sound-duration': soundDuration,
  'living-melody': livingMelody,
  'repeat-rhythm': repeatRhythm,
  'sound-memory': soundMemory,
  'step-or-leap': stepOrLeap,
  'strong-beat': strongBeat,
  'melodic-echo': melodicEcho,
  'question-answer': questionAnswer,
  'first-laboratory': firstLaboratory,
  'music-explorer': musicExplorer,
  'interval-distance': intervalDistance,
  'unison-octave': unisonOctave,
  seconds,
  'fourth-fifth': fourthFifth,
  'sixths-sevenths': sixthsSevenths,
  tritone,
  'interval-texture': intervalTexture,
  'rhythm-combinations': rhythmCombinations,
  'distance-mission': distanceMission,
  'stable-unstable': stableUnstable,
  'major-mode': majorMode,
  'minor-mode': minorMode,
  'mode-recognition': modeRecognition,
  'degrees-one-three': degreesOneThree,
  'degrees-four-seven': degreesFourSeven,
  'meter-two-three': meterTwoThree,
  'meter-four': meterFour,
  'tonality-mission': tonalityMission,
  'chord-concept': chordConcept
};
