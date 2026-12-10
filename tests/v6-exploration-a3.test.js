// Package 02.A.3 — template A for UA10 «Ой у вишневому саду» R8 and W06 Канон Пахельбеля:
// harmony marks, verified cycles, canon entries including the opening one, a free ending that
// plays once and shows its observation without a forced loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, melodicShape, STEP_STATUS} from '../src/music/exploration.js';
import {voiceLanes} from '../src/music/voice-lanes.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const PACKAGE = new URL('music/v6/package/', ROOT);
const read = (base, path) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const config = id => read(ROOT, `src/music/explorations/${id}.json`);
const score = id => prepareTimeline(read(PACKAGE, `content/${id}/timeline.json`), 'full');
const UA10 = score('UA10');
const W06 = score('W06');

function setup(id, timeline, {cfg = config(id)} = {}) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: id, kind: timeline.kind, timeline});
  const resolved = resolveExploration(cfg, timeline);
  let stored = null;
  const exploration = createVoiceExploration({transport, resolved, store: {read: () => stored, write: value => { stored = value; }}});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run, stored: () => stored};
}
const stepIndex = (resolved, id) => resolved.steps.findIndex(s => s.id === id);

// ------------------------------------------------------------------ UA10

test('UA10: only R8; 50 melody notes and 57 new lower-voice notes; meter changes kept', () => {
  assert.match(UA10.edition, /^R8/);
  const count = layer => UA10.events.filter(e => e.layer === layer).length;
  assert.equal(count('1'), 50);
  assert.equal(count('2') + count('3') + count('4'), 57);
  assert.ok(UA10.events.filter(e => e.layer !== '1').every(e => e.id.startsWith('UA10-R8-')), 'lower voices are R8 only');
  const raw = read(PACKAGE, 'content/UA10/timeline.json');
  assert.match(raw.rights, /No Yashchenko lower parts reused/, 'the historical harmonisation is not used');
  assert.deepEqual(raw.meter.map(m => [m.beat, `${m.numerator}/${m.denominator}`]),
    [[0, '3/4'], [12.5, '2/4'], [14.5, '3/4'], [20.5, '4/4'], [24.5, '2/4'], [26.5, '4/4'], [30.5, '3/4']]);
});

test('UA10 config: groups on real layers, four windows, four steps; the ending is optional and plays once', () => {
  const r = resolveExploration(config('UA10'), UA10);
  assert.deepEqual(r.voices.map(v => [v.key, v.layerId, v.fullLabel]), [
    ['melody', '1', 'Мелодія'], ['upper', '2', 'Верхній голос гармонії'], ['middle', '3', 'Середній голос гармонії'], ['bass', '4', 'Бас']
  ]);
  const layers = name => r.groups[name].map(k => r.layerOf.get(k)).join('');
  assert.deepEqual(['melody', 'harmony', 'bass', 'support', 'all'].map(layers), ['1', '23', '4', '234', '1234']);
  assert.deepEqual(Object.fromEntries(Object.entries(r.windows).map(([k, w]) => [k, [w.startBeat, w.endBeat]])),
    {opening: [0, 12.5], main: [0.5, 12.5], ending: [30.5, 36], extended: [0, 36]});
  assert.deepEqual(r.steps.map(s => [s.id, s.window, s.playbackMode, s.action]), [
    ['melody', 'opening', 'once', 'listen'], ['support', 'main', 'once', 'listen'],
    ['combine', 'main', 'loop', 'enable-voice-group'], ['ending', 'ending', 'once', 'free-exploration']
  ]);
  assert.equal(r.steps[3].optional, true);
  // Seconds from the tempo map (75 bpm), not from beats.
  assert.ok(Math.abs(r.windows.ending.start - 30.5 * 60 / 75) < 1e-9);
  // Step 2: the chord changes are the real common attacks of the three lower voices.
  assert.deepEqual(r.steps[1].chordBeats, [0.5, 3.5, 6.5, 9.5]);
  assert.match(config('UA10').about, /нова навчальна гармонізація/);
  assert.doesNotMatch(JSON.stringify(config('UA10')), /Ященк/);
});

test('UA10 ending: the final sonority rests on F (bass and melody), F–A♭–C', () => {
  const last = UA10.events.filter(e => e.endBeat >= 36 - 1e-9);
  assert.deepEqual(last.map(e => [e.layer, e.midi]).sort(), [['1', 65], ['2', 56], ['3', 48], ['4', 41]]);
  assert.equal(last.find(e => e.layer === '4').midi % 12, 5, 'bass F');
  assert.deepEqual([...new Set(last.map(e => e.midi % 12))].sort((a, b) => a - b), [0, 5, 8]);
  assert.match(config('UA10').steps[3].discovery, /фа/);
});

test('UA10 steps: melody alone, harmony alone, gain-only combine; the ending is not looped', async () => {
  const {exploration, transport, run, resolved} = setup('UA10', UA10);
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, false, false, false]);
  await exploration.listen();
  run(10.2);
  assert.equal(exploration.getState().statuses.melody, STEP_STATUS.completed);
  await exploration.next();
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, true, true, true]);
  await exploration.listen();
  run(10);
  assert.equal(exploration.getState().statuses.support, STEP_STATUS.completed);

  await exploration.goTo(stepIndex(resolved, 'combine'));
  await exploration.listen();
  run(1);
  const before = transport.frame().positionSeconds;
  assert.equal(exploration.combine(), true);
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9, 'no seek');
  run(2.2);
  assert.equal(exploration.getState().phase, 'discovery');
  assert.equal(transport.getState().loopRange.repeat, false, 'the guided loop ends at the boundary');

  await exploration.goTo(stepIndex(resolved, 'ending'));
  assert.equal(transport.getState().loopRange.repeat, false, 'the ending starts as a single pass');
  await exploration.listen();
  run(5);
  assert.equal(transport.getState().status, 'ended', 'no forced repetition of the final chord');
  assert.equal(exploration.getState().phase, 'discovery', 'the observation follows a real pass');
  assert.notEqual(exploration.getState().statuses.ending, STEP_STATUS.completed, 'the user finishes the free step');
  await exploration.setRepeat(true);
  assert.equal(transport.getState().loopRange.repeat, true, 'repeat on request');
  exploration.finish();
  assert.equal(exploration.getState().finished, true);
});

