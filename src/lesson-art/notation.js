// Engraving helpers for the control scenes: real staff positions from spelled pitches.
// Every pitch is spelled (letter, octave, accidental) so the staff position never comes from
// semitone arithmetic; the MIDI number is derived from the spelling and shared with the audio.

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
export const UK_LETTER = {C: 'До', D: 'Ре', E: 'Мі', F: 'Фа', G: 'Соль', A: 'Ля', B: 'Сі'};

/** Parses "C4", "Eb4", "F#3" into a spelled pitch. */
export function pitch(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw Error('Bad pitch ' + name);
  const letter = m[1], accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, octave = Number(m[3]);
  const li = LETTERS.indexOf(letter);
  return {name, letter, accidental, octave, step: octave * 7 + li, midi: 12 * (octave + 1) + SEMITONES[li] + accidental};
}

export function ukName(p, {octave = true} = {}) {
  const sign = p.accidental === 1 ? '♯' : p.accidental === -1 ? '♭' : '';
  return UK_LETTER[p.letter] + sign + (octave ? p.octave : '');
}

/** A five-line staff. `space` is the distance between lines; y grows downwards. */
export function staff({x, y, width, space = 14, clef = 'treble'}) {
  // Diatonic step of the bottom line: E4 in treble, G2 in bass.
  const bottomStep = clef === 'treble' ? 30 : 18;
  const bottomY = y + 4 * space;
  return {
    x, y, width, space, clef, bottomY,
    yOf: p => bottomY - (p.step - bottomStep) * space / 2,
    lines: () => [0, 1, 2, 3, 4].map(i => `<line x1="${x}" x2="${x + width}" y1="${y + i * space}" y2="${y + i * space}"/>`).join(''),
    /** Ledger lines needed by a pitch at horizontal position cx. */
    ledgers(p, cx) {
      const out = [], w = space * 1.1;
      for (let s = bottomStep - 2; s >= p.step; s -= 2) out.push(bottomY + (bottomStep - s) * space / 2);
      for (let s = bottomStep + 10; s <= p.step; s += 2) out.push(bottomY - (s - bottomStep) * space / 2);
      return out.map(ly => `<line class="ledger" x1="${cx - w}" x2="${cx + w}" y1="${ly}" y2="${ly}"/>`).join('');
    }
  };
}

/** Ink-pen treble clef drawn on a 10-unit staff space; scaled to the staff. */
export function trebleClef(st, x) {
  const k = st.space / 10, top = st.y - 10 * k;
  return `<g class="clef" transform="translate(${x} ${top}) scale(${k})">
    <path d="M19.5 40.5 C13.5 40.5 13.5 32.5 19.5 32.5 C28 32.5 29.5 45 21.5 48.5 C11 52 3.5 44 6.5 35.5 C9.5 26.5 19 21 23 13 C27 5 24.5 -4.5 19.5 -4.5 C14.5 -4.5 12.5 6 14.8 18 L20.5 66 C21.5 74.5 13 76.5 11 70.5" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="12" cy="69" r="3.4"/></g>`;
}

export function bassClef(st, x) {
  const k = st.space / 10, top = st.y;
  return `<g class="clef" transform="translate(${x} ${top}) scale(${k})">
    <circle cx="6" cy="10" r="3.6"/>
    <path d="M6 10 C6 2 13 -1 18 0 C26 1.5 27 12 23 19 C19 26 12 30.5 4 33" fill="none" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="30" cy="5" r="1.9"/><circle cx="30" cy="15" r="1.9"/></g>`;
}

/** Key signature: sharps given as spelled pitches placed on this staff. */
export function keySignature(st, x, sharps) {
  return sharps.map((p, i) => accidental(1, x + i * st.space * .9, st.yOf(p), st.space)).join('');
}

