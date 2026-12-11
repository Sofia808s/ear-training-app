import test from 'node:test';
import assert from 'node:assert/strict';
import {liveKeys, liveWave, livePendulum, liveStaff, liveScene, pendulumAt, soundingNow, staffStep} from '../src/core/live-scene.js';

const events = [60, 64, 62].map((m, i) => ({at: i * 0.8, duration: 0.6, notes: [m], velocity: 0.7}));

test('only the sounding key is pressed, and it follows the clock', () => {
  const at = t => liveKeys({events, time: t}).match(/class="live-key is-down" data-midi="(\d+)"/g) ?? [];
  assert.equal(at(0.3).length, 1);
  assert.match(at(0.3)[0], /data-midi="60"/);
  assert.match(at(0.9)[0], /data-midi="64"/);
  assert.equal(at(0.7).length, 0);
  assert.equal(at(-1).length, 0);
});
test('a bracket appears only after two notes have sounded', () => {
  assert.doesNotMatch(liveKeys({events, time: 0.3}), /live-bracket/);
  assert.match(liveKeys({events, time: 0.9, label: (a, b) => `${b - a}`}), /live-bracket[\s\S]*>4</);
});
test('wave grows with time and highlights the sounding point', () => {
  const dots = t => (liveWave({events, time: t}).match(/class="live-dot/g) ?? []).length;
  assert.equal(dots(0.3), 1); assert.equal(dots(2), 3);
  assert.match(liveWave({events, time: 0.3}), /is-sounding/);
  assert.doesNotMatch(liveWave({events, time: 0.7}), /is-sounding/);
});
test('wave rises for a higher note', () => {
  const cy = t => Number([...liveWave({events: [{at: 0, duration: 0.5, notes: [60]}, {at: 1, duration: 0.5, notes: [67]}], time: t}).matchAll(/class="live-dot[^"]*" cx="[\d.]+" cy="([\d.]+)"/g)].at(-1)[1]);
  assert.ok(cy(1.2) < cy(0.2));
});
test('pendulum swings between beats and rests before the first', () => {
  const beats = [0, 1, 2, 3];
  assert.equal(pendulumAt(beats, -1), 0);
  assert.ok(Math.abs(pendulumAt(beats, 0)) > 23);
  assert.ok(Math.abs(pendulumAt(beats, 0.5)) < 1);
  assert.ok(pendulumAt(beats, 0) * pendulumAt(beats, 1) < 0);
  assert.match(livePendulum({beatTimes: beats, time: 1.02}), /is-hit/);
});
test('staff lights the sounding note; middle C sits below the staff', () => {
  assert.match(liveStaff({events, time: 0.3}), /live-note is-sounding/);
  assert.equal(staffStep(64), 0); assert.equal(staffStep(77), 8); assert.equal(staffStep(60), -2);
});
test('scenes never show raw template junk and stay deterministic', () => {
  for (const k of ['keys', 'wave', 'pendulum', 'staff']) {
    const html = liveScene(k, {events, time: 0.3});
    assert.doesNotMatch(html, /undefined|NaN|\$\{/);
    assert.equal(html, liveScene(k, {events, time: 0.3}));
  }
  assert.match(liveScene(['staff', 'keys'], {events, time: 0.3}), /live-staff[\s\S]*live-keys/);
  assert.deepEqual(soundingNow(events, 0.3), [60]);
});

import {livePulse} from '../src/core/live-scene.js';
test('listening ribbon follows the clock and never draws a pitch', () => {
  const events = [{at: 0, duration: 0.5, notes: [60]}, {at: 0.6, duration: 0.5, notes: [79]}];
  const a = livePulse({events, time: 0.1}), b = livePulse({events, time: 0.9});
  assert.notEqual(a, b);
  const same = livePulse({events: events.map(e => ({...e, notes: [e.notes[0] + 7]})), time: 0.9});
  assert.equal(same, b, 'pitch does not change the picture');
  assert.match(livePulse({events, time: -1}), /<svg/);
});
