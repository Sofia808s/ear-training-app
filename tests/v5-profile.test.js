import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBackup, parseBackup} from '../src/personal/backup.js';
import {collectExtras, applyExtras, extrasSummary} from '../src/personal/backup-extras.js';
import {EXPLORE_KEY} from '../src/explore/state.js';
import {FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../src/festivals/store.js';
import {PREFERENCES_KEY} from '../src/personal/preferences.js';
import {personalStore} from '../src/personal/store.js';
import {validProfile, DEFAULT_PROFILE} from '../src/personal/profile.js';
import {offlineStatus, offlineText} from '../src/personal/offline.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m}; };
const base = () => ({version: 1, lessons: {}, knowledge: {}, preferences: {}});

test('backup carries Explore, real festival progress and interface settings, never the preview record', () => {
  const s = memory();
  s.setItem(EXPLORE_KEY, JSON.stringify({version: 1, favorites: ['shchedryk'], discovered: {}, games: {}, motifs: [{notes: [60, 64], rhythm: [1, 1], at: '2026-12-01T10:00:00.000Z'}]}));
  s.setItem(FESTIVAL_KEY, JSON.stringify({version: 1, festivals: {christmas: {chapters: {star: {completed: true}}, gift: [60, 62, 64, 65, 67, 72]}}}));
  s.setItem(FESTIVAL_PREVIEW_KEY, JSON.stringify({version: 1, festivals: {christmas: {chapters: {bells: {completed: true}}, gift: null}}}));
  s.setItem(PREFERENCES_KEY, JSON.stringify({version: 1, theme: 'light', language: 'uk', hints: []}));
  const extras = collectExtras(s);
  assert.deepEqual(Object.keys(extras).sort(), ['explore', 'festival', 'interface']);
  const copy = parseBackup(JSON.stringify(makeBackup(base(), new Date('2026-12-08'), extras)));
  assert.deepEqual(extrasSummary(copy.extras), {favourites: 1, motifs: 1, festivalEvenings: 1, gift: true});
  const target = memory();
  applyExtras(copy.extras, target);
  assert.equal(JSON.parse(target.getItem(EXPLORE_KEY)).favorites[0], 'shchedryk');
  assert.equal(target.getItem(FESTIVAL_PREVIEW_KEY), null);
});

test('an invalid or unknown extra part rejects the whole copy; old copies without extras still load', () => {
  const ok = makeBackup(base(), new Date('2026-12-08'));
  assert.equal(parseBackup(JSON.stringify(ok)).extras, undefined);
  assert.throws(() => parseBackup(JSON.stringify({...ok, extras: {explore: {version: 2}}})));
  assert.throws(() => parseBackup(JSON.stringify({...ok, extras: {secrets: {}}})));
  const s = memory();
  s.setItem(EXPLORE_KEY, '{broken');
  assert.deepEqual(collectExtras(s), {}, 'a damaged part is left out');
});

test('reset needs confirmation, clears learning data and keeps profile and saved works', () => {
  let data = {...base(), lessons: {'pitch-direction': {progress: {}}}, knowledge: {a: {unlockedAt: '2026-12-01T00:00:00.000Z'}}, profile: {...DEFAULT_PROFILE, name: 'Ім’я'}, creations: {melodies: []}, activity: {version: 1, events: []}};
  const store = personalStore(() => data, () => true, next => { data = next; return {ok: true}; });
  assert.equal(store.resetProgress().ok, false);
  assert.equal(Object.keys(data.lessons).length, 1);
  assert.equal(store.resetProgress({confirmed: true}).ok, true);
  assert.deepEqual(data.lessons, {});
  assert.deepEqual(data.knowledge, {});
  assert.equal(data.activity, undefined);
  assert.equal(data.profile.name, 'Ім’я');
  assert.deepEqual(data.creations, {melodies: []});
});

test('mute is an optional profile flag', () => {
  assert.equal(validProfile({...DEFAULT_PROFILE, muted: true}), true);
  assert.equal(validProfile({...DEFAULT_PROFILE, muted: 'yes'}), false);
  assert.equal(validProfile(DEFAULT_PROFILE), true);
});

test('offline state is reported honestly', async () => {
  const none = await offlineStatus({cacheStorage: null, serviceWorker: null});
  assert.match(offlineText(none), /ще не підготовлено/);
  const cache = urls => ({keys: async () => urls.map(url => ({url})), match: async () => ({})});
  const caches = {keys: async () => ['ear-training-shell-v1', 'ear-training-audio-v1'], open: async name => name === 'ear-training-shell-v1' ? cache(['/']) : cache(['http://x/audio/pianos/salamander/60-8-a.m4a'])};
  const some = await offlineStatus({cacheStorage: caches, serviceWorker: {getRegistration: async () => ({})}});
  assert.equal(some.samples, 1);
  assert.match(offlineText(some), /1 із 216/);
});
