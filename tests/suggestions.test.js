import test from 'node:test';
import assert from 'node:assert/strict';
import {addSuggestion, readSuggestions} from '../src/music/suggestions.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v)}; };

test('a suggestion needs a title and is stored trimmed', () => {
  const s = memory();
  assert.deepEqual(addSuggestion({title: '  ', author: 'X'}, s), {ok: false, reason: 'title'});
  assert.equal(addSuggestion({title: '  Ніч   яка  місячна ', author: ' Народна '}, s, () => 'T').ok, true);
  assert.deepEqual(readSuggestions(s), [{title: 'Ніч яка місячна', author: 'Народна', at: 'T'}]);
});
test('the same suggestion is not stored twice; broken storage is survived', () => {
  const s = memory();
  addSuggestion({title: 'A', author: ''}, s); addSuggestion({title: 'a', author: ''}, s);
  assert.equal(readSuggestions(s).length, 1);
  assert.equal(addSuggestion({title: 'B'}, {getItem: () => '{bad', setItem() { throw Error('full'); }}).ok, false);
});
