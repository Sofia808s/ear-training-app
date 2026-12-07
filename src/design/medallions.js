// Lesson medallions for the course route: a porcelain plaque with a lacquer rim in the course
// colour, carrying one small piece of real notation that names the lesson's musical idea.
// They replace the abstract spheres and bars of the earlier route. Notation is engraved from
// spelled pitches (see lesson-art/notation.js), never drawn as decoration.

import {staff, pitch, note, chord, trebleClef, barline, intervalBracket, rest, accidental} from '../lesson-art/notation.js';

const P = name => pitch(name);
const CX = 100, CY = 96, R = 78;

function plate(id, colors) {
  const {main, accent} = colors;
  return `<defs>
    <radialGradient id="${id}-porcelain" cx="38%" cy="30%" r="80%">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#FBF7F1"/><stop offset="1" stop-color="#EDE3F4"/>
    </radialGradient>
    <linearGradient id="${id}-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${accent}"/><stop offset=".45" stop-color="${main}"/><stop offset="1" stop-color="#2B1C44"/>
    </linearGradient>
    <radialGradient id="${id}-shade" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#3B2560" stop-opacity=".22"/><stop offset="1" stop-color="#3B2560" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="${CX}" cy="${CY + R + 12}" rx="${R * .82}" ry="12" fill="url(#${id}-shade)"/>
  <circle cx="${CX}" cy="${CY + 4}" r="${R + 2}" fill="#2B1C44" opacity=".16"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="url(#${id}-rim)"/>
  <circle cx="${CX}" cy="${CY}" r="${R - 9}" fill="url(#${id}-porcelain)"/>
  <path d="M${CX - R + 14} ${CY - 22} A${R - 14} ${R - 14} 0 0 1 ${CX + 18} ${CY - R + 13}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>`;
}

const smallStaff = (y = 70, x = 50, width = 100) => staff({x, y, width, space: 8});

function lines(st) { return `<g class="m-staff">${st.lines()}</g>`; }

