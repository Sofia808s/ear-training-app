// Intro scene of «Різдвяна мандрівка»: a winter window with the first star, a candle on the
// sill and an open notebook. Programmatic art from the shared lesson-art materials.
import {materials, wall, desk} from '../lesson-art/materials.js';
import {nightWindow} from '../lesson-art/instruments.js';

export function christmasScene({openChapters = 0, total = 7, done = 0} = {}) {
  const p = 'fx';
  const star = `<g class="first-star"><path d="M735 88 l9 22 24 2 -18 15 6 23 -21 -12 -21 12 6 -23 -18 -15 24 -2z" fill="#ffe7a8"/><circle cx="744" cy="122" r="46" fill="#ffe7a8" opacity=".16"/></g>`;
  const candle = `<g class="candle"><ellipse cx="300" cy="318" rx="70" ry="10" fill="#000" opacity=".12"/>
    <rect x="282" y="236" width="36" height="82" rx="6" fill="#f6ead2"/><rect x="282" y="236" width="12" height="82" rx="6" fill="#fff" opacity=".5"/>
    <path d="M300 200 q14 18 0 34 q-14 -16 0 -34z" fill="#ffc45a"/><circle cx="300" cy="222" r="44" fill="#ffd98a" opacity=".22"/></g>`;
  const path = Array.from({length: total}, (_, i) => {
    const x = 470 + i * 64, lit = i < openChapters, passed = i < done;
    return `<g><circle cx="${x}" cy="342" r="${passed ? 14 : 11}" fill="${passed ? '#f2c45a' : lit ? '#ffd98a' : '#efe3d1'}" stroke="${lit ? '#c9932f' : '#cdbfa8'}"/>${passed ? `<circle cx="${x}" cy="342" r="26" fill="#ffd98a" opacity=".22"/>` : ''}<text x="${x}" y="378" text-anchor="middle" font-size="15" fill="#5a4a6c">${i + 1}</text></g>`;
  }).join('');
  return `<svg class="lesson-svg festival-scene" viewBox="0 0 1200 400" role="img" aria-label="Зимове вікно з першою зіркою, свічка на підвіконні, шлях із ${total} вечорів, відкрито ${openChapters}, пройдено ${done}">
    ${materials(p)}${wall(p, {width: 1200, height: 400})}
    ${nightWindow(p, {x: 640, y: 40, w: 360, h: 230})}${star}
    ${desk(p, {width: 1200, height: 400, top: 300})}${candle}
    <path d="M470 342 H${470 + (total - 1) * 64}" stroke="#cdbfa8" stroke-width="3" stroke-dasharray="6 8"/>${path}
  </svg>`;
}
