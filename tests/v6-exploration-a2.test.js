// Package 02.A.2 — template A scaled to UA01 «Щедрик» R7 and UA03 «Гра в зайчика» R11,
// plus the shared refinements: later entries, A/B fragments, listening only while notes
// really sound, folk filter by melody origin, build badge outside the public build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, melodicShape, voiceFacts, STEP_STATUS} from '../src/music/exploration.js';
import {voiceLanes} from '../src/music/voice-lanes.js';
import {isFolk, filterLibrary} from '../src/music/registry.js';
import {allowsBuildTools, showsBuildBadge} from '../src/core/build-info.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const PACKAGE = new URL('music/v6/package/', ROOT);
const read = (base, path) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const config = id => read(ROOT, `src/music/explorations/${id}.json`);
const score = id => prepareTimeline(read(PACKAGE, `content/${id}/timeline.json`), 'full');
const UA01 = score('UA01');
const UA03 = score('UA03');

function setup(id, timeline, {cfg = config(id), saved = null} = {}) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: id, kind: 'full', timeline});
  const resolved = resolveExploration(cfg, timeline);
  let stored = saved;
  const exploration = createVoiceExploration({transport, resolved, store: {read: () => stored, write: value => { stored = value; }}});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run, stored: () => stored};
}

const stepIndex = (resolved, id) => resolved.steps.findIndex(s => s.id === id);

// ------------------------------------------------------------------ UA01 «Щедрик»

test('UA01 config: R7, layers 1–4 = S/A/T/B, windows and four steps from the spec', () => {
  const r = resolveExploration(config('UA01'), UA01);
  assert.equal(UA01.edition.split(' ')[0], 'R7');
  assert.deepEqual(r.voices.map(v => [v.key, v.layerId, v.label]), [
    ['soprano', '1', 'Сопрано'], ['alto', '2', 'Альт'], ['tenor', '3', 'Тенор'], ['bass', '4', 'Бас']
  ]);
  assert.deepEqual(Object.fromEntries(Object.entries(r.windows).map(([k, w]) => [k, [w.startBeat, w.endBeat]])),
    {motif: [0, 12], duet: [12, 24], trio: [24, 36], quartet: [36, 48], build: [0, 48]});
  assert.deepEqual(r.steps.map(s => [s.id, s.window, s.playbackMode, s.audibleKeys.join('+')]), [
    ['motif', 'motif', 'once', 'soprano'],
    ['entrances', 'build', 'once', 'soprano+alto+tenor+bass'],
    ['combine', 'quartet', 'loop', 'soprano'],
    ['free', 'quartet', 'loop', 'soprano+alto+tenor+bass']
  ]);
  assert.deepEqual(r.steps[2].actionKeys, ['alto', 'tenor', 'bass']);
  for (const w of Object.values(r.windows)) for (const id of w.noteIds) assert.ok(UA01.byId.has(id), id);
});

test('UA01 music: the four-note motif B♭–A–B♭–G sounds four times; no added notes', () => {
  const motif = {startBeat: 0, endBeat: 12};
  const shape = melodicShape(UA01, '1', motif);
  const cell = [[0, 70, 1], [1, 69, 0.5], [1.5, 70, 0.5], [2, 67, 1]];
  const expected = [0, 3, 6, 9].flatMap(offset => cell.map(([at, pitch, length]) => [at + offset, pitch, length]));
  assert.deepEqual(shape, expected);
  // Only the soprano sounds in the first four measures.
  for (const layer of ['2', '3', '4']) assert.equal(voiceFacts(UA01, layer, motif).notes, 0, layer);
});

test('UA01 music: entries on beats 0, 12, 24, 36 in the order S, A, T, B — read from the score', () => {
  const first = layer => Math.min(...UA01.events.filter(e => e.layer === layer).map(e => e.startBeat));
  assert.deepEqual(['1', '2', '3', '4'].map(first), [0, 12, 24, 36]);
  const r = resolveExploration(config('UA01'), UA01);
  const entrances = r.steps[stepIndex(r, 'entrances')];
  assert.deepEqual(entrances.entries.map(e => [e.key, e.beat]), [['alto', 12], ['tenor', 24], ['bass', 36]]);
  // From measure 13 every voice takes the motif's rhythm (1, ½, ½, 1) on its own pitches.
  for (const layer of ['2', '3', '4']) {
    const rhythm = melodicShape(UA01, layer, {startBeat: 36, endBeat: 39}).map(([, , d]) => d);
    assert.deepEqual(rhythm, [1, 0.5, 0.5, 1], layer);
    const pitches = melodicShape(UA01, layer, {startBeat: 36, endBeat: 39}).map(([, p]) => p);
    assert.notDeepEqual(pitches, [70, 69, 70, 67], `${layer} does not copy the soprano pitches`);
  }
});

