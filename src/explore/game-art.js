// Explore → Games: one composed scene per game, and the demo that plays inside it.
//
// Each scene is a small still life on paper and wood, with the game's real material on it:
// notes on a staff for the sound trail and the detective, a metronome and beat marks for the
// pulse, sound cards for the memory game. `step` is the demo state; the demo player advances
// it on the audio clock, so what lights up is what is sounding.
//
// Demo material (C major, the app's own motifs):
//   trail      До4 Мі4 Мі4 Ре4 → up, same, down
//   pulse      four count-in clicks, four with the metronome, four marks the player taps alone
//   memory     two pairs of motifs on four cards; the demo opens 1 and 3 — a pair
//   detective  A: До Мі Соль Мі · B: До Мі Ля Мі — the third note changed

import {materials, paperSheet} from '../lesson-art/materials.js';
import {staff, note, trebleClef, pitch} from '../lesson-art/notation.js';
import {metronome} from '../lesson-art/instruments.js';

const W = 640, H = 300;
const INK = '#2b1d3d', ACCENT = '#8950DB', SOFT = '#E9D9FF', GOLD = '#c9932f';

function frame(p, label, body) {
  return `<svg class="lesson-svg game-scene" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
    ${materials(p)}
    <rect width="${W}" height="${H}" fill="#f6f0e6"/>
    <rect y="${H - 62}" width="${W}" height="62" fill="url(#${p}-desk)"/><rect y="${H - 62}" width="${W}" height="62" fill="url(#${p}-grain)"/>
    <rect y="${H - 64}" width="${W}" height="4" fill="#fff" opacity=".35"/>
    ${body}
  </svg>`;
}

const arrow = (x, y, direction, on) => {
  const color = on ? ACCENT : '#cdbfdc';
  if (direction === 0) return `<path d="M${x - 14} ${y} H${x + 12} M${x + 5} ${y - 6} L${x + 13} ${y} L${x + 5} ${y + 6}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Up: from lower left to upper right; down: from upper left to lower right; head at the end.
  const up = direction > 0, y1 = up ? y + 10 : y - 10, y2 = up ? y - 10 : y + 10;
  const headY = up ? y2 + 11 : y2 - 11;
  return `<path d="M${x - 12} ${y1} L${x + 10} ${y2} M${x - 1} ${y2} L${x + 10} ${y2} L${x + 10} ${headY}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
};

export const TRAIL_DEMO = {notes: ['C4', 'E4', 'E4', 'D4'], answer: [1, 0, -1]};

/** step: −1 still; 0..3 — note sounding; 4 — all arrows shown. */
function trailScene(p, step) {
  const sheet = paperSheet(p, {x: 70, y: 26, width: 500, height: 210, rotate: -1.2});
  const st = staff({x: 110, y: 82, width: 420, space: 14});
  const xs = [220, 300, 380, 460];
  const notes = TRAIL_DEMO.notes.map((n, i) => note(st, pitch(n), xs[i], {cls: i === step ? 'is-sounding' : ''})).join('');
  const glow = step >= 0 && step < 4 ? `<circle cx="${xs[step]}" cy="${st.yOf(pitch(TRAIL_DEMO.notes[step]))}" r="17" fill="${SOFT}"/>` : '';
  const arrows = TRAIL_DEMO.answer.map((dir, i) => arrow((xs[i] + xs[i + 1]) / 2, 198, dir, step > i + 1 || step >= 4 || step === -1)).join('');
  return frame(p, 'Нотний аркуш: чотири звуки й стрілки переходів між ними — угору, на місці, униз', `${sheet}${glow}
    <g class="ink">${st.lines()}${trebleClef(st, st.x + 6)}${notes}</g>${arrows}`);
}

/** step: −1 still; 0..11 — beat; beats 0–3 count-in, 4–7 with click, 8–11 tapped alone. */
function pulseScene(p, step) {
  const swing = step < 0 ? 0 : step % 2 ? 18 : -18;
  const mark = i => {
    const x = 160 + i * 36, y = 200, on = i === step, phase = i < 4 ? 'count' : i < 8 ? 'click' : 'alone';
    const fill = on ? ACCENT : phase === 'alone' ? '#fff' : phase === 'count' ? '#efe3d1' : SOFT;
    const stroke = phase === 'alone' ? ACCENT : '#b9a6cf';
    return `<circle cx="${x}" cy="${y}" r="${on ? 13 : 10}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${phase === 'alone' ? 'stroke-dasharray="4 3"' : ''}/>`;
  };
  const labels = `<text x="214" y="246" text-anchor="middle" font-size="19" fill="#4F3F66">відлік</text>
    <text x="358" y="246" text-anchor="middle" font-size="19" fill="#4F3F66">з метрономом</text>
    <text x="502" y="246" text-anchor="middle" font-size="19" font-weight="700" fill="${ACCENT}">самостійно</text>`;
  return frame(p, 'Метроном і дванадцять позначок долі: відлік, разом із метрономом, далі самостійно', `
    ${metronome(p, {x: 70, base: 236, h: 170, w: 84}, {angle: swing, weight: .5})}
    <path d="M150 200 H594" stroke="#d9cbb8" stroke-width="3"/>${Array.from({length: 12}, (_, i) => mark(i)).join('')}${labels}`);
}

