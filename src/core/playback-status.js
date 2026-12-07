/**
 * Shared playback status for every lesson, game and music page (V4 §3).
 *
 * - `audioStatus` tells the shell whether sound is being prepared, so it can show
 *   «Готуємо звук…» instead of a fake "playing" state.
 * - `playbackLog` is a small ring buffer of scheduled and shown events
 *   {token, eventId, scheduledT, visualT, frame}. It is filled only when enabled
 *   (dev server, `?build`, or tests) and is used to measure that the picture
 *   follows the audio clock (acceptance B01).
 */
export const PLAYBACK_TEXT = {
  preparing: 'Готуємо звук…',
  interrupted: 'Відтворення перервано. Послухай ще раз.'
};

function createEmitter() {
  const listeners = new Set();
  let state = 'idle';
  return {
    get state() { return state; },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit(next) {
      if (next === state) return;
      state = next;
      for (const listener of [...listeners]) {
        try { listener(next); } catch { /* a broken listener must not stop audio */ }
      }
    }
  };
}

export const audioStatus = createEmitter();

const LOG_LIMIT = 600;

export const playbackLog = {
  enabled: false,
  entries: [],
  record(entry) {
    if (!this.enabled) return;
    this.entries.push(entry);
    if (this.entries.length > LOG_LIMIT) this.entries.splice(0, this.entries.length - LOG_LIMIT);
  },
  clear() { this.entries.length = 0; },
  /**
   * For each event that was both scheduled and shown, how late (ms, may be
   * negative) the first frame that showed it came after its audible start.
   */
  lag() {
    const scheduled = new Map(), shown = new Map();
    for (const e of this.entries) {
      const key = e.token + ':' + e.eventId;
      if (e.kind === 'scheduled') scheduled.set(key, e.scheduledT);
      if (e.kind === 'shown' && !shown.has(key)) shown.set(key, e.visualT);
    }
    return [...shown].filter(([key]) => scheduled.has(key)).map(([key, visualT]) => ({key, ms: visualT - scheduled.get(key)}));
  },
  /** Events shown under a token that had already been invalidated: must be empty. */
  stale() {
    const stoppedAt = new Map();
    for (const e of this.entries) if (e.kind === 'stopped') stoppedAt.set(e.token, e.visualT);
    return this.entries.filter(e => e.kind === 'shown' && stoppedAt.has(e.token) && e.visualT > stoppedAt.get(e.token));
  }
};