test('validator: gradual entries are allowed; declared entries must match the real attacks', () => {
  // Alto, tenor and bass are silent at the start of «build» yet the step is valid.
  assert.doesNotThrow(() => resolveExploration(config('UA01'), UA01));
  const wrong = structuredClone(config('UA01'));
  wrong.steps[1].entryBeats = [12, 24, 30];
  assert.throws(() => resolveExploration(wrong, UA01), /вступи 12, 24, 30, а в партитурі 12, 24, 36/);
  // A voice with no note at all in its window is still refused.
  const silent = structuredClone(config('UA01'));
  silent.steps[0].audibleGroups = ['bass'];
  assert.throws(() => resolveExploration(silent, UA01), /голос bass мовчить у вікні motif/);
  // The group a combine step brings back must sound in that window too.
  const silentAdded = structuredClone(config('UA03'));
  silentAdded.steps[2].window = 'first';
  assert.throws(() => resolveExploration(silentAdded, UA03), /голос tenor мовчить у вікні first/);
});

test('UA01 lanes: each entering voice gets one mark at its real first attack', () => {
  const r = resolveExploration(config('UA01'), UA01);
  const step = r.steps[stepIndex(r, 'entrances')];
  const pic = voiceLanes(UA01, {startBeat: 0, endBeat: 48, voices: r.voices, width: 960, entries: step.entries, entryLabel: 'вступ'});
  const marks = [...pic.svg.matchAll(/class="lane-entry" data-beat="([\d.]+)" data-layer="(\d)"><line x1="([\d.]+)"/g)].map(m => [Number(m[1]), m[2], Number(m[3])]);
  assert.deepEqual(marks.map(([beat, layer]) => [beat, layer]), [[12, '2'], [24, '3'], [36, '4']]);
  for (const [beat, , x] of marks) assert.ok(Math.abs(x - pic.xOf(beat)) < 0.06);
  // Steps without entryBeats draw no marks (UA02 stays as accepted).
  assert.doesNotMatch(voiceLanes(UA01, {startBeat: 36, endBeat: 48, voices: r.voices, width: 600}).svg, /lane-entry"/);
});

test('UA01 step 1 and 2: heard from played audio only; step 2 hears the whole build', async () => {
  const {exploration, transport, run, resolved} = setup('UA01', UA01);
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready', 'no autoplay');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, false, false, false]);
  await exploration.listen();
  run(7);
  assert.equal(exploration.getState().statuses.motif, STEP_STATUS.completed);
  await exploration.next();
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, true, true, true]);
  await exploration.listen();
  run(10);
  exploration.pause();
  await transport.seek(resolved.steps[1].windowRange.end - 0.5);
  await exploration.listen();
  run(1);
  assert.equal(transport.getState().status, 'ended');
  assert.notEqual(exploration.getState().statuses.entrances, STEP_STATUS.completed, 'a seek to the end is not listening');
  await exploration.again();
  run(27);
  assert.equal(exploration.getState().statuses.entrances, STEP_STATUS.completed);
});

test('UA01 step 3: other voices join by gain only; the position does not move', async () => {
  const {exploration, transport, run, voices, audio, resolved} = setup('UA01', UA01);
  await exploration.enter();
  await exploration.goTo(stepIndex(resolved, 'combine'));
  await exploration.listen();
  run(1.2);
  const before = transport.frame().positionSeconds;
  const scheduled = voices.length;
  const version = audio.version;
  assert.equal(exploration.combine(), true);
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
  assert.equal(audio.version, version);
  assert.equal(voices.length, scheduled, 'no note re-attacked');
  run(2.1);
  assert.equal(exploration.getState().phase, 'discovery');
  assert.equal(transport.getState().loopRange.repeat, false, 'the loop ends at the window end');
  run(7);
  assert.equal(transport.getState().status, 'ended');
});

// ------------------------------------------------------------------ UA03 «Гра в зайчика»