/** step: −1 still; 0 — card 1 open; 1 — cards 1 and 3 open (a pair). */
function memoryScene(p, step) {
  const card = (i, x) => {
    const open = (step >= 0 && i === 0) || (step >= 1 && i === 2), pair = step >= 1 && (i === 0 || i === 2);
    const face = open
      ? `<rect x="${x}" y="70" width="104" height="140" rx="14" fill="#fffdf8" stroke="${pair ? GOLD : ACCENT}" stroke-width="${pair ? 4 : 2.5}"/>
         <path d="M${x + 22} 140 q10 -26 20 0 t20 0 t20 0" fill="none" stroke="${ACCENT}" stroke-width="4" stroke-linecap="round"/>`
      : `<rect x="${x}" y="70" width="104" height="140" rx="14" fill="url(#${p}-lacquer)"/>
         <rect x="${x + 10}" y="80" width="84" height="120" rx="9" fill="none" stroke="#B08AF7" stroke-opacity=".5"/>
         <text x="${x + 52}" y="150" text-anchor="middle" font-size="22" fill="#E9D9FF">♪</text>`;
    return `<g transform="rotate(${[-4, 2, -1, 3][i]} ${x + 52} 140)"><rect x="${x + 4}" y="76" width="104" height="140" rx="14" fill="#000" opacity=".12"/>${face}</g>`;
  };
  return frame(p, 'Чотири звукові картки на столі; дві відкриті картки звучать однаково — це пара', [0, 1, 2, 3].map(i => card(i, 70 + i * 132)).join(''));
}

export const DETECTIVE_DEMO = {a: ['C4', 'E4', 'G4', 'E4'], b: ['C4', 'E4', 'A4', 'E4'], changed: 2};

/** step: −1 still; 0..3 — A note; 4..7 — B note; 8 — the changed note marked. */
function detectiveScene(p, step) {
  const sheet = paperSheet(p, {x: 60, y: 20, width: 520, height: 220, rotate: .8});
  const row = (names, y, label, offset) => {
    const st = staff({x: 150, y, width: 380, space: 11});
    const xs = [250, 320, 390, 460];
    const notes = names.map((n, i) => note(st, pitch(n), xs[i], {cls: step === offset + i ? 'is-sounding' : ''})).join('');
    const mark = offset === 4 && step >= 8 ? `<circle cx="${xs[DETECTIVE_DEMO.changed]}" cy="${st.yOf(pitch(names[DETECTIVE_DEMO.changed]))}" r="16" fill="none" stroke="${GOLD}" stroke-width="3.5"/>` : '';
    const glow = step >= offset && step < offset + 4 ? `<circle cx="${xs[step - offset]}" cy="${st.yOf(pitch(names[step - offset]))}" r="14" fill="${SOFT}"/>` : '';
    return `${glow}<g class="ink">${st.lines()}${trebleClef(st, st.x + 4)}${notes}</g>${mark}
      <text x="112" y="${y + 28}" font-size="22" font-weight="800" fill="${INK}">${label}</text>`;
  };
  return frame(p, 'Дві мелодії A і B на нотному аркуші; у B змінено третій звук', `${sheet}${row(DETECTIVE_DEMO.a, 60, 'A', 0)}${row(DETECTIVE_DEMO.b, 150, 'B', 4)}`);
}

const SCENES = {trail: trailScene, pulse: pulseScene, memory: memoryScene, detective: detectiveScene};

export function gameScene(id, step = -1) {
  return SCENES[id] ? SCENES[id](`game-${id}`, step) : '';
}

const midiOf = name => ({C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69}[name]);

/**
 * Demo audio and a map from each audio event to the scene step it shows.
 * Returns {score: {events, duration}, steps: number[] (per event), last: final step}.
 */
export function gameDemo(id) {
  const ev = (at, midi, duration = .5, velocity = .62) => ({at, duration, notes: [midi], velocity});
  if (id === 'trail') {
    const events = TRAIL_DEMO.notes.map((n, i) => ev(i * .7, midiOf(n), .6));
    return {score: {events, duration: 3.2}, steps: [0, 1, 2, 3], last: 4};
  }
  if (id === 'pulse') {
    const beat = 60 / 88, events = Array.from({length: 8}, (_, i) => ev(i * beat, i % 4 === 0 ? 84 : 79, .08, i < 4 ? .55 : .45));
    // Beats 8–11 are silent on purpose: in the game the player taps them alone.
    // The scene follows the clock (elapsed / beat), so the silent beats still light up.
    return {score: {events, duration: 12 * beat + .2}, steps: [0, 1, 2, 3, 4, 5, 6, 7], last: -1, beat};
  }
  if (id === 'memory') {
    const motif = start => [ev(start, 64, .3), ev(start + .32, 67, .3), ev(start + .64, 64, .5)];
    const events = [...motif(0), ...motif(1.6)];
    return {score: {events, duration: 2.8}, steps: [0, 0, 0, 1, 1, 1], last: 1};
  }
  if (id === 'detective') {
    const events = [...DETECTIVE_DEMO.a.map((n, i) => ev(i * .55, midiOf(n), .5)), ...DETECTIVE_DEMO.b.map((n, i) => ev(2.8 + i * .55, midiOf(n), .5))];
    return {score: {events, duration: 5.4}, steps: [0, 1, 2, 3, 4, 5, 6, 7], last: 8};
  }
  return null;
}
