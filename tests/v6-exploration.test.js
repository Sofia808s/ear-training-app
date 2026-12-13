// Package 02.A — template A, pilot UA02 «Дударик» R7 («Рух і звукова опора»).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, voiceFacts, STEP_STATUS} from '../src/music/exploration.js';
import {voiceLanes, measureLines} from '../src/music/voice-lanes.js';
import {createExploreStore, validExplore} from '../src/explore/state.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const PACKAGE = new URL('../music/v6/package/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, PACKAGE), 'utf8'));
const CONFIG = JSON.parse(readFileSync(new URL('../src/music/explorations/UA02.json', import.meta.url), 'utf8'));
const FULL_RAW = json('content/UA02/timeline.json');
const FULL = prepareTimeline(FULL_RAW, 'full');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function memoryStorage() {
  const data = new Map();
  return {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k)};
}

function setup({saved = null} = {}) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: 'UA02', kind: 'full', timeline: FULL});
  const resolved = resolveExploration(CONFIG, FULL);
  let stored = saved;
  const store = {read: () => stored, write: value => { stored = value; }};
  const exploration = createVoiceExploration({transport, resolved, store});
  // advance() moves the audio clock; the page's rAF loop calls tick() — here once per step.
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run, stored: () => stored};
}

const sounding = (voices, at) => voices.filter(v => v.start <= at && v.start + v.args.duration > at && v.osc.stopAt === null);

// ------------------------------------------------------------------ config and score

test('UA02 config: valid, R7, real layers mapped to S/A/T/B, half-open beat windows', () => {
  const resolved = resolveExploration(CONFIG, FULL);
  assert.equal(FULL_RAW.edition.split(' ')[0], 'R7');
  assert.deepEqual(resolved.voices.map(v => [v.key, v.layerId, v.label]), [
    ['soprano', '1', 'Сопрано'], ['alto', '2', 'Альт'], ['tenor', '3', 'Тенор'], ['bass', '4', 'Бас']
  ]);
  assert.deepEqual(Object.fromEntries(Object.entries(resolved.windows).map(([k, w]) => [k, [w.startBeat, w.endBeat]])),
    {introduction: [0, 4], main: [0, 16], motif: [4, 16], extended: [4, 32]});
  // Beats → seconds through the tempo map (88, fermata bar at 60, 88 again).
  assert.ok(Math.abs(resolved.windows.motif.start - (2 * 60 / 88 + 2 * 60 / 60)) < 1e-9);
  assert.ok(Math.abs(resolved.windows.motif.end - resolved.windows.motif.start - 12 * 60 / 88) < 1e-9);
  for (const w of Object.values(resolved.windows)) for (const id of w.noteIds) assert.ok(FULL.byId.has(id), id);
  assert.equal(CONFIG.graded, false);
  assert.equal(CONFIG.xp, false);
});

test('UA02 config: validation refuses a wrong edition, layer, window or silent step', () => {
  const broken = patch => () => resolveExploration({...structuredClone(CONFIG), ...patch(structuredClone(CONFIG))}, FULL);
  assert.throws(broken(c => ({edition: 'R6'})), /редакція/);
  assert.throws(broken(c => ({voices: {...c.voices, bass: {layer: '9', label: 'Бас'}}})), /шару 9/);
  assert.throws(broken(c => ({voices: {...c.voices, tenor: {layer: '3', label: 'Альт'}}})), /Тенор/);
  assert.throws(broken(c => ({windows: {...c.windows, main: {startBeat: 16, endBeat: 4}}})), /вікно main/);
  assert.throws(broken(c => ({windows: {...c.windows, motif: {startBeat: 0, endBeat: 2}}})), /мовчить/);
});

test('UA02 music: lower voices hold, upper voices move — facts from the real timeline', () => {
  const r = resolveExploration(CONFIG, FULL);
  const tenor = voiceFacts(FULL, '3', r.windows.main);
  const bass = voiceFacts(FULL, '4', r.windows.main);
  // Two real repeated attacks, then one note held from beat 2 through the window.
  assert.deepEqual([tenor.attacks, bass.attacks], [3, 3]);
  assert.deepEqual([tenor.pitches, bass.pitches], [[57], [50]]);
  assert.equal(tenor.longestBeats, 14);
  const soprano = voiceFacts(FULL, '1', r.windows.motif);
  const alto = voiceFacts(FULL, '2', r.windows.motif);
  assert.ok(soprano.attacks >= 18 && alto.attacks >= 18);
  assert.ok(soprano.pitches.length >= 3 && alto.pitches.length >= 3);
  // Upper voices are silent before beat 4: the introduction belongs to the lower voices.
  assert.equal(voiceFacts(FULL, '1', r.windows.introduction).notes, 0);
});

