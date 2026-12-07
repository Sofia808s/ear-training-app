/** The five V4 pilot scenarios by lesson id. */
import {pulse} from './pulse.js';
import {thirds} from './thirds.js';
import {tonic} from './tonic.js';
import {inversions} from './inversions.js';
import {dictation} from './dictation.js';
import {V5_SCENARIOS} from '../../lessons-v5/index.js';

export const SCENARIOS = {
  'feel-pulse': pulse,
  thirds,
  tonic,
  'chord-inversions': inversions,
  'melodic-dictation': dictation,
  ...V5_SCENARIOS
};
