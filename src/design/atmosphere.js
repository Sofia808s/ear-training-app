// The artistic layer of the design system: light lavender rooms with volume and light.
// Every lesson identity has its own composition (window, arch, gallery, evening desk), its own
// light colour and sky, so that scenes are not one repeated wall and table.
// Wood and paper are materials of individual objects; the surfaces here are lavender pearl.
// Pure functions returning SVG strings; ids are prefixed by the scene prefix `p`.

import {identityOf} from './tokens.js';

const f = n => Math.round(n * 10) / 10;

/** Gradients and filters of one identity. Included once per SVG by `atmosphereDefs`. */
export function atmosphereDefs(p) {
  const id = identityOf(p);
  return `<linearGradient id="${p}-a-wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${id.wall[0]}"/><stop offset="1" stop-color="${id.wall[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-a-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${id.sky[0]}"/><stop offset="1" stop-color="${id.sky[1]}"/>
    </linearGradient>
    <radialGradient id="${p}-a-light" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${id.light}" stop-opacity=".75"/><stop offset=".55" stop-color="${id.light}" stop-opacity=".22"/><stop offset="1" stop-color="${id.light}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-a-shaft" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${id.light}" stop-opacity=".55"/><stop offset="1" stop-color="${id.light}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${p}-a-surface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${id.surface[0]}"/><stop offset="1" stop-color="${id.surface[1]}"/>
    </linearGradient>
    <linearGradient id="${p}-a-frame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFDF9"/><stop offset="1" stop-color="#E9DDF5"/>
    </linearGradient>
    <linearGradient id="${p}-a-leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#A9C8A0"/><stop offset="1" stop-color="#5E8A6C"/>
    </linearGradient>
    <linearGradient id="${p}-a-pot" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#D9C9EE"/><stop offset=".5" stop-color="#F6F0FD"/><stop offset="1" stop-color="#C6B2E4"/>
    </linearGradient>
    <radialGradient id="${p}-a-vignette" cx=".5" cy=".45" r=".75">
      <stop offset=".6" stop-color="#3B2466" stop-opacity="0"/><stop offset="1" stop-color="#3B2466" stop-opacity=".16"/>
    </radialGradient>
    <filter id="${p}-a-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="${p}-a-lift" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#4A2C7A" flood-opacity=".18"/>
    </filter>`;
}

/** A leafy trailing plant hanging from (x, y); `dir` 1 grows right, -1 left. */
function ivy(p, x, y, length, dir = 1) {
  let leaves = '';
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const lx = x + dir * (Math.sin(t * 3) * 18 + t * 26);
    const ly = y + t * length;
    const s = 12 + (i % 3) * 3;
    leaves += `<ellipse cx="${f(lx + dir * 10)}" cy="${f(ly)}" rx="${s}" ry="${f(s * .55)}" transform="rotate(${dir * (30 + (i % 2) * 40)} ${f(lx + dir * 10)} ${f(ly)})" fill="url(#${p}-a-leaf)" opacity="${.85 - t * .2}"/>`;
  }
  return `<g class="a-ivy"><path d="M${x} ${y} q${dir * 30} ${length * .4} ${dir * 26} ${length}" fill="none" stroke="#6E8F72" stroke-width="2.4"/>${leaves}</g>`;
}

/** A potted plant standing on the floor line at (x, base). */
function pottedPlant(p, x, base, size) {
  const leaves = [-60, -32, -8, 14, 38, 62].map((a, i) => {
    const len = size * (.8 + (i % 2) * .25);
    return `<ellipse cx="${x}" cy="${f(base - size * .5 - len * .45)}" rx="${f(size * .13)}" ry="${f(len * .45)}" transform="rotate(${a} ${x} ${f(base - size * .45)})" fill="url(#${p}-a-leaf)"/>`;
  }).join('');
  return `<g class="a-plant">${leaves}
    <path d="M${f(x - size * .28)} ${f(base - size * .5)} h${f(size * .56)} l${f(-size * .07)} ${f(size * .5)} h${f(-size * .42)}z" fill="url(#${p}-a-pot)"/>
    <ellipse cx="${x}" cy="${f(base - size * .5)}" rx="${f(size * .28)}" ry="${f(size * .05)}" fill="#C2ADE0"/>
  </g>`;
}