test('UA02 music: notes, samples and covers are untouched by the pilot', () => {
  const sums = readFileSync(new URL('SHA256SUMS.txt', PACKAGE), 'utf8');
  for (const path of ['content/UA02/timeline.json', 'excerpts/UA02/timeline.json', 'design/art/UA02.webp']) {
    const hash = sha256(readFileSync(new URL(path, PACKAGE)));
    assert.ok(sums.includes(`${hash}  ${path}`), path);
  }
  const audio = JSON.parse(readFileSync(new URL('../verification/stage045-046/audio-hashes.json', import.meta.url), 'utf8'));
  assert.ok(Object.keys(audio).length || audio.length);
});

// ------------------------------------------------------------------ lanes

test('voice lanes: one bar per note from startBeat/durationBeat, held note not split, measures from the score', () => {
  const r = resolveExploration(CONFIG, FULL);
  const pic = voiceLanes(FULL, {startBeat: 0, endBeat: 16, voices: r.voices, width: 800});
  const ids = [...pic.svg.matchAll(/data-id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(new Set(ids), new Set(r.windows.main.noteIds));
  const held = FULL.events.find(e => e.layer === '4' && e.startBeat === 2);
  assert.equal(ids.filter(id => id === held.id).length, 1, 'the held bass is one bar');
  assert.match(pic.svg, new RegExp(`data-id="${held.id}"[^>]*>[^]*?class="va"`));
  assert.deepEqual(measureLines(FULL, 0, 16).map(m => [m.beat, m.measure]), [[4, 2], [8, 3], [12, 4]]);
  assert.ok(Math.abs(pic.xOf(16) - 800) < 1e-9);
  // In the motif window the held notes started earlier: drawn from the window start, no attack mark.
  const motif = voiceLanes(FULL, {startBeat: 4, endBeat: 16, voices: r.voices, width: 600});
  assert.match(motif.svg, new RegExp(`class="vn from-before to-after" data-id="${held.id}"`));
});

// ------------------------------------------------------------------ steps

test('step 1: lower voices, window 0–16 once; heard only from played audio time; no autoplay', async () => {
  const {exploration, transport, voices, run} = setup();
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready');
  assert.equal(voices.length, 0, 'nothing sounds on entering');
  let state = exploration.getState();
  assert.equal(state.stepId, 'foundation');
  assert.deepEqual(state.voices.map(v => v.audible), [false, false, true, true]);
  await exploration.listen();
  run(1);
  assert.equal(exploration.getState().phase, 'playing');
  run(14);
  state = exploration.getState();
  assert.equal(state.transport.status, 'ended');
  assert.equal(state.phase, 'discovery');
  assert.equal(state.statuses.foundation, STEP_STATUS.completed);
  const window = exploration.steps[0].windowRange;
  assert.ok(Math.abs(state.transport.positionSeconds - window.end) < 1e-6, 'ends at beat 16');
  // Upper voices were scheduled silently (gain 0), lower voices audibly; no note after the window.
  assert.ok(voices.every(v => v.start < window.end + 0.2));
});

test('step 1: Play then pause, or a seek near the end, does not count as listening', async () => {
  const {exploration, transport, run} = setup();
  await exploration.enter();
  await exploration.listen();
  run(0.5);
  exploration.pause();
  assert.equal(exploration.getState().statuses.foundation, STEP_STATUS.pending);
  await transport.seek(exploration.steps[0].windowRange.end - 1);
  await exploration.listen();
  run(2);
  assert.equal(transport.getState().status, 'ended');
  assert.notEqual(exploration.getState().statuses.foundation, STEP_STATUS.completed);
});

test('step 2: upper voices, window 4–16 once', async () => {
  const {exploration, run} = setup();
  await exploration.enter();
  await exploration.next();
  const state = exploration.getState();
  assert.equal(state.stepId, 'movement');
  assert.equal(state.statuses.foundation, STEP_STATUS.skipped, 'moving on without listening is a skip');
  assert.deepEqual(state.voices.map(v => v.audible), [true, true, false, false]);
  assert.ok(Math.abs(state.transport.positionSeconds - exploration.steps[1].windowRange.start) < 1e-9);
  await exploration.listen();
  run(9);
  assert.equal(exploration.getState().statuses.movement, STEP_STATUS.completed);
});

test('step 3: combining brings the lower voices back by gain only — no load, seek or restart; 2 s of real combined sound', async () => {
  const {exploration, transport, voices, run, audio} = setup();
  await exploration.enter();
  await exploration.goTo(2);
  assert.equal(exploration.combine(), false, 'combining needs the upper voices sounding first');
  await exploration.listen();
  run(1.5);
  const before = transport.frame().positionSeconds;
  const voicesBefore = voices.length;
  const stopsBefore = audio.version;
  assert.equal(exploration.combine(), true);
  const after = transport.frame().positionSeconds;
  assert.ok(Math.abs(after - before) < 1e-9, 'position kept');
  assert.equal(audio.version, stopsBefore, 'no stop, no new epoch');
  assert.equal(voices.length, voicesBefore, 'nothing re-attacked');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, true, true, true]);
  // Paused time does not count.
  run(1);
  exploration.pause();
  run(3);
  assert.equal(exploration.getState().phase, 'paused');
  assert.ok(exploration.getState().combinedSeconds < 1.1);
  await exploration.listen();
  run(1.2);
  const state = exploration.getState();
  assert.equal(state.phase, 'discovery');
  assert.equal(state.statuses.combine, STEP_STATUS.completed);
  // The guided loop is not endless: it ends at the next window end.
  assert.equal(state.transport.loopRange.repeat, false);
  run(9);
  assert.equal(transport.getState().status, 'ended');
  const end = exploration.steps[2].windowRange.end;
  assert.ok(Math.abs(transport.getState().positionSeconds - end) < 1e-6);
});

