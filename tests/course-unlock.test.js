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

test('?dev=1 opens everything for the session only; ?dev=0 ends it; the old persistent switch is retired', () => {
  const box = () => { const memory = {}; return {memory, getItem: k => memory[k] ?? null, setItem: (k, v) => { memory[k] = String(v); }, removeItem: k => { delete memory[k]; }}; };
  const session = box(), local = box();
  local.setItem('ear-training-unlock-all', '1');
  assert.equal(unlockAll('', session, local), false, 'the old localStorage switch no longer opens lessons');
  assert.equal(local.getItem('ear-training-unlock-all'), null);
  assert.equal(unlockAll('?unlock-all=1', session, local), false, 'the old parameter does nothing');
  assert.equal(unlockAll('?dev=1', session, local), true);
  assert.equal(unlockAll('', session, local), true, 'remembered while the tab session lasts');
  assert.equal(unlockAll('?dev=0', session, local), false);
  assert.equal(unlockAll('', box(), local), false, 'a new session starts locked');
  const all = openLessons(Catalog, {lessons: {}}, {all: true});
  assert.ok(all.size >= 60);
});
