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

export const D_WORKS = ['W01', 'UA08', 'UA11', 'W02', 'W05', 'W10'];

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
  assert.deepEqual(steps.return.relation, {kind: 'exact', notes: 8, voices: ['upper']});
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

const shape = (timeline, layer, from, to) => upper(timeline, layer, from, to).map(e => [e.startBeat - from, e.midi, e.endBeat - e.startBeat]);

test('UA08: both voices repeat 4–12 exactly at 12–20; the ending 20–24 is new', async () => {
  const {full, resolved} = await load('UA08');
  for (const layer of ['1', '2']) assert.deepEqual(shape(full, layer, 12, 20), shape(full, layer, 4, 12), `layer ${layer}`);
  const step = resolved.steps.find(s => s.id === 'return');
  assert.equal(step.relation.kind, 'exact');
  assert.deepEqual(step.relation.voices, ['upper', 'lower']);
  assert.equal(resolved.steps.find(s => s.id === 'ending').relation.kind, 'different');
  assert.notDeepEqual(shape(full, '1', 20, 24), shape(full, '1', 12, 16));
  assert.equal(upper(full, '2', 0, 4).length, 0, 'the opening phrase has no lower voice');
});

test('UA11: one melodic part; phrases 0–5 and 5–10 share rhythm and direction but not pitches; 14–19 = 23–28', async () => {
  const {full, resolved} = await load('UA11');
  assert.equal(resolved.voices.length, 1, 'no mixer, no invented harmony');
  const steps = Object.fromEntries(resolved.steps.map(s => [s.id, s]));
  assert.equal(steps.shape.relation.kind, 'same-rhythm-contour');
  const a = shape(full, '1', 0, 5);
  const b = shape(full, '1', 5, 10);
  assert.deepEqual(a.map(([at, , d]) => [at, d]), b.map(([at, , d]) => [at, d]));
  assert.notDeepEqual(a.map(n => n[1]), b.map(n => n[1]));
  assert.equal(steps.return.relation.kind, 'exact');
  assert.deepEqual(shape(full, '1', 23, 28), shape(full, '1', 14, 19));
});

test('W02: beginnings 0–8 and 16–24 are the same; the endings 8–16 and 24–32 differ', async () => {
  const {full, resolved} = await load('W02');
  assert.deepEqual(shape(full, '1', 16, 24), shape(full, '1', 0, 8));
  assert.notDeepEqual(shape(full, '1', 24, 32), shape(full, '1', 8, 16));
  const steps = Object.fromEntries(resolved.steps.map(s => [s.id, s]));
  assert.equal(steps.repeat.relation.kind, 'exact');
  assert.notEqual(steps.ending.relation.kind, 'exact');
});

test('W05 Mozart: theme and variation I — the variation has four times the upper attacks; only the first seven lower attacks agree', async () => {
  const {full, resolved} = await load('W05');
  const steps = Object.fromEntries(resolved.steps.map(s => [s.id, s]));
  assert.deepEqual(steps.variation.relation, {kind: 'contrast', counts: [8, 32]});
  assert.deepEqual(steps.phrase.relation, {kind: 'partial', count: 7});
  const theme = upper(full, '2', 0, 8).map(e => [e.startBeat, e.midi]);
  const variation = upper(full, '2', 96, 104).map(e => [e.startBeat - 96, e.midi]);
  assert.deepEqual(variation.slice(0, 7), theme.slice(0, 7));
  assert.notDeepEqual(variation[7], theme[7]);
  assert.notDeepEqual(shape(full, '1', 96, 104), shape(full, '1', 0, 8), 'the melodies are not claimed identical');
  assert.equal(full.map.measureAt(96), 25, 'written measures of the score: the 24-bar theme is unrolled with repeats, variation I begins at bar 25');
  assert.deepEqual(resolved.freeChoices.map(c => c.id), ['theme', 'variation']);
});

test('W10 Grieg: six highlighted notes return an octave lower with the same rhythm; the accompaniment differs', async () => {
  const {full, resolved} = await load('W10');
  const step = resolved.steps.find(s => s.id === 'register');
  assert.deepEqual(step.relation, {kind: 'transposed', semitones: -12, notes: 6});
  const high = resolved.focus.themeNoteIds.map(id => full.byId.get(id));
  const low = resolved.focus.returnNoteIds.map(id => full.byId.get(id));
  assert.deepEqual(high.map(e => nameOf(e.midi)), ['B5', 'G#5', 'F#5', 'E5', 'F#5', 'G#5']);
  assert.deepEqual(low.map(e => nameOf(e.midi)), ['B4', 'G#4', 'F#4', 'E4', 'F#4', 'G#4']);
  assert.notDeepEqual(shape(full, '2', 12, 15).map(n => n[1] + 12), shape(full, '2', 0, 3).map(n => n[1]), 'accompaniment is not transposed with it');
  const broken = structuredClone(configOf('W10'));
  broken.evidenceChecks[0].semitones = -7;
  const study = await studyTimelineFor(broken, full, {});
  assert.throws(() => resolveExploration(broken, study), /transposed/);
});
