// Registry of the rebuilt art and stories for the five pilot lessons (Stage 04.7, block 1).
// Lessons not listed here keep their previous drawings until they are rebuilt.
import {pulseArt, pulseStories, pulseStoryScene} from './pulse.js';
import {thirdsArt, thirdsStories, thirdsStoryScene} from './thirds.js';
import {tonicArt, tonicLabArt, tonicStories, tonicStoryScene} from './tonic.js';
import {inversionsArt, inversionsStories, inversionsStoryScene} from './inversions.js';
import {dictationArt, dictationStories, dictationStoryScene} from './dictation.js';

export const PRACTICE_ART = {
  'feel-pulse': pulseArt,
  thirds: thirdsArt,
  tonic: options => options.phase === 'lab' ? tonicLabArt(options) : tonicArt(options),
  'chord-inversions': inversionsArt,
  'melodic-dictation': dictationArt
};

export const STORIES = {
  'feel-pulse': pulseStories,
  thirds: thirdsStories,
  tonic: tonicStories,
  'chord-inversions': inversionsStories,
  'melodic-dictation': dictationStories
};

export const STORY_SCENES = {
  'feel-pulse': pulseStoryScene,
  thirds: thirdsStoryScene,
  tonic: tonicStoryScene,
  'chord-inversions': inversionsStoryScene,
  'melodic-dictation': dictationStoryScene
};