// ------------------------------------------------------------------ W06

test('W06: the eight-note bass sequence and its repetition, checked in the timeline', () => {
  const r = resolveExploration(config('W06'), W06);
  const bass = r.steps[0];
  assert.deepEqual(bass.cycle, {voice: 'bass', layerId: '4', lengthBeats: 8, count: 2, notes: 8});
  assert.deepEqual(melodicShape(W06, '4', {startBeat: 0, endBeat: 8}).map(n => n[1]), [50, 45, 47, 42, 43, 38, 43, 45]);
  assert.deepEqual(bass.spans.map(s => [s.startBeat, s.endBeat]), [[0, 8], [8, 16]]);
  assert.equal(r.steps[2].cycle.count, 2, 'the same cycle under the violins in step 3');
  // A cycle that does not repeat is refused.
  const broken = config('W06');
  broken.steps[0].cycles.lengthBeats = 4;
  assert.throws(() => resolveExploration(broken, W06), /не повторює цикл/);
});

test('W06: three real entries on beats 8, 16, 24 (the opening one included) and the same 8-note phrase', () => {
  const r = resolveExploration(config('W06'), W06);
  assert.deepEqual(r.steps[1].entries.map(e => [e.key, e.beat]), [['first', 8], ['second', 16], ['third', 24]]);
  assert.deepEqual(r.comparisons[0].voices, ['first', 'second', 'third']);
  assert.equal(r.comparisons[0].notes, 8);
  assert.equal(W06.map.measureAt(8), 3);
  assert.equal(W06.map.measureAt(16), 5);
  assert.equal(W06.map.measureAt(24), 7);
  const wrong = config('W06');
  wrong.steps[1].entryBeats = [8, 16, 20];
  assert.throws(() => resolveExploration(wrong, W06), /вступи 8, 16, 20, а в партитурі 8, 16, 24/);
  const missing = config('W06');
  missing.steps[1].entryBeats = [8, 16];
  assert.throws(() => resolveExploration(missing, W06), /вступи/);
  // The lanes mark each entry and both bass cycles.
  const lanes = voiceLanes(W06, {startBeat: 8, endBeat: 32, voices: r.voices, width: 800, entries: r.steps[1].entries, entryLabel: 'вступ'});
  assert.equal((lanes.svg.match(/class="lane-entry"/g) || []).length, 3);
  const cycles = voiceLanes(W06, {startBeat: 0, endBeat: 16, voices: r.voices, width: 800, spans: r.steps[0].spans, spanLabel: s => `коло ${s.index}`});
  assert.equal((cycles.svg.match(/class="lane-span is-cycle"/g) || []).length, 2);
  assert.match(cycles.svg, /коло 2/);
});

test('W06: a violin is not counted as sounding before its first note; four independent voices', async () => {
  const {exploration, transport, run, resolved} = setup('W06', W06);
  await exploration.enter();
  await exploration.goTo(stepIndex(resolved, 'entries'));
  await exploration.listen();
  run(2);
  assert.deepEqual(transport.frame().activeLayerIds, ['1'], 'only the first violin sounds before beat 16');
  run(8);
  assert.deepEqual([...transport.frame().activeLayerIds].sort(), ['1', '2']);
  await exploration.goTo(stepIndex(resolved, 'free'));
  for (const key of ['first', 'second', 'third']) exploration.toggleVoice(key);
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, false, false, true]);
  assert.equal(exploration.toggleVoice('bass'), false, 'one voice always stays on');
  exploration.soloVoice('second');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, true, false, false]);
  assert.equal(exploration.getState().voices[3].label, 'Бас');
  assert.equal(exploration.getState().voices[3].fullLabel, 'Бас (віолончель)');
});

test('W06 step 3: the bass joins three violins by gain only; 2 s of real joint sound', async () => {
  const {exploration, transport, run, resolved, audio} = setup('W06', W06);
  await exploration.enter();
  await exploration.goTo(stepIndex(resolved, 'combine'));
  await exploration.listen();
  run(1);
  const version = audio.version;
  const before = transport.frame().positionSeconds;
  exploration.combine();
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
  assert.equal(audio.version, version, 'no reload, no restart');
  run(1.5);
  assert.notEqual(exploration.getState().phase, 'discovery');
  run(0.7);
  assert.equal(exploration.getState().phase, 'discovery');
});

test('notes, excerpts and covers of UA10 and W06 are untouched', () => {
  const sums = readFileSync(new URL('SHA256SUMS.txt', PACKAGE), 'utf8');
  for (const id of ['UA10', 'W06']) {
    for (const path of [`content/${id}/timeline.json`, `excerpts/${id}/timeline.json`]) {
      assert.ok(sums.includes(`${sha256(readFileSync(new URL(path, PACKAGE)))}  ${path}`), path);
    }
  }
});
