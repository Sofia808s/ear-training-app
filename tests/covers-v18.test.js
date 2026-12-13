import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {pieceCover, PIECE_COVER} from '../src/explore/piece-covers.js';
import {PUBLISHED} from '../src/explore/catalog.js';

const root = new URL('../', import.meta.url);
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(new URL(file, root))).digest('hex');

test('v18 covers: all 24 approved covers are in public/art/works, byte for byte', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('music/v6/package/design/art-manifest.json', root), 'utf8'));
  assert.equal(manifest.covers.length, 24);
  for (const c of manifest.covers) assert.equal(sha(`public/art/works/${c.id}.webp`), c.sha256, c.id);
});

test('v18 covers: every public piece shows a cover of the approved set', () => {
  for (const id of Object.keys(PIECE_COVER)) assert.ok(PUBLISHED.some(p => p.id === id), id);
  assert.equal(pieceCover('shchedryk').src, '/art/works/UA01.webp');
  for (const p of PUBLISHED) assert.ok(pieceCover(p.id), p.id);
  assert.equal(pieceCover('bach-invention-1').src, '/art/works/W04.webp');
  assert.equal(pieceCover('chopin-prelude-20').src, '/art/works/W09.webp');
  assert.match(fs.readFileSync(new URL('src/components/Explore.jsx', root), 'utf8'), /piece-banner/);
});