export function accidental(kind, x, y, space) {
  const k = space / 10;
  if (kind === 1) return `<g class="accidental" transform="translate(${x} ${y}) scale(${k})"><path d="M-2 -11 V12 M3 -13 V10 M-5.5 -2 L6 -5.5 M-5.5 5 L6 1.5" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>`;
  if (kind === -1) return `<g class="accidental" transform="translate(${x} ${y}) scale(${k})"><path d="M-3 -15 V6 C2 1 7 -1 5 -4 C3 -7 -1 -3 -3 0" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  return '';
}

/**
 * One note: head, optional stem, ledger lines and accidental.
 * kind: 'whole' | 'half' | 'quarter'. `cls` styles the state (sounding, dim, target, wrong...).
 */
export function note(st, p, cx, {kind = 'quarter', cls = '', showAccidental = true, stem = 'auto', label = ''} = {}) {
  const y = st.yOf(p), rx = st.space * .66, ry = st.space * .47, filled = kind === 'quarter';
  const middleStep = st.clef === 'treble' ? 34 : 22;
  const up = stem === 'auto' ? p.step < middleStep : stem === 'up';
  const stemLine = kind === 'whole' || stem === 'none' ? '' : up
    ? `<line class="stem" x1="${cx + rx - 1}" x2="${cx + rx - 1}" y1="${y - 1}" y2="${y - st.space * 3.4}"/>`
    : `<line class="stem" x1="${cx - rx + 1}" x2="${cx - rx + 1}" y1="${y + 1}" y2="${y + st.space * 3.4}"/>`;
  const head = `<ellipse class="head${filled ? ' filled' : ''}" cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-18 ${cx} ${y})"/>`;
  const acc = showAccidental && p.accidental ? accidental(p.accidental, cx - st.space * 1.7, y, st.space) : '';
  const text = label ? `<text class="note-label" x="${cx}" y="${st.bottomY + st.space * 3}" text-anchor="middle">${label}</text>` : '';
  return `<g class="note ${cls}" data-pitch="${p.name}">${st.ledgers(p, cx)}${acc}${stemLine}${head}${text}</g>`;
}

/** A chord on one stem (all heads share x; seconds are not needed in these scenes). */
export function chord(st, pitches, cx, {kind = 'half', cls = '', stem = 'down'} = {}) {
  const ys = pitches.map(p => st.yOf(p)), rx = st.space * .66, ry = st.space * .47;
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const stemLine = kind === 'whole' ? '' : stem === 'up'
    ? `<line class="stem" x1="${cx + rx - 1}" x2="${cx + rx - 1}" y1="${bottom}" y2="${top - st.space * 3.2}"/>`
    : `<line class="stem" x1="${cx - rx + 1}" x2="${cx - rx + 1}" y1="${top}" y2="${bottom + st.space * 3.2}"/>`;
  const heads = pitches.map((p, i) => `${st.ledgers(p, cx)}<ellipse class="head${kind === 'quarter' ? ' filled' : ''}" cx="${cx}" cy="${ys[i]}" rx="${rx}" ry="${ry}" transform="rotate(-18 ${cx} ${ys[i]})"/>`).join('');
  return `<g class="note chord ${cls}">${stemLine}${heads}</g>`;
}

export function rest(st, cx, kind) {
  const s = st.space;
  if (kind === 'whole') return `<rect class="rest" x="${cx - s * .6}" y="${st.y + s}" width="${s * 1.2}" height="${s * .5}"/>`;
  if (kind === 'half') return `<rect class="rest" x="${cx - s * .6}" y="${st.y + s * 1.5}" width="${s * 1.2}" height="${s * .5}"/>`;
  const k = s / 10, y = st.y + s * .6;
  return `<path class="rest quarter-rest" transform="translate(${cx} ${y}) scale(${k})" d="M-2 0 L4 7 C1 10 0 13 4 17 C0 15 -4 17 -1 23 C-6 19 -4 14 0 14 L-4 9 C-1 6 0 4 -2 0Z"/>`;
}

export function barline(st, x, {to = null, double = false} = {}) {
  const y2 = to ?? st.y + 4 * st.space;
  return `<line class="barline" x1="${x}" x2="${x}" y1="${st.y}" y2="${y2}"/>` + (double ? `<line class="barline final" x1="${x + 5}" x2="${x + 5}" y1="${st.y}" y2="${y2}"/>` : '');
}

/** A square bracket between two noteheads on the right of the notes, with a label. */
export function intervalBracket(st, p1, p2, x, label, {cls = '', side = 'right'} = {}) {
  const y1 = st.yOf(p1), y2 = st.yOf(p2), top = Math.min(y1, y2), bottom = Math.max(y1, y2), d = side === 'right' ? 8 : -8;
  const tx = x + d * 1.6;
  return `<g class="interval-bracket ${cls}"><path d="M${x} ${top} h${d} V${bottom} h${-d}" fill="none"/>
    <text x="${tx}" y="${(top + bottom) / 2 + 5}" text-anchor="${side === 'right' ? 'start' : 'end'}">${label}</text></g>`;
}
