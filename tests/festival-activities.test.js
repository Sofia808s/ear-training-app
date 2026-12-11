import test from 'node:test';
import assert from 'node:assert/strict';
import {christmas} from '../src/festivals/christmas.js';
import {chapterTasks, SHCHEDRYK_MOTIF, SHCHEDRYK_VARIANTS, DEMOS, ENDINGS, VERTEP, vertepScore, vertepTargets, giftScore} from '../src/festivals/activities.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../src/festivals/store.js';
import {scoreTaps} from '../src/core/tap-scoring.js';
import {festivalProgress, APPROVED_DATES} from '../src/festivals/model.js';
import {REPERTOIRE} from '../src/lesson-art/repertoire.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m}; };

const COUNTS = {star: 3, koliadka: 3, bells: 3, shchedryk: 3, 'carol-of-bells': 4};
const valid = score => score.events.every(e => Number.isFinite(e.at) && e.duration > 0 && e.notes.every(n => Number.isInteger(n) && n >= 21 && n <= 108));

test('every listening evening has its own task count, separate examples and valid audio', () => {
  for (const [id, count] of Object.entries(COUNTS)) {
    for (let seed = 1; seed < 60; seed++) {
      const tasks = chapterTasks(id, seed);
      assert.equal(tasks.length, count, id);
      assert.deepEqual(chapterTasks(id, seed).map(t => t.answer), tasks.map(t => t.answer), 'same seed, same material');
      for (const t of tasks) {
        assert.ok(t.options.some(o => o.id === t.answer), id);
        assert.ok(t.why && t.prompt, id);
        assert.ok(t.examples.length >= 1 && t.examples.every(e => e.id && e.label && valid(e.score)), id);
        assert.equal(new Set(t.examples.map(e => e.id)).size, t.examples.length, id + ': example ids differ');
      }
    }
  }
  assert.deepEqual(chapterTasks('vertep', 1), [], 'the tap evening has its own screen');
  for (const [id, demo] of Object.entries(DEMOS)) assert.ok(demo.text && demo.examples.every(e => valid(e.score)), id);
  for (const c of christmas.chapters) assert.ok(ENDINGS[c.id], c.id + ' has an ending sentence');
});

test('evening 1 uses the three fixed pairs; evening 4 the three exact harmonic thirds', () => {
  for (let seed = 1; seed < 40; seed++) {
    const star = chapterTasks('star', seed);
    assert.deepEqual(star.map(t => t.answer).sort(), ['down', 'same', 'up']);
    for (const t of star) { const [a, b] = t.pair; assert.equal(t.answer, b > a ? 'up' : b < a ? 'down' : 'same'); }
    for (const t of chapterTasks('bells', seed)) {
      const chord = t.examples[0].score.events.at(-1).notes;
      assert.equal(String(chord[1] - chord[0]), t.answer);
    }
  }
});

test('carol endings: the right answer ends on До, the other on Ре or Соль', () => {
  for (let seed = 1; seed < 60; seed++) for (const t of chapterTasks('koliadka', seed)) {
    const last = id => t.examples.find(e => e.id === id).score.events.at(-1).notes[0];
    assert.equal(last(t.answer), 60);
    assert.ok([62, 67].includes(last(t.answer === 'A' ? 'B' : 'A')));
  }
});

test('the «Щедрик» motif is the verified excerpt; detective rounds change one note, every position once', () => {
  assert.deepEqual(SHCHEDRYK_MOTIF.map(([n]) => n), REPERTOIRE.shchedryk.staves.treble.slice(0, 4).map(e => e.notes[0]));
  for (let seed = 1; seed < 80; seed++) {
    const rounds = chapterTasks('carol-of-bells', seed);
    assert.deepEqual(rounds.map(t => t.answer).sort(), ['0', '1', '2', '3']);
    for (const t of rounds) {
      const diff = t.motif.map(([n], i) => n !== SHCHEDRYK_MOTIF[i][0]);
      assert.equal(diff.filter(Boolean).length, 1);
      assert.equal(String(diff.indexOf(true)), t.answer);
      assert.deepEqual(t.motif.map(([, v]) => v), SHCHEDRYK_MOTIF.map(([, v]) => v), 'rhythm unchanged');
    }
    const same = chapterTasks('shchedryk', seed);
    assert.deepEqual(same.map(t => t.answer).sort(), ['changed', 'same', 'same']);
    for (const t of same) if (t.answer === 'changed') assert.ok(SHCHEDRYK_VARIANTS.some(v => v.join() === t.motif.map(([n]) => n).join()));
  }
});

