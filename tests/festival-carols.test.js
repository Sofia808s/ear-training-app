import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import {rng} from '../src/explore/random.js';
import {clip, voicesIn, voiceTasks, phraseTasks, phraseWindows, walkMelody} from '../src/festivals/carols.js';
import {validateScore} from '../src/core/score.js';

const load = id => prepareTimeline(JSON.parse(readFileSync(new URL(`../music/v6/package/excerpts/${id}/timeline.json`, import.meta.url))), 'excerpt');

test('UA01: the chorus opens with one voice and fills up', () => {
  const t = load('UA01');
  assert.equal(voicesIn(t, 0, 4), 1);
  assert.ok(voicesIn(t, 20, 40) >= 3);
  const tasks = voiceTasks(t, rng(7));
  assert.equal(tasks.length, 3);
  for (const task of tasks) { validateScore(task.examples[0].score); assert.equal(task.answer, String(task.voices)); assert.ok(task.options.some(o => o.id === task.answer)); }
  assert.deepEqual(voiceTasks(t, rng(7)).map(x => x.answer), tasks.map(x => x.answer));
});
test('UA08: the answer comes from the notes themselves', () => {
  const t = load('UA08');
  const tasks = phraseTasks(t, rng(3));
  assert.ok(tasks && tasks.length === 3);
  const wins = phraseWindows(t), sig = b => wins.find(w => w.b === b).signature;
  for (const task of tasks) { const [a, b] = task.bars; assert.equal(task.answer === 'same', sig(a) === sig(b)); validateScore(task.examples[1].score); }
  assert.ok(tasks.some(x => x.answer === 'same') && tasks.some(x => x.answer === 'different'));
});
test('UA07: a melody voice exists for the walk and clips are valid scores', () => {
  const t = load('UA07');
  const melody = walkMelody(t);
  assert.ok(melody.length >= 3);
  validateScore(clip(t, {from: 0, to: 6}));
});
