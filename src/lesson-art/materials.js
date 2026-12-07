// Shared SVG materials for the artistic layer: wood, paper, brass, ivory and ebony, light and shadow.
// Each scene includes these <defs> once; ids are prefixed per scene to stay unique in one document.
// The room and the table come from the design system (src/design/atmosphere.js): each lesson
// has its own lavender room; wood and paper stay as materials of objects.
import {atmosphereDefs, room, surface} from '../design/atmosphere.js';

export function materials(p) {
  return `<defs>${atmosphereDefs(p)}
  <linearGradient id="${p}-walnut" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9a6438"/><stop offset=".45" stop-color="#7a4a27"/><stop offset="1" stop-color="#5a3418"/>
  </linearGradient>
  <linearGradient id="${p}-walnut-side" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5c3519"/><stop offset="1" stop-color="#7d4c28"/>
  </linearGradient>
  <pattern id="${p}-grain" width="160" height="22" patternUnits="userSpaceOnUse">
    <path d="M0 6 C40 2 80 10 160 5 M0 15 C50 12 100 19 160 14" fill="none" stroke="#3e220e" stroke-opacity=".16" stroke-width="1.2"/>
  </pattern>
  <linearGradient id="${p}-desk" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c99a6b"/><stop offset="1" stop-color="#a87849"/>
  </linearGradient>
  <linearGradient id="${p}-paper" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fffdf8"/><stop offset=".7" stop-color="#f8f1e4"/><stop offset="1" stop-color="#efe4d1"/>
  </linearGradient>
  <linearGradient id="${p}-page-fold" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#d8c9b0" stop-opacity=".0"/><stop offset=".5" stop-color="#cdb99a" stop-opacity=".55"/><stop offset="1" stop-color="#d8c9b0" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${p}-lacquer" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4A3A63"/><stop offset=".25" stop-color="#2E2341"/><stop offset="1" stop-color="#1B1428"/>
  </linearGradient>
  <linearGradient id="${p}-lacquer-shine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".35" stop-color="#E9D9FF" stop-opacity=".28"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="${p}-brass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f3dc9b"/><stop offset=".35" stop-color="#d4ae5a"/><stop offset=".7" stop-color="#a87c2c"/><stop offset="1" stop-color="#e6c674"/>
  </linearGradient>
  <linearGradient id="${p}-steel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8d8f96"/><stop offset=".5" stop-color="#e9eaee"/><stop offset="1" stop-color="#9a9ca3"/>
  </linearGradient>
  <linearGradient id="${p}-ivory" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fffefa"/><stop offset=".85" stop-color="#f4efe4"/><stop offset="1" stop-color="#ddd3c2"/>
  </linearGradient>
  <linearGradient id="${p}-ivory-lit" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f3e9ff"/><stop offset=".85" stop-color="#ddc7fb"/><stop offset="1" stop-color="#c3a3f2"/>
  </linearGradient>
  <linearGradient id="${p}-ebony" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3a3340"/><stop offset=".8" stop-color="#1d1822"/><stop offset="1" stop-color="#0f0c12"/>
  </linearGradient>
  <linearGradient id="${p}-ebony-lit" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9a72d8"/><stop offset="1" stop-color="#5d38a0"/>
  </linearGradient>
  <radialGradient id="${p}-lamp" cx=".3" cy=".1" r=".9">
    <stop offset="0" stop-color="#fff4d6" stop-opacity=".85"/><stop offset=".45" stop-color="#fbe6c0" stop-opacity=".25"/><stop offset="1" stop-color="#fbe6c0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="${p}-glow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#b08af7" stop-opacity=".55"/><stop offset="1" stop-color="#b08af7" stop-opacity="0"/>
  </radialGradient>
  <filter id="${p}-shadow" x="-20%" y="-20%" width="140%" height="160%">
    <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#3c2414" flood-opacity=".28"/>
  </filter>
  <filter id="${p}-soft" x="-10%" y="-10%" width="120%" height="140%">
    <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#2a1a10" flood-opacity=".22"/>
  </filter>
  <filter id="${p}-paper-noise">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .32  0 0 0 .06 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
    <linearGradient id="${p}-night" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2f2552"/><stop offset=".7" stop-color="#5b4a8a"/><stop offset="1" stop-color="#8a74b8"/>
  </linearGradient>
</defs>`;
}