test('UA03 config: R11, comparison of the soprano verified note by note; the alto differs', () => {
  const r = resolveExploration(config('UA03'), UA03);
  assert.equal(UA03.edition.split(' ')[0], 'R11');
  assert.deepEqual(r.comparison, {windows: ['first', 'second'], voice: 'soprano', layerId: '1', notes: 24});
  const first = melodicShape(UA03, '1', r.windows.first);
  const second = melodicShape(UA03, '1', r.windows.second);
  assert.deepEqual(first, second);
  assert.deepEqual(first.slice(0, 9).map(([, p]) => p), [70, 67, 67, 70, 67, 67, 70, 72, 74], 'B♭ G G B♭ G G B♭ C D');
  assert.notDeepEqual(melodicShape(UA03, '2', r.windows.first), melodicShape(UA03, '2', r.windows.second), 'the alto is not claimed to match');
  // A claim that does not hold refuses the config.
  const wrong = structuredClone(config('UA03'));
  wrong.comparison.windows = ['first', 'transition'];
  assert.throws(() => resolveExploration(wrong, UA03), /не збігається/);
});

test('UA03 music: the first verse has only soprano and alto; tenor and bass enter with verse 2', () => {
  for (const layer of ['3', '4']) assert.equal(voiceFacts(UA03, layer, {startBeat: 0, endBeat: 24}).notes, 0, layer);
  for (const layer of ['3', '4']) assert.ok(voiceFacts(UA03, layer, {startBeat: 24, endBeat: 36}).attacks > 8, layer);
  const r = resolveExploration(config('UA03'), UA03);
  assert.deepEqual(r.steps.map(s => [s.id, s.action, s.window]), [
    ['pair', 'listen', 'first'], ['return', 'compare', 'second'], ['combine', 'enable-voice-group', 'second'], ['free', 'free-exploration', 'extended']
  ]);
});

test('UA03 A/B: each fragment has its own action, plays once, never starts the other one', async () => {
  const {exploration, transport, run, voices, resolved} = setup('UA03', UA03);
  await exploration.enter();
  await exploration.goTo(stepIndex(resolved, 'return'));
  let state = exploration.getState();
  assert.equal(transport.getState().status, 'ready', 'no autoplay on the step');
  assert.deepEqual(state.voices.map(v => v.audible), [true, false, false, false]);
  assert.deepEqual(state.fragments.map(f => [f.id, f.label, f.heard]), [['first', 'Куплет 1', false], ['second', 'Куплет 2', false]]);
  const step = resolved.steps[stepIndex(resolved, 'return')];
  const [a, b] = step.fragments.map(f => f.range);

  await exploration.playFragment('first');
  run(a.end - a.start + 0.3);
  state = exploration.getState();
  assert.equal(transport.getState().status, 'ended');
  assert.ok(Math.abs(transport.getState().positionSeconds - a.end) < 1e-6, 'fragment A ends at its window end');
  assert.ok(voices.every(v => v.start < a.end + 0.2 || v.start > 1e9), 'nothing of fragment B was scheduled');
  assert.deepEqual(state.fragments.map(f => f.heard), [true, false]);
  assert.notEqual(state.phase, 'discovery', 'one fragment is not a comparison');
  run(3);
  assert.equal(transport.getState().status, 'ended', 'B does not follow by itself');

  await exploration.playFragment('second');
  run(1);
  exploration.pause();
  assert.equal(exploration.getState().fragments[1].heard, false, 'a second of B is not B');
  await exploration.playFragment('second');
  run(b.end - b.start + 0.3);
  state = exploration.getState();
  assert.equal(state.phase, 'discovery');
  assert.equal(state.statuses.return, STEP_STATUS.completed);
});

test('UA03 step 3: tenor and bass join the upper voices by gain only; 2 s of real joint sound', async () => {
  const {exploration, transport, run, voices, audio, resolved} = setup('UA03', UA03);
  await exploration.enter();
  await exploration.goTo(stepIndex(resolved, 'combine'));
  assert.equal(exploration.combine(), false);
  assert.equal(exploration.getState().notice, 'start-first');
  await exploration.listen();
  run(0.8);
  const before = transport.frame().positionSeconds;
  const scheduled = voices.length;
  const version = audio.version;
  exploration.combine();
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
  assert.equal(audio.version, version);
  assert.equal(voices.length, scheduled);
  run(1.5);
  assert.notEqual(exploration.getState().phase, 'discovery');
  run(0.7);
  assert.equal(exploration.getState().phase, 'discovery');
});

// ------------------------------------------------------------------ shared rules

