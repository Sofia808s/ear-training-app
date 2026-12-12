import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createStoryTransport} from '../src/audio/transport.js';
import {offlineStatus, offlineText} from '../src/personal/offline.js';
import {WORK_EXCERPTS} from '../src/explore/work-excerpts.js';
import {microscopeSvg} from '../src/explore/score-view.js';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('v15 story: notes count as heard once played through, even with no animation frame inside them', async () => {
  const score = {duration: 2, events: [{at: 0, duration: .05, notes: [60], velocity: .7}, {at: .5, duration: .05, notes: [62], velocity: .7}, {at: 1, duration: .5, notes: [64], velocity: .7}]};
  // An engine whose only frame comes at the very end (a hidden or throttled tab).
  const engine = {stop() {}, async playScore(clip, onFrame) { onFrame({elapsed: clip.duration, active: []}); return true; }};
  const transport = createStoryTransport(engine, score);
  await transport.play();
  assert.deepEqual(transport.snapshot().heard, [0, 1, 2]);
  assert.equal(transport.snapshot().position, 2);
});

test('v15 story: seeking past notes never counts them as heard', async () => {
  const score = {duration: 2, events: [{at: 0, duration: .5, notes: [60], velocity: .7}, {at: 1.5, duration: .4, notes: [62], velocity: .7}]};
  const engine = {stop() {}, async playScore() { return new Promise(() => {}); }};
  const transport = createStoryTransport(engine, score);
  await transport.seek(1.9);
  assert.deepEqual(transport.snapshot().heard, []);
});

test('v15 story: the clock shows the exact time left', () => {
  const player = read('src/pitch-pilot/story-player.js');
  assert.match(player, /storyClock\(f\.elapsed,story\.score\.duration\)/);
  assert.match(read('src/i18n/en-dom.js'), /s left/);
});

test('v15 about: any shell cache version counts as saved; the offline card describes the PWA', async () => {
  const caches = {keys: async () => ['ear-training-shell-v2'], open: async () => ({match: async () => ({}), keys: async () => []})};
  const s = await offlineStatus({cacheStorage: caches, serviceWorker: {getRegistration: async () => ({})}});
  assert.equal(s.shell, true);
  assert.match(offlineText(s), /Інтерфейс збережено/);
  assert.match(read('src/personal/offline.js'), /веб-застосунок \(PWA\)/);
});

test('v15 W03: four bars of triplets over bass octaves, in C sharp minor, with B sharp and D natural spelled', () => {
  const x = WORK_EXCERPTS.W03;
  assert.deepEqual(x.meter, [2, 2]);
  assert.equal(x.fifths, 4);
  assert.equal(x.staves.treble.length, 48);
  assert.ok(x.staves.treble.every(e => e.tuplet === 3));
  const names = x.staves.treble.map(e => e.name);
  assert.ok(names.includes('B#3') && names.includes('D4') && !names.includes('C4'));
  const svg = microscopeSvg(x, {width: 760}).svg;
  assert.equal((svg.match(/class="tuplet"/g) || []).length, 16);
  assert.equal((svg.match(/class="flag"/g) || []).length, 0);
});

test('v15 home: the wink only on the courses home; the goal line agrees in UA and is plain English in EN', () => {
  assert.match(read('src/App.jsx'), /route\.name==='home'}/);
  const home = read('src/components/CourseHome.jsx');
  assert.match(home, /Твоя мета/);
  assert.match(home, /Your focus: .* is your best match/);
  assert.doesNotMatch(home, /Ти хочеш розвинути/);
  assert.match(read('src/theme/onboarding.css'), /\.wink-bubble \{ z-index: 40; \}/);
});