/** Soft floating particles of light (bokeh). Deterministic positions. */
function motes(p, width, height, count = 7) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = width * ((i * 0.618 + .13) % 1), y = height * (.12 + ((i * 0.37) % .55)), r = 4 + (i % 3) * 4;
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#FFFFFF" opacity="${.18 + (i % 3) * .08}"/>`);
  }
  return `<g class="a-motes">${out.join('')}</g>`;
}

/** Rectangular window with mullions and diagonal light shafts falling into the room. */
function windowLeft(p, width, height) {
  const w = Math.min(width * .2, height * .55), h = Math.min(height * .78, w * 1.45), x = width * .05, y = height * .08;
  const shaft = `<path d="M${f(x + w)} ${f(y)} L${f(x + w * 2.6)} ${f(height)} L${f(x + w * 1.4)} ${f(height)} L${f(x)} ${f(y + h)}Z" fill="url(#${p}-a-shaft)" opacity=".55"/>`;
  return `<g class="a-window">${shaft}
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="6" fill="url(#${p}-a-sky)"/>
    <ellipse cx="${f(x + w * .55)}" cy="${f(y + h * .7)}" rx="${f(w * .6)}" ry="${f(h * .18)}" fill="#BFD8B4" opacity=".45"/>
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="6" fill="none" stroke="url(#${p}-a-frame)" stroke-width="12"/>
    <path d="M${f(x + w / 2)} ${f(y)} V${f(y + h)} M${f(x)} ${f(y + h * .45)} H${f(x + w)}" stroke="#FBF7FF" stroke-width="7"/>
    <path d="M${f(x - 14)} ${f(y - 8)} q${f(w * .2)} ${f(h * .5)} ${f(4)} ${f(h + 16)} h-16 v${f(-h - 24)}z" fill="#F4ECFF" opacity=".9"/>
    <path d="M${f(x - 14)} ${f(y + h + 8)} h${f(w + 28)}" stroke="#E2D3F3" stroke-width="10" stroke-linecap="round"/>
  </g>`;
}

/** Tall arched window on the right with cool light and a translucent curtain. */
function archRight(p, width, height) {
  const w = Math.min(width * .2, height * .5), h = Math.min(height * .82, w * 1.7), x = width * .95 - w, y = height * .06;
  const r = w / 2;
  const arch = `M${f(x)} ${f(y + h)} V${f(y + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)} V${f(y + h)}Z`;
  return `<g class="a-arch">
    <path d="M${f(x)} ${f(y + h)} L${f(x - w * 1.6)} ${f(height)} L${f(x + w * .2)} ${f(height)}Z" fill="url(#${p}-a-shaft)" opacity=".5"/>
    <path d="${arch}" fill="url(#${p}-a-sky)"/>
    <circle cx="${f(x + w * .35)}" cy="${f(y + h * .35)}" r="${f(w * .16)}" fill="#FFFFFF" opacity=".55"/>
    <path d="${arch}" fill="none" stroke="url(#${p}-a-frame)" stroke-width="12"/>
    <path d="M${f(x + r)} ${f(y)} V${f(y + h)} M${f(x)} ${f(y + h * .55)} H${f(x + w)}" stroke="#F8FBFF" stroke-width="6"/>
    <path d="M${f(x + w + 10)} ${f(y)} q${f(-w * .25)} ${f(h * .5)} 0 ${f(h + 10)} h18 v${f(-h - 10)}z" fill="#EAF3FF" opacity=".85"/>
  </g>`;
}

/** Arched window at sunset: coral sky, a drape, warm light pooling on the wall. */
function sunsetArch(p, width, height) {
  const w = Math.min(width * .24, height * .6), h = Math.min(height * .8, w * 1.4), x = width * .62, y = height * .08, r = w / 2;
  const arch = `M${f(x)} ${f(y + h)} V${f(y + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)} V${f(y + h)}Z`;
  return `<g class="a-sunset">
    <ellipse cx="${f(x + r)}" cy="${f(y + h * .55)}" rx="${f(w * 1.6)}" ry="${f(h * .9)}" fill="url(#${p}-a-light)"/>
    <path d="${arch}" fill="url(#${p}-a-sky)"/>
    <circle cx="${f(x + r)}" cy="${f(y + h * .72)}" r="${f(w * .18)}" fill="#FFE7B8" opacity=".9"/>
    <path d="M${f(x)} ${f(y + h * .78)} q${f(w * .25)} -18 ${f(w * .5)} -4 t${f(w * .5)} -6 V${f(y + h)} H${f(x)}z" fill="#B98AB8" opacity=".55"/>
    <path d="${arch}" fill="none" stroke="url(#${p}-a-frame)" stroke-width="12"/>
    <path d="M${f(x - 24)} ${f(y - 10)} q${f(-w * .3)} ${f(h * .55)} ${f(-6)} ${f(h + 14)} h-22 v${f(-h - 20)}z" fill="#F3D3E2" opacity=".85"/>
  </g>`;
}

