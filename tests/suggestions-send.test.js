import test from 'node:test';
import assert from 'node:assert/strict';
import {sendSuggestion, flushSuggestions, readSuggestions, FORMSPREE_URL} from '../src/music/suggestions.js';

const box = () => { const m = {}; return {getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }}; };

test('a suggestion is posted to Formspree as JSON with songTitle and artist', async () => {
  const calls = [];
  const fetcher = async (url, init) => { calls.push({url, init}); return {ok: true}; };
  const storage = box();
  const r = await sendSuggestion({title: '  Щедрик ', author: 'Леонтович'}, {storage, fetcher, online: true});
  assert.deepEqual(r, {ok: true, sent: true});
  assert.equal(calls[0].url, FORMSPREE_URL);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Accept, 'application/json');
  assert.deepEqual(JSON.parse(calls[0].init.body), {songTitle: 'Щедрик', artist: 'Леонтович'});
  assert.equal(readSuggestions(storage)[0].sent, true);
});

test('offline or a failed request keeps the suggestion on the device and sends it later', async () => {
  const storage = box();
  let ok = false;
  const fetcher = async () => { if (!ok) throw Error('offline'); return {ok: true}; };
  assert.deepEqual(await sendSuggestion({title: 'Ой у лузі червона калина'}, {storage, fetcher, online: false}), {ok: true, sent: false});
  assert.deepEqual(await sendSuggestion({title: 'Колискова'}, {storage, fetcher, online: true}), {ok: true, sent: false});
  assert.equal(readSuggestions(storage).filter(x => x.sent === false).length, 2);
  ok = true;
  assert.equal(await flushSuggestions({storage, fetcher}), 2);
  assert.equal(readSuggestions(storage).filter(x => x.sent === false).length, 0);
});

test('an empty title is refused without a request', async () => {
  let called = false;
  const r = await sendSuggestion({title: '  '}, {storage: box(), fetcher: async () => { called = true; return {ok: true}; }});
  assert.equal(r.ok, false);
  assert.equal(called, false);
});
