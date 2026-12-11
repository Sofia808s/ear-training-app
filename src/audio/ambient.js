// Quiet piano chords under the first run (onboarding and the interface tour).
// Played by the app's own audio engine (same piano samples), started only from a user tap,
// stopped by anything else that uses the engine. The on/off choice is a device setting.
const KEY = 'ear-training-ambient';

// A light, airy salon-jazz groove: eight bars at 92 bpm, a walking bass and syncopated piano
// comping over Cmaj7 – Am7 – Dm7 – G7 – Em7 – A7 – Dm7 – G7. One score, played as one looping
// track: it never restarts between the welcome screen and the tour.
const BEAT = 60 / 92;
const BARS = [ // [bass root, bass fifth, comping voicing]
  [36, 43, [64, 67, 71]], [33, 40, [60, 64, 67]], [38, 45, [60, 65, 69]], [31, 38, [59, 62, 65]],
  [40, 47, [59, 62, 67]], [33, 40, [61, 64, 67]], [38, 45, [60, 65, 69]], [31, 38, [59, 62, 65]]
];
const COMP = [[0, .8, .24], [1.5, .6, .2], [2.5, .5, .22], [3.5, .45, .2]]; // beat, length (beats), velocity
const events = BARS.flatMap(([root, fifth, voicing], bar) => {
  const at = beat => (bar * 4 + beat) * BEAT;
  return [
    {at: at(0), duration: 1.6 * BEAT, notes: [root], velocity: .34},
    {at: at(2), duration: 1.6 * BEAT, notes: [fifth], velocity: .3},
    ...COMP.map(([beat, length, velocity]) => ({at: at(beat), duration: length * BEAT, notes: voicing, velocity}))
  ];
});
export const AMBIENT_SCORE = Object.freeze({duration: BARS.length * 4 * BEAT, events});

export function ambientEnabled(storage = globalThis.localStorage) {
  try { return storage?.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setAmbientEnabled(on, storage = globalThis.localStorage) {
  try { if (on) storage?.removeItem(KEY); else storage?.setItem(KEY, 'off'); } catch { /* private mode */ }
}

let playing = false;
let fadeToken = 0;       // bumped by every start and every fade: an older fade notices and gives up
let baseVolume = null;   // the engine volume before a fade began, restored exactly once
export const ambientPlaying = () => playing;

function restoreVolume(audio) {
  if (baseVolume === null) return;
  const value = baseVolume;
  baseVolume = null;
  try { audio?.setVolume(value); } catch { /* ignore */ }
}

/** Starts the loop when the setting allows it. Never throws: music is optional. */
export async function startAmbient(audio) {
  if (!audio || !ambientEnabled()) return false;
  // A fade that is still running (React remounts the tour in development) is cancelled:
  // the track keeps playing and the volume returns, so nothing is cut or left quiet.
  fadeToken++;
  restoreVolume(audio);
  if (playing) return true; // already running: keep the one continuous track
  playing = true;
  try { await audio.playLoop({...AMBIENT_SCORE, events: AMBIENT_SCORE.events.map(e => ({...e}))}); } catch { /* blocked or unsupported */ }
  playing = false;
  return true;
}
export function stopAmbient(audio) { playing = false; try { audio?.stop(); } catch { /* ignore */ } restoreVolume(audio); }

/** Soft fade-out (about 1.4 s) instead of a cut. Safe to call twice; always leaves the volume as it was. */
export async function fadeOutAmbient(audio, ms = 1400) {
  if (!audio || !playing) { stopAmbient(audio); return; }
  const token = ++fadeToken;
  baseVolume ??= audio.config?.volume;
  const original = baseVolume;
  if (!Number.isFinite(original) || original <= 0) { stopAmbient(audio); return; }
  const steps = 7;
  try {
    for (let i = 1; i < steps; i++) {
      if (token !== fadeToken) return; // the track was started again: this fade is void
      const value = original * (1 - i / steps);
      audio.setVolume(value < .05 ? 0 : value);
      await new Promise(resolve => setTimeout(resolve, ms / steps));
    }
  } catch { /* keep going to the stop below */ }
  if (token !== fadeToken) return;
  stopAmbient(audio);
}