test('vertep: count-in 4 at 80 BPM, four steps with clicks and four alone are scored', () => {
  const T = 60 / VERTEP.bpm, score = vertepScore(), targets = vertepTargets();
  assert.equal(score.events.length, VERTEP.countIn + VERTEP.together);
  assert.equal(targets.length, VERTEP.together + VERTEP.alone);
  assert.ok(Math.abs(targets[0] - 4 * T) < 1e-9);
  assert.ok(score.duration > targets.at(-1));
  assert.equal(scoreTaps(targets.map(t => t + .02), targets, T).good, true);
  assert.equal(scoreTaps(targets.slice(0, 6), targets, T).good, false, 'missed steps do not count');
});

test('progress is saved, resumes with the same seed, first answer is final, festival stays inactive', () => {
  const storage = memory(), store = createFestivalStore(storage);
  const a = store.attempt('christmas', 'star');
  store.answer('christmas', 'star', {id: 'up', correct: true});
  store.answer('christmas', 'star', {id: 'down', correct: false});
  const again = createFestivalStore(storage).attempt('christmas', 'star');
  assert.equal(again.seed, a.seed);
  assert.equal(again.answers.length, 1, 'second answer to the same task is ignored');
  for (let i = 0; i < 3; i++) { if (i) store.answer('christmas', 'star', {id: 'up', correct: false}); store.next('christmas', 'star', 3); }
  assert.equal(store.record('christmas').chapters.star.completed, true);
  const fresh = store.attempt('christmas', 'star', {fresh: true});
  assert.notEqual(fresh.seed, a.seed);
  assert.equal(fresh.completed, true, 'a new attempt keeps the chapter completed');
  store.saveGift('christmas', 'gift', [60, 62, 64, 65, 67, 72]);
  assert.deepEqual(store.record('christmas').gift, [60, 62, 64, 65, 67, 72]);
  assert.equal(JSON.parse(storage.getItem(FESTIVAL_KEY)).version, 1);
  assert.equal(festivalProgress(christmas, store.record('christmas')).done, 2);
  assert.equal(APPROVED_DATES.christmas.start, '2026-12-11', 'dates approved by the author on 2026-12-11');
  const gift = giftScore([60, 64, 67]);
  assert.equal(gift.events.length, 3);
  assert.ok(gift.events[2].duration > gift.events[1].duration, 'the last note is longer');
});

test('preview progress and gift drafts are kept apart from the real record', () => {
  const storage = memory();
  const real = createFestivalStore(storage), preview = createFestivalStore(storage, FESTIVAL_PREVIEW_KEY);
  preview.attempt('christmas', 'star');
  preview.saveGiftDraft('christmas', [60, 62]);
  assert.equal(storage.getItem(FESTIVAL_KEY), null, 'preview writes nothing to the real key');
  assert.deepEqual(preview.record('christmas').giftDraft, [60, 62]);
  assert.equal(preview.record('christmas').gift, null, 'a draft is not a saved gift');
  assert.deepEqual(real.record('christmas').chapters, {});
});

test('festival days follow the Kyiv calendar', async () => {
  const {festivalPhase} = await import('../src/festivals/model.js');
  const dates = {start: '2026-12-24', end: '2027-01-02'};
  // 22:30 UTC on 23 December is already 24 December in Kyiv (UTC+2).
  assert.notEqual(festivalPhase(christmas, dates, new Date('2026-12-23T22:30:00Z')).phase, 'announce');
  assert.equal(festivalPhase(christmas, dates, new Date('2026-12-23T21:30:00Z')).phase, 'announce');
});
