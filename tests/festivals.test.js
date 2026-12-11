import test from 'node:test';
import assert from 'node:assert/strict';
import {APPROVED_DATES, validDates, festivalPhase, currentFestival, festivalProgress} from '../src/festivals/model.js';
import {christmas} from '../src/festivals/christmas.js';
import {pieceById} from '../src/explore/catalog.js';

const at = iso => new Date(iso + 'T12:00:00');
const dates = {start: '2026-12-20', end: '2027-01-02'};

test('no festival is active without dates approved by the author', () => {
  assert.deepEqual({...APPROVED_DATES.christmas}, {start: '2026-12-11', end: '2027-01-07'});
  assert.equal(currentFestival([christmas], {}, at('2026-12-25')), null);
  assert.equal(festivalPhase(christmas, undefined, at('2026-12-25')).phase, 'hidden');
});

test('festival length must be 7–14 days', () => {
  assert.ok(validDates(dates));
  assert.ok(!validDates({start: '2026-12-20', end: '2026-12-24'}));
  assert.ok(!validDates({start: '2026-12-01', end: '2027-01-05'}));
});

test('phases: announce a week before, active with chapters opening evenly, gentle countdown, ended', () => {
  assert.equal(festivalPhase(christmas, dates, at('2026-12-10')).phase, 'hidden');
  const a = festivalPhase(christmas, dates, at('2026-12-15'));
  assert.deepEqual([a.phase, a.daysToStart], ['announce', 5]);
  const first = festivalPhase(christmas, dates, at('2026-12-20'));
  assert.deepEqual([first.phase, first.dayNumber, first.openChapters, first.countdown], ['active', 1, 1, false]);
  const last = festivalPhase(christmas, dates, at('2027-01-02'));
  assert.deepEqual([last.openChapters, last.daysLeft, last.countdown], [7, 0, true]);
  assert.equal(festivalPhase(christmas, dates, at('2026-12-31')).countdown, true);
  assert.equal(festivalPhase(christmas, dates, at('2027-01-03')).phase, 'ended');
  let previous = 0;
  for (let d = 0; d < 14; d++) {
    const s = festivalPhase(christmas, dates, new Date(Date.parse('2026-12-20T12:00:00') + d * 86400000));
    assert.ok(s.openChapters >= previous, 'opened chapters never close (catch-up)');
    previous = s.openChapters;
  }
});

test('dev preview shows a festival without approving it', () => {
  const p = currentFestival([christmas], APPROVED_DATES, at('2026-12-07'), {id: 'christmas', dates, now: at('2026-12-22')});
  assert.equal(p.preview, true);
  assert.equal(p.state.phase, 'active');
});

test('christmas scenario: 7 chapters, Ukrainian culture, real pieces from the catalogue, reward stays', () => {
  assert.equal(christmas.chapters.length, 7);
  for (const c of christmas.chapters) {
    assert.ok(c.culture && c.mission && c.mechanic, c.id);
    if (c.piece) assert.ok(pieceById(c.piece), c.piece);
  }
  assert.ok(!/Чайковськ|Щелкунчик|Драже/.test(JSON.stringify(christmas)), 'no Russian repertoire');
  const done = Object.fromEntries(christmas.chapters.map(c => [c.id, {completed: true}]));
  assert.equal(festivalProgress(christmas, {chapters: done}).reward.id, 'christmas-star');
  assert.equal(festivalProgress(christmas, {}).done, 0);
});
