// «Відчуй пульс»: wooden metronome on a shelf and a paper time line.
import {backdrop, ROOM_ART} from '../../design/atmosphere.js';
// Beats (MIDI ≥ 72 clicks) and rhythm notes (lower notes) are drawn from the very events
// the engine plays; the pendulum reaches its extreme exactly on each click.
import {metronome, metronomeWeight, pendulumAngle, timeLine} from '../../lesson-art/instruments.js';
import {wall} from '../../lesson-art/materials.js';
import {engrave} from '../../lesson-art/engraver.js';
import {REPERTOIRE, toScore} from '../../lesson-art/repertoire.js';
import {clip, score} from '../material.js';
import {svgFrame, activeAt, buildStory, sceneContext} from './common.js';

const P = 'lp';
const isBeat = e => e.notes[0] >= 72;
const fmt = s => s.toFixed(2).replace('.', ',') + ' с';

function bpmOf(beats) {
  if (beats.length < 2) return 80;
  return Math.round(60 / ((beats.at(-1) - beats[0]) / (beats.length - 1)));
}

function shelf(w, y) {
  return `<rect x="0" y="${y}" width="${w}" height="18" fill="url(#${P}-walnut)"/><rect x="0" y="${y}" width="${w}" height="18" fill="url(#${P}-grain)"/><rect x="0" y="${y + 18}" width="${w}" height="10" fill="#3c2414" opacity=".18"/>`;
}

/**
 * Practice art. `visual: false` keeps the drawing still (guided steps without a visual aid):
 * the pendulum does not move and marks do not appear one by one.
 */
export function pulseArt({events = [], time = Infinity, sounding = false, motion = true, visual = true, taps = []}) {
  const beats = events.filter(isBeat).map(e => e.at);
  const notes = events.filter(e => !isBeat(e));
  const bpm = bpmOf(beats), now = visual && Number.isFinite(time) ? time : null;
  const angle = motion && visual && sounding ? pendulumAngle(beats, time) : 0;
  const span = Math.max(3, ...events.map(e => e.at + e.duration)) + .3;
  const lanes = [{label: 'ПУЛЬС', marks: beats.map((at, i) => ({at, kind: 'beat', text: String(i + 1)}))}];
  if (notes.length) lanes.push({label: 'РИТМ', marks: notes.map(e => ({at: e.at, len: e.duration, kind: 'note'}))});
  if (taps.length) lanes[0].marks.push(...taps.map(at => ({at, kind: 'tap'})));
  const bracket = beats.length > 1 ? [beats[0], beats[1], fmt(beats[1] - beats[0])] : null;
  return svgFrame(P, {w: 1200, h: 400, label: `Метроном ${bpm} ударів за хвилину і стрічка часу`},
    wall(P, {width: 1200, height: 400}) + shelf(1200, 340)
    + metronome(P, {x: 190, base: 334, h: 290, w: 190}, {angle, weight: metronomeWeight(bpm), label: ''})
    + `<text x="190" y="382" text-anchor="middle" font-size="18" font-weight="800">${bpm} ударів за хвилину</text>`
    + timeLine(P, {x: 380, y: 50, w: 790, h: notes.length ? 270 : 210, seconds: span, lanes, now, bracket, title: 'ЧАС · кожна риска — одна доля'}));
}

// ---------------- stories ----------------

const steady = () => clip('feel-pulse', 'steady');
const cue = (at, sc, name) => ({at, score: sc, name});

function storyFrame(inner, label) {
  // The story room is the author's concept 35; the metronome and time line stay programmatic.
  const room = backdrop(P, ROOM_ART.pulse, {width: 1200, height: 620, deskY: 560, veil: {cx: '62%', cy: '38%', r: '48%', opacity: .78}});
  return svgFrame(P, {w: 1200, h: 620, label}, room + inner);
}

