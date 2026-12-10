// Package 05.D — template D (motifs, phrases, local form). Each claim of a config is checked
// against the notes: exact repeats, transposed repeats, same rhythm and contour, first attacks,
// contrast in attack count. A/B rows share one beat and pitch scale; picking a block never
// starts sound; the second fragment never starts by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../src/music/exploration.js';
import {studyTimelineFor} from '../src/music/study-timeline.js';
import {sharedPitchRanges} from '../src/music/form.js';
import {voiceLanes} from '../src/music/voice-lanes.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));
const configOf = id => read(`src/music/explorations/${id}.json`);
const fullOf = id => prepareTimeline(read(`music/v6/package/content/${id}/timeline.json`), 'full');
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = midi => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
const upper = (timeline, layer, from, to) => timeline.events
  .filter(e => e.layer === layer && e.startBeat >= from - 1e-6 && e.startBeat < to - 1e-6)
  .sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

async function load(id) {
  const config = configOf(id);
  const full = fullOf(id);
  const study = await studyTimelineFor(config, full, {});
  return {config, full, study, resolved: resolveExploration(config, study)};
}

function setup(study, config) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: config.workId, kind: study.kind, timeline: study});
  const resolved = resolveExploration(config, study);
  const exploration = createVoiceExploration({transport, resolved, store: null});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run};
}

export const D_WORKS = ['W01'];

for (const id of D_WORKS) {
  test(`${id}: template D config resolves; local form blocks are real windows; no XP`, async () => {
    const {config, resolved} = await load(id);
    assert.equal(config.template, 'D');
    assert.equal(config.graded, false);
    assert.equal(config.xp, false);
    assert.ok(resolved.form.blocks.length >= 2);
    for (const block of resolved.form.blocks) assert.ok(resolved.windows[block.id]);
    assert.equal(config.form.showOnlyLocalForm, true);
    for (const step of resolved.steps.filter(s => s.action === 'compare')) assert.ok(step.relation, step.id);
  });

  test(`${id}: compare steps — no autoplay, the second fragment never starts by itself, each heard ≥85 %`, async () => {
    const {config, study} = await load(id);
    const {exploration, transport, run, resolved} = setup(study, config);
    await exploration.enter();
    assert.equal(transport.getState().status, 'ready');
    for (const [index, step] of resolved.steps.entries()) {
      if (step.action !== 'compare') continue;
      await exploration.goTo(index);
      const [a, b] = step.fragments;
      await exploration.playFragment(a.id);
      run(a.range.end - a.range.start + 0.5);
      assert.equal(transport.getState().status, 'ended', `${step.id}: B does not follow`);
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.pending, 'one fragment is not enough');
      await exploration.playFragment(b.id);
      run((b.range.end - b.range.start) * 0.5);
      exploration.pause();
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.pending, 'half of B is not enough');
      await exploration.playFragment(b.id);
      run(b.range.end - b.range.start + 0.5);
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.completed);
    }
  });

  test(`${id}: picking a block in the free step never starts sound`, async () => {
    const {config, study} = await load(id);
    const {exploration, transport, resolved} = setup(study, config);
    await exploration.enter();
    await exploration.goTo(resolved.steps.findIndex(s => s.action === 'free-exploration'));
    for (const choice of resolved.freeChoices) {
      assert.equal(await exploration.chooseWindow(choice.id), true);
      const state = transport.getState();
      assert.notEqual(state.status, 'playing');
      assert.ok(Math.abs(state.loopRange.startBeat - choice.startBeat) < 1e-6);
      assert.ok(Math.abs(state.positionBeat - choice.startBeat) < 1e-6);
    }
    await exploration.listen();
    await exploration.chooseWindow(resolved.freeChoices[0].id);
    assert.notEqual(transport.getState().status, 'playing', 'a pick while playing stops, it does not jump on');
  });
}

test('W01 Für Elise: the eight-note motif 0–2 returns exactly at 6–8; the phrases share 14 sounds and then part', async () => {
  const {full, resolved} = await load('W01');
  assert.deepEqual(upper(full, '1', 0, 2).map(e => nameOf(e.midi)), ['E5', 'D#5', 'E5', 'D#5', 'E5', 'B4', 'D5', 'C5']);
  const steps = Object.fromEntries(resolved.steps.map(s => [s.id, s]));
  assert.deepEqual(steps.return.relation, {kind: 'exact', notes: 8});
  assert.equal(steps.phrases.relation.kind, 'shared-start');
  assert.equal(steps.phrases.relation.notes, 14);
  const a = upper(full, '1', 0, 6).map(e => [e.startBeat, e.midi]);
  const b = upper(full, '1', 6, 12).map(e => [e.startBeat - 6, e.midi]);
  assert.notDeepEqual(a, b, 'the whole phrases are not identical');
  assert.deepEqual(a.slice(0, 14), b.slice(0, 14));
  assert.notDeepEqual(a[14], b[14]);
});

test('A/B rows share one pitch scale per voice: equal pitches sit at equal height', async () => {
  const {full, resolved} = await load('W01');
  const step = resolved.steps.find(s => s.id === 'phrases');
  const ranges = step.fragments.map(f => f.range);
  const voices = resolved.voices;
  const pitchRanges = sharedPitchRanges(full, voices.map(v => v.layerId), ranges);
  const pictures = ranges.map(r => voiceLanes(full, {startBeat: r.startBeat, endBeat: r.endBeat, voices, width: 600, pitchRanges}));
  const yOf = (svg, id) => Number(svg.match(new RegExp(`data-id="${id}"[^>]*>(?:(?!</g>).)*? y="([0-9.]+)"`))?.[1]);
  const first = upper(full, '1', 0, 1)[0];
  const second = upper(full, '1', 6, 7)[0];
  assert.equal(first.midi, second.midi);
  const [ya, yb] = [yOf(pictures[0].svg, first.id), yOf(pictures[1].svg, second.id)];
  assert.ok(Number.isFinite(ya) && Number.isFinite(yb));
  assert.equal(ya, yb);
});

test('an exact-repeat claim that does not hold is refused', async () => {
  const {config, study} = await load('W01');
  const wrong = structuredClone(config);
  wrong.comparison = {...wrong.comparison, windows: ['a', 'b']};
  assert.throws(() => resolveExploration(wrong, study), /порівняння/);
  const badBlock = structuredClone(config);
  badBlock.form.blocks[0].kind = 'chorus';
  assert.throws(() => resolveExploration(badBlock, study), /невідомий тип/);
});
