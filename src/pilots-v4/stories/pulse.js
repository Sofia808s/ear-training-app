/**
 * 1.2 «Відчуй пульс»: intro R01–R06 (54 s) and the final story on «Щедрик»
 * R24–R27 (38 s), contract lessons/02_PULSE.
 *
 * Sound follows the contract tables (80 BPM; exact onsets in seconds).
 * «Щедрик» (M02): the first bar of the soprano, B♭4 A4 B♭4 G4 on beats
 * 1, 2, 2½, 3 in 3/4 — checked against the first page of IMSLP #818766;
 * the ostinato repeats that bar. Only the motif is shown, not the choir.
 */
import {wall, desk, paperSheet} from '../../lesson-art/materials.js';
import {metronome, metronomeWeight, pendulumAngle, nightWindow, lamp} from '../../lesson-art/instruments.js';
import {staff, trebleClef, note, accidental, barline, pitch} from '../../lesson-art/notation.js';
import {svgFrame} from '../../pilots-v1/art/common.js';
import {pulsePicture, narrowScreen} from '../art/pulse.js';
import {clicks, rhythmEvents, VELOCITY, GATE, CLICK_NOTE} from '../music.js';
import {buildStory, soundingAt, heardAt, fade} from './common.js';

const P = 'v4sp';
const BPM = 80, T = 60 / BPM;
const at = (list, offset) => list.map(e => ({...e, at: e.at + offset}));

/* ---------------- intro scenes ---------------- */

/** R01: a large wooden metronome; the pendulum swings on the clicks. */
function metronomeScene(time, {events, motion}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const beats = events.map(e => e.at);
  const angle = motion && beats.length ? pendulumAngle(beats, time) : 0;
  const zoom = motion ? 1.18 - 0.18 * fade(time, 0.3, 2.2, true) : 1; // macro, then the camera moves back
  const cx = W / 2, base = narrow ? 470 : 360;
  const body = metronome(P, {x: cx, base, h: narrow ? 380 : 320, w: narrow ? 250 : 210}, {angle, weight: metronomeWeight(BPM)});
  return svgFrame(P, {w: W, h: H, label: 'Дерев’яний метроном у ранковому світлі'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: base - 10})
    + `<g transform="translate(${cx} ${base}) scale(${zoom}) translate(${-cx} ${-base})">${body}</g>`);
}

/** R03: two rows of four dots — equal, then unequal; each appears on its own sound. */
function twoRowsScene(time, {events}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const rows = [
    {label: 'А', note: 'рівні проміжки', even: true, list: events.filter(e => e.row === 0)},
    {label: 'Б', note: 'різні проміжки', even: false, list: events.filter(e => e.row === 1)}
  ];
  const span = 2.6, left = narrow ? 170 : 260, right = W - 60;
  const X = (t, row) => left + ((t - row.list[0].at) / span) * (right - left);
  let out = '';
  rows.forEach((row, r) => {
    const y = narrow ? 170 + r * 220 : 120 + r * 160;
    const started = heardAt(row.list[0], time);
    out += paperSheet(P, {x: 30, y: y - 62, width: W - 60, height: narrow ? 170 : 124});
    out += `<text x="${narrow ? 56 : 70}" y="${y - 8}" font-size="${narrow ? 34 : 30}" font-weight="800" fill="#4a2392">${row.label}</text>`;
    if (!started) return;
    // The difference is named only after the whole row has been heard.
    if (heardAt(row.list.at(-1), time)) out += `<text x="${narrow ? 56 : 70}" y="${y + 26}" font-size="${narrow ? 21 : 17}" fill="#6b5a7a">${row.note}</text>`;
    out += `<line x1="${left - 30}" x2="${right + 20}" y1="${y}" y2="${y}" stroke="#d8cab4" stroke-width="2"/>`;
    const heard = row.list.filter(e => heardAt(e, time));
    heard.forEach((e, k) => {
      const on = soundingAt([e], time).length > 0;
      out += `<circle cx="${X(e.at, row)}" cy="${y}" r="${on ? 20 : 15}" fill="${on ? '#8950db' : '#5b2fa6'}"/>`;
      if (k) {
        const a = X(heard[k - 1].at, row) + 20, b = X(e.at, row) - 20;
        out += `<path d="M${a} ${y + 28} q${(b - a) / 2} 16 ${b - a} 0" fill="none" stroke="${row.even ? '#8950db' : '#d07a4a'}" stroke-width="3.5"/>`;
      }
    });
  });
  return svgFrame(P, {w: W, h: H, label: 'Два ряди ударів: рівні й нерівні проміжки'}, wall(P, {width: W, height: H}) + out);
}

