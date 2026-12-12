// The piece and the tasks of the festive box for a given festival day (V14).
import {piece as pieceOf, OWN_IDS} from './material.js';

// The festive pool in the order the days walk through it (11 December – 7 January): carols from the
// music fund where the build has them, the app's own festive pieces always. Two days in a row never
// share a piece, and the public build (without the fund carols) still has seven different pieces.
const POOL = ['UA08', 'own-sleigh', 'UA07', 'own-lullaby', 'own-procession', 'UA01', 'own-snowfall', 'own-carol', 'own-salon', 'own-ostinato'];
/** The piece of the day: the pool in a fixed order, fund carols only where the build has them. */
export function pieceOfDay(day, timelines = {}) {
  const ids = boxPool(timelines);
  return pieceOf(ids[((day % ids.length) + ids.length) % ids.length], timelines);
}
/** The tasks of the day (hidden spaces, variant order, keys) follow the date as well as the visit. */
export const daySeed = (day, visit = 0) => ((day + 1) * 7919 + visit * 31) % 1000003;

/** The ids the box walks through in this build (fund carols only where the build has them). */
export const boxPool = (timelines = {}) => POOL.filter(id => OWN_IDS.includes(id) || timelines[id]);
