/**
 * 5.6 «Мелодичний диктант»: intro D01–D06 (60 s), contract lessons/06_DICTATION.
 * All melodies are authored teaching material (material D): D-A = До Мі Соль Мі Ре.
 *
 * The final story D20–D24 needs «Ой ходить сон коло вікон» (M06) from a checked
 * source; until the notes are checked against Kvitka's transcription the final
 * story uses the lesson's own phrase and says so (see outro below).
 */
import {wall, desk, paperSheet, pencil} from '../../lesson-art/materials.js';
import {svgFrame} from '../../pilots-v1/art/common.js';
import {narrowScreen} from '../art/pulse.js';
import {dictationPicture} from '../art/dictation.js';
import {DICTATION, VELOCITY, GATE} from '../music.js';
import {buildStory, soundingAt, heardAt, fade} from './common.js';

const P = 'v4sd';
const DA = DICTATION['D-A'];
const T = 60 / DICTATION.bpm;

/** Notes one beat each (last two beats), starting at `offset` seconds; events carry their column. */
function line(notes, offset, {role = 'target', first = 0, lastBeats = 2} = {}) {
  let t = offset;
  return notes.map((midi, i) => {
    const beats = i === notes.length - 1 ? lastBeats : 1;
    const e = {at: t, duration: beats * T * GATE, notes: [midi], velocity: VELOCITY.melody, role, index: first + i};
    t += beats * T;
    return e;
  });
}
const single = (midi, at, seconds, index, role = 'target') => ({at, duration: seconds, notes: [midi], velocity: VELOCITY.melody, role, index});
const frameOf = (time, events, name = 'melody') => ({time, events, name});

