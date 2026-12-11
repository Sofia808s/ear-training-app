import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import * as W from '../src/festivals/week-one.js';
import * as M from '../src/festivals/acts-music.js';

const timeline = id => prepareTimeline(JSON.parse(fs.readFileSync(new URL(`../music/v6/package/excerpts/${id}/timeline.json`, import.meta.url))), 'excerpt');

test('star over the city: five stages, answers computed from the two pitches', () => {
  for (const seed of [1, 7, 42, 999]) {
    const stages = W.starStages(seed);
    assert.equal(stages.length, 5);
    for (const stage of stages) for (const item of stage.items) {
      const [a, b] = item.notes, step = b - a;
      if (stage.kind === 'direction') assert.equal(item.answer, step > 0 ? 'up' : 'down');
      if (stage.kind === 'width') assert.equal(item.answer, Math.abs(step) >= 5 ? 'wide' : 'narrow');
      if (stage.kind === 'both') assert.equal(item.answer, `${step > 0 ? 'up' : 'down'}-${Math.abs(step) >= 5 ? 'wide' : 'narrow'}`);
      if (stage.kind === 'path') {
        assert.equal(item.notes.length, 3);
        assert.equal(new Set(item.options.map(o => o.id)).size, 3);
        assert.ok(item.options.some(o => o.id === item.answer));
      }
      assert.ok(item.options.some(o => o.id === item.answer));
    }
    for (const s of stages.filter(st => st.kind === 'width')) assert.deepEqual(new Set(s.items.map(i => i.answer)), new Set(['wide', 'narrow']), 'both answers in every width stage');
  }
});

test('carolers: phrases from «Добрий вечір тобі» grow over five stages and fit the keys', () => {
  const tl = timeline('UA08'), keys = W.melodyKeys(tl);
  for (const n of W.ECHO_LENGTHS.soloist) {
    const phrases = M.echoPhrases(tl, n, 3, 6);
    assert.ok(phrases.length > 0);
    assert.ok(phrases.every(p => p.midis.length === n && p.midis.every(m => keys.includes(m))));
  }
  assert.ok(W.ECHO_LENGTHS.soloist.every((n, i, a) => !i || n >= a[i - 1]));
});

test('without a fund carol the numbers play the app tune (release gate kept)', () => {
  const c = W.carolFor({UA08: null}, 'UA08');
  assert.equal(c.own, true);
  assert.equal(c.timeline, W.APP_CAROL);
  assert.equal(W.carolFor({UA08: timeline('UA08')}, 'UA08').own, false);
  // The app tune is in D minor: no C sharp in the melody except as a leading tone below, no E flat.
  assert.ok(W.APP_CAROL.events.every(e => ![3, 8].includes(e.midi % 12)));
  for (const n of [2, 3, 4, 5, 6]) assert.ok(M.echoPhrases(W.APP_CAROL, n, 1, 3).length > 0);
});

test('bells: the middle bell decides major or minor, the top one is a fifth', () => {
  for (const r of W.bellRiddles(5, 4)) assert.equal(r.triad[1] - r.triad[0], r.mode === 'major' ? 4 : 3);
  for (const b of W.bellBuilds(5)) {
    assert.equal(b.middle.answer - b.root, b.mode === 'major' ? 4 : 3);
    assert.equal(b.top.answer - b.root, 7);
    assert.ok(b.middle.options.includes(b.middle.answer) && b.top.options.includes(b.top.answer));
  }
});

test('forest motifs: 4–6 notes on the keys, no motif twice', () => {
  const motifs = W.forestMotifs(8, W.FOREST_LENGTHS.soloist);
  assert.deepEqual(motifs.map(m => m.midis.length), W.FOREST_LENGTHS.soloist);
  assert.equal(new Set(motifs.map(m => m.midis.join())).size, motifs.length);
  assert.ok(motifs.every(m => m.midis.every(x => W.FOREST_KEYS.includes(x))));
});

test('two voices: never both silent, a silent voice comes back', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const state = {upper: true, lower: true};
    for (const c of W.choirChanges(seed)) { state[c.voice] = c.on; assert.ok(state.upper || state.lower); assert.equal(c.beat % 2, 0); }
  }
  const v = W.twoVoices(timeline('UA08'));
  assert.ok(v.upper.length && v.lower.length);
});

test('encore keys are the D minor pentatonic; procession pulse targets one per beat', () => {
  assert.ok(W.SQUARE_ENCORE_KEYS.every(m => [2, 5, 7, 9, 0].includes(m % 12)));
  assert.deepEqual(W.pulseTargets(6, 3), [6, 7, 8]);
  const mix = W.processionMix(timeline('UA07'), {beats: 18});
  assert.equal(Math.min(...mix.map(e => e.beat)), 0);
  assert.ok(mix.every(e => e.beat < 18));
});

test('festive box: a fresh challenge each time, never the same kind twice running', () => {
  const kinds = Array.from({length: 6}, (_, n) => W.boxChallenge(3, n).kind);
  kinds.slice(1).forEach((k, i) => assert.notEqual(k, kinds[i]));
  const g = W.boxChallenge(0, 0);
  if (g.kind === 'guess') assert.ok(g.options.some(o => o.id === g.carol));
  assert.equal(W.boxChallenge(0, 0, ['UA01']).kind, 'tempo', 'with one carol only the tempo challenge needs no carol choice');
  assert.equal(W.carolOpening(timeline('UA01'), 4)[0].beat, 0);
});
