import test from 'node:test';
import assert from 'node:assert/strict';
import {startAmbient, fadeOutAmbient, stopAmbient, ambientPlaying} from '../src/audio/ambient.js';

function fakeAudio(volume = 0.24) {
  const log = {volumes: [], stops: 0, loops: 0};
  const audio = {config: {volume}, playLoop: () => { log.loops++; return new Promise(() => {}); }, stop: () => { log.stops++; },
    setVolume: v => { audio.config = {volume: v}; log.volumes.push(v); }};
  return {audio, log};
}
globalThis.localStorage ??= {getItem: () => null, setItem() {}, removeItem() {}};

test('two overlapping fades never leave the volume low', async () => {
  const {audio} = fakeAudio();
  startAmbient(audio);
  const a = fadeOutAmbient(audio, 40), b = fadeOutAmbient(audio, 40);
  await Promise.all([a, b]);
  assert.equal(audio.config.volume, 0.24);
  assert.equal(ambientPlaying(), false);
});
test('starting again during a fade keeps the track and restores the volume', async () => {
  const {audio, log} = fakeAudio();
  stopAmbient(audio);
  startAmbient(audio);
  const fade = fadeOutAmbient(audio, 70);
  await new Promise(r => setTimeout(r, 20));
  startAmbient(audio); // remount: must not restart the loop
  await fade;
  assert.equal(audio.config.volume, 0.24);
  assert.equal(ambientPlaying(), true);
  assert.equal(log.loops, 1);
  stopAmbient(audio);
});
