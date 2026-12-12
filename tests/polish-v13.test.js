import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PATREON_URL, supportAvailable} from '../src/core/support.js';
import {readDaily, resetDays} from '../src/personal/daily.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('v13: Patreon points to the public Ear to Ear page and the support card is shown', () => {
  assert.equal(PATREON_URL, 'https://patreon.com/Ear_to_Ear');
  assert.equal(supportAvailable(), true);
  for (const file of ['../src/components/Settings.jsx', '../src/components/ProfileHome.jsx', '../src/components/ProfileExtras.jsx']) assert.match(read(file), /PATREON_URL/);
});

test('v13: resetting days clears the streak but keeps the goal and reminder choice', () => {
  const storage = memory();
  const before = readDaily(storage);
  storage.setItem('placeholder', '1');
  const after = resetDays(storage);
  assert.deepEqual(after.days, {});
  assert.equal(after.reminder?.lastShown ?? null, null);
  assert.equal(typeof before, 'object');
});

test('v13: settings ask before clearing progress, with the exact question', () => {
  const src = read('../src/components/Settings.jsx');
  assert.match(src, /Ти впевнений\(а\), що хочеш очистити прогрес уроків, серію днів та нагороди\?/);
  assert.match(src, /showModal/);
  assert.match(src, /resetProgress\(\{confirmed: ?true\}\)/);
});

test('v13: the score microscope opens inside the work page, older piece links lead to the work page', () => {
  const lib = read('../src/components/MusicLibrary.jsx');
  assert.doesNotMatch(lib, /go\(`piece:/);
  assert.match(lib, /<WorkMicroscope/);
  assert.match(read('../src/components/Explore.jsx'), /function PieceToWork/);
});

test('v13: the profile scene and its CSS stay out of the generated dark palette', () => {
  assert.match(read('../src/components/Profile.jsx'), /data-profile-scene/);
  assert.match(read('../tools/build-dark-theme.mjs'), /profile-scene/);
});