/** Beat and note lanes for the cues of a scene, on one seconds scale. */
function lanesFor(ctx, {pulseLabel = 'ПУЛЬС', fadeAfter = null} = {}) {
  const lanes = [];
  ctx.cues.forEach(c => {
    const t0 = c.offset;
    const beats = c.events.filter(isBeat), notes = c.events.filter(e => !isBeat(e));
    if (beats.length) lanes.push({label: pulseLabel, marks: beats.map((e, i) => ({at: e.at - t0, kind: fadeAfter !== null && e.at - t0 >= fadeAfter ? 'intro' : 'beat', text: String(i % 4 + 1)}))});
    if (notes.length) lanes.push({label: 'РИТМ', marks: notes.map(e => ({at: e.at - t0, len: e.duration, kind: 'note'}))});
  });
  return lanes;
}

function introScenes() {
  const rhythm = clip('feel-pulse', 'rhythm'), pulseRhythm = clip('feel-pulse', 'pulse_rhythm'), fades = clip('feel-pulse', 'pulse_fades');
  const irregular = clip('feel-pulse', 'irregular');
  const metro = (ctx, geo, {still = false} = {}) => {
    const c = ctx.cues.find(q => q.started && q.local < q.events.at(-1).at - q.offset + 1) || ctx.cues[0];
    const beats = c ? c.events.filter(isBeat).map(e => e.at) : [];
    const angle = ctx.motion && !still && ctx.sounding ? pendulumAngle(beats, ctx.time) : 0;
    return metronome(P, geo, {angle, weight: metronomeWeight(80)});
  };
  return [
    {text: 'Відчуй рух музики', duration: 5, cues: [cue(.4, steady(), 'steady')],
      draw: ctx => storyFrame(metro(ctx, {x: 600, base: 556, h: 470, w: 300}) + `<text x="600" y="606" text-anchor="middle" font-size="22" font-weight="800">80 ударів за хвилину</text>`, 'Дерев’яний метроном')},
    {text: 'Раз. Два. Три. Чотири.', duration: 8, cues: [cue(.8, steady()), cue(4.3, steady())],
      draw: ctx => {
        const c = ctx.cues.filter(q => q.started).at(-1) || ctx.cues[0];
        const lanes = [{label: 'ПУЛЬС', marks: c.events.map((e, i) => ({at: e.at - c.offset, kind: 'beat', text: String(i + 1)}))}];
        return storyFrame(metro(ctx, {x: 190, base: 556, h: 380, w: 240})
          + timeLine(P, {x: 380, y: 140, w: 780, h: 230, seconds: 4, lanes, now: c.local, bracket: [0, .75, 'одна доля · 0,75 с'], title: 'ЧАС'}), 'Чотири долі на стрічці часу');
      }},
    {text: 'А якщо проміжки зміняться?', duration: 9, cues: [cue(.5, steady()), cue(4.5, irregular)],
      draw: ctx => {
        const rows = ctx.cues.map((c, k) => {
          const marks = c.events.map((e, i) => ({at: e.at - c.offset, kind: 'beat', text: String(i + 1)}));
          const gaps = c.events.slice(1).map((e, i) => {
            const a = c.events[i].at - c.offset, b = e.at - c.offset;
            return `<text x="${120 + (a + b) / 2 * 260}" y="${k ? 520 : 290}" text-anchor="middle" font-size="17" font-weight="800" fill="${k ? '#b95146' : '#4a2392'}">${fmt(b - a)}</text>`;
          }).join('');
          return timeLine(P, {x: 60, y: k ? 330 : 100, w: 1080, h: 180, seconds: 4, lanes: [{label: k ? 'НЕРІВНО' : 'РІВНО', marks}], now: c.started ? c.local : -1}) + (c.started ? gaps : '');
        }).join('');
        return storyFrame(rows, 'Рівні й нерівні проміжки');
      }},
    {text: 'Пульс — рівномірна послідовність долей.', detail: 'Кожен проміжок однаковий.', duration: 9, cues: [cue(1, steady()), cue(5, steady())],
      draw: ctx => {
        const c = ctx.cues.filter(q => q.started).at(-1) || ctx.cues[0];
        const marks = c.events.map((e, i) => ({at: e.at - c.offset, kind: 'beat', text: String(i + 1)}));
        const spans = [0, 1, 2].map(i => `<g class="interval-bracket"><path d="M${200 + i * 300} 420 v10 H${200 + (i + 1) * 300 - 8} v-10" fill="none"/><text x="${200 + i * 300 + 146}" y="458" text-anchor="middle">0,75 с</text></g>`).join('');
        return storyFrame(timeLine(P, {x: 140, y: 170, w: 960, h: 230, seconds: 3.2, lanes: [{label: 'ПУЛЬС', marks}], now: c.local})
          + spans, 'Рівні проміжки пульсу');
      }},
    {text: 'Ритм змінюється. Пульс залишається.', duration: 13, cues: [cue(1, rhythm), cue(5, pulseRhythm), cue(9, pulseRhythm)],
      draw: ctx => {
        const c = ctx.cues.filter(q => q.started).at(-1) || ctx.cues[0];
        const written = rhythm.events.map(e => ({at: e.at / .75, duration: e.duration / .75, value: e.duration / .75, notes: e.notes}));
        const active = activeAt(c.events.filter(e => !isBeat(e)), ctx.time, ctx.sounding);
        const sheet = engrave({events: written, meter: [4, 4], x: 160, y: 70, width: 880, space: 15, cls: i => active.includes(i) ? 'sounding' : ''});
        const lanes = lanesFor({cues: [c]});
        return storyFrame(`<g filter="url(#${P}-shadow)"><rect x="120" y="30" width="960" height="150" rx="10" fill="url(#${P}-paper)"/></g>${sheet.svg}`
          + timeLine(P, {x: 120, y: 210, w: 960, h: 300, seconds: 3.6, lanes, now: c.local, title: 'Ті самі звуки на стрічці часу'}), 'Ритм і пульс на двох доріжках');
      }},
    {text: 'Пульс можна відчувати без метронома.', detail: 'Клацання зникає після першого такту, а долі тривають.', duration: 12, cues: [cue(1, fades)],
      draw: ctx => {
        const c = ctx.cues[0];
        const lanes = lanesFor(ctx, {fadeAfter: 3});
        const fadeOut = c.local > 3 ? Math.max(.25, 1 - (c.local - 3) / 2) : 1;
        return storyFrame(`<g opacity="${fadeOut}">${metro(ctx, {x: 150, base: 556, h: 300, w: 190}, {still: c.local > 3})}</g>`
          + timeLine(P, {x: 300, y: 120, w: 880, h: 300, seconds: 9.4, lanes, now: c.local, title: 'Світлі риски — долі, які ти відчуваєш без клацання'}), 'Пульс без метронома');
      }},
    {text: 'Тепер відчуй його самостійно.', duration: 8, cues: [],
      draw: () => storyFrame(metronome(P, {x: 600, base: 556, h: 420, w: 270}, {angle: 0, weight: metronomeWeight(80)}), 'Метроном у спокої')}
  ];
}

