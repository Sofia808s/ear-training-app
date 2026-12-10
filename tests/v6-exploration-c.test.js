// Package 04.C — template C (pulse and rhythm). The rhythm grid of each config is checked against
// its real score, the picture keeps attacks and pulse apart, and the pulse steps run on the
// shared transport: count-in only after Play, clicks on the same schedule (cancelled by pause,
// seek and exit), taps from the audio clock, never scored and never XP.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../src/music/exploration.js';
import {studyTimelineFor} from '../src/music/study-timeline.js';
import {attackBeats, rhythmPicture, pulseNumber} from '../src/music/pulse.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));
const configOf = id => read(`src/music/explorations/${id}.json`);
const fullOf = id => prepareTimeline(read(`music/v6/package/content/${id}/timeline.json`), 'full');

async function load(id) {
  const config = configOf(id);
  const full = fullOf(id);
  const study = await studyTimelineFor(config, full, {});
  return {config, full, study, resolved: resolveExploration(config, study)};
}

function setup(study, config, store = null) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: config.workId, kind: study.kind, timeline: study});
  const resolved = resolveExploration(config, study);
  const exploration = createVoiceExploration({transport, resolved, store});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run};
}

export const C_WORKS = ['W08', 'UA05', 'UA09', 'W07'];
const clicks = voices => voices.filter(v => v.args.click);

for (const id of C_WORKS) {
  test(`${id}: template C config resolves; pulse grid even, in phase and covering every window; no XP`, async () => {
    const {config, resolved} = await load(id);
    assert.equal(config.template, 'C');
    assert.equal(config.graded, false);
    assert.equal(config.xp, false);
    assert.equal(config.rhythm.tapFeedback, 'visual-only-ungraded');
    const {rhythm} = resolved;
    assert.equal(rhythm.countInPulses, rhythm.grouping, 'count-in is one bar');
    for (const step of resolved.steps) assert.ok(rhythm.byWindow[step.window], step.id);
    assert.ok(resolved.steps.some(s => s.action === 'pulse-tap' && s.pulseMode === 'guided'));
    assert.ok(resolved.steps.some(s => s.action === 'pulse-tap' && s.pulseMode === 'independent'));
  });

  test(`${id}: an uneven or shifted pulse grid is refused`, async () => {
    const {config, study} = await load(id);
    const shifted = structuredClone(config);
    const [windowId, beats] = Object.entries(shifted.rhythm.pulsePositionsByWindow)[0];
    shifted.rhythm.pulsePositionsByWindow[windowId] = beats.map(b => b + 0.25);
    assert.throws(() => resolveExploration(shifted, study), /rhythm: пульс/);
    const wrongBar = structuredClone(config);
    wrongBar.rhythm.barBeat = config.rhythm.barBeat + config.rhythm.pulseBeat;
    assert.throws(() => resolveExploration(wrongBar, study), /rhythm/);
  });
}

test('W08 The Entertainer: 2/4 from the score, steady lower part, displaced upper attacks', async () => {
  const {full, resolved} = await load('W08');
  assert.equal(resolved.rhythm.meterSource, 'score');
  assert.deepEqual(resolved.rhythm.byWindow.main.accents, [8, 10, 12, 14], 'strong beat = the first of each 2/4 bar');
  assert.deepEqual([8, 9, 10, 11].map(b => pulseNumber(resolved.rhythm, b)), [1, 2, 1, 2]);
  // Lower part: an attack on every eighth (a chord is one attack).
  const lower = attackBeats(full, '2', 8, 16);
  assert.deepEqual(lower, Array.from({length: 16}, (_, i) => 8 + i / 2));
  // Upper part: attacks between the pulses, and long notes tied over them.
  const upper = attackBeats(full, '1', 8, 12);
  assert.deepEqual(upper, [8, 8.25, 8.75, 9, 9.5, 9.75, 11.25, 11.5, 11.75]);
  const offbeat = upper.filter(b => !Number.isInteger(b));
  assert.equal(offbeat.length, 7);
  const tied = full.events.find(e => e.id === 'n64');
  assert.ok(tied.startBeat === 9.75 && tied.endBeat === 11.25, 'C5 sounds over beats 10 and 11 without a new attack');
  for (const noteId of resolved.focusIds) {
    const e = full.byId.get(noteId);
    assert.equal(e.layer, '1');
    assert.ok(!Number.isInteger(e.startBeat), `${noteId} starts between pulses`);
  }
});

