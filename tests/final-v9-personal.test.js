import test from 'node:test';
import assert from 'node:assert/strict';
import {expressTasks, expressScore} from '../src/personal/express.js';
import {expressAdvice} from '../src/personal/placement.js';
import {readDaily, setGoalMinutes, dailyState, recordActivity, goalMinutes, GOAL_CHOICES} from '../src/personal/daily.js';
import {devMode} from '../src/core/dev-mode.js';
import {lessons} from '../src/core/catalog.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };

test('express check: four tasks, every sound on the C4–C5 keyboard, every answer among the options', () => {
  for (let seed = 1; seed < 60; seed++) {
    const tasks = expressTasks(seed);
    assert.deepEqual(tasks.map(t => t.id), ['interval', 'chord', 'mode', 'memory']);
    for (const t of tasks) {
      assert.ok(t.keys.every(m => m >= 60 && m <= 72), `${t.id} keys ${t.keys}`);
      if (t.options) assert.ok(t.options.some(o => o.id === t.answer));
    }
    const [interval, chord, mode] = tasks;
    const st = {m3: 3, M3: 4, P5: 7, P8: 12}[interval.answer];
    assert.equal(interval.keys[1] - interval.keys[0], st);
    const shape = chord.keys.map(m => m - chord.keys[0]).join();
    assert.equal(shape, {major: '0,4,7', minor: '0,3,7', dim: '0,3,6', aug: '0,4,8'}[chord.answer]);
    assert.equal(mode.keys.includes(63), mode.answer === 'minor');
  }
});

test('express advice: 4/4 → course 2, two or three → lesson 1.3, otherwise 1.1', () => {
  const tasks = expressTasks(5);
  const all = expressScore(tasks, tasks.map(t => t.answer));
  const c1 = lessons.filter(l => l.level === 1), c2 = lessons.filter(l => l.level === 2);
  assert.equal(expressAdvice(all, lessons).lessonId, c2[0].id);
  const two = expressScore(tasks, tasks.map((t, i) => (i < 2 ? t.answer : 'unknown')));
  assert.equal(expressAdvice(two, lessons).lessonId, c1[2].id);
  const none = expressScore(tasks, tasks.map(() => 'unknown'));
  assert.equal(expressAdvice(none, lessons).lessonId, c1[0].id);
});

test('daily goal 5/10/15 minutes: the bar is recalculated, earlier days keep their goal', () => {
  const storage = memory();
  const now = new Date('2026-12-11T12:00:00');
  recordActivity('lesson', {minutes: 6}, now, storage);
  let state = dailyState(now, readDaily(storage));
  assert.equal(state.goalMinutes, 5);
  assert.equal(state.ratio, 1);
  setGoalMinutes(15, storage);
  state = dailyState(now, readDaily(storage));
  assert.equal(state.goalMinutes, 15);
  assert.ok(Math.abs(state.ratio - 6 / 15) < 1e-9);
  assert.equal(goalMinutes(readDaily(storage)), 15);
  setGoalMinutes(7, storage);
  assert.ok(GOAL_CHOICES.includes(goalMinutes(readDaily(storage))), 'only 5, 10 or 15');
});

test('dev mode: ?dev=1 opens everything for the tab session, ?dev=0 closes it, the old switch is removed', () => {
  const session = memory(), storage = memory();
  storage.setItem('ear-training-unlock-all', '1');
  assert.equal(devMode('', session, storage), false);
  assert.equal(storage.getItem('ear-training-unlock-all'), null);
  assert.equal(devMode('?dev=1', session, storage), true);
  assert.equal(devMode('', session, storage), true);
  assert.equal(devMode('?dev=0', session, storage), false);
  assert.equal(devMode('', session, storage), false);
});
