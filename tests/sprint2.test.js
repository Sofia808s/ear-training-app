import test from 'node:test';
import assert from 'node:assert/strict';
import {AMBIENT_SCORE, ambientEnabled, setAmbientEnabled} from '../src/audio/ambient.js';
import {validateScore} from '../src/core/score.js';
import {seasonState} from '../src/festivals/season.js';
import {goalCourses} from '../src/personal/profile.js';
import {previewFromLocation} from '../src/festivals/preview.js';

test('ambient score is a valid loopable piano score', () => { validateScore(AMBIENT_SCORE); assert.ok(AMBIENT_SCORE.duration >= 12); });
test('ambient setting is remembered and defaults to on', () => {
  const memory = {}; const storage = {getItem: k => memory[k] ?? null, setItem: (k, v) => { memory[k] = v; }, removeItem: k => { delete memory[k]; }};
  assert.equal(ambientEnabled(storage), true);
  setAmbientEnabled(false, storage); assert.equal(ambientEnabled(storage), false);
  setAmbientEnabled(true, storage); assert.equal(ambientEnabled(storage), true);
});
test('season indicator counts days before, during and after the festival', () => {
  const dates = {start: '2026-12-20', end: '2027-01-02'};
  assert.deepEqual(seasonState(dates, new Date('2026-12-11T10:00:00')).kind, 'soon');
  assert.equal(seasonState(dates, new Date('2026-12-11T10:00:00')).days, 9);
  const now = seasonState(dates, new Date('2026-12-25T10:00:00')); assert.equal(now.kind, 'now'); assert.equal(now.passed, 6);
  assert.equal(seasonState(dates, new Date('2027-01-05T10:00:00')).kind, 'over');
});
test('goals map to courses without duplicates', () => { assert.deepEqual(goalCourses(['harmony', 'ear', 'pleasure']), [2, 4]); });
test('the festival follows real dates; only the author\'s ?dev=1 opens the preview (never the public build)', () => {
  assert.equal(previewFromLocation('', 'public'), null);
  assert.equal(previewFromLocation('?dev=1', 'public'), null);
  assert.equal(previewFromLocation('?dev=1', 'preview').id, 'christmas');
  assert.equal(previewFromLocation('?dev=0', 'preview'), null);
  assert.equal(previewFromLocation('?festival-preview=off', 'preview'), null);
});
