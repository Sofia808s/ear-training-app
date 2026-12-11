#!/usr/bin/env node
/**
 * Imports owner-approved art from incoming_art/ (never modified) into public/art.
 * For each mapped file: SHA256 of the original, size, alpha check, bounding box of opaque
 * pixels (alpha > 8) as a share of the canvas, then a WebP made by Chrome's encoder.
 *   node tools/art/import-incoming.mjs
 * Writes docs/FINAL/ART_INTAKE.json. Files that are not mapped are listed as unidentified.
 */
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, readdirSync, mkdirSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;
const IN = path.join(ROOT, 'incoming_art');
// Identified by looking at the pictures against MISSING_ART_PRODUCTION_BRIEFS.md §4–5.
const MAP = {
  'd95195e3-cdb6-4a2b-a8ff-294d4ff95529.png': {id: 'R11', course: 1, out: 'art/course-corners/r11-course-1.webp', width: 800},
  'cdbd9e16-981e-425a-b905-47e3b7af569a.png': {id: 'R12', course: 2, out: 'art/course-corners/r12-course-2.webp', width: 800},
  'cadd8670-3ec4-43ce-b1ba-cf1971f967c1.png': {id: 'R13', course: 3, out: 'art/course-corners/r13-course-3.webp', width: 800},
  '9737a1f6-25c5-42bd-b296-b00c53c5ab48.png': {id: 'R14', course: 4, out: 'art/course-corners/r14-course-4.webp', width: 800},
  '6efad761-b01f-47e4-87fc-8c3e9c6a1f6b.png': {id: 'R15', course: 5, out: 'art/course-corners/r15-course-5.webp', width: 800},
  '414f7e11-c461-4213-8b02-61e4c8f7bf66.png': {id: 'R16', course: 6, out: 'art/course-corners/r16-course-6.webp', width: 800},
  '7f89b467-1fc2-4667-9b2f-1939a62c26a1.png': {id: 'R6', layer: 'body+pendulum (one layer)', note: 'not imported: the pendulum is not a separate layer; 1.2 keeps the coded metronome'},
  'eb4660b9-22e9-4497-b41f-b1dbd153cdc4.png': {id: 'R18', layer: 'body+tines (one layer)', out: 'art/objects/r18-tuning-fork-static.webp', width: 500}
};
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9500 + Math.floor(Math.random() * 300);
const wait = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'art-'))}`, '--allow-file-access-from-files', 'about:blank'], {stdio: 'ignore'});
let target;
for (let i = 0; i < 60 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch {} if (!target) await wait(200); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
let n = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise(r => { ws.onopen = r; });
const send = (method, params = {}) => new Promise(r => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({id, method, params})); });
await send('Page.navigate', {url: 'file://' + IN + '/'}); await wait(500);

const files = readdirSync(IN).filter(f => f.endsWith('.png')).sort();
const intake = [];
for (const file of files) {
  const bytes = readFileSync(path.join(IN, file));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const map = MAP[file];
  const expr = `(async () => {
    const img = new Image(); img.src = ${JSON.stringify('file://' + path.join(IN, file))}; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let minX = c.width, minY = c.height, maxX = 0, maxY = 0, transparent = 0, halo = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4, a = d[i + 3];
      if (a <= 8) { transparent++; continue; }
      if (a < 250 && d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) halo++;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    let webp = null;
    if (${map?.width || 0}) {
      const w = ${map?.width || 0}, h = Math.round(c.height * w / c.width);
      const o = document.createElement('canvas'); o.width = w; o.height = h;
      const og = o.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(img, 0, 0, w, h);
      webp = {w, h, data: o.toDataURL('image/webp', 0.9)};
    }
    return {width: c.width, height: c.height, transparentShare: +(transparent / (c.width * c.height)).toFixed(3), whiteHaloPixels: halo,
      bbox: {x0: +(minX / c.width).toFixed(3), y0: +(minY / c.height).toFixed(3), x1: +(maxX / c.width).toFixed(3), y1: +(maxY / c.height).toFixed(3)}, webp};
  })()`;
  const r = (await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true})).result.result.value;
  const row = {file, sha256, width: r.width, height: r.height, alpha: r.transparentShare > 0, transparentShare: r.transparentShare, whiteHaloPixels: r.whiteHaloPixels, bbox: r.bbox};
  if (map && !map.width) Object.assign(row, map);
  else if (map) {
    const out = path.join(ROOT, 'public', map.out);
    mkdirSync(path.dirname(out), {recursive: true});
    const data = Buffer.from(r.webp.data.split(',')[1], 'base64');
    writeFileSync(out, data);
    Object.assign(row, map, {out: '/' + map.out, outWidth: r.webp.w, outHeight: r.webp.h, outSha256: createHash('sha256').update(data).digest('hex'), outBytes: data.length});
  } else row.id = 'unidentified';
  intake.push(row);
  console.log(row.id, file.slice(0, 8), `${r.width}×${r.height}`, 'alpha', row.alpha, 'bbox', JSON.stringify(r.bbox), row.outBytes ?? '');
}
writeFileSync(path.join(ROOT, 'docs/FINAL/ART_INTAKE.json'), JSON.stringify({updatedAt: new Date().toISOString().slice(0, 10), source: 'incoming_art/ (originals untouched)', files: intake}, null, 1));
ws.close(); chrome.kill();