test('step 3: combined time counts real seconds at 0.75× too', async () => {
  const {exploration, transport, run} = setup();
  await exploration.enter();
  await exploration.goTo(2);
  await transport.setSpeed(0.75);
  await exploration.listen();
  run(0.5);
  exploration.combine();
  run(1.5);
  assert.notEqual(exploration.getState().phase, 'discovery');
  run(0.7);
  assert.equal(exploration.getState().phase, 'discovery');
});

test('loop end at the boundary cancels a wrap already prepared in the lookahead', async () => {
  const {exploration, transport, voices, run, audio} = setup();
  await exploration.enter();
  await exploration.goTo(2);
  await exploration.listen();
  const window = exploration.steps[2].windowRange;
  const length = window.end - window.start;
  // Stop 0.2 s before the window end: the wrap has been scheduled already.
  run(length - 0.2);
  const now = audio.context.currentTime;
  const wrapAt = Math.max(...voices.map(v => v.start));
  assert.ok(wrapAt > now && wrapAt - now < 0.5, 'the next pass is already prepared, not yet heard');
  transport.endLoopAtBoundary();
  const lateStarts = voices.filter(v => v.start >= wrapAt - 1e-6);
  assert.ok(lateStarts.length > 0 && lateStarts.every(v => v.osc.stopAt === 0), 'prepared wrap voices never sound');
  run(0.6);
  assert.equal(transport.getState().status, 'ended');
  assert.equal(voices.filter(v => v.start >= wrapAt - 1e-6).length, lateStarts.length, 'no new pass');
});

test('step 4: free exploration — mute, solo, last voice stays, all voices, repeat, seek, speed', async () => {
  const {exploration, transport, run} = setup();
  await exploration.enter();
  await exploration.goTo(3);
  let state = exploration.getState();
  assert.equal(state.phase, 'free');
  assert.deepEqual(state.voices.map(v => v.audible), [true, true, true, true]);
  assert.equal(state.transport.loopRange.repeat, true);
  await exploration.listen();
  run(1);
  const at = transport.frame().positionSeconds;
  exploration.soloVoice('bass');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, false, false, true]);
  assert.ok(transport.frame().positionSeconds - at < 0.01, 'solo keeps the position');
  assert.equal(exploration.toggleVoice('bass'), false, 'the last sounding voice stays on');
  assert.equal(exploration.getState().notice, 'last-voice');
  exploration.toggleVoice('soprano');
  state = exploration.getState();
  assert.deepEqual(state.voices.map(v => v.audible), [true, false, false, true]);
  assert.equal(state.soloKey, null, 'a later change clears the solo mark');
  exploration.soloVoice('alto');
  exploration.soloVoice('alto');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, true, true, true], 'solo again → all voices');
  await exploration.setRepeat(false);
  assert.equal(transport.getState().loopRange.repeat, false);
  await transport.seek(exploration.steps[3].windowRange.start + 3);
  await transport.setSpeed(1.25);
  run(0.5);
  assert.equal(transport.getState().status, 'playing');
  exploration.finish();
  state = exploration.getState();
  assert.equal(state.phase, 'completed');
  assert.equal(transport.getState().status, 'paused');
});

