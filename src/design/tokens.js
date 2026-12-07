// Design tokens shared by CSS (tokens.css mirrors them) and by the SVG art layer.
// Working values from the art brief (07.12.2026); contrast checked in tests/design.test.js.

export const COLOR = Object.freeze({
  lavender: '#F7F2FF',   // base lavender surface
  ivory: '#FCFAF7',      // page background
  mist: '#E9D9FF',       // light lavender surfaces, selected states
  primary: '#8950DB',    // primary actions, focus
  secondary: '#B08AF7',  // secondary accents, brackets
  ink: '#24163B',        // main text
  inkSoft: '#4F3F66',    // secondary text (AA on ivory and lavender)
  line: '#E3D5F3'        // hairlines
});

/** Course identities: a base pair per course (lessons may add secondary accents). */
export const COURSE = Object.freeze({
  1: {name: 'лаванда і золото', main: '#8950DB', accent: '#C9973A'},
  2: {name: 'синій і бірюза', main: '#3F6FD8', accent: '#2E9A9A'},
  3: {name: 'корал і рожевий', main: '#D9624E', accent: '#D45C93'},
  4: {name: 'золото й охра', main: '#B9852B', accent: '#9A6A1E'},
  5: {name: 'синій і фіолетовий', main: '#4E58C9', accent: '#7C4FCF'},
  6: {name: 'смарагд і бірюза', main: '#1F8F6E', accent: '#2A9AA8'}
});

/**
 * Scene identities: the light, sky and accent of each lesson's room.
 * Each has its own composition so that scenes never repeat one wall-and-table picture.
 */
export const IDENTITY = Object.freeze({
  pulse: {
    composition: 'window-left',
    wall: ['#EFE5FD', '#DCC9F6'], sky: ['#FDE9C8', '#F6D2E6'], light: '#FFE6B0', accent: '#C9973A', second: '#4FA9A0',
    surface: ['#F4ECFD', '#DFCDF5']
  },
  thirds: {
    composition: 'arch-right',
    wall: ['#E3ECFB', '#CFD7F4'], sky: ['#CDEFF0', '#BBD3F6'], light: '#D6F3F1', accent: '#2E9A9A', second: '#3F6FD8',
    surface: ['#EEF3FD', '#D5DEF5']
  },
  tonic: {
    composition: 'sunset-arch',
    wall: ['#F7E3EC', '#E6CFEA'], sky: ['#FFD9B8', '#F3A7A8'], light: '#FFD3B4', accent: '#D9624E', second: '#8950DB',
    surface: ['#FBEFF2', '#EBD5E6']
  },
  inversions: {
    composition: 'gallery',
    wall: ['#F6EEDF', '#E7D8F1'], sky: ['#FFF0CC', '#F3DDB0'], light: '#FFE9B8', accent: '#B9852B', second: '#8950DB',
    surface: ['#FAF3E6', '#E9DCEF']
  },
  dictation: {
    composition: 'evening-desk',
    wall: ['#E6E0FA', '#CBC1EE'], sky: ['#3B3470', '#6E61A8'], light: '#FFE2A8', accent: '#4E58C9', second: '#8950DB',
    surface: ['#EDE6FB', '#D6CAF2']
  },
  festival: {
    composition: 'evening-desk',
    wall: ['#ECE3F8', '#D7C7EE'], sky: ['#2E2A5E', '#5E4F98'], light: '#FFD98A', accent: '#C9973A', second: '#B23A48',
    surface: ['#F3EBFA', '#DCCDEE']
  },
  neutral: {
    composition: 'window-left',
    wall: ['#F2EAFD', '#E2D3F7'], sky: ['#FBEBD3', '#EBD9F7'], light: '#FFF0CC', accent: '#8950DB', second: '#B08AF7',
    surface: ['#F6F0FD', '#E5D8F6']
  }
});

/** SVG id prefixes used by the scenes → identity. Unknown prefixes get the neutral room. */
const PREFIX = {lp: 'pulse', pulse: 'pulse', lt: 'thirds', thirds: 'thirds', ln: 'tonic', tonic: 'tonic',
  li: 'inversions', inv: 'inversions', inversions: 'inversions', ld: 'dictation', dict: 'dictation', dictation: 'dictation', fx: 'festival', em: 'tonic', eg: 'thirds', et: 'pulse', ex: 'dictation'};
export const identityOf = prefix => IDENTITY[PREFIX[prefix] || 'neutral'];
export const identityName = prefix => PREFIX[prefix] || 'neutral';

/** WCAG relative luminance contrast ratio of two #RRGGBB colours. */
export function contrast(a, b) {
  const lum = hex => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
}