const DRAW = {
  pitch() { // two notes, the second higher: «куди рухається звук»
    const st = smallStaff();
    return lines(st) + note(st, P('D4'), 84) + note(st, P('B4'), 122) +
      `<path class="m-accent-line" d="M90 ${st.yOf(P('D4')) - 6} L114 ${st.yOf(P('B4')) + 4}" marker-end="url(#m-arrow)"/>`;
  },
  pulse() { // four equal beats under four quarter notes
    const st = smallStaff();
    return lines(st) + [70, 90, 110, 130].map(x => note(st, P('G4'), x)).join('') +
      [70, 90, 110, 130].map(x => `<line class="m-beat" x1="${x}" x2="${x}" y1="${st.bottomY + 14}" y2="${st.bottomY + 22}"/>`).join('');
  },
  duration() { // a quarter and a half note on the same pitch
    const st = smallStaff();
    return lines(st) + note(st, P('G4'), 78) + note(st, P('G4'), 112, {kind: 'half'}) +
      `<rect class="m-bar-short" x="70" y="${st.bottomY + 16}" width="16" height="5" rx="2.5"/><rect class="m-bar-long" x="104" y="${st.bottomY + 16}" width="34" height="5" rx="2.5"/>`;
  },
  melody() { // C D E G with a pencil contour above
    const st = smallStaff(), ps = ['C4', 'D4', 'E4', 'G4'].map(P), xs = [66, 88, 110, 132];
    const contour = ps.map((p, i) => `${i ? 'L' : 'M'}${xs[i]} ${st.yOf(p) - 14}`).join(' ');
    return lines(st) + ps.map((p, i) => note(st, p, xs[i], {stem: 'none'})).join('') + `<path class="m-contour" d="${contour}"/>`;
  },
  memory() { // the same short line twice, one note changed
    const a = staff({x: 52, y: 50, width: 96, space: 6}), b = staff({x: 52, y: 100, width: 96, space: 6});
    const one = ['E4', 'G4', 'F4', 'E4'].map(P), two = ['E4', 'G4', 'A4', 'E4'].map(P), xs = [70, 90, 110, 130];
    return `<g class="m-staff">${a.lines()}${b.lines()}</g>` +
      one.map((p, i) => note(a, p, xs[i], {stem: 'none'})).join('') +
      two.map((p, i) => note(b, p, xs[i], {stem: 'none', cls: i === 2 ? 'm-changed' : ''})).join('');
  },
  interval() { // a third with a bracket between the two notes
    const st = smallStaff();
    return lines(st) + chord(st, [P('C4'), P('E4')], 92, {kind: 'whole'}) + intervalBracket(st, P('C4'), P('E4'), 106, '3');
  },
  tonic() { // a phrase returning home: E D C, the C held
    const st = smallStaff();
    return lines(st) + note(st, P('E4'), 70) + note(st, P('D4'), 92) + note(st, P('C4'), 120, {kind: 'whole'}) +
      `<path class="m-home" d="M108 ${st.bottomY + 24} l12 -9 l12 9 v9 h-24z"/>`;
  },
  stability() { return DRAW.tonic(); },
  degree() { // scale steps with degree numbers 1̂ 2̂ 3̂
    const st = smallStaff(), ps = ['C4', 'D4', 'E4'].map(P), xs = [76, 100, 124];
    return lines(st) + ps.map((p, i) => note(st, p, xs[i], {stem: 'none'})).join('') +
      xs.map((x, i) => `<text class="m-degree" x="${x}" y="${st.bottomY + 36}" text-anchor="middle">${i + 1}</text><path class="m-caret" d="M${x - 4} ${st.bottomY + 22} l4 -4 l4 4"/>`).join('');
  },
  mode() { // major and minor triad side by side
    const st = smallStaff();
    return lines(st) + chord(st, ['C4', 'E4', 'G4'].map(P), 80, {kind: 'whole'}) + chord(st, ['C4', 'Eb4', 'G4'].map(P), 124, {kind: 'whole'}) +
      `<g class="m-alter">${accidental(-1, 111, st.yOf(P('Eb4')), 8)}</g>`;
  },
  meter() { // a time signature and one bar
    const st = smallStaff();
    return lines(st) + `<text class="m-time" x="66" y="${st.y + 15}" text-anchor="middle">3</text><text class="m-time" x="66" y="${st.y + 31}" text-anchor="middle">4</text>` +
      note(st, P('G4'), 88, {cls: 'm-strong'}) + note(st, P('G4'), 108) + note(st, P('G4'), 128) + barline(st, 144);
  },
  chord() { return smallStaffWith(st => chord(st, ['C4', 'E4', 'G4'].map(P), 100, {kind: 'whole'})); },
  inversion() { // root position and first inversion
    return smallStaffWith(st => chord(st, ['C4', 'E4', 'G4'].map(P), 80, {kind: 'whole'}) + chord(st, ['E4', 'G4', 'C5'].map(P), 124, {kind: 'whole'}) +
      `<path class="m-accent-line" d="M84 ${st.yOf(P('C4')) + 10} C 100 ${st.bottomY + 30}, 116 ${st.y - 26}, 124 ${st.yOf(P('C5')) - 8}" marker-end="url(#m-arrow)"/>`);
  },
  bass() { // a chord with its lowest note marked
    return smallStaffWith(st => chord(st, ['E4', 'G4', 'C5'].map(P), 100, {kind: 'whole'}) +
      `<ellipse class="m-bass-ring" cx="100" cy="${st.yOf(P('E4'))}" rx="9" ry="7"/>`);
  },
  progression() { // T S D under three triads
    return smallStaffWith(st => chord(st, ['C4', 'E4', 'G4'].map(P), 72, {kind: 'whole'}) + chord(st, ['C4', 'F4', 'A4'].map(P), 100, {kind: 'whole'}) +
      chord(st, ['B3', 'D4', 'G4'].map(P), 128, {kind: 'whole'}) +
      ['T', 'S', 'D'].map((f, i) => `<text class="m-function" x="${72 + i * 28}" y="${st.bottomY + 34}" text-anchor="middle">${f}</text>`).join(''));
  },
  arpeggio() { // the same triad broken upwards
    const st = smallStaff();
    return lines(st) + ['C4', 'E4', 'G4', 'C5'].map((n, i) => note(st, P(n), 70 + i * 20, {stem: 'up'})).join('');
  },
  phrase() { // four notes under one slur
    const st = smallStaff(), ps = ['E4', 'F4', 'G4', 'E4'].map(P), xs = [70, 90, 110, 130];
    return lines(st) + ps.map((p, i) => note(st, p, xs[i], {stem: 'up'})).join('') +
      `<path class="m-slur" d="M68 ${st.y - 16} Q100 ${st.y - 34} 132 ${st.y - 16}"/>`;
  },
  syncopation() { // eighth, quarter, eighth: the long note between beats
    const st = smallStaff();
    return lines(st) + note(st, P('G4'), 78, {stem: 'up'}) + note(st, P('G4'), 100, {stem: 'up', cls: 'm-strong'}) + note(st, P('G4'), 122, {stem: 'up'}) +
      `<path class="m-flag" d="M${78 + 5.3 - 1} ${st.yOf(P('G4')) - 27} q6 6 5 13"/><path class="m-flag" d="M${122 + 5.3 - 1} ${st.yOf(P('G4')) - 27} q6 6 5 13"/>`;
  },
  dictation() { // a notebook staff with notes being written and a pencil
    const st = smallStaff(66);
    return lines(st) + note(st, P('C4'), 66, {stem: 'none'}) + note(st, P('E4'), 90, {stem: 'none'}) +
      `<rect class="m-slot" x="104" y="${st.y - 8}" width="20" height="${st.space * 4 + 16}" rx="4"/>` +
      `<g transform="translate(118 116) rotate(-38)"><rect x="0" y="-4" width="40" height="8" rx="2" class="m-pencil"/><path d="M0 -4 L-10 0 L0 4z" class="m-pencil-tip"/></g>`;
  },
  dotted() { // dotted quarter and eighth: the dot lengthens by half
    const st = smallStaff(), y = st.yOf(P('G4'));
    return lines(st) + note(st, P('G4'), 76, {stem: 'up', cls: 'm-strong'}) + `<circle class="m-dot" cx="86" cy="${y - 3}" r="2.2"/>` +
      note(st, P('G4'), 108, {stem: 'up'}) + `<path class="m-flag" d="M${108 + 4.3} ${y - 27} q6 6 5 13"/>` + note(st, P('G4'), 132, {kind: 'half', stem: 'up'});
  },
  triplets() { // three eighths in the time of two, under a bracket «3»
    const st = smallStaff(), y = st.yOf(P('G4')), xs = [78, 98, 118];
    return lines(st) + xs.map(x => note(st, P('G4'), x, {stem: 'up'})).join('') +
      `<path class="m-beam" d="M${xs[0] + 4.3} ${y - 27} H${xs[2] + 4.3}"/><text class="m-degree" x="${xs[1] + 4}" y="${st.y - 16}" text-anchor="middle">3</text>`;
  },
  'rhythm-write'() { // a one-line rhythm staff: written beats and an open slot
    return `<line class="m-one-line" x1="50" x2="150" y1="90" y2="90"/>` +
      [64, 84].map(x => `<ellipse class="head filled" cx="${x}" cy="90" rx="5.3" ry="3.8" transform="rotate(-18 ${x} 90)"/><line class="stem" x1="${x + 4.3}" x2="${x + 4.3}" y1="89" y2="62"/>`).join('') +
      `<path class="m-beam" d="M68.3 62 H88.3" /><rect class="m-slot" x="100" y="58" width="20" height="44" rx="4"/>` +
      `<g transform="translate(118 116) rotate(-38)"><rect x="0" y="-4" width="40" height="8" rx="2" class="m-pencil"/><path d="M0 -4 L-10 0 L0 4z" class="m-pencil-tip"/></g>`;
  },
  voices() { // two voices on one staff, stems apart
    const st = smallStaff();
    return lines(st) + ['E5', 'D5', 'C5'].map((n, i) => note(st, P(n), 76 + i * 24, {stem: 'up'})).join('') +
      ['C4', 'G4', 'E4'].map((n, i) => note(st, P(n), 76 + i * 24, {stem: 'down', cls: 'm-second-voice'})).join('');
  },
  creative() { // an open bar with a pencil: the student's own phrase
    const st = smallStaff();
    return lines(st) + note(st, P('G4'), 72) + note(st, P('A4'), 94) + rest(st, 118, 'quarter') + barline(st, 146) +
      `<g transform="translate(112 126) rotate(-30)"><rect x="0" y="-4" width="40" height="8" rx="2" class="m-pencil"/><path d="M0 -4 L-10 0 L0 4z" class="m-pencil-tip"/></g>`;
  },
  mission() { // a short score with a check: applying everything
    const st = smallStaff();
    return lines(st) + trebleClef(st, 50) + note(st, P('E4'), 88) + note(st, P('G4'), 108) + note(st, P('C5'), 128, {kind: 'half'}) +
      `<path class="m-check" d="M112 ${st.bottomY + 22} l8 8 l16 -16"/>`;
  }
};
DRAW.music = DRAW.melody;

