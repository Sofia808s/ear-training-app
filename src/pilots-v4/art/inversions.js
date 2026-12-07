/**
 * «Обернення»: teaching pictures for the practice steps (contract 4.4).
 *
 * Artistic layer: a manuscript sheet and the lacquered keyboard.
 * Teaching layer: the triad spelled from its root (stacked thirds), drawn as
 * successive notes for an arpeggio and as one column for a chord (never
 * mixed up), brackets between neighbouring notes («терція» / «кварта»), and
 * the bass named under the staff. In independent practice nothing of this is
 * shown before the answer.
 */
import {wall, desk, paperSheet} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {staff, trebleClef, note, chord, intervalBracket, ukName, accidental, pitch} from '../../lesson-art/notation.js';
import {svgFrame, nameOf} from '../../pilots-v1/art/common.js';
import {narrowScreen} from './pulse.js';

const P = 'v4h';
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const ROOT_LETTER = ['C', 'D', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B']; // D♭, E♭, F♯, A♭, B♭

/** Spells a MIDI note with a given letter (single accidentals only). */
function spellAs(midi, letter) {
  for (const octave of [Math.floor(midi / 12) - 2, Math.floor(midi / 12) - 1, Math.floor(midi / 12)]) {
    const acc = midi - (12 * (octave + 1) + NATURAL[letter]);
    if (Math.abs(acc) <= 1) return pitch(letter + (acc === 1 ? '#' : acc === -1 ? 'b' : '') + octave);
  }
  return pitch(nameOf(midi));
}

/** Root and position of a three-note close-position triad, or null. */
export function triadShape(notes) {
  const [a, b, c] = [...notes].sort((x, y) => x - y);
  const i1 = b - a, i2 = c - b;
  if (i1 + i2 === 7 && [3, 4].includes(i1)) return {root: a, kind: 0};
  if (i2 === 5 && [3, 4].includes(i1)) return {root: c, kind: 1};
  if (i1 === 5 && [3, 4].includes(i2)) return {root: b, kind: 2};
  return null;
}

/** Spells chord tones as stacked thirds from the root (D♭–F–A♭, never C♯–F–G♯). */
function spellChord(notes) {
  const shape = triadShape(notes);
  const r = LETTERS.indexOf(ROOT_LETTER[((shape.root % 12) + 12) % 12]);
  return notes.map(n => {
    const d = (((n - shape.root) % 12) + 12) % 12;
    return spellAs(n, LETTERS[(r + (d === 0 ? 0 : d <= 4 ? 2 : 4)) % 7]);
  });
}
const clamp = x => Math.max(0, Math.min(1, x));
const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
export const INTERVAL_NAME = {3: 'м.3', 4: 'в.3', 5: 'ч.4'};
export const POSITION_NAME = ['Основний вид', 'Перше обернення', 'Друге обернення'];
export const STRUCTURE = ['дві терції', 'кварта вгорі', 'кварта внизу'];

/** Spelled pitches of any three notes (a triad from its root, otherwise plain names). */
export function spelled(notes) {
  return triadShape(notes) ? spellChord(notes) : notes.map(n => pitch(nameOf(n, false)));
}

const LETTER_UK = {C: 'До', D: 'Ре', E: 'Мі', F: 'Фа', G: 'Соль', A: 'Ля', B: 'Сі'};
/** «Фа мажор» from a triad (major/minor by its lower third from the root). */
export function chordName(notes) {
  const shape = triadShape(notes);
  if (!shape) return '';
  const root = spelled(notes).find(p => ((p.midi - shape.root) % 12 + 12) % 12 === 0);
  const sorted = [...notes].sort((a, b) => a - b);
  const third = sorted.map(n => ((n - shape.root) % 12 + 12) % 12).find(d => d === 3 || d === 4);
  return `${LETTER_UK[root.letter]}${root.accidental === 1 ? '♯' : root.accidental === -1 ? '♭' : ''} ${third === 3 ? 'мінор' : 'мажор'}`;
}

function keyRange(notes) {
  let low = Math.min(...notes), high = Math.max(...notes);
  while (low % 12 !== 0 && low % 12 !== 5) low--;
  while (![4, 11].includes(((high % 12) + 12) % 12)) high++;
  if (high - low < 16) high += 12;
  while (![4, 11].includes(((high % 12) + 12) % 12)) high++;
  return [low, high];
}

/**
 * @param {number[]} notes bottom to top
 * @param {string} mode 'arpeggio' | 'chord' | 'both' (arpeggio, then the same notes together)
 * @param {object|null} frame engine frame (null: a still picture, everything heard)
 * @param {object} show {brackets, bass, name, structure}
 * @param {number[]} from  previous notes: the moved note travels before the sound (lab)
 * @param {number} lead    seconds of movement before the first attack
 * @param {string|null} focus 'lower' | 'upper' highlights one pair
 */
export function chordPicture({notes, mode = 'arpeggio', frame = null, show = {}, from = null, lead = 0, focus = null, caption = '', hidden = false}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = narrow ? 560 : 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const events = frame?.events ?? [];
  const sounding = midi => time !== null && events.some(e => e.notes.includes(midi) && time >= e.at && time < e.at + e.duration);
  const heard = midi => time === null || events.some(e => e.notes.includes(midi) && time >= e.at - 0.01) || (!events.some(e => e.notes.includes(midi)));
  const ps = spelled(notes);
  const sheet = narrow ? {x: 20, y: 16, w: 680, h: 300} : {x: 40, y: 18, w: 660, h: 364};
  const st = staff({x: sheet.x + 40, y: sheet.y + (narrow ? 100 : 128), width: sheet.w - 80, space: narrow ? 20 : 19});
  let ink = st.lines() + trebleClef(st, st.x + 8);
  const k = time === null ? 1 : ease(clamp(time / Math.max(0.01, lead)));
  const moved = from ? notes.map((n, i) => !from.includes(n)) : [false, false, false];

  const arpX = i => st.x + 150 + i * 90, chordX = st.x + (mode === 'both' ? 470 : 250);
  const lit = i => sounding(notes[i]);
  const drawArp = mode === 'arpeggio' || mode === 'both';
  if (!hidden && drawArp) {
    ps.forEach((p, i) => {
      if (moved[i] && k < 1) {
        // The moved note rises from its old place (an octave lower) before it sounds.
        const old = pitch(nameOf(from.find(n => !notes.includes(n)), p.accidental === -1));
        const y = st.yOf(old) + (st.yOf(p) - st.yOf(old)) * k;
        const x = arpX(from.indexOf(from.find(n => !notes.includes(n)))) + (arpX(i) - arpX(0)) * k;
        ink += `<ellipse class="head" cx="${x}" cy="${y}" rx="${st.space * 0.66}" ry="${st.space * 0.47}" transform="rotate(-18 ${x} ${y})" style="stroke:#8950db"/>`;
        return;
      }
      if (heard(notes[i]) || from) ink += note(st, p, arpX(i), {kind: 'quarter', cls: lit(i) && (mode !== 'both' || time < (events.find(e => e.notes.length > 1)?.at ?? Infinity)) ? 'sounding' : ''});
    });
  }
  const chordEvent = events.find(e => e.notes.length > 1);
  if (!hidden && (mode === 'chord' || mode === 'both') && (time === null || !chordEvent || time >= chordEvent.at - 0.01 || mode === 'chord' && !events.length)) {
    const on = chordEvent && time !== null && time >= chordEvent.at && time < chordEvent.at + chordEvent.duration;
    ink += ps.filter(p => p.accidental).map(p => accidental(p.accidental, chordX - st.space * 1.8, st.yOf(p), st.space)).join('');
    ink += chord(st, ps, chordX, {kind: 'half', cls: on ? 'sounding' : '', stem: 'up'});
  }

  // Brackets between neighbouring notes, to the right of the chord column (or the last arpeggio note).
  let over = '';
  const settled = k >= 1 && (time === null || !events.length || time >= Math.max(...events.map(e => e.at)) - 0.01);
  if (!hidden && show.brackets && settled) {
    const lower = notes[1] - notes[0], upper = notes[2] - notes[1];
    if (mode === 'arpeggio') {
      const x = arpX(2) + st.space * 1.6;
      over += intervalBracket(st, ps[0], ps[1], x, INTERVAL_NAME[lower] || '', {cls: focus === 'upper' ? 'quiet' : ''});
      over += intervalBracket(st, ps[1], ps[2], x + st.space * 4.2, INTERVAL_NAME[upper] || '', {cls: focus === 'lower' ? 'quiet' : ''});
    } else {
      // Around the chord column: the lower pair on the left (past any accidentals), the upper pair on the right.
      const left = chordX - st.space * (ps.some(p => p.accidental) ? 3.2 : 1.6);
      over += intervalBracket(st, ps[0], ps[1], left, INTERVAL_NAME[lower] || '', {side: 'left', cls: focus === 'upper' ? 'quiet' : ''});
      over += intervalBracket(st, ps[1], ps[2], chordX + st.space * 1.6, INTERVAL_NAME[upper] || '', {cls: focus === 'lower' ? 'quiet' : ''});
    }
  }
  const textY = Math.max(st.bottomY + st.space * 3.2, st.yOf(ps[0]) + st.space * 2.6);
  const fs = narrow ? 24 : 19;
  if (!hidden && show.bass && settled) over += `<text x="${mode === 'arpeggio' ? arpX(0) : chordX}" y="${textY}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#4a2f72">бас ${ukName(ps[0], {octave: false})}</text>`;
  if (!hidden && (show.name || show.structure) && settled) {
    const shape = triadShape(notes);
    const parts = [show.name ? chordName(notes) : '', show.structure && shape ? STRUCTURE[shape.kind] : '', show.position && shape ? POSITION_NAME[shape.kind].toLowerCase() : ''].filter(Boolean);
    over += `<text x="${sheet.x + 30}" y="${sheet.y + sheet.h - 24}" font-size="${fs}" font-weight="800" fill="#3a2352">${parts.join(' · ')}</text>`;
  }
  if (caption) over += `<text x="${sheet.x + 30}" y="${sheet.y + 40}" class="title-text" font-size="${narrow ? 26 : 21}" fill="#3a2352">${caption}</text>`;

  const [lo, hi] = keyRange([...notes, ...(from ?? [])]);
  const kb = keyboard(P, narrow ? {x: 40, y: 350, width: 640, height: 190, low: lo, high: hi} : {x: 740, y: 150, width: 420, height: 190, low: lo, high: hi});
  const keys = hidden ? kb.svg({labelled: []}) : kb.svg({sounding: notes.filter(n => sounding(n)), marked: notes.filter(n => heard(n) || from), labelled: show.bass && settled ? [notes[0]] : [lo]});
  return svgFrame(P, {w: W, h: H, label: hidden ? 'Нотний стан і клавіатура' : `${chordName(notes)}: ${notes.map(n => nameOf(n)).join(', ')}`},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: H - 100})
    + paperSheet(P, {x: sheet.x, y: sheet.y, width: sheet.w, height: sheet.h})
    + `<g class="ink">${ink}</g>${over}${keys}`);
}