test('rhythm picture: one mark per chord, a separate pulse row, taps apart; the pulse row can be hidden', async () => {
  const {full, resolved} = await load('W08');
  const grid = resolved.rhythm.byWindow.first;
  const picture = rhythmPicture(full, {startBeat: 8, endBeat: 12, voices: resolved.voices, width: 700, rhythm: resolved.rhythm, pulse: grid, taps: [8.02, 9.01]});
  const upperMarks = picture.svg.match(/<g class="ra[^"]*" data-beat/g).length;
  assert.equal(upperMarks, attackBeats(full, '1', 8, 12).length + attackBeats(full, '2', 8, 12).length);
  assert.equal((picture.svg.match(/class="rp is-strong"/g) || []).length, 2);
  assert.equal((picture.svg.match(/class="rp"/g) || []).length, 2);
  assert.equal((picture.svg.match(/class="r-tap"/g) || []).length, 2);
  // Chord of three notes at 11.25 = one mark carrying three ids.
  assert.match(picture.svg, /data-beat="11.25" data-ids="n71 n72 n73"/);
  const hidden = rhythmPicture(full, {startBeat: 8, endBeat: 12, voices: resolved.voices, width: 700, rhythm: resolved.rhythm, pulse: grid, showPulse: false});
  assert.doesNotMatch(hidden.svg, /class="rp/);
  assert.equal(hidden.rows.some(r => r.kind === 'pulse'), false);
  for (const width of [320, 1200]) {
    const p = rhythmPicture(full, {startBeat: 8, endBeat: 16, voices: resolved.voices, width, rhythm: resolved.rhythm, pulse: resolved.rhythm.byWindow.main});
    assert.ok(p.width <= Math.max(160, width));
  }
});

test('W08 guided pulse: count-in of one bar only after Play, clicks on the beats, taps on the audio clock, «відстукано»', async () => {
  const {config, study} = await load('W08');
  const saved = [];
  const store = {read: () => null, write: value => saved.push(value)};
  const {exploration, transport, run, voices, resolved} = setup(study, config, store);
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready', 'no autoplay, no count-in');
  assert.equal(clicks(voices).length, 0);
  const index = resolved.steps.findIndex(s => s.id === 'pulse');
  await exploration.goTo(index);
  assert.equal(exploration.getState().metronome, true, 'guided: audible pulse by default');
  assert.equal(clicks(voices).length, 0, 'still silent before Play');
  await exploration.listen();
  const countIn = clicks(voices);
  assert.equal(countIn.length, 2, 'count-in: two pulses of 2/4');
  const pulseSeconds = countIn[1].args.start - countIn[0].args.start;
  const step = resolved.steps[index];
  const beatSeconds = (step.windowRange.end - step.windowRange.start) / 4;
  assert.ok(Math.abs(pulseSeconds - beatSeconds) < 1e-6, 'one pulse apart at the music tempo');
  run(0.05);
  assert.ok(exploration.getState().countIn, 'count-in is shown');
  assert.equal(exploration.tap(), false, 'a tap during the count-in is not recorded');
  run(pulseSeconds * 2 + 0.1);
  assert.equal(exploration.getState().countIn, null);
  assert.equal(exploration.tap(1000), true);
  assert.equal(exploration.tap(1020), false, 'one press, one tap');
  run(beatSeconds);
  assert.equal(exploration.tap(2000), true);
  const pulseClicks = clicks(voices).slice(2);
  assert.ok(pulseClicks.length >= 2, 'pulse clicks are scheduled with the music');
  const musicStart = countIn[0].args.start + 2 * pulseSeconds;
  assert.ok(Math.abs(pulseClicks[0].args.start - musicStart) < 1e-6, 'first click on the first beat of the window');
  run(beatSeconds * 4);
  const state = exploration.getState();
  assert.equal(state.statuses.pulse, STEP_STATUS.completed);
  assert.equal(state.taps.length, 2);
  assert.ok(state.taps.every(b => b >= 8 && b <= 12));
  assert.equal(state.tapped.pulse, true);
  assert.equal(saved.at(-1).tapped.pulse, true, 'kept for resume');
  for (const key of ['xp', 'score', 'accuracy', 'correct']) assert.equal(key in state, false, `${key} is never produced`);
});

test('W08 guided pulse without taps completes as «прослухано»; metronome off is gain only', async () => {
  const {config, study} = await load('W08');
  const {exploration, transport, run, resolved, voices} = setup(study, config);
  await exploration.enter();
  const index = resolved.steps.findIndex(s => s.id === 'pulse');
  await exploration.goTo(index);
  await exploration.listen();
  const scheduledBefore = voices.length;
  exploration.setMetronome(false);
  assert.equal(transport.getState().status, 'playing', 'the music goes on');
  assert.equal(voices.length, scheduledBefore, 'nothing is rescheduled');
  assert.equal(transport.getState().pulse.audible, false);
  run(10);
  const state = exploration.getState();
  assert.equal(state.statuses.pulse, STEP_STATUS.completed);
  assert.equal(state.tapped.pulse, undefined);
});

test('W08 independent pulse: no metronome, no count-in, the grid appears only after listening', async () => {
  const {config, study} = await load('W08');
  const {exploration, run, resolved, voices} = setup(study, config);
  await exploration.enter();
  const index = resolved.steps.findIndex(s => s.id === 'transfer');
  await exploration.goTo(index);
  let state = exploration.getState();
  assert.equal(state.metronome, false);
  assert.equal(state.pulseShown, false);
  await exploration.listen();
  run(0.1);
  assert.equal(exploration.getState().countIn, null);
  run(5);
  state = exploration.getState();
  assert.equal(state.statuses.transfer, STEP_STATUS.completed);
  assert.equal(state.pulseShown, true);
  assert.ok(voices.filter(v => v.args.click).every(v => v.gain), 'clicks exist only on the muted click bus');
});

test('W08 pause, seek and exit cancel pending clicks; speed keeps the clicks on the beats', async () => {
  const {config, study} = await load('W08');
  const {exploration, transport, run, resolved, voices} = setup(study, config);
  await exploration.enter();
  const index = resolved.steps.findIndex(s => s.id === 'free');
  await exploration.goTo(index);
  await exploration.setMetronome(true);
  await transport.setSpeed(0.5);
  await exploration.listen();
  run(0.5);
  const scheduled = clicks(voices);
  assert.ok(scheduled.length >= 1);
  const gaps = scheduled.slice(1).map((v, i) => v.args.start - scheduled[i].args.start);
  const beatSeconds = (study.map.beatToSeconds(9) - study.map.beatToSeconds(8)) / 0.5;
  for (const gap of gaps) assert.ok(Math.abs(gap - beatSeconds) < 1e-6);
  exploration.pause();
  const stopped = clicks(voices).filter(v => v.osc.stopAt !== null);
  assert.ok(stopped.length >= 1, 'pause stops the clicks');
  const count = clicks(voices).length;
  run(2);
  assert.equal(clicks(voices).length, count, 'no click after pause');
  await transport.seekBeat(12);
  run(1);
  assert.equal(clicks(voices).length, count, 'no click after a seek while paused');
  await exploration.exit?.();
  run(1);
  assert.equal(clicks(voices).length, count);
});

test('a 6/8 grid (two dotted-quarter pulses per bar) is refused against a 2/4 score', async () => {
  const {config, study} = await load('W08');
  const compound = structuredClone(config);
  compound.rhythm = {...compound.rhythm, pulseBeat: 1.5, barBeat: 3, grouping: 2, countInPulses: 2, subdivisionBeat: 0.5,
    pulsePositionsByWindow: {first: [7.5, 9, 10.5], repeat: [12, 13.5, 15], main: [7.5, 9, 10.5, 12, 13.5, 15]}};
  // W08 is 2/4, so a 6/8 bar must be refused against the score.
  assert.throws(() => resolveExploration(compound, study), /2\/4/);
});

test('UA05 barcarolle in 6/8: two big pulses of three eighths per bar, strong pulse on each bar; the melody enters at beat 15', async () => {
  const {full, resolved} = await load('UA05');
  const {rhythm} = resolved;
  assert.equal(rhythm.meterSource, 'score');
  assert.equal(rhythm.pulseBeat, 1.5, 'a dotted quarter');
  assert.equal(rhythm.grouping, 2);
  assert.equal(rhythm.pulseBeat / rhythm.subdivisionBeat, 3, 'three eighths in every pulse');
  assert.deepEqual(rhythm.byWindow.intro.accents, [0, 3, 6, 9]);
  assert.equal(attackBeats(full, '1', 0, 15).length, 0, 'no melody in the introduction');
  assert.equal(attackBeats(full, '1', 15, 15.01).length, 1);
  assert.equal(full.map.measureAt(15), 6, 'bar 6 of 6/8');
  // The accompaniment does not simply follow the pulse: some of its attacks are shorter values.
  const motion = attackBeats(full, '2', 0, 12);
  assert.ok(motion.some(b => !Number.isInteger(b / 0.5)), 'sixteenths in the motion');
  assert.ok(motion.length > rhythm.byWindow.intro.beats.length);
  const picture = rhythmPicture(full, {startBeat: 0, endBeat: 12, voices: resolved.voices, width: 600, rhythm, pulse: rhythm.byWindow.intro});
  assert.equal((picture.svg.match(/class="rp is-strong"/g) || []).length, 4);
  assert.equal((picture.svg.match(/class="r-sub"/g) || []).length, 16, 'two eighth ticks inside every pulse');
});

test('UA09: a steady quarter pulse in 4/4 against a melody of eighths and quarters; bars 3–4 repeat bars 1–2', async () => {
  const {full, resolved} = await load('UA09');
  assert.equal(resolved.rhythm.meterSource, 'score');
  assert.deepEqual(resolved.rhythm.byWindow.main.accents, [0, 4, 8, 12]);
  const melody = attackBeats(full, '1', 0, 8);
  assert.deepEqual(melody, [0, 0.5, 1, 2, 3, 4, 4.5, 5, 6, 7]);
  assert.ok(melody.length > 8, 'more attacks than pulses');
  const pitches = (from, to) => full.events.filter(e => e.layer === '1' && e.startBeat >= from && e.startBeat < to).map(e => [e.startBeat - from, e.midi]);
  assert.deepEqual(pitches(8, 16), pitches(0, 8));
});

test('W07 Gymnopédie in 3/4: bass on beat 1, chord on beat 2 held through beat 3 without a new attack', async () => {
  const {full, resolved} = await load('W07');
  assert.equal(resolved.rhythm.meterSource, 'score');
  assert.equal(resolved.rhythm.grouping, 3);
  assert.deepEqual(resolved.rhythm.byWindow.main.accents, [0, 3, 6, 9]);
  assert.deepEqual(attackBeats(full, '2', 0, 12), [0, 3, 6, 9]);
  assert.deepEqual(attackBeats(full, '1', 0, 12), [1, 4, 7, 10]);
  for (const e of full.events.filter(n => n.layer === '1' && n.startBeat < 12)) assert.equal(e.endBeat - e.startBeat, 2);
  const third = [2, 5, 8, 11];
  for (const beat of third) assert.equal(full.events.filter(e => e.startBeat === beat).length, 0, `no attack on beat ${beat}`);
});

test('every pulse step completes from the real audio of its window; the count-in has one bar of pulses', async () => {
  for (const id of C_WORKS) {
    const {config, study} = await load(id);
    const {exploration, run, resolved, voices} = setup(study, config);
    await exploration.enter();
    for (const [index, step] of resolved.steps.entries()) {
      if (step.action === 'free-exploration') continue;
      await exploration.goTo(index);
      const before = voices.length;
      await exploration.listen();
      run(0.05);
      const countIn = step.action === 'pulse-tap' && step.pulseMode === 'guided' ? resolved.rhythm.countInPulses : 0;
      const fresh = voices.slice(before);
      const musicStart = Math.min(...fresh.filter(v => !v.args.click).map(v => v.args.start), Infinity);
      const early = fresh.filter(v => v.args.click && v.args.start < musicStart - 1e-6);
      assert.equal(early.length, countIn, `${id} ${step.id}: count-in clicks`);
      run(step.windowRange.end - step.windowRange.start + countIn * 2 + 0.5);
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.completed, `${id} ${step.id}`);
    }
  }
});
