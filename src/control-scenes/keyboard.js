// A volumetric piano keyboard segment: ivory and ebony keys, a wooden key slip and real key geometry.
import {UK_LETTER} from './notation.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const LETTER = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const isWhite = midi => WHITE.includes(((midi % 12) + 12) % 12);

/**
 * Lays out keys from `low` to `high` (both white keys) inside width `width`.
 * Returns {svg(state), centerOf(midi), topY, bottomY}.
 */
export function keyboard(p, {x, y, width, height = 150, low = 60, high = 72, labels = true}) {
  const whites = [];
  for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const ww = width / whites.length, bw = ww * .58, bh = height * .62;
  const whiteX = m => x + whites.indexOf(m) * ww;
  const blackX = m => whiteX(m - 1) + ww - bw / 2;
  const centerOf = m => isWhite(m) ? whiteX(m) + ww / 2 : blackX(m) + bw / 2;

  function svg({sounding = [], marked = [], dim = false, labelled = null} = {}) {
    const on = new Set(sounding), mark = new Set(marked);
    const whiteKeys = whites.map(m => {
      const kx = whiteX(m), lit = on.has(m);
      const name = UK_LETTER[LETTER[((m % 12) + 12) % 12]] + (Math.floor(m / 12) - 1);
      const showLabel = labels && (labelled === null || labelled.includes(m));
      return `<g class="key white${lit ? ' lit' : ''}${mark.has(m) ? ' marked' : ''}" data-midi="${m}">
        <rect x="${kx + 1}" y="${y}" width="${ww - 2}" height="${height}" rx="5" fill="url(#${p}-${lit ? 'ivory-lit' : 'ivory'})" stroke="#cbbfae"/>
        <rect x="${kx + 3}" y="${y + height - 10}" width="${ww - 6}" height="7" rx="3" fill="#000" opacity=".06"/>
        ${showLabel ? `<text x="${kx + ww / 2}" y="${y + height - 18}" text-anchor="middle" class="key-label">${name}</text>` : ''}
        ${mark.has(m) && !lit ? `<circle class="key-mark" cx="${kx + ww / 2}" cy="${y + height - 44}" r="${Math.min(7, ww * .14)}" fill="#b08af7" opacity=".85"/>` : ''}
      </g>`;
    }).join('');
    const blacks = [];
    for (let m = low; m <= high; m++) if (!isWhite(m)) blacks.push(m);
    const blackKeys = blacks.map(m => {
      const kx = blackX(m), lit = on.has(m);
      return `<g class="key black${lit ? ' lit' : ''}${mark.has(m) ? ' marked' : ''}" data-midi="${m}">
        <rect x="${kx}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="url(#${p}-${lit ? 'ebony-lit' : 'ebony'})"/>
        <rect x="${kx + bw * .18}" y="${y + 3}" width="${bw * .64}" height="${bh * .72}" rx="2" fill="#fff" opacity="${lit ? .18 : .09}"/>
        ${mark.has(m) && !lit ? `<circle class="key-mark" cx="${kx + bw / 2}" cy="${y + bh - 14}" r="${Math.min(6, bw * .2)}" fill="#d6bcff"/>` : ''}
      </g>`;
    }).join('');
    return `<g class="keyboard${dim ? ' dim' : ''}" filter="url(#${p}-soft)">
      <rect x="${x - 14}" y="${y - 20}" width="${width + 28}" height="${height + 34}" rx="10" fill="url(#${p}-walnut)"/>
      <rect x="${x - 14}" y="${y - 20}" width="${width + 28}" height="${height + 34}" rx="10" fill="url(#${p}-grain)"/>
      <rect x="${x - 4}" y="${y - 6}" width="${width + 8}" height="6" rx="2" fill="#2a160a" opacity=".55"/>
      ${whiteKeys}${blackKeys}
      <rect x="${x}" y="${y}" width="${width}" height="8" fill="#000" opacity=".08"/>
    </g>`;
  }
  return {svg, centerOf, topY: y, bottomY: y + height, whiteWidth: ww};
}