test('skip, back, replay; progress saved and resumed without sound; skipped is not heard', async () => {
  const first = setup();
  await first.exploration.enter();
  await first.exploration.skip();
  await first.exploration.listen();
  first.run(9);
  await first.exploration.next();
  assert.equal(first.exploration.getState().stepIndex, 2);
  await first.exploration.back();
  assert.equal(first.exploration.getState().stepId, 'movement');
  assert.equal(first.exploration.getState().statuses.movement, STEP_STATUS.completed, 'going back keeps it heard');
  const saved = first.stored();
  assert.deepEqual(saved.steps, {foundation: 'skipped', movement: 'completed', combine: 'pending', 'free-exploration': 'pending'});
  first.exploration.dispose();

  const second = setup({saved});
  await second.exploration.enter();
  const state = second.exploration.getState();
  assert.equal(state.stepId, 'movement');
  assert.equal(state.statuses.foundation, STEP_STATUS.skipped);
  assert.equal(second.voices.length, 0, 'resume never plays');
  await second.exploration.again();
  second.run(0.3);
  assert.equal(second.transport.getState().status, 'playing');
});

test('changing step while sound plays cancels it; rapid clicks never stack playbacks', async () => {
  const {exploration, transport, run, pending} = setup();
  await exploration.enter();
  const clicks = [exploration.listen(), exploration.listen(), exploration.listen()];
  await Promise.all(clicks);
  run(1);
  assert.equal(transport.getState().status, 'playing');
  assert.ok(pending() <= 1, 'one scheduler');
  await exploration.next();
  assert.notEqual(transport.getState().status, 'playing');
  assert.equal(pending(), 0, 'old schedule cancelled');
  exploration.dispose();
  assert.notEqual(transport.getState().status, 'playing');
});

test('Explore store: explorations saved next to favourites; older data stays valid', () => {
  const storage = memoryStorage();
  storage.setItem('ear-training-explore-v1', JSON.stringify({version: 1, favorites: ['shchedryk'], discovered: {}, games: {}, motifs: []}));
  const store = createExploreStore(storage);
  assert.equal(store.readExploration('UA02-voice-exploration'), null);
  store.saveExploration('UA02-voice-exploration', {step: 1, steps: {foundation: 'completed'}, finished: false});
  const raw = JSON.parse(storage.getItem('ear-training-explore-v1'));
  assert.ok(validExplore(raw));
  assert.deepEqual(raw.favorites, ['shchedryk']);
  assert.equal(raw.explorations['UA02-voice-exploration'].step, 1);
  assert.equal(createExploreStore(storage).readExploration('UA02-voice-exploration').steps.foundation, 'completed');
});

test('explorations exist only for the ordered works; release gates unchanged; no XP anywhere', () => {
  // 02.A: UA01–UA03, UA10, W06, W12. 03.B–05.D: the 18 other Music works (24 library works).
  const ordered = [...Array.from({length: 12}, (_, i) => `UA${String(i + 1).padStart(2, '0')}.json`),
    ...Array.from({length: 12}, (_, i) => `W${String(i + 1).padStart(2, '0')}.json`)];
  const present = readdirSync(new URL('../src/music/explorations/', import.meta.url)).filter(f => f.endsWith('.json')).sort();
  assert.ok(present.every(f => ordered.includes(f)), `unexpected exploration: ${present.join(', ')}`);
  const source = readFileSync(new URL('../src/music/exploration.js', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/components/VoiceExploration.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /awardXp|addXp|\.xp\s*[+=]|store\.record|completeLesson/);
  const loader = readFileSync(new URL('../src/music/explorations/index.js', import.meta.url), 'utf8');
  assert.match(loader, /from 'virtual:music-explorations'/);
});
