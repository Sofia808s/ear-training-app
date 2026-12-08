import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute, canonicalRoute} from '../src/core/routing.js';
import {festivalNavEntry} from '../src/festivals/nav.js';

test('retired entry points lead into «Відкриття» or the profile', () => {
  const c = hash => canonicalRoute(parseRoute(hash));
  assert.deepEqual(c('#world'), {name: 'explore', id: 'knowledge'});
  assert.deepEqual(c('#world/studio'), {name: 'explore', id: 'studio'});
  assert.deepEqual(c('#world/stories'), {name: 'explore', id: 'stories'});
  assert.deepEqual(c('#knowledge'), {name: 'explore', id: 'knowledge'});
  assert.deepEqual(c('#lab'), {name: 'explore', id: 'studio'});
  assert.deepEqual(c('#play'), {name: 'explore', id: 'trainer'});
  assert.deepEqual(c('#settings'), {name: 'profile', id: 'settings'});
  const kept = parseRoute('#explore/games');
  assert.equal(canonicalRoute(kept), kept, 'current routes are returned unchanged');
  assert.equal(c('#lesson/thirds').name, 'lesson');
});

test('festival entry is temporary: only approved dates or an explicit local preview', () => {
  assert.equal(festivalNavEntry(new Date('2026-12-21T12:00:00'), {approved: {}}), null, 'nothing without approved dates, even in December');
  const approved = {christmas: {start: '2026-12-20', end: '2027-01-02'}};
  assert.equal(festivalNavEntry(new Date('2026-12-21T12:00:00'), {approved}).route, 'festival');
  assert.equal(festivalNavEntry(new Date('2026-12-14T12:00:00'), {approved}).route, 'festival', 'announce week');
  assert.equal(festivalNavEntry(new Date('2027-03-10T12:00:00'), {approved}), null);
  const preview = {id: 'christmas', dates: {start: '2026-12-20', end: '2027-01-02'}, now: new Date('2026-12-08T12:00:00')};
  assert.equal(festivalNavEntry(new Date('2026-12-08T12:00:00'), {approved: {}, preview}).route, 'festival', 'preview shows the entry');
});

test('the retired calendar season route leads to the festival page', () => {
  assert.deepEqual(canonicalRoute(parseRoute('#events')), {name: 'festival', id: undefined});
});
