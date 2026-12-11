import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreferences, resolvedTheme, PREFERENCES_KEY} from '../src/personal/preferences.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v))}; };

test('preferences: light by default, own key, invalid values refused, progress untouched', () => {
  const s = memory();
  s.setItem('ear-training-app-v1', '{"lessons":{}}');
  const p = createPreferences(s);
  assert.equal(p.read().theme, 'light');
  assert.ok(p.setTheme('dark'));
  assert.equal(p.setTheme('neon'), false);
  assert.equal(p.setLanguage('en'), true, 'English is offered (owner decision 11.12.2026)');
  assert.equal(p.setLanguage('fr'), false);
  assert.equal(JSON.parse(s.getItem(PREFERENCES_KEY)).theme, 'dark');
  assert.equal(s.getItem('ear-training-app-v1'), '{"lessons":{}}');
});

test('one-time hints are remembered and can be reset', () => {
  const p = createPreferences(memory());
  assert.equal(p.hintSeen('explore-intro'), false);
  p.markHint('explore-intro');
  assert.equal(p.hintSeen('explore-intro'), true);
  p.resetHints();
  assert.equal(p.hintSeen('explore-intro'), false);
});

test('system theme follows the operating system', () => {
  assert.equal(resolvedTheme('system', true), 'dark');
  assert.equal(resolvedTheme('system', false), 'light');
  assert.equal(resolvedTheme('light', true), 'light');
});

test('corrupt preferences fall back to defaults', () => {
  const s = memory(); s.setItem(PREFERENCES_KEY, '{oops');
  assert.equal(createPreferences(s).read().theme, 'light');
});

test('settings route parses and round-trips', async () => {
  const {parseRoute, routeHash} = await import('../src/core/routing.js');
  const r = parseRoute('#settings');
  assert.equal(r.name, 'settings');
  assert.equal(routeHash('settings'), '#settings');
});
