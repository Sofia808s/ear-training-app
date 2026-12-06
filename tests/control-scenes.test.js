import test from 'node:test';
import assert from 'node:assert/strict';
import pulse from '../src/control-scenes/scenes/pulse.js';
import thirds from '../src/control-scenes/scenes/thirds.js';
import tonic from '../src/control-scenes/scenes/tonic.js';
import inversions from '../src/control-scenes/scenes/inversions.js';
import dictation from '../src/control-scenes/scenes/dictation.js';
import {pitch} from '../src/control-scenes/notation.js';

const SCENES = [pulse, thirds, tonic, inversions, dictation];
const FRAMES = [{W: 1200, H: 720, narrow: false}, {W: 720, H: 980, narrow: true}];
const IDLE = {playing: false, time: null, active: [], elapsed: 0};

test('control scenes: every scene explains all six required aspects', () => {
  for (const scene of SCENES) {
    const e = scene.explanation;
    for (const key of ['teaches', 'hear', 'see', 'attention', 'phenomenon']) {
      assert.ok(typeof e[key] === 'string' && e[key].length > 40, `${scene.id}.${key}`);
    }
    assert.ok(Array.isArray(e.elements) && e.elements.length >= 3, `${scene.id}.elements`);
    for (const [name, meaning] of e.elements) assert.ok(name && meaning, `${scene.id} element`);
  }
});

test('control scenes: initial render has no leaked placeholders at both sizes', () => {
  for (const scene of SCENES) {
    for (const f of FRAMES) {
      const s = scene.initial();
      const svg = scene.render(s, IDLE, f);
      const text = svg + scene.caption(s, IDLE) + JSON.stringify(scene.controls(s, IDLE));
      assert.doesNotMatch(text, /undefined|NaN|\$\{|\bnull\b/, `${scene.id} narrow=${f.narrow}`);
    }
  }
});

test('control scenes: pitch spelling maps to correct MIDI', () => {
  assert.equal(pitch('C4').midi, 60);
  assert.equal(pitch('Eb4').midi, 63);
  assert.equal(pitch('F#3').midi, 54);
  assert.equal(pitch('B4').midi, 71);
});
