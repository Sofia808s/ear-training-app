/**
 * 3.1 «Тоніка»: intro K01–K06 (56 s; slots grow where the sound needs it),
 * contract lessons/04_TONIC, material K. Contexts K-C1/2/3 sound only — no chord
 * numerals on screen. The home band appears after the attack of the home note.
 *
 * The final story (Mozart K. 265, M04) is blocked until both hands are typed from
 * the Breitkopf & Härtel edition and checked twice; the lesson keeps the reviewed
 * Stage 04.7 final story meanwhile (see the report).
 */
import {tonicPicture} from '../art/tonic.js';
import {TONIC, tonal} from '../music.js';
import {buildStory} from './common.js';

const P = TONIC.phrases;
const AB = 0.8;

function example(key, melodyPairs, at) {
  const ph = P[key];
  const ex = tonal({context: ph.context, contextShift: ph.contextShift ?? 0, melodyPairs});
  return {events: ex.score.events.map(e => ({...e, at: e.at + at})), duration: ex.score.duration, start: at};
}
const lastAttack = events => Math.max(...events.filter(e => e.role === 'melody').map(e => e.at));
const local = (ex, time) => ({time: time - ex.start, events: ex.events.map(e => ({...e, at: e.at - ex.start}))});

/** One example: open (no band) or closed (band after the last attack). */
function single(ex, {tonic = null, open = false, named = true}) {
  return {
    events: ex.events,
    scene: time => {
      const f = local(ex, time);
      const home = tonic !== null && time >= lastAttack(ex.events);
      return tonicPicture({events: f.events, frame: {time: f.time}, tonic: home ? tonic : null, named: home && named, open});
    }
  };
}

/** Two examples 0.8 s apart; the picture follows the one heard now. */
function pairOf(a, b, {tonicA = null, tonicB = null, openA = false}) {
  return {
    events: [...a.events, ...b.events],
    scene: time => {
      const second = time >= b.start - 0.4;
      const ex = second ? b : a, f = local(ex, time);
      const tonic = second ? tonicB : tonicA;
      const home = tonic !== null && time >= lastAttack(ex.events);
      return tonicPicture({events: f.events, frame: {time: f.time}, tonic: home ? tonic : null, named: home, open: !second && openA});
    }
  };
}

const kaOpen = example('K-A', P['K-A'].open, 1.0);
const kaClosed = example('K-A', [...P['K-A'].open, ...P['K-A'].close], 1.0);
const kbOpen = example('K-B', P['K-B'].open, 1.0);
const kbClosed = example('K-B', [...P['K-B'].open, ...P['K-B'].endings[0]], 1.0 + kbOpen.duration + AB);
const kd = example('K-D', [...P['K-D'].open, ...P['K-D'].close], 1.0);
const keA = example('K-E', [...P['K-E'].open, ...P['K-E'].endings[0]], 1.0);
const keF = example('K-E', [...P['K-E'].open, ...P['K-E'].endings[1]], 1.0 + keA.duration + AB);
const kbShort = example('K-B', [...P['K-B'].open, ...P['K-B'].endings[0]], 0.8);

const INTRO = [
  {id: 'K01', length: 9, text: 'Інколи мелодія ніби просить продовження.', ...single(kaOpen, {open: true})},
  {id: 'K02', length: 10, text: 'А інколи відчувається, що вона повернулася додому.', ...single(kaClosed, {tonic: 60})},
  {id: 'K03', length: 9, text: 'Цей опорний звук називається тонікою.', ...pairOf(kbOpen, kbClosed, {tonicB: 60, openA: true})},
  {id: 'K04', length: 10, text: 'Тоніка може змінитися, якщо змінюється тональність.', ...single(kd, {tonic: 67})},
  {id: 'K05', length: 10, text: 'Тоніка — не будь-яка остання нота.', ...pairOf(keA, keF, {tonicB: 65})},
  {id: 'K06', length: 8, text: 'Спробуй знайти звук, до якого тяжіє мелодія.', ...single(kbShort, {tonic: 60, named: false})}
];

export const tonicIntro = buildStory('tonic', 'intro', INTRO);