/** Two melodic intervals from a shared lower note (guided: «Який інтервал ширший?»). */
export function intervalPairs(pairs, {frame = null, heardAll = false, reveal = false, labels = ['А', 'Б']}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const st = staff({x: 90, y: 150, width: W - 180, space: 20});
  const w = (st.width - 70) / pairs.length;
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  pairs.forEach((pair, m) => {
    const x0 = st.x + 70 + m * w;
    if (m) ink += `<line class="barline" x1="${x0}" x2="${x0}" y1="${st.y}" y2="${st.bottomY}"/>`;
    const ps = pair.map(n => pitch(nameOf(n)));
    const ev = frame?.events?.slice(m * 2, m * 2 + 2) ?? [];
    const heard = i => time === null || (ev[i] && time >= ev[i].at - 0.01);
    const lit = i => frame?.active?.includes(m * 2 + i);
    over += `<text x="${x0 + w / 2}" y="${st.y - 50}" text-anchor="middle" font-size="${narrow ? 28 : 22}" font-weight="800" fill="#5b2fa6">${labels[m]}</text>`;
    ps.forEach((p, i) => { if (heard(i)) ink += note(st, p, x0 + w * (0.32 + i * 0.32), {kind: 'half', cls: lit(i) ? 'sounding' : ''}); });
    if (heardAll || reveal) over += intervalBracket(st, ps[0], ps[1], x0 + w * 0.64 + 26, reveal ? ({3: 'терція', 4: 'терція', 5: 'кварта'}[pair[1] - pair[0]] ?? '') : '');
    if (reveal) over += `<text x="${x0 + w / 2}" y="${st.bottomY + 78}" text-anchor="middle" font-size="${narrow ? 24 : 19}" font-weight="800" fill="#4a2f72">${ps.map(p => ukName(p)).join('–')}</text>`;
  });
  return svgFrame(P, {w: W, h: H, label: 'Два інтервали на нотному стані'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: 320})
    + paperSheet(P, {x: 40, y: 30, width: W - 80, height: 330}) + `<g class="ink">${ink}</g>${over}`);
}