/** R06: the round tap field in warm light; the lesson's own field comes next. */
function tapFieldScene(time, {events, motion}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const on = soundingAt(events, time).length > 0;
  const k = fade(time, 0, 1.2, motion);
  const cx = W / 2, cy = narrow ? 260 : 190, r = (narrow ? 150 : 120) * (0.85 + 0.15 * k);
  return svgFrame(P, {w: W, h: H, label: 'Кругле поле для натискань'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: cy + r * 0.6})
    + `<ellipse cx="${cx}" cy="${cy + r * 0.92}" rx="${r * 1.05}" ry="${r * 0.22}" fill="#3a2352" opacity=".14"/>
       <circle cx="${cx}" cy="${cy}" r="${r}" fill="${on ? '#e5d7f8' : '#efe6fa'}" stroke="#9d7bbe" stroke-width="4"/>
       <circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="none" stroke="#c9b3ea" stroke-width="3" opacity="${on ? 1 : 0.6}"/>
       <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="${narrow ? 34 : 28}" font-weight="800" fill="#3c2160">Твій крок</text>`);
}

/* ---------------- intro ---------------- */

const r01 = clicks([0, 1, 2, 3], BPM).map(e => ({...e, at: e.at + 2.0}));
const r02 = clicks([0, 1, 2, 3], BPM).map(e => ({...e, at: e.at + 3.0}));
const steady = clicks([0, 1, 2, 3], BPM).map(e => ({...e, at: e.at + 1.2, row: 0}));
const irregular = [0, 0.45, 1.5, 2.25].map(t => ({...clicks([0], BPM)[0], at: 4.8 + t, row: 1}));
const twoBarsRA = [...clicks([0, 1, 2, 3, 4, 5, 6, 7], BPM), ...rhythmEvents('R-A', BPM), ...rhythmEvents('R-A', BPM, {offsetBeats: 4})];
const silentRA = [...clicks([0, 1, 2, 3], BPM), ...rhythmEvents('R-A', BPM), ...rhythmEvents('R-A', BPM, {offsetBeats: 4})];
const accent = [{at: 1.0, duration: 0.12, notes: [CLICK_NOTE], velocity: VELOCITY.click * 0.7, role: 'beat'}];

const INTRO = [
  {id: 'R01', start: 0, end: 8, text: 'Музика має свій внутрішній крок.', events: r01, scene: metronomeScene},
  {
    id: 'R02', start: 8, end: 17, text: 'Рівні проміжки між ударами. Це пульс.', events: r02,
    scene: (time, {events}) => pulsePicture({events, time, span: 4.6, beats: true, caption: 'Світла стрічка з чотирма позначками'})
  },
  {id: 'R03', start: 17, end: 26, text: 'Якщо проміжки різні, рівний крок зникає.', events: [...steady, ...irregular], scene: twoRowsScene},
  {
    id: 'R04', start: 26, end: 38, text: 'Пульс — це крок. Ритм — малюнок звуків поверх нього.', events: at(twoBarsRA, 3),
    scene: (time, {events}) => pulsePicture({events, time, span: 9.4, beats: true, caption: 'Дві доріжки: ритм над пульсом'})
  },
  {
    id: 'R05', start: 38, end: 48, text: 'Навіть коли метроном замовкає, пульс триває.', events: at(silentRA, 2),
    // The second bar has no clicks: its beats stay on the strip as quiet dashed marks.
    scene: (time, {events}) => pulsePicture({events, time, span: 8.4, targets: [0, 1, 2, 3, 4, 5, 6, 7].map(b => 2 + b * T), countIn: 0, tapLane: false, caption: 'Пульс триває без метронома'})
  },
  {id: 'R06', start: 48, end: 54, text: 'Спробуй відчути рівний крок.', events: accent, scene: tapFieldScene}
];