function smallStaffWith(fn) { const st = smallStaff(); return lines(st) + fn(st); }

/** Two notes one after another with a bracket naming the interval. */
const melodicInterval = (low, high, label) => () => {
  const st = smallStaff();
  return lines(st) + note(st, P(low), 80, {stem: 'none'}) + note(st, P(high), 104, {stem: 'none'}) + intervalBracket(st, P(low), P(high), 116, label);
};

/** Lesson-specific medallions where the family drawing would repeat inside one course. */
const BY_LESSON = {
  'interval-distance': melodicInterval('C4', 'G4', '?'),
  'unison-octave': melodicInterval('C4', 'C5', '8'),
  seconds: melodicInterval('E4', 'F4', '2'),
  thirds: melodicInterval('C4', 'E4', '3'),
  'fourth-fifth': melodicInterval('C4', 'F4', '4'),
  'sixths-sevenths': melodicInterval('C4', 'A4', '6'),
  tritone: melodicInterval('F4', 'B4', 'зб4'),
  'interval-texture': () => DRAW.interval(),
  'stable-unstable': () => { // the scale with its stable degrees marked
    const st = smallStaff(), names = ['C4', 'D4', 'E4', 'F4', 'G4'], xs = [62, 82, 102, 122, 142];
    return lines(st) + names.map((n, i) => note(st, P(n), xs[i], {stem: 'none', cls: [0, 2, 4].includes(i) ? 'm-strong' : ''})).join('');
  },
  'major-mode': () => scaleLine(['C4', 'D4', 'E4', 'F4', 'G4'], -1),
  'minor-mode': () => scaleLine(['C4', 'D4', 'Eb4', 'F4', 'G4'], 2),
  'degrees-one-three': () => DRAW.degree(),
  'degrees-four-seven': () => {
    const st = smallStaff(), ps = ['F4', 'G4', 'A4', 'B4'].map(P), xs = [70, 92, 114, 136];
    return lines(st) + ps.map((p, i) => note(st, p, xs[i], {stem: 'none'})).join('') +
      xs.map((x, i) => `<text class="m-degree" x="${x}" y="${st.bottomY + 36}" text-anchor="middle">${i + 4}</text><path class="m-caret" d="M${x - 4} ${st.bottomY + 22} l4 -4 l4 4"/>`).join('');
  },
  'meter-two-three': () => meterBar(2),
  'meter-four': () => meterBar(4),
  'melody-development': () => { // a motif and its sequence one step higher
    const st = smallStaff(), a = ['E4', 'F4', 'G4'], b = ['F4', 'G4', 'A4'];
    return lines(st) + a.map((n, i) => note(st, P(n), 60 + i * 14, {stem: 'up'})).join('') + barline(st, 104) +
      b.map((n, i) => note(st, P(n), 114 + i * 14, {stem: 'up', cls: 'm-strong'})).join('') +
      `<path class="m-accent-line" d="M84 ${st.y - 18} Q100 ${st.y - 28} 114 ${st.y - 22}" marker-end="url(#m-arrow)"/>`;
  },
  'melody-mastery': () => DRAW.memory(),
  improvisation: () => smallStaffWith(st => chord(st, ['C4', 'E4', 'G4'].map(P), 66, {kind: 'whole'}) +
    ['G4', 'A4', 'G4', 'E4'].map((n, i) => note(st, P(n), 92 + i * 16, {stem: 'up', cls: 'm-strong'})).join(''))
};

