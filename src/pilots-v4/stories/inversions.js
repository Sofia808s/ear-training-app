/**
 * 4.4 «Обернення тризвуків»: intro H01–H07 (64 s; slots grow where the sound
 * needs it), contract lessons/05_INVERSIONS. The moved note travels before it
 * sounds; the other notes stay where they are.
 *
 * The final story (Bach BWV 846, M05) keeps the reviewed Stage 04.7 scene of
 * bars 1 and 5 (an analytic reduction, labelled so); the full event list of
 * bars 1–5 is not checked yet.
 */
import {wall, paperSheet} from '../../lesson-art/materials.js';
import {staff, trebleClef, chord} from '../../lesson-art/notation.js';
import {svgFrame} from '../../pilots-v1/art/common.js';
import {narrowScreen} from '../art/pulse.js';
import {chordPicture, spelled, STRUCTURE, INTERVAL_NAME} from '../art/inversions.js';
import {INVERSIONS, VELOCITY} from '../music.js';
import {buildStory, soundingAt, heardAt} from './common.js';

const A = INVERSIONS.arpeggio, CH = INVERSIONS.chordSeconds, LEAD = 0.7;
const v = VELOCITY.melody;

const arp = (notes, at) => notes.map((n, i) => ({at: at + A.onsets[i], duration: A.durations[i], notes: [n], velocity: v}));
const block = (notes, at) => [{at, duration: CH, notes: [...notes], velocity: v}];
const both = (notes, at) => [...arp(notes, at), ...block(notes, at + A.onsets[2] + A.durations[2] + 0.5)];
const twoNotes = (a, b, at) => [{at, duration: 0.6, notes: [a], velocity: v}, {at: at + 0.75, duration: 0.6, notes: [b], velocity: v}];
const frameOf = (events, time, origin) => {
  const own = events.map(e => ({...e, at: e.at - origin}));
  const t = time - origin;
  return {time: t, events: own, active: own.map((e, i) => (soundingAt([e], t).length ? i : -1)).filter(i => i >= 0)};
};

/** H07: three structures side by side, without note names. */
function structuresScene() {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const chords = [[60, 64, 67], [64, 67, 72], [67, 72, 76]];
  const st = staff({x: narrow ? 30 : 80, y: narrow ? 200 : 140, width: narrow ? 660 : 1040, space: narrow ? 22 : 20});
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  chords.forEach((c, i) => {
    const x = st.x + (narrow ? 190 : 300) + i * (narrow ? 190 : 300), ps = spelled(c);
    ink += chord(st, ps, x, {kind: 'whole'});
    const lower = c[1] - c[0], upper = c[2] - c[1];
    over += `<text x="${x}" y="${st.bottomY + st.space * 3.4}" text-anchor="middle" font-size="${narrow ? 26 : 22}" font-weight="800" fill="#4a2392">${STRUCTURE[i]}</text>`;
    over += `<text x="${x}" y="${st.y - st.space * 1.6}" text-anchor="middle" font-size="${narrow ? 20 : 17}" fill="#6b5a7a">${INTERVAL_NAME[lower] ?? ''} + ${INTERVAL_NAME[upper] ?? ''}</text>`;
  });
  return svgFrame('v4si', {w: W, h: H, label: 'Три розташування: дві терції, кварта вгорі, кварта внизу'},
    wall('v4si', {width: W, height: H}) + paperSheet('v4si', {x: 20, y: 20, width: W - 40, height: H - 40}) + `<g class="ink">${ink}</g>${over}`);
}

const C = [60, 64, 67], C6 = [64, 67, 72], C64 = [67, 72, 76];

const h01 = both(C, 1.0);
const h02 = [...twoNotes(60, 64, 1.0), ...twoNotes(64, 67, 3.0)];
const h03 = both(C6, 1.0 + LEAD);
const h04 = [...twoNotes(67, 72, 1.0), ...block(C6, 3.2)];
const h05 = both(C64, 1.0 + LEAD);
const MINOR = [[57, 60, 64], [60, 64, 69], [64, 69, 72]];
const h06 = MINOR.flatMap((c, i) => arp(c, 1.0 + i * 2.2).map(e => ({...e, chord: i})));

const INTRO = [
  {
    id: 'H01', length: 9, text: 'Три звуки можуть утворювати один акорд.', events: h01,
    scene: time => chordPicture({notes: C, mode: 'both', frame: frameOf(h01, time, 1.0)})
  },
  {
    id: 'H02', length: 10, text: 'До в басі. Дві терції одна над одною.', events: h02,
    scene: time => chordPicture({notes: C, mode: 'chord', show: {brackets: true, bass: true}, focus: time < 3.0 ? 'lower' : 'upper'})
  },
  {
    id: 'H03', length: 11, text: 'Перенесемо найнижчий звук на октаву.', events: h03,
    scene: time => chordPicture({notes: C6, mode: 'both', frame: frameOf(h03, time, 1.0), from: C, lead: LEAD, show: {brackets: heardAt(h03.at(-1), time)}})
  },
  {
    id: 'H04', length: 10, text: 'Тепер кварта вгорі. Це перше обернення.', events: h04,
    scene: time => chordPicture({notes: C6, mode: 'chord', show: {brackets: true, bass: time >= 3.2, position: time >= 3.2, structure: time >= 3.2}, focus: time < 3.2 ? 'upper' : null})
  },
  {
    id: 'H05', length: 10, text: 'Перенесемо ще один нижній звук.', events: h05,
    scene: time => chordPicture({notes: C64, mode: 'both', frame: frameOf(h05, time, 1.0), from: C6, lead: LEAD, show: {brackets: heardAt(h05.at(-1), time), bass: heardAt(h05.at(-1), time)}})
  },
  {
    id: 'H06', length: 9, text: 'Для мінорного тризвуку принцип той самий.', events: h06,
    scene: time => {
      const k = Math.max(0, Math.min(2, Math.floor((time - 1.0) / 2.2)));
      const own = h06.filter(e => e.chord === k);
      return chordPicture({notes: MINOR[k], mode: 'arpeggio', frame: frameOf(own, time, 1.0 + k * 2.2), show: {brackets: true, structure: true}, focus: k === 0 ? null : k === 1 ? 'upper' : 'lower'});
    }
  },
  {id: 'H07', length: 5, text: 'Почуй, де міститься кварта.', events: [], scene: structuresScene}
];

export const inversionsIntro = buildStory('chord-inversions', 'intro', INTRO);
