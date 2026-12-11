import test from 'node:test';
import assert from 'node:assert/strict';
import {startTarget, startLessonOf} from '../src/personal/start-target.js';
import {openLessons} from '../src/course-map/unlock.js';

test('each goal points at its own start', () => {
  assert.equal(startTarget(['rhythm']).lesson, 'feel-pulse');
  assert.equal(startTarget(['ear']).lesson, 'pitch-direction');
  assert.equal(startTarget(['memory']).lesson, 'pitch-direction');
  assert.deepEqual([...startTarget(['harmony']).route], ['practice', 'quick-chords']);
  assert.deepEqual([...startTarget(['explore']).route], ['explore', 'music']);
  assert.equal(startTarget(['pleasure']), null);
});
test('the first goal in the learner order wins', () => {
  assert.equal(startTarget(['pleasure', 'rhythm', 'ear']).lesson, 'feel-pulse');
  assert.equal(startTarget(['ear', 'rhythm']).lesson, 'pitch-direction');
});
test('a start lesson counts only after the first run', () => {
  assert.equal(startLessonOf({goals: ['rhythm'], onboarding: {status: 'new'}}), null);
  assert.equal(startLessonOf({goals: ['rhythm'], onboarding: {status: 'completed'}}), 'feel-pulse');
  assert.equal(startLessonOf({goals: ['harmony'], onboarding: {status: 'completed'}}), null);
});
test('the goal opens lesson 1.2 without finishing 1.1', async () => {
  const mod = await import('../src/core/catalog.js');
  const cat = {lessons: mod.lessons, levels: mod.levels};
  const without = openLessons(cat, {lessons: {}}, {all: false});
  assert.ok(!without.has('feel-pulse'));
  const withGoal = openLessons(cat, {lessons: {}, profile: {goals: ['rhythm'], onboarding: {status: 'completed'}}}, {all: false});
  assert.ok(withGoal.has('feel-pulse'));
  assert.ok(withGoal.has('pitch-direction'));
});