test('listening counts only while an audible voice really has a note (not a switched-on gain)', async () => {
  // A test window where the tenor is silent for its first half (beats 18–24) and sounds after.
  const cfg = structuredClone(config('UA03'));
  cfg.steps[0] = {...cfg.steps[0], window: 'transition', audibleGroups: ['tenor']};
  const {exploration, run, resolved} = setup('UA03', UA03, {cfg});
  const step = resolved.steps[0];
  const length = step.windowRange.end - step.windowRange.start;
  assert.ok(step.soundingSeconds < length * 0.6, 'only the sounding part is listening time');
  await exploration.enter();
  await exploration.listen();
  const silentPart = resolved.windows.transition.start + (UA03.map.beatToSeconds(24) - UA03.map.beatToSeconds(18));
  run(silentPart - resolved.windows.transition.start - 0.1);
  assert.ok(exploration.getState().heardSeconds < 0.05, 'gain on, no note: nothing heard');
  run(length);
  assert.equal(exploration.getState().statuses.pair, STEP_STATUS.completed);
});

test('saved progress of each work stays apart; resume never plays', async () => {
  const one = setup('UA01', UA01);
  await one.exploration.enter();
  await one.exploration.skip();
  const saved = one.stored();
  assert.equal(saved.steps.motif, 'skipped');
  const again = setup('UA01', UA01, {saved});
  await again.exploration.enter();
  assert.equal(again.exploration.getState().stepId, 'entrances');
  assert.equal(again.voices.length, 0);
  assert.notEqual(config('UA01').id, config('UA03').id);
  assert.notEqual(config('UA01').id, config('UA02').id);
});

test('notes, excerpts, covers of UA01 and UA03 are untouched', () => {
  const sums = readFileSync(new URL('SHA256SUMS.txt', PACKAGE), 'utf8');
  for (const id of ['UA01', 'UA02', 'UA03']) {
    for (const path of [`content/${id}/timeline.json`, `excerpts/${id}/timeline.json`, `design/art/${id}.webp`]) {
      const hash = sha256(readFileSync(new URL(path, PACKAGE)));
      assert.ok(sums.includes(`${hash}  ${path}`), path);
    }
  }
});

// ------------------------------------------------------------------ library and build badge

test('«Народні» by melody origin: arrangements of folk songs stay folk; composer name alone decides nothing', () => {
  const registry = read(ROOT, 'music/v6/registry.json');
  const library = registry.works.filter(w => w.kind === 'library');
  assert.ok(library.every(w => ['folk', 'composed'].includes(w.origin?.melody)), 'every library work has an origin');
  const folk = library.filter(isFolk).map(w => w.id);
  assert.deepEqual(folk, ['UA01', 'UA02', 'UA03', 'UA06', 'UA07', 'UA08', 'UA09', 'UA10', 'UA11', 'UA12', 'W05', 'W12']);
  const w05 = library.find(w => w.id === 'W05');
  assert.match(w05.composer, /Моцарт/, 'Mozart stays the composer');
  assert.equal(w05.origin.source, 'https://www.themorgan.org/exhibitions/online/mozart/418', 'theme origin source recorded');
  const ua01 = library.find(w => w.id === 'UA01');
  assert.equal(ua01.composer, 'Микола Леонтович', 'the arranger is still named');
  assert.equal(ua01.origin.arrangement, 'Микола Леонтович');
  assert.equal(isFolk({composer: 'Традиційна'}), false, 'no origin metadata, no guess from the name');
  assert.equal(isFolk({composer: 'Микола Леонтович', origin: {melody: 'folk'}}), true);
  assert.deepEqual(filterLibrary(library, {segment: 'folk', query: '', favorite: () => false}).map(w => w.id), folk);
});

test('build badge: never in the public build; preview with ?build and dev keep it; timing log unchanged', () => {
  assert.equal(showsBuildBadge({search: '?build', channel: 'public'}), false);
  assert.equal(showsBuildBadge({search: '?build', channel: 'preview'}), true);
  assert.equal(showsBuildBadge({search: '', channel: 'preview'}), false);
  assert.equal(showsBuildBadge({dev: true, channel: 'preview'}), true);
  assert.equal(allowsBuildTools({search: '?build'}), true);
  const css = readFileSync(new URL('src/styles.css', ROOT), 'utf8');
  assert.doesNotMatch(css.match(/\.build-badge\{[^}]*\}/)[0], /position:\s*fixed|position:\s*absolute/, 'the badge never covers content');
});
