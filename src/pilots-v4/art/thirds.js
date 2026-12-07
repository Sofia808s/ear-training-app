/**
 * «Терції»: teaching pictures for the practice steps.
 *
 * Artistic layer: a manuscript sheet and a piano keyboard on the lesson desk.
 * Teaching layer: the two notes spelled as a third (letters two steps apart:
 * До–Мі♭, never До–Ре♯), the bracket between exactly those two noteheads,
 * names under the staff and the same two keys on the keyboard. Semitones are
 * only an auxiliary caption after the answer (never a counting task).
 */
import {wall, desk, paperSheet} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {engrave, noteSpan} from '../../lesson-art/engraver.js';
import {staff, trebleClef, note, chord, intervalBracket, ukName, pitch} from '../../lesson-art/notation.js';
import {svgFrame, spellThird, nameOf} from '../../pilots-v1/art/common.js';
import {narrowScreen} from './pulse.js';

const P = 'v4t';
export const THIRD_NAME = {3: 'мала терція', 4: 'велика терція'};
const SEMI = {3: '3 півтони', 4: '4 півтони'};
const clamp = x => Math.max(0, Math.min(1, x));
const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

function keyRange(notes) {
  const low = Math.min(...notes), high = Math.max(...notes);
  let from = low - 2;
  while (![0, 5].includes(((from % 12) + 12) % 12)) from--;
  let to = Math.max(high + 2, from + 12);
  while (![4, 11].includes(((to % 12) + 12) % 12)) to++;
  return [from, to];
}

/**
 * One third on the page and on the keyboard.
 * @param {number[]} notes  [first, second] in playing order
 * @param {boolean} harmonic both together
 * @param {object} frame    engine frame {time, active, events} or null for a still picture
 * @param {boolean} reveal  bracket, names and keyboard arc (after hearing in the lab, after the answer in practice)
 * @param {number[]} from   previous pair: the moving note travels from its old place before the sound (lab)
 * @param {number} lead     seconds of movement before the first attack (lab)
 */