/* ---------------- final story: «Щедрик» ---------------- */

const SH_BPM = 90, ST = 60 / SH_BPM;
/** The verified first bar of the soprano: B♭4 A4 B♭4 G4 on beats 1, 2, 2½, 3 (3/4). */
const BAR = [[70, 0, 1], [69, 1, 0.5], [70, 1.5, 0.5], [67, 2, 1]];
function shchedryk(bars, offset) {
  const out = [];
  for (let b = 0; b < bars; b++) for (const [midi, beat, len] of BAR) out.push({at: offset + (b * 3 + beat) * ST, duration: len * ST * GATE, notes: [midi], velocity: VELOCITY.melody, role: 'rhythm', bar: b, beat});
  return out;
}

/** Winter evening: a window with snow, a lamp, the paper with the title. */
function winterScene(time, {events, motion, part}, {marks = false, counter = false} = {}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  let out = wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: H - 70});
  out += nightWindow(P, narrow ? {x: 470, y: 40, w: 220, h: 260} : {x: 880, y: 40, w: 260, h: 250});
  // Slow snow behind the glass (static positions without motion).
  const flakes = Array.from({length: 18}, (_, i) => {
    const x0 = (narrow ? 480 : 892) + ((i * 37) % (narrow ? 200 : 236));
    const y0 = 52 + ((i * 53 + (motion ? time * 18 : 0)) % (narrow ? 236 : 226));
    return `<circle cx="${x0}" cy="${y0}" r="${1.6 + (i % 3) * 0.7}" fill="#fff" opacity=".85"/>`;
  }).join('');
  out += flakes + lamp(P, narrow ? {x: 120, y: 330, size: 0.8} : {x: 140, y: 250, size: 0.9});
  const sheet = narrow ? {x: 40, y: 40, w: 420, h: 250} : {x: 260, y: 40, w: 560, h: 270};
  out += paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h});
  out += `<text x="${sheet.x + 30}" y="${sheet.y + 56}" font-size="${narrow ? 34 : 32}" font-weight="800" fill="#3a2352">Щедрик</text>
    <text x="${sheet.x + 30}" y="${sheet.y + 88}" font-size="${narrow ? 19 : 17}" fill="#6b5a7a">Микола Леонтович · обробка народної щедрівки</text>`;
  // The motif as four attacks per bar; under them three large beat marks (R25).
  const first = events[0]?.at ?? 0, X = t => sheet.x + 50 + ((t - first) / (6 * ST)) * (sheet.w - 100);
  const y = sheet.y + (narrow ? 160 : 170);
  events.forEach(e => {
    if (!heardAt(e, time)) return;
    const on = soundingAt([e], time).length > 0;
    out += `<rect x="${X(e.at)}" y="${y - 12}" width="${Math.max(10, (e.duration / ST) * ((sheet.w - 100) / 6) - 4)}" height="24" rx="8" fill="${on ? '#8950db' : '#b08af7'}"/>`;
  });
  if (marks) {
    for (let b = 0; b < 6; b++) {
      const t = first + b * ST, on = time >= t && time < t + ST * 0.5;
      if (time < t - 0.01) continue;
      out += `<circle cx="${X(t) + 10}" cy="${y + 52}" r="${on ? 19 : 15}" fill="${on ? '#5b2fa6' : '#7a5bb0'}"/>`;
      if (counter) out += `<text x="${X(t) + 10}" y="${y + 59}" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">${(b % 3) + 1}</text>`;
    }
  }
  return svgFrame(P, {w: W, h: H, label: `«Щедрик», ${part.id}`}, out);
}

