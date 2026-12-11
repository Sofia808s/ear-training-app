// Quiet piano chords under the first run (onboarding and the interface tour).
// Played by the app's own audio engine (same piano samples), started only from a user tap,
// stopped by anything else that uses the engine. The on/off choice is a device setting.
const KEY = 'ear-training-ambient';

// C – Am – F – G, four seconds each; soft, wide voicings.
const CHORDS = [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 62]];
export const AMBIENT_SCORE = Object.freeze({
  duration: CHORDS.length * 4,
  events: CHORDS.map((notes, i) => ({at: i * 4, duration: 3.9, notes, velocity: .3}))
});

export function ambientEnabled(storage = globalThis.localStorage) {
  try { return storage?.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setAmbientEnabled(on, storage = globalThis.localStorage) {
  try { if (on) storage?.removeItem(KEY); else storage?.setItem(KEY, 'off'); } catch { /* private mode */ }
}

let playing = false;
export const ambientPlaying = () => playing;

/** Starts the loop when the setting allows it. Never throws: music is optional. */
export async function startAmbient(audio) {
  if (!audio || !ambientEnabled()) return false;
  playing = true;
  try { await audio.playLoop({...AMBIENT_SCORE, events: AMBIENT_SCORE.events.map(e => ({...e}))}); } catch { /* blocked or unsupported */ }
  playing = false;
  return true;
}
export function stopAmbient(audio) { playing = false; try { audio?.stop(); } catch { /* ignore */ } }
