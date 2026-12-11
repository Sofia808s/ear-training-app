// V5: every lesson of the shared engine is complete and renders without leaks.
// These tests guard structure (phases, kinds, seeds, first answers, texts);
// musical, pedagogical and artistic acceptance is the author's.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCENARIOS} from '../src/pilots-v4/scenarios/index.js';
import {V5_SCENARIOS} from '../src/lessons-v5/index.js';
import {KINDS} from '../src/pilots-v4/kinds/index.js';
import {submitFirst} from '../src/pilots-v4/state.js';
import {splitParts} from '../src/pilots-v4/kinds/choice.js';

globalThis.matchMedia ??= () => ({matches: false});
const CATALOG = JSON.parse(readFileSync(new URL('../EarTraining_V5_FINAL/CATALOG.json', import.meta.url), 'utf8'));
const visible = html => String(html ?? '').replace(/<[^>]+>/g, ' ');
const LEAK = /undefined|NaN|\[object|\$\{/;

function fakeApi(step, {graded = false} = {}) {
  const heard = new Set();
  const api = {
    step, local: {}, record: null, graded, played: [], busy: () => false,
    heard: n => heard.has(n),
    play(score, o = {}) { assert.ok(score?.events?.length, `${step.id}: playable score`); api.played.push(o.name); heard.add(o.name ?? 'example'); o.onDone?.(o.tap ? {good: true, taps: [], verdict: 'pass', matched: [], missed: 0, extras: 0} : undefined); },
    stop() {}, save() {}, render() {}, markAssisted() {},
    submit(correct, details) { api.record = submitFirst(api.record, {correct, details}); },
    resolve(details) { api.record = {...api.record, ...details, resolved: true}; }
  };
  return api;
}

const draw = (kind, st, api) => {
  for (const html of [kind.view(st, api), kind.feedback?.(st, api) ?? '', kind.graph ? kind.graph(st, api, null) : '', kind.graph ? kind.graph(st, api, {time: 0.2, active: [0], events: []}) : '']) {
    assert.doesNotMatch(visible(html), LEAK, `${st.id}: no leaks`);
  }
};

test('V5 lesson ids follow the catalogue and keep its order', () => {
  const ids = CATALOG.map(l => l.id);
  for (const id of Object.keys(V5_SCENARIOS)) assert.ok(ids.includes(id), id);
  for (const id of Object.keys(V5_SCENARIOS)) assert.equal(SCENARIOS[id], V5_SCENARIOS[id]);
});

for (const [id, sc] of Object.entries(V5_SCENARIOS)) {
  test(`${id}: seeded plan, every phase, every step renders and resolves`, () => {
    assert.deepEqual(sc.plan(777), sc.plan(777), 'same seed, same plan');
    if (Object.keys(sc.plan(1)).length) assert.notEqual(JSON.stringify(sc.plan(1)), JSON.stringify(sc.plan(99991)), 'another seed, another set');
    const plan = sc.plan(4242);
    for (const phase of ['lab', 'guided', 'independent', 'mission']) {
      const steps = sc.steps(phase, plan);
      if (phase !== 'independent' || !sc.noIndependent) assert.ok(steps.length > 0 || sc.noIndependent, `${id}/${phase} has steps`);
      for (const st of steps) {
        const kind = KINDS[st.kind];
        assert.ok(kind, `${id}/${st.id}: kind ${st.kind}`);
        const api = fakeApi(st, {graded: phase === 'independent' || st.graded});
        draw(kind, st, api);
        if (st.kind === 'choice') {
          if (st.listen.split) {
            const b = st.listen.build(api);
            splitParts(b).forEach((_, i) => kind.action('source', 'listen:' + i, st, api));
          } else kind.action('listen', '', st, api);
          kind.action('choose', String(st.options.find(o => String(o.id) !== String(st.answer))?.id ?? st.answer), st, api);
          assert.ok(kind.done(st, api), `${st.id}: answered`);
          if (api.graded) assert.equal(api.record.first.correct, false, `${st.id}: wrong first answer stays`);
          kind.action('choose', String(st.answer), st, api);
          if (api.graded) assert.equal(api.record.first.correct, false, `${st.id}: first answer immutable`);
        }
        if (st.kind === 'explore') {
          for (const o of st.options) kind.action('explore', String(o.id), st, api);
          assert.ok(kind.done(st, api), `${st.id}: explored`);
        }
        if (st.kind === 'pattern') {
          if (st.mode === 'dictation') { kind.action('pattern-target', '', st, api); kind.action('cell', '1', st, api); kind.action('pattern-check', '', st, api); }
          else { kind.action('cell', '1', st, api); kind.action('pattern-listen', '', st, api); }
          assert.ok(kind.done(st, api), `${st.id}: pattern done`);
        }
        if (st.kind === 'echo') {
          if (st.listen !== false) kind.action('echo-listen', '', st, api);
          kind.action('tap-start', '', st, api);
          assert.ok(kind.done(st, api), `${st.id}: tapped`);
        }
        if (st.kind === 'tap') { kind.action('tap-start', '', st, api); assert.ok(kind.done(st, api), `${st.id}: tapped`); }
        if (st.kind === 'sort') {
          for (const it of st.items) kind.action('sort-listen', it.id, st, api);
          // First placement: everything into the first group (wrong unless all belong there), then check.
          for (const it of st.items) kind.action('sort-place', `${it.id}|${st.groups[0].id}`, st, api);
          kind.action('sort-check', '', st, api);
          assert.ok(kind.done(st, api), `${st.id}: sorted`);
          if (api.graded) assert.equal(api.record.first.correct, st.items.every(it => st.answer[it.id] === st.groups[0].id), `${st.id}: first check graded`);
        }
        if (st.kind === 'harmonize') {
          if (st.melody) kind.action('harm-melody', '', st, api);
          st.slots.forEach((sl, i) => { if (sl.fixed === undefined) kind.action('harm-pick', `${i}|${sl.cards.at(-1)}`, st, api); });
          kind.action('harm-play', '', st, api);
          assert.ok(kind.done(st, api), `${st.id}: harmonized`);
          assert.equal(api.record.created, true, `${st.id}: creative, not graded`);
          assert.equal(api.record.first, undefined, `${st.id}: no first answer`);
        }
        if (st.kind === 'mark') {
          if (st.reference) kind.action('mark-reference', '', st, api);
          kind.action('mark-listen', '', st, api);
          const wrong = st.segments.find(sg => !st.answer.includes(sg.id)) ?? st.segments[0];
          kind.action('mark-toggle', wrong.id, st, api);
          kind.action('mark-check', '', st, api);
          assert.ok(kind.done(st, api), `${st.id}: marked`);
          if (api.graded) assert.equal(api.record.first.correct, false, `${st.id}: wrong marking graded`);
          kind.action('mark-toggle', st.answer[0], st, api);
          if (api.graded) assert.equal(api.record.first.correct, false, `${st.id}: first check immutable`);
        }
        if (st.kind === 'sketch') {
          for (let n = 0; n < (st.need ?? 1); n++) {
            kind.action('sketch-select', String(n), st, api);
            kind.action(st.mode === 'rhythm' ? 'sketch-length' : 'sketch-pitch', st.mode === 'rhythm' ? '2' : 'down', st, api);
            if (st.mode !== 'rhythm' && api.local.changes === n) kind.action('sketch-pitch', 'up', st, api);
            kind.action('sketch-play', 'after', st, api);
          }
          assert.ok(kind.done(st, api), `${st.id}: sketched`);
        }
        draw(kind, st, api);
      }
    }
    for (const k of ['intro', 'outro']) {
      const {definition, scene} = sc.story(k);
      assert.ok(definition.parts.length >= 3, `${id}/${k}: beginning, development, conclusion`);
      for (const p of definition.parts) {
        assert.ok(p.text && p.text.length <= 90, `${id}/${k}: short text «${p.text}»`);
        assert.ok(p.end - p.start >= 3, `${id}/${k}: at least 3 s to read`);
        for (const t of [p.start + 0.05, (p.start + p.end) / 2, p.end - 0.05]) assert.doesNotMatch(visible(scene(p, t, {sounding: true})), LEAK);
      }
    }
    assert.ok(sc.help.default);
  });
}

test('every sounding story part of the 54 lessons moves with the story clock', () => {
  let parts = 0;
  for (const [id, sc] of Object.entries(V5_SCENARIOS)) {
    for (const kind of ['intro', 'outro']) {
      const st = sc.story(kind);
      for (const p of st.definition.parts) {
        if (!(p.events ?? []).length) continue;
        parts++;
        const L = p.end - p.start;
        const frames = new Set([0.02, L * 0.4, L * 0.8].map(t => st.scene(p, p.start + t, {sounding: true})));
        assert.ok(frames.size > 1, `${id}/${kind}/${p.id}: picture follows the sound`);
      }
    }
  }
  assert.ok(parts > 250);
});
