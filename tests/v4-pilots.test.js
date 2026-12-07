// V4 blocks C–E: the five pilot scenarios, the dictation editor, the order
// kind, the summary and the V4 stories. Pedagogical and artistic acceptance is
// the author's; these tests guard the contracts the scenarios rely on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENARIOS} from '../src/pilots-v4/scenarios/index.js';
import {KINDS} from '../src/pilots-v4/kinds/index.js';
import {dictationItems} from '../src/pilots-v4/scenarios/dictation.js';
import {thirdsItems} from '../src/pilots-v4/scenarios/thirds.js';
import {tonicItems} from '../src/pilots-v4/scenarios/tonic.js';
import {inversionItems} from '../src/pilots-v4/scenarios/inversions.js';
import {submitFirst, freshState} from '../src/pilots-v4/state.js';
import {resultOf, summaryView} from '../src/pilots-v4/summary.js';
import {DICTATION} from '../src/pilots-v4/music.js';

const PHASES = ['lab', 'guided', 'independent', 'mission'];
const visibleText = html => html.replace(/<[^>]+>/g, ' ');

/** A minimal step API: records actions instead of playing sound. */
function fakeApi({graded = false} = {}) {
  const api = {
    local: {}, record: null, graded, played: [], heardNames: new Set(['melody', 'whole', 'card0', 'card1']),
    busy: () => false,
    heard: name => api.heardNames.has(name),
    play(score, opts = {}) { api.played.push({score, ...opts}); opts.onDone?.(); },
    stop() {}, save() {}, render() {}, markAssisted() {},
    submit(correct, details) { api.record = submitFirst(api.record, {correct, details}); },
    resolve(details) { api.record = {...api.record, ...details, resolved: true}; }
  };
  return api;
}

test('all five V4 pilots are registered with steps in every practice phase', () => {
  for (const id of ['chord-inversions', 'feel-pulse', 'melodic-dictation', 'thirds', 'tonic']) assert.ok(SCENARIOS[id], id);
  for (const [id, sc] of Object.entries(SCENARIOS).filter(([id]) => ['chord-inversions', 'feel-pulse', 'melodic-dictation', 'thirds', 'tonic'].includes(id))) {
    const plan = sc.plan(12345);
    for (const phase of PHASES) {
      const steps = sc.steps(phase, plan);
      assert.ok(steps.length > 0, `${id}/${phase} has steps`);
      for (const st of steps) assert.ok(KINDS[st.kind], `${id}/${st.id}: kind ${st.kind} exists`);
    }
    assert.ok(sc.help.independent && sc.help.default, `${id} has help texts`);
  }
});

test('every step kind has the same interface', () => {
  for (const [name, kind] of Object.entries(KINDS)) {
    for (const fn of ['view', 'action', 'done']) assert.equal(typeof kind[fn], 'function', `${name}.${fn}`);
  }
});

test('the same seed gives the same plan, another seed a new balanced set', () => {
  for (const [id, sc] of Object.entries(SCENARIOS)) {
    assert.deepEqual(sc.plan(77), sc.plan(77), id);
  }
  const plans = new Set(Array.from({length: 20}, (_, i) => JSON.stringify(dictationItems(i * 7919 + 3))));
  assert.ok(plans.size > 3, 'dictation sets vary between attempts');
});

test('dictation items: 4, 5, 5 notes, C4–C5 white keys, no lab or guided melody', () => {
  const used = ['D-B', 'D-C', 'D-D', 'D-E'].map(k => DICTATION[k]);
  const starts = (a, b) => a.slice(0, b.length).every((m, i) => m === b[i]) || b.slice(0, a.length).every((m, i) => m === a[i]);
  for (let s = 0; s < 300; s++) {
    const items = dictationItems(s * 104729 + 11);
    assert.deepEqual(items.map(i => i.notes.length), [4, 5, 5]);
    for (const {notes} of items) {
      for (const m of notes) assert.ok(DICTATION.keys.includes(m), `white key ${m}`);
      assert.ok(!used.some(u => starts(u, notes)), `not a repeat of ${notes}`);
    }
    assert.notDeepEqual(items[1].notes, items[2].notes);
  }
});

test('thirds, tonic and inversions practice sets stay balanced', () => {
  for (let s = 1; s < 60; s++) {
    const t = thirdsItems(s * 31 + 1);
    assert.equal(t.length, 6);
    assert.equal(t.filter(i => i.size === 3).length, 3, 'three minor thirds');
    const k = tonicItems(s * 17 + 5);
    assert.equal(k.length, 4);
    const h = inversionItems(s * 13 + 7);
    assert.deepEqual(h.map(i => i.mode), ['arpeggio', 'arpeggio', 'arpeggio', 'chord', 'chord', 'chord']);
    for (const block of [h.slice(0, 3), h.slice(3)]) assert.deepEqual(block.map(i => i.kind).sort(), [0, 1, 2]);
  }
});

test('first answer is immutable; later answers change only the visible state', () => {
  let r = submitFirst(null, {correct: false, details: {answer: 'A'}});
  r = submitFirst(r, {correct: true, details: {answer: 'B'}});
  assert.equal(r.first.correct, false);
  assert.equal(r.first.answer, 'A');
  assert.equal(r.correct, true);
});