export function thirdPicture({notes, harmonic = false, frame = null, reveal = true, from = null, lead = 0, caption = ''}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const events = frame?.events ?? [];
  const heardAt = at => time === null || time >= at - 0.01;
  const t1 = events[0]?.at ?? lead, t2 = harmonic ? t1 : (events[1]?.at ?? lead + 0.8);
  const heard = [heardAt(t1), heardAt(t2)];
  const active = frame?.active ?? [];
  const on = i => (harmonic ? active.length > 0 : active.includes(i));

  const [p1, p2] = spellThird(notes[0], notes[1]);
  const size = Math.abs(notes[1] - notes[0]);
  const sheet = narrow ? {x: 20, y: 16, w: 680, h: 270} : {x: 40, y: 18, w: 640, h: 364};
  const st = staff({x: sheet.x + 40, y: sheet.y + (narrow ? 84 : 116), width: sheet.w - 80, space: narrow ? 22 : 21});
  const x1 = st.x + (harmonic ? 260 : 190), x2 = st.x + (harmonic ? 260 : 360);
  let ink = st.lines() + trebleClef(st, st.x + 8);
  let moving = '';
  // Movement before the sound: only the note that changes travels, the other stays (T08, T09).
  const changed = from ? [from[0] !== notes[0], from[1] !== notes[1]] : [false, false];
  const k = time === null ? 1 : ease(clamp((time + 0) / Math.max(0.01, lead)));
  if (!harmonic) {
    [p1, p2].forEach((p, i) => {
      const x = i ? x2 : x1;
      if (changed[i] && k < 1) {
        const old = spellThird(from[0], from[1])[i];
        const y = st.yOf(old) + (st.yOf(p) - st.yOf(old)) * k;
        moving += `<g class="ink"><ellipse class="head" cx="${x}" cy="${y}" rx="${st.space * 0.66}" ry="${st.space * 0.47}" transform="rotate(-18 ${x} ${y})" style="stroke:#8950db"/></g>`;
        return;
      }
      if (heard[i] || changed[i] || (from && !changed[i])) ink += note(st, p, x, {kind: 'half', cls: on(i) ? 'sounding' : ''});
    });
  } else if (heard[0]) {
    ink += chord(st, [p1, p2].sort((a, b) => a.step - b.step), x1, {kind: 'half', cls: on(0) ? 'sounding' : '', stem: 'up'});
  }
  const ready = reveal && heard[1] && k >= 1 && !(frame && active.length && time !== null && !harmonic && time < t2);
  const low = p1.step < p2.step ? p1 : p2, high = p1.step < p2.step ? p2 : p1;
  const bracket = ready ? intervalBracket(st, low, high, (harmonic ? x1 : x2) + st.space * 1.6, THIRD_NAME[size] || '') : '';
  const nameY = Math.max(st.bottomY + st.space * 3, st.yOf(low) + st.space * 2.4);
  const label = (p, x) => `<text x="${x}" y="${nameY}" text-anchor="middle" font-size="${narrow ? 24 : 18}" font-weight="800" fill="#4a2f72">${ukName(p)}</text>`;
  const names = ready ? (harmonic ? label(low, x1).replace(ukName(low), `${ukName(low)} + ${ukName(high)}`) : label(p1, x1) + label(p2, x2)) : '';

  const [lo, hi] = keyRange(notes);
  const kb = keyboard(P, narrow ? {x: 60, y: 330, width: 600, height: 200, low: lo, high: hi} : {x: 720, y: 150, width: 440, height: 190, low: lo, high: hi});
  const sounding = notes.filter((n, i) => on(i));
  const labelled = [];
  for (let m = lo; m <= hi; m++) if (m % 12 === 0 || (ready && notes.includes(m))) labelled.push(m);
  const keys = kb.svg({sounding, marked: notes.filter((n, i) => heard[i] || ready), labelled});
  let arc = '';
  if (ready) {
    const a = kb.centerOf(Math.min(...notes)), b = kb.centerOf(Math.max(...notes)), y = kb.topY - 22, mid = (a + b) / 2;
    arc = `<g class="interval-bracket quiet"><path d="M${a} ${y} Q${mid} ${y - 40} ${b} ${y}" fill="none"/><text x="${mid}" y="${y - 30}" text-anchor="middle" font-size="16">${SEMI[size] || ''}</text></g>`;
  }
  const title = caption ? `<text x="${sheet.x + 30}" y="${sheet.y + 40}" class="title-text" font-size="${narrow ? 26 : 21}" fill="#3a2352">${caption}</text>` : '';
  return svgFrame(P, {w: W, h: H, label: ready ? `${ukName(p1)}–${ukName(p2)}: ${THIRD_NAME[size]}` : 'Нотний стан і клавіатура'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: H - 100})
    + paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h}) + title
    + `<g class="ink">${ink}</g>${moving}${bracket}${names}${keys}${arc}`);
}

/** Two pairs side by side (guided comparison), brackets after the whole comparison was heard. */
export function pairsPicture(pairs, {frame = null, heardAll = false, reveal = false, labels = ['Перша', 'Друга']}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const st = staff({x: 90, y: 140, width: W - 180, space: narrow ? 20 : 20});
  const w = (st.width - 70) / pairs.length;
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  pairs.forEach((pair, m) => {
    const x0 = st.x + 70 + m * w;
    if (m) ink += `<line class="barline" x1="${x0}" x2="${x0}" y1="${st.y}" y2="${st.bottomY}"/>`;
    const [a, b] = spellThird(pair.notes[0], pair.notes[1]);
    const events = frame?.events?.slice(m * 2, m * 2 + 2) ?? [];
    const heard = i => time === null || (events[i] && time >= events[i].at - 0.01);
    const lit = i => frame?.active?.includes(m * 2 + i);
    over += `<text x="${x0 + w / 2}" y="${st.y - 44}" text-anchor="middle" font-size="${narrow ? 26 : 20}" font-weight="800" fill="#5b2fa6">${labels[m]}</text>`;
    if (heard(0)) ink += note(st, a, x0 + w * 0.32, {kind: 'half', cls: lit(0) ? 'sounding' : ''});
    if (heard(1)) ink += note(st, b, x0 + w * 0.64, {kind: 'half', cls: lit(1) ? 'sounding' : ''});
    if (heardAll || reveal) {
      const low = a.step < b.step ? a : b, high = a.step < b.step ? b : a;
      over += intervalBracket(st, low, high, x0 + w * 0.64 + 26, reveal ? THIRD_NAME[Math.abs(pair.notes[1] - pair.notes[0])] : '');
    }
    if (reveal) over += `<text x="${x0 + w / 2}" y="${st.bottomY + 74}" text-anchor="middle" font-size="${narrow ? 24 : 19}" font-weight="800" fill="#4a2f72">${ukName(a)}–${ukName(b)}</text>`;
  });
  return svgFrame(P, {w: W, h: H, label: 'Дві пари звуків на нотному стані'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: 320})
    + paperSheet(P, {x: 40, y: 30, width: W - 80, height: 330}) + `<g class="ink">${ink}</g>${over}`);
}