/** R26: the bar engraved; a bracket over the two eighths — one beat. */
function barScene(time, {events}) {
  const narrow = narrowScreen(), W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const sheet = narrow ? {x: 20, y: 30, w: 680, h: 480} : {x: 120, y: 24, w: 960, h: 350};
  const st = staff({x: sheet.x + 40, y: sheet.y + (narrow ? 190 : 140), width: sheet.w - 80, space: narrow ? 24 : 20});
  let ink = st.lines() + trebleClef(st, st.x + 8);
  // Key signature of G minor: B♭ and E♭.
  ink += accidental(-1, st.x + st.space * 4.2, st.yOf(pitch('Bb4')), st.space) + accidental(-1, st.x + st.space * 5.2, st.yOf(pitch('Eb5')), st.space);
  ink += `<text x="${st.x + st.space * 6.6}" y="${st.y + st.space * 1.6}" font-size="${st.space * 1.9}" font-weight="800" fill="#2b1d3d">3</text><text x="${st.x + st.space * 6.6}" y="${st.y + st.space * 3.6}" font-size="${st.space * 1.9}" font-weight="800" fill="#2b1d3d">4</text>`;
  const x0 = st.x + st.space * 10, step = narrow ? 120 : 170;
  const xs = [x0, x0 + step, x0 + step * 1.6, x0 + step * 2.6];
  const names = ['Bb4', 'A4', 'Bb4', 'G4'];
  const first = events[0]?.at ?? 0;
  names.forEach((n, i) => {
    const on = soundingAt(events, time).some(e => e.beat === BAR[i][1]);
    ink += note(st, pitch(n), xs[i], {kind: 'quarter', cls: on ? 'sounding' : '', showAccidental: false, stem: 'up'});
  });
  // Beam over the two eighths.
  const rx = st.space * 0.66 - 1, tip = y => y - st.space * 3.4;
  const y1 = tip(st.yOf(pitch('A4'))), y2 = tip(st.yOf(pitch('Bb4')));
  ink += `<path d="M${xs[1] + rx} ${y1} L${xs[2] + rx} ${y2}" stroke="#2b1d3d" stroke-width="${st.space * 0.45}"/>`;
  ink += barline(st, xs[3] + step * 0.7);
  let over = `<g class="interval-bracket span"><path d="M${xs[1] - 10} ${y1 - 22} V${y1 - 34} H${xs[2] + rx + 10} V${y2 - 22}" fill="none"/><text x="${(xs[1] + xs[2]) / 2 + 10}" y="${y1 - 44}" text-anchor="middle">одна доля</text></g>`;
  const beatNow = time >= first ? Math.floor((time - first) / ST) : -1;
  [0, 1, 2].forEach(b => {
    const on = beatNow >= 0 && beatNow < 6 && beatNow % 3 === b && (time - first) % ST < ST * 0.5;
    const x = b === 0 ? xs[0] : b === 1 ? (xs[1] + xs[2]) / 2 + 10 : xs[3];
    over += `<circle cx="${x}" cy="${st.bottomY + st.space * 3}" r="${on ? 17 : 13}" fill="${on ? '#5b2fa6' : '#b08af7'}"/>`;
  });
  return svgFrame(P, {w: W, h: H, label: 'Перший такт мотиву «Щедрика»: Сі♭, Ля, Сі♭, Соль'},
    wall(P, {width: W, height: H}) + paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h}) + `<g class="ink">${ink}</g>${over}`);
}

const OUTRO = [
  {id: 'R24', start: 0, end: 9, text: 'Чотири звуки — три долі.', events: shchedryk(2, 1.5), scene: (t, c) => winterScene(t, c)},
  {id: 'R25', start: 9, end: 18, text: 'Почуй рівний крок під мотивом.', events: shchedryk(2, 1.5), scene: (t, c) => winterScene(t, c, {marks: true, counter: true})},
  {id: 'R26', start: 18, end: 29, text: 'На другу долю припадають два короткі звуки.', events: shchedryk(2, 1.5), scene: barScene},
  {id: 'R27', start: 29, end: 38, text: 'Ритм змінюється, пульс залишається.', events: shchedryk(2, 1.5), scene: (t, c) => winterScene(t, c, {marks: true})}
];

export const pulseStories = {
  intro: buildStory('feel-pulse', 'intro', INTRO),
  outro: buildStory('feel-pulse', 'outro', OUTRO)
};
