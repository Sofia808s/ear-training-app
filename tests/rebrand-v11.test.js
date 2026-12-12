// V11: the «Ear to Ear» brand, the icons, the dark theme in real colours, the daily box by role.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cadenceCount} from '../src/festival/ui/cadence-rules.js';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the brand is «Ear to Ear» everywhere the visitor sees a name', () => {
  for (const file of ['index.html', 'public/manifest.webmanifest', 'src/i18n/uk.js', 'src/i18n/en-ui.js', 'src/components/Onboarding.jsx', 'src/components/ProfileExtras.jsx', 'src/components/ProfileHome.jsx', 'src/course-map/copy.js', 'public/audio-credits.html']) {
    const text = read(file);
    assert.doesNotMatch(text, /EarTrainingApp|Ear Training App/, file);
  }
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.name, 'Ear to Ear');
  assert.equal(manifest.short_name, 'Ear to Ear');
  assert.match(read('index.html'), /<title>Ear to Ear<\/title>/);
  assert.match(read('src/core/support.js') + read('src/components/ProfileExtras.jsx') + read('src/components/ProfileHome.jsx'), /patreon|support/i);
});

test('every PWA icon exists with its real size', () => {
  const size = file => { const b = fs.readFileSync(new URL(`../public/${file}`, import.meta.url)); assert.equal(b.toString('ascii', 1, 4), 'PNG', file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(size('icons/icon-192.png'), [192, 192]);
  assert.deepEqual(size('icons/icon-512.png'), [512, 512]);
  assert.deepEqual(size('icons/icon-maskable-512.png'), [512, 512]);
  assert.deepEqual(size('apple-touch-icon.png'), [180, 180]);
  const ico = fs.readFileSync(new URL('../public/favicon.ico', import.meta.url));
  assert.equal(ico.readUInt16LE(2), 1);
  assert.ok(ico.readUInt16LE(4) >= 2);
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(new URL(`../public${icon.src}`, import.meta.url)), icon.src);
});

test('the dark theme uses real colours: no filter, palette variables, festival untouched', async () => {
  assert.doesNotMatch(read('index.html'), /ear-dark/);
  const dark = read('src/theme/dark-theme.css');
  assert.doesNotMatch(dark, /filter:\s*url/);
  for (const v of ['--bg-page: #140d24', '--bg-card: #1f1536', '--text-main: #f3ecff', '--accent-gold: #e5b85c']) assert.ok(dark.toLowerCase().includes(v), v);
  const palette = read('src/theme/dark-palette.css');
  assert.doesNotMatch(palette, /\.f10\b|\.festival|filter:/);
  for (const file of ['src/styles.css', 'src/theme/light-shell.css', 'src/theme/onboarding.css', 'src/course-map/course-route.css']) assert.doesNotMatch(read(file), /ear-dark/, file);
  let build;
  try { ({buildDarkPalette: build} = await import('../tools/build-dark-theme.mjs')); } catch { return; }
  assert.equal(build(), palette, 'dark-palette.css is out of date: run node tools/build-dark-theme.mjs');
});

test('Act III: the guest plays three closing notes, the soloist five (as many as the phrase has)', () => {
  assert.equal(cadenceCount(8, 'guest'), 3);
  assert.equal(cadenceCount(8, 'soloist'), 5);
  assert.equal(cadenceCount(5, 'soloist'), 4);
  assert.equal(cadenceCount(3, 'guest'), 2);
});

test('no internal edition code is shown in the Ukrainian music library', () => {
  const lib = read('src/components/MusicLibrary.jsx');
  assert.match(lib, /cleanCredit\(work\.composer\)/);
  assert.match(lib, /editionLabel\(work\)/);
});

test('Act III shows every note of the answer on the keys, in every piece of the day', async () => {
  const {piece, phraseNotes, OWN_IDS} = await import('../src/festival/material.js');
  const {cadenceKeys} = await import('../src/festival/ui/cadence-rules.js');
  for (const id of OWN_IDS) {
    const p = piece(id, {});
    const notes = phraseNotes(p, p.phrases[p.phrases.length - 1]);
    for (const role of ['guest', 'soloist']) {
      const target = notes.slice(-cadenceCount(notes.length, role));
      const keys = cadenceKeys(p, target);
      assert.ok(keys.length <= 11, id);
      for (const n of target) assert.ok(keys.includes(n.midi), `${id} ${role} ${n.midi}`);
    }
  }
});