/**
 * Mission: four chord columns on one staff and the bass line under them.
 * `bassOnly` draws four neutral points without height (H24 before listening to the bass).
 */
export function chainPicture(chords, {frame = null, active = -1, showBass = true, neutral = false}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = 400;
  const time = frame && frame.time >= 0 ? frame.time : null;
  const events = frame?.events ?? [];
  const st = staff({x: 70, y: 110, width: W - 140, space: narrow ? 18 : 18});
  const colW = (st.width - 90) / chords.length, X = i => st.x + 90 + colW * (i + 0.5);
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  chords.forEach((c, i) => {
    const on = events.some(e => e.index === i && time !== null && time >= e.at && time < e.at + e.duration);
    if (active === i) over += `<rect x="${X(i) - colW / 2 + 8}" y="${st.y - 40}" width="${colW - 16}" height="${st.bottomY - st.y + 150}" rx="14" fill="#efe4fd" opacity=".7"/>`;
    if (neutral) { ink += `<circle cx="${X(i)}" cy="${st.y + 2 * st.space}" r="${on ? 20 : 15}" fill="${on ? '#8950db' : '#d6c3f3'}"/>`; return; }
    const ps = spelled(c);
    ink += ps.filter(p => p.accidental).map(p => accidental(p.accidental, X(i) - st.space * 1.8, st.yOf(p), st.space)).join('');
    ink += chord(st, ps, X(i), {kind: 'half', cls: on ? 'sounding' : '', stem: 'up'});
    over += `<text x="${X(i)}" y="${st.y - 50}" text-anchor="middle" font-size="${narrow ? 28 : 26}" font-weight="800" fill="#5b2fa6">${chordName(c).split(' ')[0]}</text>`;
  });
  if (showBass && !neutral) {
    // Bass heights relative to the lowest bass of the chain, 7 units per semitone, so a step of a semitone is visible.
    const bassY = st.bottomY + 120, low = Math.min(...chords.map(c => Math.min(...c)));
    const pts = chords.map((c, i) => ({x: X(i), y: bassY - (Math.min(...c) - low) * 7, p: spelled(c)[0]}));
    over += pts.slice(1).map((pt, i) => `<line x1="${pts[i].x}" y1="${pts[i].y}" x2="${pt.x}" y2="${pt.y}" stroke="#b08af7" stroke-width="4" stroke-linecap="round"/>`).join('');
    over += pts.map(pt => `<circle cx="${pt.x}" cy="${pt.y}" r="11" fill="#5b2fa6"/><text x="${pt.x + 18}" y="${pt.y + 8}" font-size="${narrow ? 26 : 24}" font-weight="800" fill="#4a2f72">${ukName(pt.p)}</text>`).join('');
    over += `<text x="${st.x}" y="${bassY - 6}" font-size="${narrow ? 22 : 20}" font-weight="800" fill="#6b5a7a">бас</text>`;
  }
  return svgFrame(P, {w: W, h: H, label: 'Чотири акорди і лінія басу'},
    wall(P, {width: W, height: H}) + paperSheet(P, {x: 30, y: 20, width: W - 60, height: 360}) + `<g class="ink">${ink}</g>${over}`);
}