/** A gallery of three niches with golden light, for structures and their transformations. */
function gallery(p, width, height) {
  const n = 3, gap = width * .04, w = Math.min((width * .5 - gap * 2) / n, height * .32), h = Math.min(height * .7, w * 2.1), y = height * .1;
  const start = width * .5 - (n * w + (n - 1) * gap) / 2;
  let niches = '';
  for (let i = 0; i < n; i++) {
    const x = start + i * (w + gap), r = w / 2;
    niches += `<path d="M${f(x)} ${f(y + h)} V${f(y + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)} V${f(y + h)}Z" fill="url(#${p}-a-sky)" opacity="${i === 1 ? 1 : .75}"/>
      <path d="M${f(x)} ${f(y + h)} V${f(y + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)} V${f(y + h)}" fill="none" stroke="url(#${p}-a-frame)" stroke-width="9"/>`;
  }
  return `<g class="a-gallery">
    <ellipse cx="${f(width * .5)}" cy="${f(y + h * .45)}" rx="${f(width * .38)}" ry="${f(h * .7)}" fill="url(#${p}-a-light)"/>
    ${niches}
    <rect x="${f(start - gap)}" y="${f(y + h)}" width="${f(n * w + (n + 1) * gap)}" height="10" rx="4" fill="#EBDDBF"/>
  </g>`;
}

/** Evening: an indigo window with a moon and stars, and a warm lamp glow over the desk. */
function eveningDesk(p, width, height) {
  const w = Math.min(width * .2, height * .55), h = Math.min(height * .62, w * 1.2), x = width * .07, y = height * .08;
  const stars = [[.2, .2], [.42, .12], [.7, .3], [.3, .45], [.82, .16]]
    .map(([a, b], i) => `<circle cx="${f(x + w * a)}" cy="${f(y + h * b)}" r="${i % 2 ? 1.6 : 2.4}" fill="#FFF6DC" opacity=".9"/>`).join('');
  return `<g class="a-evening">
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="url(#${p}-a-sky)"/>${stars}
    <circle cx="${f(x + w * .72)}" cy="${f(y + h * .3)}" r="${f(w * .08)}" fill="#FFF1C9"/>
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="none" stroke="url(#${p}-a-frame)" stroke-width="12"/>
    <path d="M${f(x + w / 2)} ${f(y)} V${f(y + h)}" stroke="#F4EEFF" stroke-width="7"/>
    <ellipse cx="${f(width * .82)}" cy="${f(height * .55)}" rx="${f(width * .26)}" ry="${f(height * .5)}" fill="url(#${p}-a-light)"/>
  </g>`;
}

/** A wall shelf with books and a small brass ornament. */
function shelf(p, x, y, w) {
  const colors = ['#B79BE0', '#8E6FCB', '#E9DCF8', '#C9A65A', '#A58AD6', '#D8C6F1'];
  let books = '', bx = x + 10;
  colors.forEach((c, i) => { const bw = 12 + (i % 3) * 5, bh = 44 + (i % 4) * 9; books += `<rect x="${f(bx)}" y="${f(y - bh)}" width="${bw}" height="${bh}" rx="2" fill="${c}"/>`; bx += bw + 3; });
  return `<g class="a-shelf" opacity=".85">${books}
    <circle cx="${f(x + w - 30)}" cy="${f(y - 18)}" r="14" fill="url(#${p}-brass)"/>
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="9" rx="3" fill="#EADFF7"/>
    <rect x="${f(x)}" y="${f(y + 9)}" width="${f(w)}" height="6" fill="#3B2466" opacity=".08"/>
  </g>`;
}

const COMPOSITIONS = {'window-left': windowLeft, 'arch-right': archRight, 'sunset-arch': sunsetArch, gallery, 'evening-desk': eveningDesk};

/**
 * The room behind a scene: lavender wall, the identity's own window or arch and light,
 * plants and soft motes. Fills (0,0)–(width,height).
 */
