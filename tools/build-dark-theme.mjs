// Builds src/theme/dark-palette.css: the dark theme as real colours, not a filter over the page.
//
// Every colour declaration of the app's light styles gets a dark counterpart under
// html[data-theme="dark"]. The most used palette colours map exactly onto the dark palette
// variables (--bg-page, --bg-card, --text-main, --accent-gold …, defined in dark-theme.css); any
// other colour is mapped by its role in OKLCH:
//   • surfaces (backgrounds, borders, rings): light neutral surfaces and pale tints become deep
//     velvet; saturated accents (violet buttons, gold) and colours that are already dark stay;
//   • text: dark and mid text becomes light; saturated text keeps its hue and becomes lighter;
//     text over a background that the same rule keeps (gold button, dark chip) stays as it is.
// Pictures, SVG art and the festival keep their own colours: nothing is inverted.
//
// Run: node tools/build-dark-theme.mjs        (writes the file)
//      node tools/build-dark-theme.mjs --check (exit 1 if the file is out of date)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import postcss from 'postcss';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/theme/dark-palette.css');
const DARK = 'html[data-theme="dark"]';

// Styles that keep their own colours in both themes, and the hand-made dark theme files.
// audio/lab.css and control-scenes/ belong to separate dev pages with their own global selectors.
const SKIP_FILES = [/festival-v10\.css$/, /festival-v7\.css$/, /dark-theme\.css$/, /dark-palette\.css$/, /audio\/lab\.css$/, /control-scenes\//, /fonts\.css$/, /profile-scene\.css$/, /about-sheet\.css$/];
// Selectors of drawn art: their SVG paint (fill, stroke, stop-color) is never re-coloured.
const ART = /piano|keyboard|\.key\b|lesson-svg|corner-art|medal|-art\b|art-|cover|illustr|instrument|wood|staff-art/i;
// The festival is a night scene in both themes; the saturated colour cards keep their own colours
// (profile hero, skill cards, medals, game and trainer cards, support card, practice pickers).
const NIGHT = /\bf10|festival|profile-hero-card|skill-card|medal-disc|game-card|trainer-quick-card|personal-metrics article|support-card|game-runner|practice-settings \.settings-row|practice-pool|practice-categories button/i;

/** The exact palette: light colour → dark palette variable (surfaces and text separately). */
const SURFACE = {
  '#fcfaf7': 'var(--bg-page)', '#fffdf9': 'var(--bg-card)', '#ffffff': 'var(--bg-card)', '#fbf7ff': 'var(--bg-card)',
  '#f7f2ff': 'var(--dk-card-2)', '#f3eaff': 'var(--dk-card-2)', '#f1e7fd': 'var(--dk-card-2)', '#eee4fc': 'var(--bg-page)', '#ebe0fb': 'var(--bg-page)',
  '#e9d9ff': 'var(--dk-tint)', '#eadff5': 'var(--dk-tint)', '#e3d5f3': 'var(--dk-line)', '#d9c8ec': 'var(--dk-line)', '#d6c0f4': 'var(--dk-line)',
  '#e5b85c': 'var(--accent-gold)', '#8950db': 'var(--dk-accent)'
};
const TEXT = {
  '#24163b': 'var(--text-main)', '#2a1c3d': 'var(--text-main)', '#24173a': 'var(--text-main)', '#2e1a4d': 'var(--text-main)', '#24123e': 'var(--text-main)', '#2a2140': 'var(--text-main)',
  '#4f3f66': 'var(--text-muted)', '#5c4c70': 'var(--text-muted)', '#5a4a6c': 'var(--text-muted)', '#6c5a86': 'var(--text-muted)', '#4a3263': 'var(--text-muted)',
  '#5d4d70': 'var(--text-muted)', '#3f3150': 'var(--text-muted)', '#4f3b66': 'var(--text-muted)', '#6a5a7e': 'var(--text-muted)', '#4a3a60': 'var(--text-muted)',
  '#8950db': 'var(--dk-accent-text)', '#4b2190': 'var(--dk-accent-text)', '#7a5aa8': 'var(--dk-accent-text)', '#6b3fc0': 'var(--dk-accent-text)',
  '#e5b85c': 'var(--accent-gold)'
};

const TEXT_PROPS = new Set(['color', 'caret-color', 'text-decoration-color', 'column-rule-color', '-webkit-text-fill-color']);
const SURFACE_PROPS = new Set(['background', 'background-color', 'background-image', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-block', 'border-inline',
  'border-block-start', 'border-block-end', 'border-inline-start', 'border-inline-end', 'outline', 'outline-color', 'box-shadow', 'accent-color']);
const PAINT_PROPS = new Set(['fill', 'stroke', 'stop-color', 'flood-color']);
const BG_PROPS = new Set(['background', 'background-color', 'background-image']);

// ── colour maths (sRGB ↔ OKLab) ──
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toOklch([r, g, b]) {
  const [R, G, B] = [r, g, b].map(v => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return {L, C: Math.hypot(a, bb), h: (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360};
}
function fromOklch({L, C, h}) {
  for (let c = C; c >= 0; c -= 0.005) {
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    if (rgb.every(v => v >= -0.0005 && v <= 1.0005) || c < 0.005) return rgb.map(v => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255));
  }
  return [0, 0, 0];
}
const hex = ([r, g, b], alpha = 1) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('') + (alpha < 1 ? Math.round(alpha * 255).toString(16).padStart(2, '0') : '');

const NAMED = {white: [255, 255, 255], black: [0, 0, 0]};
const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/g;
const HAS_COLOR = new RegExp(COLOR.source);
function parse(token) {
  const t = token.toLowerCase();
  if (NAMED[t]) return {rgb: NAMED[t], a: 1};
  if (t.startsWith('#')) {
    let h = t.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = [0, 2, 4, 6].map(i => parseInt(h.slice(i, i + 2), 16));
    return {rgb: n.slice(0, 3), a: h.length === 8 ? n[3] / 255 : 1};
  }
  const parts = t.replace(/rgba?\(|\)/g, '').split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.slice(0, 3).some(p => p.includes('%') || Number.isNaN(Number(p)))) return null;
  const a = parts[3] == null ? 1 : parts[3].endsWith('%') ? Number(parts[3].slice(0, -1)) / 100 : Number(parts[3]);
  return {rgb: parts.slice(0, 3).map(Number), a};
}

/** Is this background colour kept as it is in the dark theme (saturated accent or already dark)? */
function keptSurface({L, C}) { return (C >= 0.1 && L <= 0.88) || L <= 0.6; }

function mapSurface(c) {
  const k = toOklch(c.rgb);
  if (keptSurface(k)) return null;
  let L;
  if (k.L > 0.9) L = 0.2 + (k.L - 0.9) * 0.4;
  else if (k.L > 0.6) L = 0.27 + (0.9 - k.L) * 0.6;
  const C = k.C < 0.012 ? 0.04 : Math.min(k.C, 0.07);
  const h = k.C < 0.012 ? 298 : k.h;
  return fromOklch({L, C, h});
}
function mapText(c) {
  const k = toOklch(c.rgb);
  if (k.L > 0.85) return null;
  if (k.C >= 0.09) return fromOklch({L: Math.max(k.L, 0.8), C: Math.min(k.C, 0.15), h: k.h});
  return fromOklch({L: 0.8 + (0.85 - k.L) / 0.85 * 0.15, C: Math.min(k.C, 0.04), h: k.C < 0.012 ? 298 : k.h});
}

/** Re-colour every colour in a declaration value; null when nothing changes. */
function recolour(value, role) {
  if (/url\(/i.test(value) && !/gradient/i.test(value)) return null;
  let changed = false;
  const out = value.replace(COLOR, token => {
    const c = parse(token);
    if (!c) return token;
    const key = hex(c.rgb);
    const exact = (role === 'text' ? TEXT : SURFACE)[key];
    if (exact && c.a === 1) { changed = true; return exact; }
    const mapped = role === 'text' ? mapText(c) : mapSurface(c);
    if (!mapped) return token;
    changed = true;
    return hex(mapped, c.a);
  });
  return changed ? out : null;
}

/** A custom property may be used as text, fill or background: light values become surfaces,
 *  dark neutral values (ink, hairlines) become light, accents are only lifted a little. */
function recolourVariable(value) {
  if (/url\(/i.test(value)) return null;
  let changed = false;
  const out = value.replace(COLOR, token => {
    const c = parse(token);
    if (!c) return token;
    const k = toOklch(c.rgb);
    let mapped = null;
    if (k.L > 0.85) mapped = mapSurface(c);
    else if (k.L < 0.4 && k.C < 0.09) mapped = mapText(c);
    else if (k.C >= 0.09 && k.L < 0.62) mapped = fromOklch({L: 0.62, C: k.C, h: k.h});
    if (!mapped) return token;
    changed = true;
    return hex(mapped, c.a);
  });
  return changed ? out : null;
}

function darkSelector(selector) {
  return selector.split(',').map(part => {
    const s = part.trim();
    if (/^:root\b/.test(s)) return DARK + s.slice(5);
    if (/^html\b/.test(s)) return DARK + s.slice(4);
    // The bare button reset keeps the weight of an element selector in the dark theme too, so a
    // button's own class (the gold festival buttons, untouched by this tool) still wins over it.
    if (/^button$/.test(s)) return `:where(${DARK}) ${s}`;
    return `${DARK} ${s}`;
  }).join(', ');
}

/** Every CSS file of the app, in a stable order. */
function cssFiles(dir = path.join(ROOT, 'src')) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return cssFiles(full);
    return e.name.endsWith('.css') && !SKIP_FILES.some(re => re.test(full)) ? [full] : [];
  }).sort();
}