test('dictation editor: keys fill places, undo restores value and place, check grades only unknown notes', () => {
  const record = KINDS.record;
  const step = {kind: 'record', target: [60, 62, 65, 64], given: [0]};
  const api = fakeApi({graded: true});
  record.action('rec-listen', null, step, api);
  assert.equal(api.played[0].keys, false, 'the melody never lights the answer keys');
  record.action('rec-key', 62, step, api);
  record.action('rec-key', 67, step, api);
  assert.deepEqual(api.local.notes, [60, 62, 67, null]);
  assert.equal(api.local.slot, 3, 'the next empty place becomes active');
  record.action('rec-undo', null, step, api);
  assert.deepEqual(api.local.notes, [60, 62, null, null]);
  assert.equal(api.local.slot, 2, 'undo returns to the place it restored');
  record.action('rec-check', null, step, api);
  assert.equal(api.record, null, 'no check before every place is filled');
  record.action('rec-key', 65, step, api);
  record.action('rec-key', 62, step, api);
  record.action('rec-check', null, step, api);
  assert.equal(api.record.first.correct, false);
  assert.equal(api.record.first.right, 2);
  assert.equal(api.record.first.total, 3, 'the given note does not count');
  // A tap on a filled place selects it; a new key replaces it; the first result stays.
  record.action('rec-slot', 3, step, api);
  record.action('rec-key', 64, step, api);
  record.action('rec-check', null, step, api);
  assert.equal(api.record.correct, true);
  assert.equal(api.record.first.correct, false);
  assert.equal(record.done(step, api), true);
});

test('dictation editor: «Послухати мій запис» plays only the continuous filled beginning', () => {
  const record = KINDS.record;
  const step = {kind: 'record', target: [60, 64, 67, 64, 62], given: [0]};
  const api = fakeApi();
  record.action('rec-listen', null, step, api);
  record.action('rec-key', 64, step, api);
  record.action('rec-slot', 3, step, api);
  record.action('rec-key', 64, step, api);
  record.action('rec-mine', null, step, api);
  const mine = api.played.at(-1);
  assert.equal(mine.name, 'mine');
  assert.deepEqual(mine.score.events.map(e => e.notes[0]), [60, 64]);
  assert.equal(mine.marks[0].label, 'Неповний запис');
  record.action('rec-slow', null, step, api);
  record.action('rec-listen', null, step, api);
  const slow = api.played.at(-1).score.events, normal = api.played.find(p => p.name === 'melody').score.events;
  assert.deepEqual(slow.map(e => e.notes[0]), normal.map(e => e.notes[0]), '«Повільніше» keeps the pitches');
  assert.ok(slow[1].at > normal[1].at * 1.3, 'and is slower');
});

test('order kind: two taps, check, then the notes of both parts', () => {
  const order = KINDS.order;
  const step = {kind: 'order', cards: [{label: 'А', notes: [65, 64, 60]}, {label: 'Б', notes: [60, 64, 62]}], answer: [1, 0]};
  const api = fakeApi();
  assert.match(visibleText(order.view(step, api)), /Що звучить першим\?/);
  order.action('order-put', 0, step, api);
  order.action('order-put', 1, step, api);
  order.action('order-check', null, step, api);
  assert.equal(api.record.correct, false);
  assert.match(visibleText(order.feedback(step, api)), /починається з частини Б/);
  assert.equal(order.done(step, api), true);
});

test('dictation summary: X of 3, notes of 11, mission of 3', () => {
  const sc = SCENARIOS['melodic-dictation'];
  const s = freshState(sc);
  const items = s.plan.items;
  s.records.independent = items.map((it, i) => ({first: {correct: i === 0, right: i === 0 ? it.notes.length - 1 : 1, total: it.notes.length - 1, answer: it.notes}}));
  s.records.mission = [{first: {correct: false, right: 2, total: 3}}];
  const r = resultOf(sc, s);
  assert.equal(r.correct, 1);
  assert.equal(r.total, 3);
  const html = summaryView(sc, r, {lesson: {title: 'Мелодичний диктант'}, xp: 10, nextLesson: null, error: ''});
  const text = visibleText(html);
  assert.match(text, /1 із 3/);
  assert.match(text, /5 із 11/);
  assert.match(text, /2 із 3/);
  assert.doesNotMatch(text, /undefined|NaN|\$\{/);
});

test('V4 stories: parts follow each other, sounds stay inside their part, scenes render', () => {
  globalThis.matchMedia ??= () => ({matches: false});
  for (const [id, sc] of Object.entries(SCENARIOS)) {
    for (const kind of ['intro', 'outro']) {
      const {definition, scene} = sc.story(kind);
      assert.ok(definition.parts.length > 0, `${id}/${kind}`);
      definition.parts.forEach((p, i) => {
        if (i) assert.ok(Math.abs(p.start - definition.parts[i - 1].end) < 0.001, `${id}/${kind} part ${i} follows`);
      });
      for (let t = 0; t < definition.score.duration; t += 0.5) {
        const p = definition.parts.find(q => t >= q.start && t < q.end) || definition.parts.at(-1);
        const html = scene(p, t, {});
        assert.doesNotMatch(visibleText(html), /undefined|NaN|\$\{/, `${id}/${kind} at ${t}`);
      }
    }
  }
});

test('stories: pulse intro and the «Щедрик» bar follow the contract timings', () => {
  const pulse = SCENARIOS['feel-pulse'].story('intro').definition;
  assert.deepEqual(pulse.parts.map(p => p.id), ['R01', 'R02', 'R03', 'R04', 'R05', 'R06']);
  assert.equal(pulse.parts.at(-1).end, 54);
  const r01 = pulse.parts[0].absolute.map(e => +e.at.toFixed(2));
  assert.deepEqual(r01, [2, 2.75, 3.5, 4.25]);
  const outro = SCENARIOS['feel-pulse'].story('outro').definition;
  const bar = outro.parts[0].events.slice(0, 4);
  assert.deepEqual(bar.map(e => e.notes[0]), [70, 69, 70, 67], 'M02: B♭4 A4 B♭4 G4');
  const beat = 60 / 90;
  assert.deepEqual(bar.map(e => +((e.at - bar[0].at) / beat).toFixed(2)), [0, 1, 1.5, 2]);
});
