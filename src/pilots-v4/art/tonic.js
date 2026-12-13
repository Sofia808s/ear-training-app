/**
 * «Тоніка»: teaching pictures for the practice steps (contract 3.1).
 *
 * The lesson comes before keys, degrees and chords, so the main graphic is a
 * melodic line over a warm «опорна смуга» (the tonic band), with a light
 * change when the line comes home. Context chords are drawn only as quiet
 * blocks («музичний контекст»), never with numerals or functions.
 * Height on the drawing is relative pitch of this example, not absolute.
 */
import {wall, desk} from '../../lesson-art/materials.js';
import {svgFrame} from '../../pilots-v1/art/common.js';
import {noteName} from '../music.js';
import {narrowScreen} from './pulse.js';

const P = 'v4k';
const f = n => Math.round(n * 10) / 10;

/**
 * @param {object} o
 * @param {Array} o.events     events of the example (role 'context' | 'melody' | 'candidate')
 * @param {object|null} o.frame engine frame or null (still picture: everything heard)
 * @param {number|null} o.tonic tonic MIDI for the band (null: no band)
 * @param {boolean} o.named    write «Фа — опора» on the band
 * @param {boolean} o.soft     the band is a soft guide (guided practice), not an answer
 * @param {boolean} o.open     the phrase is unfinished: draw a dashed empty last position
 * @param {Array} o.slots      mission: [{midi|null}] editable places at the end of the phrase
 * @param {string} o.caption   short title on the paper
 */
