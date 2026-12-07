import test from 'node:test';
import assert from 'node:assert/strict';
import {summaryExtras, TAKEAWAYS, lessonPiece} from '../src/pilots-v1/summary-extras.js';
import {lessons} from '../src/core/catalog.js';

const PILOTS = ['feel-pulse', 'thirds', 'tonic', 'chord-inversions', 'melodic-dictation'];

test('every pilot summary has a medallion, three takeaways and no template leaks', () => {
  for (const id of PILOTS) {
    const lesson = lessons.find(l => l.id === id);
    assert.ok(lesson, id);
    const html = summaryExtras(lesson);
    assert.equal(TAKEAWAYS[id].length, 3, id);
    assert.match(html, /class="summary-medal"><svg/, id);
    assert.equal((html.match(/<li>/g) || []).length, 3, id);
    assert.doesNotMatch(html, /undefined|NaN|\$\{/, id);
    const piece = lessonPiece(id);
    if (piece) assert.ok(html.includes(`#explore/${encodeURIComponent('piece:' + piece.id)}`), id);
  }
});

test('takeaways never call the tonic the last note and never claim mastery', () => {
  const all = Object.values(TAKEAWAYS).flat().join(' ');
  assert.doesNotMatch(all, /тоніка\s*—\s*остання/i);
  assert.doesNotMatch(all, /опанував|опанувала|mastery/i);
});