/** The table of the scene: the identity's pearl surface (design system). */
export function desk(p, box) { return surface(p, box); }

/** The room of the scene: the identity's own composition and light (design system). */
export function wall(p, box) { return room(p, box); }

/** Earlier warm wooden desk (Stage 04.7), kept for comparison galleries. */
export function classicDesk(p, {width, height, top}) {
  return `<g class="desk">
    <rect x="0" y="${top}" width="${width}" height="${height - top}" fill="url(#${p}-desk)"/>
    <rect x="0" y="${top}" width="${width}" height="${height - top}" fill="url(#${p}-grain)"/>
    <rect x="0" y="${top}" width="${width}" height="6" fill="#e2bf95" opacity=".7"/>
    <path d="M0 ${top} L${width * .42} ${top} L${width * .2} ${height} L0 ${height}Z" fill="#fff3da" opacity=".18"/>
  </g>`;
}

/** Earlier beige studio wall (Stage 04.7), kept for comparison galleries. */
export function classicWall(p, {width, height}) {
  return `<g class="wall">
    <rect width="${width}" height="${height}" fill="#f6efe6"/>
    <rect width="${width}" height="${height}" fill="url(#${p}-lamp)"/>
    <path d="M${width * .08} 0 h${width * .16} l${width * .1} ${height * .62} h${-width * .16}Z" fill="#fff8ea" opacity=".55"/>
    <path d="M${width * .29} 0 h${width * .07} l${width * .1} ${height * .62} h${-width * .07}Z" fill="#fff8ea" opacity=".35"/>
  </g>`;
}

/** A sheet of manuscript paper with a soft shadow; returns the group opening and closing. */
export function paperSheet(p, {x, y, width, height, rotate = 0}) {
  return `<g transform="rotate(${rotate} ${x + width / 2} ${y + height / 2})" filter="url(#${p}-shadow)">
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="url(#${p}-paper)"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="#fff" filter="url(#${p}-paper-noise)"/>
  </g>`;
}

/** A pencil lying on the desk: cedar body, lavender lacquer, brass ferrule. */
export function pencil(p, {x, y, length = 220, angle = -12}) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})" filter="url(#${p}-soft)">
    <path d="M0 0 L${length - 34} -7 L${length - 34} 7 Z" fill="none"/>
    <rect x="0" y="-7" width="${length - 40}" height="14" rx="2" fill="#a77fe4"/>
    <rect x="0" y="-7" width="${length - 40}" height="5" fill="#c8aaf6" opacity=".8"/>
    <rect x="-16" y="-7" width="18" height="14" rx="1.5" fill="url(#${p}-brass)"/>
    <rect x="-28" y="-6" width="13" height="12" rx="4" fill="#e9a7a0"/>
    <path d="M${length - 40} -7 L${length - 6} 0 L${length - 40} 7Z" fill="#e8c9a0"/>
    <path d="M${length - 14} -1.6 L${length - 4} 0 L${length - 14} 1.6Z" fill="#3b3140"/>
  </g>`;
}

/**
 * A spiral music notebook seen from above: lavender cover peeking under the page,
 * brass rings along the left edge and a ribbon bookmark. The page itself is plain paper
 * so that real notation can be drawn on it.
 */
export function spiralNotebook(p, {x, y, width, height}) {
  const rings = [];
  for (let ry = y + 26; ry < y + height - 16; ry += 34) {
    rings.push(`<g><ellipse cx="${x + 2}" cy="${ry}" rx="13" ry="6" fill="none" stroke="url(#${p}-brass)" stroke-width="4"/><circle cx="${x + 14}" cy="${ry}" r="3.4" fill="#cdbfe4"/></g>`);
  }
  return `<g class="spiral-notebook">
    <g filter="url(#${p}-shadow)"><rect x="${x - 10}" y="${y + 8}" width="${width + 18}" height="${height + 4}" rx="12" fill="#9C79D6"/></g>
    <rect x="${x - 10}" y="${y + 8}" width="${width + 18}" height="${height + 4}" rx="12" fill="#B596E6"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="url(#${p}-paper)"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="#fff" filter="url(#${p}-paper-noise)"/>
    <path d="M${x + width - 34} ${y - 4} h16 v${Math.min(70, height * .18)} l-8 -10 l-8 10z" fill="#8950DB"/>
    ${rings.join('')}
  </g>`;
}
