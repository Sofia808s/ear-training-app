import test from 'node:test';
import assert from 'node:assert/strict';
import {christmas} from '../src/festivals/christmas.js';
import {chapterTasks, SHCHEDRYK_MOTIF, TASKS_PER_CHAPTER, giftScore} from '../src/festivals/activities.js';
import {createFestivalStore, FESTIVAL_KEY} from '../src/festivals/store.js';
import {festivalProgress, APPROVED_DATES} from '../src/festivals/model.js';
import {REPERTOIRE} from '../src/lesson-art/repertoire.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m}; };

test('every listening chapter has four balanced one-tap tasks with valid audio', () => {
  for (const c of christmas.chapters.filter(c => c.skill !== 'creative')) {
    for (let seed = 1; seed < 60; seed++) {
      const tasks = chapterTasks(c.id, seed);
      assert.equal(tasks.length, TASKS_PER_CHAPTER, c.id);
      assert.deepEqual(chapterTasks(c.id, seed).map(t => t.answer), tasks.map(t => t.answer), 'same seed, same material');
      for (const t of tasks) {
        assert.ok(t.options.some(o => o.id === t.answer), c.id);
        assert.ok(t.why && t.prompt, c.id);
        for (const e of t.score.events) {
          assert.ok(Number.isFinite(e.at) && e.duration > 0 && e.notes.every(n => Number.isInteger(n) && n >= 21 && n <= 108), c.id);
        }
      }
      if (c.id !== 'carol-of-bells') assert.ok(new Set(tasks.map(t => t.answer)).size === 2, c.id + ': both answers occur');
    }
  }
});

test('the «Щедрик» motif is the verified excerpt; changed motifs differ in exactly one note', () => {
  assert.deepEqual(SHCHEDRYK_MOTIF.map(([n]) => n), REPERTOIRE.shchedryk.staves.treble.slice(0, 4).map(e => e.notes[0]));
  for (let seed = 1; seed < 80; seed++) for (const t of chapterTasks('carol-of-bells', seed)) {
    const diff = t.motif.map(([n], i) => n !== SHCHEDRYK_MOTIF[i][0]);
    assert.equal(diff.filter(Boolean).length, 1);
    assert.equal(String(diff.indexOf(true)), t.answer);
  }
});

test('carol phrases: "home" ends on the tonic До, "open" never does; thirds are exact', () => {
  for (let seed = 1; seed < 60; seed++) {
    for (const t of chapterTasks('koliadka', seed)) assert.equal(t.notes.at(-1) % 12 === 0, t.answer === 'home');
    for (const t of chapterTasks('bells', seed)) {
      const chord = t.score.events.at(-1).notes;
      assert.equal(chord[1] - chord[0], Number(t.answer));
    }
  }
});

test('progress is saved, resumes with the same seed, first answer is final, festival stays inactive', () => {
  const storage = memory(), store = createFestivalStore(storage);
  const a = store.attempt('christmas', 'star');
  store.answer('christmas', 'star', {id: 'up', correct: true});
  store.answer('christmas', 'star', {id: 'down', correct: false});
  const again = createFestivalStore(storage).attempt('christmas', 'star');
  assert.equal(again.seed, a.seed);
  assert.equal(again.answers.length, 1, 'second answer to the same task is ignored');
  for (let i = 0; i < 4; i++) { if (i) store.answer('christmas', 'star', {id: 'up', correct: false}); store.next('christmas', 'star', 4); }
  assert.equal(store.record('christmas').chapters.star.completed, true);
  const fresh = store.attempt('christmas', 'star', {fresh: true});
  assert.notEqual(fresh.seed, a.seed);
  assert.equal(fresh.completed, true, 'a new attempt keeps the chapter completed');
  store.saveGift('christmas', 'gift', [60, 62, 64, 65, 67, 72]);
  assert.deepEqual(store.record('christmas').gift, [60, 62, 64, 65, 67, 72]);
  assert.equal(JSON.parse(storage.getItem(FESTIVAL_KEY)).version, 1);
  assert.equal(festivalProgress(christmas, store.record('christmas')).done, 2);
  assert.equal(APPROVED_DATES.christmas, undefined, 'no dates approved: the festival is not active');
  assert.ok(giftScore([60, 64, 67]).events.length === 3);
});