export function room(p, {width, height}) {
  const id = identityOf(p);
  const composition = COMPOSITIONS[id.composition] || windowLeft;
  const plants = id.composition === 'arch-right' ? ivy(p, width * .03, 0, height * .45, 1)
    : id.composition === 'gallery' ? pottedPlant(p, width * .08, height, Math.min(160, height * .5)) + pottedPlant(p, width * .92, height, Math.min(140, height * .44))
    : ivy(p, width * .97, 0, height * .5, -1);
  return `<g class="a-room" data-identity="${id.composition}">
    <rect width="${width}" height="${height}" fill="url(#${p}-a-wall)"/>
    ${composition(p, width, height)}
    ${id.composition === 'evening-desk' || id.composition === 'sunset-arch' ? shelf(p, id.composition === 'sunset-arch' ? width * .08 : width * .7, height * .3, Math.min(width * .2, 240)) : ''}
    ${plants}
    ${motes(p, width, height)}
    <rect width="${width}" height="${height}" fill="url(#${p}-a-vignette)"/>
  </g>`;
}

/**
 * A pearl-lavender table surface from `top` down, with a lit front edge and a soft
 * reflection of the room light. Not wood: wood belongs to individual objects.
 */
export function surface(p, {width, height, top}) {
  return `<g class="a-surface">
    <rect x="0" y="${top}" width="${width}" height="${height - top}" fill="url(#${p}-a-surface)"/>
    <rect x="0" y="${top}" width="${width}" height="5" fill="#FFFFFF" opacity=".7"/>
    <rect x="0" y="${top + 5}" width="${width}" height="16" fill="#3B2466" opacity=".05"/>
    <ellipse cx="${f(width * .3)}" cy="${f(top + (height - top) * .45)}" rx="${f(width * .32)}" ry="${f((height - top) * .35)}" fill="#FFFFFF" opacity=".22" filter="url(#${p}-a-blur)"/>
  </g>`;
}

/**
 * A raster room from the author's own concept art (approved 7.12.2026 as a production base),
 * placed so its desk edge meets `deskY`, with a soft ivory veil over the quiet zone where the
 * teaching layer is drawn. The teaching layer stays programmatic on top.
 * @param {{href:string, sourceWidth:number, sourceHeight:number, sourceDeskY:number}} art
 */
export function backdrop(p, art, {width, height, deskY, veil = null}) {
  const scale = Math.max(width / art.sourceWidth, deskY / art.sourceDeskY, height / art.sourceHeight);
  const w = art.sourceWidth * scale, h = art.sourceHeight * scale;
  const x = (width - w) / 2, y = deskY - art.sourceDeskY * scale;
  const v = veil ? `<defs><radialGradient id="${p}-veil" cx="${veil.cx}" cy="${veil.cy}" r="${veil.r}">
      <stop offset="0" stop-color="#FCFAF7" stop-opacity="${veil.opacity ?? .72}"/><stop offset="1" stop-color="#FCFAF7" stop-opacity="0"/></radialGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#${p}-veil)"/>` : '';
  return `<image class="room-backdrop" href="${art.href}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"/>${v}`;
}

/** Concept-based rooms, cropped from the author's originals in EarTraining_ART_ALIGNMENT/01_OUR_MOCKUPS. */
export const ROOM_ART = Object.freeze({
  // Concept 35 without its own metronome (crop x 250–1672, y 0–735): window left, lavender wall, desk.
  pulse: {href: '/art/course-scenes/room-pulse-35.webp', sourceWidth: 1422, sourceHeight: 735, sourceDeskY: 640},
  // Concept 31 in full: window and piano left, brass lamp and shelf right; graded to evening in code.
  dictation: {href: '/art/course-scenes/room-dictation-31.webp', sourceWidth: 1672, sourceHeight: 941, sourceDeskY: 640}
});

/** Evening grade for a daylight concept: indigo multiply and a warm pool of lamp light. */
export function eveningGrade(p, {width, height, lampX, lampY}) {
  return `<defs><radialGradient id="${p}-lamp" cx="${lampX / width}" cy="${lampY / height}" r=".42">
      <stop offset="0" stop-color="#FFE2A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></radialGradient></defs>
    <rect width="${width}" height="${height}" fill="#3B3470" opacity=".26" style="mix-blend-mode:multiply"/>
    <rect width="${width}" height="${height}" fill="url(#${p}-lamp)" style="mix-blend-mode:screen"/>`;
}