/**
 * Mission phrase. Before the answer: five neutral positions with the four
 * transitions numbered, the current position lit while it sounds (no pitch).
 * After the answer: the engraved phrase with a bracket over the third.
 */
export function phrasePicture(notes, {frame = null, answered = false, target = null, chosen = null}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const active = frame?.active ?? [];
  if (!answered) {
    const left = narrow ? 80 : 180, step = (W - 2 * left) / (notes.length - 1), y = 190;
    const dots = notes.map((_, i) => `<circle cx="${left + i * step}" cy="${y}" r="${active.includes(i) ? 30 : 24}" fill="${active.includes(i) ? '#8950db' : '#e9dcfb'}" stroke="#8950db" stroke-width="3"/>`).join('');
    const gaps = notes.slice(1).map((_, i) => `<g><path d="M${left + i * step + 34} ${y + 50} q${(step - 68) / 2} 20 ${step - 68} 0" fill="none" stroke="#b08af7" stroke-width="3"/><text x="${left + (i + 0.5) * step}" y="${y + 96}" text-anchor="middle" font-size="${narrow ? 34 : 28}" font-weight="800" fill="#4a2392">${i + 1}</text></g>`).join('');
    return svgFrame(P, {w: W, h: H, label: 'П’ять звуків мелодії і чотири переходи між ними'},
      wall(P, {width: W, height: H}) + paperSheet(P, {x: 30, y: 40, width: W - 60, height: 320}) + dots + gaps);
  }
  const events = notes.map((n, i) => ({at: i, duration: i === notes.length - 1 ? 2 : 1, notes: [n]}));
  const e = engrave({events, meter: [6, 4], showMeter: false, x: narrow ? 40 : 120, y: 190, width: narrow ? 640 : 960, space: narrow ? 20 : 20, finalBar: true, cls: i => (active.includes(i) ? 'sounding' : '')});
  const pos = e.positions;
  const span = (i, text, opts) => noteSpan(e.staff, pos[i - 1], pos[i], text, opts);
  const name = i => ukName(pitch(nameOf(notes[i])), {octave: false});
  const size = i => Math.abs(notes[i] - notes[i - 1]);
  const describe = i => `${name(i - 1)}–${name(i)} · ${THIRD_NAME[size(i)] || (size(i) <= 2 ? 'секунда' : 'інший інтервал')}`;
  let marks = span(target, describe(target), {});
  if (chosen !== null && chosen !== target) marks += span(chosen, describe(chosen), {level: 1, cls: 'quiet'});
  const nameY = e.staff.bottomY + 70;
  const names = notes.map((n, i) => `<text x="${pos[i].x}" y="${nameY}" text-anchor="middle" font-size="${narrow ? 22 : 18}" font-weight="800" fill="${i === target || i === target - 1 ? '#5b2fa6' : '#4a2f72'}">${name(i)}</text>`).join('');
  return svgFrame(P, {w: W, h: H, label: `Мелодія на нотному стані; ${describe(target)}`},
    wall(P, {width: W, height: H}) + paperSheet(P, {x: 30, y: 20, width: W - 60, height: 360}) + `<g class="ink">${e.svg}</g>${marks}${names}`);
}
