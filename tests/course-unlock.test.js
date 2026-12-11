// Sequential opening of lessons: a new learner has only lesson 1.1; progress keeps lessons open.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openLessons, unlockAll} from '../src/course-map/unlock.js';
import * as Catalog from '../src/core/catalog.js';

test('a new learner has exactly the first lesson open', () => {
  const open = openLessons(Catalog, {lessons: {}}, {all: false});
  assert.equal(open.size, 1);
  assert.ok(open.has(Catalog.lessons[0].id));
});

test('unlock-all opens everything and is remembered; ?unlock-all=0 restores the rule', () => {
  const memory = {};
  const storage = {getItem: k => memory[k] ?? null, setItem: (k, v) => { memory[k] = v; }, removeItem: k => { delete memory[k]; }};
  assert.equal(unlockAll('', storage), false);
  assert.equal(unlockAll('?unlock-all=1', storage), true);
  assert.equal(unlockAll('', storage), true);
  assert.equal(unlockAll('?unlock-all=0', storage), false);
  const all = openLessons(Catalog, {lessons: {}}, {all: true});
  assert.ok(all.size >= 60);
});