/** Five-note scale line; the note at `mark` is the one that tells major from minor. */
function scaleLine(names, mark) {
  const st = smallStaff(), xs = [56, 77, 104, 126, 146];
  return lines(st) + names.map((n, i) => note(st, P(n), xs[i], {stem: 'none', cls: i === mark ? 'm-strong' : ''})).join('');
}

/** One bar in 2/4, 3/4 or 4/4 with the strong beat marked. */
function meterBar(beats) {
  const st = smallStaff(), step = 60 / beats;
  return lines(st) + `<text class="m-time" x="62" y="${st.y + 15}" text-anchor="middle">${beats}</text><text class="m-time" x="62" y="${st.y + 31}" text-anchor="middle">4</text>` +
    Array.from({length: beats}, (_, i) => note(st, P('G4'), 82 + i * step, {cls: i === 0 ? 'm-strong' : ''})).join('') + barline(st, 146);
}

Object.assign(BY_LESSON, {
  'major-minor-chords': () => DRAW.mode(),
  'altered-triads': () => smallStaffWith(st => chord(st, ['B3', 'D4', 'F4'].map(P), 80, {kind: 'whole'}) + chord(st, ['C4', 'E4', 'G#4'].map(P), 124, {kind: 'whole'}) +
    `<g class="m-alter">${accidental(1, 111, st.yOf(P('G#4')), 8)}</g>`),
  'seventh-chords': () => smallStaffWith(st => chord(st, ['C4', 'E4', 'G4', 'Bb4'].map(P), 100, {kind: 'whole'}) +
    `<g class="m-alter">${accidental(-1, 87, st.yOf(P('Bb4')), 8)}</g>`)
});

/**
 * @param {string} family lesson object family (see stage03/themes.js objectFamily)
 * @param {string} id unique id for gradients
 * @param {{main:string, accent:string}} colors course colours
 */
export function lessonMedallion(family, id, colors) {
  const lessonId = String(id).replace(/^lesson-/, '');
  const draw = BY_LESSON[lessonId] || DRAW[family] || DRAW.melody;
  return `<svg class="lesson-medallion" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    ${plate(id, colors)}
    <defs><marker id="${id}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${colors.main}"/></marker></defs>
    <g class="m-ink" style="--m-accent:${colors.main}" transform="translate(100 96) scale(1.22) translate(-100 -88)">${draw().replaceAll('url(#m-arrow)', `url(#${id}-arrow)`)}</g>
  </svg>`;
}

export const MEDALLION_FAMILIES = Object.freeze(Object.keys(DRAW));