export function buildDarkPalette() {
  const handMade = new Set();
  const files = cssFiles();
  const roots = files.map(file => ({file, root: postcss.parse(fs.readFileSync(file, 'utf8'), {from: file})}));
  roots.forEach(({root}) => root.walkRules(rule => {
    if (rule.selector.includes('data-theme')) rule.selector.split(',').forEach(s => handMade.add(s.replace(/(html)?\[data-theme=["']?dark["']?\]\s*/g, '').trim()));
  }));
  const out = postcss.root();
  let count = 0;
  for (const {file, root} of roots) {
    const block = [];
    root.walkRules(rule => {
      if (rule.parent?.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;
      if (rule.selector.includes('data-theme') || NIGHT.test(rule.selector)) return;
      const parts = rule.selector.split(',').map(s => s.trim()).filter(s => !handMade.has(s));
      if (!parts.length) return;
      const decls = rule.nodes.filter(n => n.type === 'decl');
      // Does this rule keep its own background (a gold button, a dark chip)? Then its text stays too.
      const bgs = decls.filter(d => BG_PROPS.has(d.prop)).flatMap(d => (d.value.match(COLOR) ?? []).map(parse).filter(Boolean));
      const keepsBackground = bgs.length > 0 && bgs.every(c => keptSurface(toOklch(c.rgb)));
      const art = ART.test(rule.selector);
      const made = [];
      for (const d of decls) {
        let value = null;
        if (d.prop.startsWith('--')) value = recolourVariable(d.value);
        else if (TEXT_PROPS.has(d.prop)) value = keepsBackground ? null : recolour(d.value, 'text');
        else if (SURFACE_PROPS.has(d.prop)) value = recolour(d.value, 'surface');
        else if (PAINT_PROPS.has(d.prop) && !art) {
          const c = (d.value.match(COLOR) ?? []).map(parse).find(Boolean);
          value = c && toOklch(c.rgb).L > 0.85 ? recolour(d.value, 'surface') : recolour(d.value, 'text');
        }
        // Declarations that keep their value are copied too, so that the dark rules cascade exactly
        // like the light ones (a kept white label on a violet chip must still beat the base rule).
        if (value == null && (TEXT_PROPS.has(d.prop) || SURFACE_PROPS.has(d.prop) || (PAINT_PROPS.has(d.prop) && !art))) value = d.value;
        if (value != null) made.push(postcss.decl({prop: d.prop, value, important: d.important}));
      }
      if (!made.length) return;
      const dark = postcss.rule({selector: darkSelector(parts.join(', '))});
      made.forEach(d => dark.append(d));
      // Keep media and supports conditions.
      let node = dark;
      for (let p = rule.parent; p && p.type === 'atrule'; p = p.parent) {
        const wrap = postcss.atRule({name: p.name, params: p.params});
        wrap.append(node); node = wrap;
      }
      block.push(node);
      count += 1;
    });
    if (block.length) {
      out.append(postcss.comment({text: ` ${path.relative(ROOT, file)} `}));
      block.forEach(n => out.append(n));
    }
  }
  const header = `/* GENERATED by tools/build-dark-theme.mjs: the dark theme in real colours (${count} rules).\n   Do not edit by hand; change the light styles or the map in the tool, then run it again. */\n`;
  return header + out.toResult().css.replace(/\n{2,}/g, '\n') + '\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const css = buildDarkPalette();
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (now !== css) { console.error('dark-palette.css is out of date: run node tools/build-dark-theme.mjs'); process.exit(1); }
    console.log('dark-palette.css is up to date');
  } else {
    fs.writeFileSync(OUT, css);
    console.log(`wrote ${path.relative(ROOT, OUT)} (${(css.length / 1024).toFixed(0)} KiB)`);
  }
}
