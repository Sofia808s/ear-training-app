/**
 * 2.4 «Терції»: intro T01–T06 (58 s, longer where the sound needs it),
 * contract lessons/03_THIRDS. Each pair: 0.65 s + 0.15 s + 0.65 s; together 1.3 s;
 * two pairs in one scene are 0.8 s apart. The moving note travels before its sound;
 * a new scene is ready before its first attack. Semitones are only a caption after the sound.
 *
 * The final story («До Елізи», T23–T27) stays on the reviewed Stage 04.7 scene:
 * its structure already follows the contract (B4→D5, C5→A4, C4→E4).
 */
import {thirdPicture} from '../art/thirds.js';
import {THIRDS, VELOCITY} from '../music.js';
import {buildStory, soundingAt} from './common.js';

const D = THIRDS.pairSeconds, G = THIRDS.pairGap, H = THIRDS.harmonicSeconds, AB = 0.8;
const LEAD = 0.6;

/** One pair starting at `at` (local seconds), melodic or harmonic. */
function pair(a, b, at, harmonic = false, tag = 0) {
  const v = VELOCITY.melody;
  return harmonic
    ? [{at, duration: H, notes: [a, b], velocity: v, pair: tag}]
    : [{at, duration: D, notes: [a], velocity: v, pair: tag}, {at: at + D + G, duration: D, notes: [b], velocity: v, pair: tag}];
}
const pairLength = harmonic => (harmonic ? H : 2 * D + G);

/**
 * Two pairs in one scene: the first at `start`, the second 0.8 s after it.
 * The picture shows the pair heard last; the changing note travels during LEAD before the second pair.
 */
function twoPairs(first, second, {start = 1.2, harmonic = false, reveal = true} = {}) {
  const t2 = start + pairLength(harmonic) + AB;
  const events = [...pair(first[0], first[1], start, harmonic, 0), ...pair(second[0], second[1], t2, harmonic, 1)];
  const scene = (time) => {
    const onSecond = time >= t2 - LEAD;
    const notes = onSecond ? second : first, origin = onSecond ? t2 : start;
    const own = events.filter(e => e.pair === (onSecond ? 1 : 0)).map(e => ({...e, at: e.at - origin + LEAD}));
    const local = time - origin + LEAD;
    const active = own.map((e, i) => (soundingAt([e], local).length ? i : -1)).filter(i => i >= 0);
    return thirdPicture({notes, harmonic, frame: {time: local, events: own, active}, reveal, from: onSecond && !harmonic ? first : null, lead: LEAD});
  };
  return {events, scene};
}

function onePair(notes, {start = 1.2, harmonic = false} = {}) {
  const events = pair(notes[0], notes[1], start, harmonic).map(e => ({...e, at: e.at}));
  const scene = time => {
    const own = events.map(e => ({...e, at: e.at - start + LEAD}));
    const local = time - start + LEAD;
    const active = own.map((e, i) => (soundingAt([e], local).length ? i : -1)).filter(i => i >= 0);
    return thirdPicture({notes, harmonic, frame: {time: local, events: own, active}, reveal: true, lead: LEAD});
  };
  return {events, scene};
}

const t01 = twoPairs([60, 64], [60, 63], {reveal: false});
const t02 = onePair([60, 64]);
const t03 = twoPairs([60, 64], [60, 63]);
const t04 = twoPairs([65, 69], [65, 68]);
const t05 = twoPairs([64, 60], [63, 60]);
const t06 = twoPairs([65, 69], [65, 68], {harmonic: true});

const INTRO = [
  {id: 'T01', length: 8, text: 'Дві ноти можуть мати майже однакову відстань.', ...t01},
  {id: 'T02', length: 11, text: 'До–Мі — велика терція.', ...t02},
  {id: 'T03', length: 12, text: 'Опустимо верхній звук на півтон. Це мала терція.', ...t03},
  {id: 'T04', length: 10, text: 'Висота змінюється, відстань зберігається.', ...t04},
  {id: 'T05', length: 8, text: 'Терція може рухатися вниз.', ...t05},
  {id: 'T06', length: 9, text: 'А може звучати одночасно.', ...t06}
];

export const thirdsIntro = buildStory('thirds', 'intro', INTRO);