export function tonicPicture({events, frame = null, tonic = null, named = false, soft = false, open = false, slots = null, caption = '', candidateLabels = ['А', 'Б'], reveal = true}) {
  const narrow = narrowScreen();
  const W = narrow ? 720 : 1200, H = 400;
  const time = frame && frame.time >= 0 ? frame.time : frame ? -1 : null;
  const heard = e => time === null || time >= e.at - 0.01;
  const sounding = e => time !== null && time >= e.at && time < e.at + e.duration;
  const context = events.filter(e => e.role === 'context');
  const melody = events.filter(e => e.role === 'melody');
  const candidates = events.filter(e => e.role === 'candidate');

  const pitches = [...melody, ...candidates].flatMap(e => e.notes).concat(tonic ?? []).concat((slots ?? []).filter(s => s.midi).map(s => s.midi));
  const lo = Math.min(...pitches) - 2, hi = Math.max(...pitches) + 2;
  const Y = m => f(320 - ((m - lo) / Math.max(1, hi - lo)) * 230);

  // Horizontal layout: context blocks, then the melody by its order, then extra places.
  const ctxW = narrow ? 120 : 200, x0 = 40 + ctxW + 40, x1 = W - 60;
  const places = melody.length + (open ? 1 : 0) + (slots?.length ?? 0) + (candidates.length ? candidates.length + 0.6 : 0);
  const step = (x1 - x0) / Math.max(1, places);
  const X = i => f(x0 + step * (i + 0.5));

  let out = `<rect x="24" y="30" width="${W - 48}" height="320" rx="18" fill="url(#${P}-paper)" filter="url(#${P}-shadow)"/>`;
  if (caption) out += `<text x="48" y="66" font-size="${narrow ? 24 : 20}" font-weight="800" fill="#3a2352">${caption}</text>`;

  // Context: quiet blocks, one per chord, lit while sounding.
  if (context.length) {
    const bw = (ctxW - 10 * (context.length - 1)) / context.length;
    context.forEach((e, i) => {
      const on = sounding(e);
      out += `<rect x="${f(48 + i * (bw + 10))}" y="200" width="${f(bw)}" height="90" rx="10" fill="${on ? '#d9c6f5' : '#efe6fb'}" stroke="#b9a3d8" opacity="${heard(e) ? 1 : 0.35}"/>`;
    });
    out += `<text x="${f(48 + ctxW / 2)}" y="318" text-anchor="middle" font-size="${narrow ? 20 : 16}" fill="#6b5a7a">контекст</text>`;
  }

  // The tonic band: warm, wide, behind the line. It warms up when the melody lands on it.
  if (tonic !== null) {
    const home = melody.some(e => e.notes.includes(tonic) && sounding(e)) || candidates.some(e => e.notes.includes(tonic) && sounding(e));
    const y = Y(tonic);
    out += `<rect x="${x0 - 20}" y="${y - 16}" width="${x1 - x0 + 30}" height="32" rx="16" fill="${home ? '#f6d48a' : soft ? '#f8ecd2' : '#f3e0b5'}" opacity="${soft ? 0.7 : 0.95}"/>`;
    if (named) {
      // The label goes where no melody dot crosses it: above or below the band, right or left end.
      const text = `${noteName(tonic, {octave: false})} — опора`, size = narrow ? 24 : 19;
      const width = text.length * size * 0.62, dotsAt = melody.map((e, i) => ({x: X(i), y: Y(e.notes[0])}));
      const spots = [[x1 - 10, y - 24, 'end'], [x0 - 10, y - 24, 'start'], [x1 - 10, y + 16 + size + 6, 'end'], [x0 - 10, y + 16 + size + 6, 'start']];
      const clear = ([x, baseline, anchor]) => {
        const left = anchor === 'end' ? x - width : x, right = anchor === 'end' ? x : x + width;
        if (baseline > 340 || baseline - size < 40) return false;
        return dotsAt.every(d => d.x + 20 < left || d.x - 20 > right || d.y + 20 < baseline - size || d.y - 20 > baseline + 6);
      };
      const [lx, ly, anchor] = spots.find(clear) ?? spots[0];
      out += `<text x="${f(lx)}" y="${f(ly)}" text-anchor="${anchor}" font-size="${size}" font-weight="800" fill="#7a5418" paint-order="stroke" stroke="#fffaf0" stroke-width="5">${text}</text>`;
    }
  }

  // Melody line and notes.
  const pts = melody.map((e, i) => ({x: X(i), y: Y(e.notes[0]), e}));
  let path = '';
  pts.forEach((p, i) => {
    if (!heard(p.e)) return;
    if (i && heard(pts[i - 1].e)) path += `<line x1="${pts[i - 1].x}" y1="${pts[i - 1].y}" x2="${p.x}" y2="${p.y}" stroke="#b08af7" stroke-width="4" stroke-linecap="round"/>`;
  });
  const dots = pts.map(p => heard(p.e) ? `<circle cx="${p.x}" cy="${p.y}" r="${sounding(p.e) ? 18 : 13}" fill="${p.e.notes[0] === tonic && reveal && tonic !== null && !soft ? '#c88a1c' : sounding(p.e) ? '#8950db' : '#5b2fa6'}"/>` : '').join('');
  out += path + dots;

  // The unfinished place: a dashed circle, never labelled before it sounds (K07).
  if (open) {
    const x = X(melody.length);
    out += `<circle cx="${x}" cy="${pts.at(-1)?.y ?? 200}" r="16" fill="none" stroke="#8950db" stroke-width="3" stroke-dasharray="6 6"/>`;
  }

  // Mission slots: dashed places that show the chosen note when filled.
  (slots ?? []).forEach((s, i) => {
    const x = X(melody.length + i);
    if (s.midi) out += `<line x1="${pts.at(-1)?.x ?? x}" y1="${pts.at(-1)?.y ?? 200}" x2="${x}" y2="${Y(s.midi)}" stroke="#d8c5f5" stroke-width="3" stroke-dasharray="4 6"/><circle cx="${x}" cy="${Y(s.midi)}" r="${s.lit ? 18 : 14}" fill="${s.lit ? '#8950db' : '#b08af7'}"/>`;
    else out += `<rect x="${x - 18}" y="160" width="36" height="80" rx="10" fill="none" stroke="#8950db" stroke-width="3" stroke-dasharray="6 6"/>`;
    out += `<text x="${x}" y="345" text-anchor="middle" font-size="${narrow ? 20 : 16}" fill="#6b5a7a">${i + 1}</text>`;
  });

  // Separate candidate sounds after the phrase (labelled places; pitch only after the answer).
  candidates.forEach((e, i) => {
    const x = X(melody.length + 0.6 + i);
    const y = reveal ? Y(e.notes[0]) : 200;
    out += `<g opacity="${heard(e) ? 1 : 0.35}"><circle cx="${x}" cy="${y}" r="${sounding(e) ? 22 : 18}" fill="${reveal && e.notes[0] === tonic ? '#c88a1c' : '#fff'}" stroke="#5b2fa6" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${reveal && e.notes[0] === tonic ? '#fff' : '#5b2fa6'}">${candidateLabels[i]}</text></g>`;
    if (reveal) out += `<text x="${x}" y="${f(y + 44)}" text-anchor="middle" font-size="${narrow ? 20 : 16}" font-weight="700" fill="#4a2f72">${noteName(e.notes[0])}</text>`;
  });

  return svgFrame(P, {w: W, h: H, label: tonic !== null && named ? `Мелодія і опорна смуга: ${noteName(tonic, {octave: false})}` : 'Мелодична лінія'},
    wall(P, {width: W, height: H}) + desk(P, {width: W, height: H, top: 360}) + out);
}
