// Illustrated entry vignettes for «Відкриття»: each space gets its own small room and a
// real object (score on a stand, keyboard, metronome, notebook), drawn with the same
// design system as the lessons. Notation is engraved from real events, never invented.

import {materials, spiralNotebook} from '../lesson-art/materials.js';
import {room, surface} from './atmosphere.js';
import {keyboard} from '../lesson-art/keyboard.js';
import {metronome} from '../lesson-art/instruments.js';
import {engrave} from '../lesson-art/engraver.js';
import {REPERTOIRE} from '../lesson-art/repertoire.js';

const W = 560, H = 240, TOP = 178;

function frame(p, label, inner) {
  return `<svg class="vignette" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">
    ${materials(p)}${room(p, {width: W, height: TOP})}${surface(p, {width: W, height: H, top: TOP})}${inner}</svg>`;
}

/** Music: the first bar of «Щедрик» (Leontovych) on a sheet resting on a lacquer music desk. */
function music() {
  const p = 'em';
  const ex = REPERTOIRE.shchedryk;
  const bar = ex.staves.treble.filter(e => e.at < 3);
  const out = engrave({events: bar, meter: ex.meter, x: 138, y: 78, width: 290, space: 9, bars: 1, finalBar: false});
  return frame(p, 'Перший такт «Щедрика» на пюпітрі', `
    <g filter="url(#${p}-shadow)"><rect x="120" y="34" width="320" height="140" rx="6" fill="url(#${p}-paper)"/></g>
    <text x="140" y="60" font-size="15" font-weight="700" fill="#3A2352" class="title-text">Щедрик</text>
    <g class="ink">${out.svg}</g>
    <rect x="96" y="168" width="368" height="18" rx="6" fill="url(#${p}-lacquer)"/>
    <rect x="96" y="168" width="368" height="4" rx="2" fill="#D9C6F2" opacity=".5"/>`);
}

/** Games: a keyboard with three keys lit along a glowing path, as in «Слід мелодії». */
function games() {
  const p = 'eg';
  const kb = keyboard(p, {x: 110, y: 120, width: 340, height: 92, low: 60, high: 72, labels: false});
  const lit = [60, 64, 67];
  const pts = lit.map((m, i) => [kb.centerOf(m), 92 - i * 22]);
  const path = `M${pts.map(q => q.join(' ')).join(' L')}`;
  return frame(p, 'Клавіатура з трьома підсвіченими клавішами і слідом мелодії', `
    <path d="${path}" fill="none" stroke="#2E9A9A" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
    ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#FFFFFF" stroke="#2E9A9A" stroke-width="3"/>`).join('')}
    ${kb.svg({sounding: lit})}`);
}

/** Trainer: a wooden metronome (wood belongs to the object) and four even beats. */
function trainer() {
  const p = 'et';
  const ticks = [0, 1, 2, 3].map(i => `<rect x="${300 + i * 46}" y="96" width="6" height="${i === 0 ? 44 : 32}" rx="3" fill="#8950DB" opacity="${i === 0 ? 1 : .7}"/>`).join('');
  return frame(p, 'Метроном і чотири рівні долі', `
    ${metronome(p, {x: 190, base: 196, h: 160, w: 96}, {angle: -14, weight: .5, scale: false})}
    <rect x="286" y="84" width="200" height="70" rx="12" fill="#FFFDF9" opacity=".92"/>
    <path d="M296 140 H476" stroke="#CDBFE4" stroke-width="2"/>${ticks}`);
}

/** Experiments: a spiral notebook with a short motif engraved on its page. */
function experiments() {
  const p = 'ex';
  const motif = [60, 64, 67, 64].map((m, i) => ({at: i, duration: 1, notes: [m]}));
  const out = engrave({events: motif, meter: [4, 4], x: 196, y: 86, width: 230, space: 9, bars: 1, finalBar: false});
  return frame(p, 'Нотний зошит із власним мотивом', `
    ${spiralNotebook(p, {x: 170, y: 34, width: 280, height: 140})}
    <g class="ink">${out.svg}</g>
    <g transform="translate(398 150) rotate(-18)"><rect x="0" y="-5" width="110" height="10" rx="2" fill="#A77FE4"/><path d="M110 -5 L130 0 L110 5Z" fill="#E8C9A0"/></g>`);
}

const KINDS = {music, games, trainer, experiments};
export const exploreVignette = kind => (KINDS[kind] || music)();