function outroScenes() {
  const ex = REPERTOIRE.shchedryk;
  const full = toScore(ex.staves, ex.bpm);
  const oneBar = toScore({treble: ex.staves.treble.slice(0, 4)}, ex.bpm);
  const withPulse = () => {
    const k = 60 / ex.bpm;
    const clicks = Array.from({length: 12}, (_, i) => ({at: i * k, duration: .08, notes: [84], velocity: 60 / 127}));
    return score([...full.score.events, ...clicks], full.score.duration);
  };
  const page = (ctx, {bars = 4, pulse = false, numbers = false, quiet = false} = {}) => {
    const c = ctx.cues.filter(q => q.started).at(-1) || ctx.cues[0];
    const melody = c ? c.events.filter(e => !isBeat(e)) : [];
    const active = quiet ? [] : activeAt(melody, ctx.time, ctx.sounding);
    const events = ex.staves.treble.slice(0, bars * 4);
    const sheet = engrave({events, meter: ex.meter, x: 130, y: 120, width: 940, space: 17, finalBar: false, cls: i => active.includes(i) ? 'sounding' : ''});
    let extra = '';
    if (pulse || numbers) {
      const local = c ? c.local : -1, beat = 60 / ex.bpm;
      for (let b = 0; b < bars * 3; b++) {
        const x = sheet.xAt(b), on = local >= b * beat && local < b * beat + beat * .45;
        extra += `<line x1="${x}" x2="${x}" y1="300" y2="330" stroke="${on ? '#8950db' : '#5b2fa6'}" stroke-width="${on ? 7 : 4}" stroke-linecap="round" opacity="${local >= b * beat || !ctx.sounding ? 1 : .3}"/>`;
        if (numbers) extra += `<text x="${x}" y="362" text-anchor="middle" font-size="${on ? 26 : 20}" font-weight="800" fill="${on ? '#8950db' : '#4a2392'}">${b % 3 + 1}</text>`;
      }
      extra += `<text x="130" y="320" font-size="14" font-weight="800" fill="#6b5a7a">ДОЛІ</text>`;
    }
    return storyFrame(`<g filter="url(#${P}-shadow)"><rect x="90" y="40" width="1020" height="${pulse || numbers ? 350 : 290}" rx="8" fill="url(#${P}-paper)"/></g>
      <text x="130" y="84" class="title-text" font-size="26" fill="#3a2352">${ex.title}</text>
      <text x="1070" y="84" text-anchor="end" font-size="16" fill="#6b5a7a">${ex.composer}</text>${sheet.svg}${extra}
      <text x="130" y="${pulse || numbers ? 420 : 360}" font-size="14" fill="#7d6a55">${ex.status}</text>`, 'Нотний запис мотиву «Щедрика»');
  };
  return [
    {text: 'Щедрик · Микола Леонтович', detail: 'Українська щедрівка в обробці для хору.', duration: 4, cues: [], draw: ctx => page(ctx, {quiet: true})},
    {text: 'Послухай мотив.', duration: 9, cues: [cue(0, full.score, 'shchedryk')], draw: ctx => page(ctx)},
    {text: 'Чотири звуки. Три долі.', detail: 'Другий і третій звуки ділять одну долю навпіл.', duration: 7, cues: [cue(1, oneBar.score, 'motif')],
      draw: ctx => {
        const c = ctx.cues[0], active = activeAt(c.events, ctx.time, ctx.sounding);
        const sheet = engrave({events: ex.staves.treble.slice(0, 4), meter: ex.meter, x: 300, y: 150, width: 600, space: 24, finalBar: false, cls: i => active.includes(i) ? 'sounding' : ''});
        const beat = 60 / ex.bpm;
        const marks = [0, 1, 2].map(b => {
          const x = sheet.xAt(b), on = c.local >= b * beat && c.local < (b + 1) * beat;
          return `<line x1="${x}" x2="${x}" y1="380" y2="420" stroke="${on ? '#8950db' : '#5b2fa6'}" stroke-width="6" stroke-linecap="round"/><text x="${x}" y="456" text-anchor="middle" font-size="24" font-weight="800" fill="#4a2392">${b + 1}</text>`;
        }).join('');
        const share = `<g class="interval-bracket"><path d="M${sheet.xAt(1) - 14} 365 v-10 H${sheet.xAt(1.5) + 14} v10" fill="none"/><text x="${(sheet.xAt(1) + sheet.xAt(1.5)) / 2}" y="345" text-anchor="middle">одна доля</text></g>`;
        return storyFrame(`<g filter="url(#${P}-shadow)"><rect x="240" y="60" width="720" height="430" rx="8" fill="url(#${P}-paper)"/></g>${sheet.svg}${marks}${share}`, 'Один такт мотиву: чотири звуки на три долі');
      }},
    {text: 'Пульс і ритм — різні шари.', detail: 'Риски внизу — рівні долі; ноти вгорі — ритм мелодії.', duration: 10, cues: [cue(1, withPulse(), 'pulse')], draw: ctx => page(ctx, {pulse: true})},
    {text: 'Відчуй три рівномірні долі.', duration: 10, cues: [cue(1, withPulse(), 'pulse')], draw: ctx => page(ctx, {numbers: true})},
    {text: 'Тепер послухай без позначень.', duration: 9, cues: [cue(.5, full.score)], draw: ctx => page(ctx, {quiet: true})},
    {text: 'Ти чуєш рівномірний рух усередині музики.', duration: 5, cues: [], draw: ctx => page(ctx, {quiet: true})}
  ];
}

export const pulseStories = {
  intro: () => buildStory('intro', 'feel-pulse', introScenes(), score),
  outro: () => buildStory('outro', 'feel-pulse', outroScenes(), score)
};

export function pulseStoryScene(p, time, opts) {
  return p.draw(sceneContext(p, time, opts));
}