/* D02: the contour drawn with the sound; the pencil follows the end of the line. */
function contourScene(time, {events, motion}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 960, H = narrow ? 560 : 400;
  const sheet = narrow ? {x: 16, y: 14, w: 688, h: 520} : {x: 30, y: 14, w: 900, h: 364};
  const xs = DA.map((_, i) => sheet.x + 140 + i * ((sheet.w - 280) / (DA.length - 1)));
  const ys = DA.map(m => sheet.y + sheet.h / 2 + 40 - (m - 62) * (narrow ? 22 : 16));
  let path = '', tipX = xs[0], tipY = ys[0];
  events.forEach((e, i) => {
    if (!heardAt(e, time)) return;
    if (i === 0) { path += `M${xs[0]} ${ys[0]}`; return; }
    const k = motion ? Math.min(1, (time - e.at) / 0.35) : 1;
    tipX = xs[i - 1] + (xs[i] - xs[i - 1]) * k;
    tipY = ys[i - 1] + (ys[i] - ys[i - 1]) * k;
    path += ` L${tipX} ${tipY}`;
  });
  const dots = events.map((e, i) => (heardAt(e, time) ? `<circle cx="${xs[i]}" cy="${ys[i]}" r="${soundingAt([e], time).length ? 13 : 9}" fill="#5b2fa6"/>` : '')).join('');
  const arrows = ['угору', 'угору', 'вниз', 'вниз'].map((w, i) => (heardAt(events[i + 1], time + 0.01) ? `<text x="${(xs[i] + xs[i + 1]) / 2}" y="${Math.min(ys[i], ys[i + 1]) - 22}" text-anchor="middle" font-size="${narrow ? 24 : 20}" font-weight="800" fill="#6a3cb8">${w}</text>` : '')).join('');
  return svgFrame(P, {w: W, h: H, label: 'Контур мелодії: угору, угору, вниз, вниз'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: H - 70}) + paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h})
    + (path ? `<path d="${path}" fill="none" stroke="#8950db" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : '')
    + dots + arrows + (path ? pencil(P, {x: tipX + 6, y: tipY + 4, length: narrow ? 170 : 150, angle: -32}) : ''));
}

const INTRO = (() => {
  const d01 = line(DA, 1.5);
  const d02 = line(DA, 1.5);
  const d03 = [single(60, 1.0, 0.8, 0), single(60, 3.5, 0.75, 0), single(64, 4.35, 0.9, 1)];
  // D04: pairs C→E, E→G, G→E, E→D: 0.5 s note, 0.15 s, 0.5 s note, 0.45 s between pairs.
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4]];
  const d04 = pairs.flatMap(([a, b], k) => {
    const t = 1.0 + k * 1.6;
    return [single(DA[a], t, 0.5, a), single(DA[b], t + 0.65, 0.5, b)];
  });
  // D05: two parts with the shared Соль: 60 64 67, pause 0.8 s, 67 64 62.
  const d05 = [...line([60, 64, 67], 1.0, {lastBeats: 1}), ...line([67, 64, 62], 1.0 + 3 * T + 0.8, {first: 2, lastBeats: 2})];
  // D06: a wrong Фа, the right Соль, the change, then the corrected melody.
  const d06 = [single(65, 0.1, 0.8, 2, 'mine'), single(67, 1.1, 0.8, 2, 'mine'), ...line(DA, 3.0, {role: 'mine'})];
  const spanLabel = ['в.3', 'м.3', 'м.3 вниз', 'в.2 вниз'];
  return [
    {
      id: 'D01', start: 0, end: 9, text: 'Спочатку послухай мелодію цілком.', events: d01,
      scene: (time, {events}) => dictationPicture({target: DA, notes: DA, given: [], hideAll: true, frame: frameOf(time, events)})
    },
    {id: 'D02', start: 9, end: 19, text: 'Запам’ятай напрям: угору, угору, вниз, вниз.', events: d02, scene: contourScene},
    {
      id: 'D03', start: 19, end: 29, text: 'Перший звук уже відомий. Це твоя опора.', events: d03,
      scene: (time, {events}) => {
        const pair = time >= 4.35;
        const lit = soundingAt(events, time).map(e => e.notes[0]);
        return dictationPicture({target: DA, notes: [60, pair ? 64 : null, null, null, null], given: [0, 1], frame: frameOf(time, events, 'mine'),
          spans: time >= 5.4 ? [{a: 0, b: 1, label: 'велика терція'}] : [], keys: {sounding: lit, marked: [60]}});
      }
    },
    {
      id: 'D04', start: 29, end: 41, text: 'Знайди наступний звук від попереднього.', events: d04,
      scene: (time, {events}) => {
        const k = Math.max(0, Math.min(3, Math.floor((time - 1.0) / 1.6)));
        const shown = DA.map((m, i) => (events.some(e => e.index === i && heardAt(e, time)) || i === 0 ? m : null));
        const pairDone = time >= 1.0 + k * 1.6 + 0.65;
        return dictationPicture({target: DA, notes: shown, given: [0], frame: frameOf(time, events, 'mine'),
          spans: pairDone ? [{a: pairs[k][0], b: pairs[k][1], label: spanLabel[k]}] : []});
      }
    },
    {
      id: 'D05', start: 41, end: 51, text: 'Довшу фразу зручно слухати частинами.', events: d05,
      scene: (time, {events}) => {
        const second = time >= 1.0 + 3 * T + 0.8;
        return dictationPicture({target: DA, notes: DA, given: [0], frame: frameOf(time, events, 'mine'),
          spans: [{a: 0, b: 2, label: 'частина 1'}, ...(second ? [{a: 2, b: 4, label: 'частина 2'}] : [])]});
      }
    },
    {
      id: 'D06', start: 51, end: 60, text: 'Запиши, послухай свій запис і порівняй.', events: d06,
      scene: (time, {events, motion}) => {
        // 0–1 s: Фа written in place 3 (the wrong example); 1–2 s: Соль heard; 2–3 s: the place changes; then the whole record.
        const third = time < 2.2 ? 65 : 67;
        const heardIdx = i => events.some(e => e.at >= 3 && e.index === i && heardAt(e, time));
        const notes = [60, 64, third, heardIdx(3) ? 64 : null, heardIdx(4) ? 62 : null];
        const lit = soundingAt(events, time).map(e => e.notes[0]);
        return dictationPicture({target: DA, notes, given: [0], active: time < 3 ? 2 : -1, frame: frameOf(time, events, 'mine'),
          wrong: time < 2.2 && fade(time, 0, 0.3, motion) > 0 ? [2] : [], keys: {sounding: lit, marked: []}});
      }
    }
  ];
})();

/* Final story: the lesson's own two-motif phrase until M06 is checked (see header). */
const DM = DICTATION.mission;
const OUTRO = (() => {
  let t = 1.0;
  const phrase = DM.map(([midi, beats], i) => {
    const e = {at: t, duration: beats * T * GATE, notes: [midi], velocity: VELOCITY.melody, role: 'mine', index: i};
    t += beats * T;
    return e;
  });
  const target = DM.map(([m]) => m), beats = DM.map(([, b]) => b);
  const shift = (list, s) => list.map(e => ({...e, at: e.at + s}));
  return [
    {
      id: 'D20', start: 0, end: 10, text: 'Послухай цілу фразу: запитання і відповідь.', events: phrase,
      scene: (time, {events}) => dictationPicture({target, notes: target, given: [], hideAll: true, beats, barAfter: 3, frame: frameOf(time, events), caption: 'Навчальна фраза уроку'})
    },
    {
      id: 'D21', start: 10, end: 20, text: 'Від відомого звуку знаходимо наступні.', events: shift(phrase, 0),
      scene: (time, {events}) => {
        const shown = target.map((m, i) => (i < 5 || events.some(e => e.index === i && heardAt(e, time)) ? m : null));
        return dictationPicture({target, notes: shown, given: [0, 1, 2, 3, 4], beats, barAfter: 3, givenLabel: false, frame: frameOf(time, events, 'mine'),
          spans: time > events[7].at ? [{a: 4, b: 7, label: 'відповідь: униз до До'}] : []});
      }
    },
    {
      id: 'D22', start: 20, end: 30, text: 'Так зі слухання народжується нотний запис.', events: phrase,
      scene: (time, {events}) => dictationPicture({target, notes: target, given: [0, 1, 2, 3, 4, 5, 6, 7], beats, barAfter: 3, givenLabel: false, frame: frameOf(time, events, 'mine')})
    }
  ];
})();

export const dictationStories = {
  intro: buildStory('melodic-dictation', 'intro', INTRO),
  outro: buildStory('melodic-dictation', 'outro', OUTRO)
};
