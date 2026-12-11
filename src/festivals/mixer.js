// Live ensemble for the festival acts: several tracks on ONE audio clock that keep playing while
// the visitor joins in. A track can be muted or brought back without stopping the music, a new
// track can enter on a given beat, and the visitor's own notes sound through the same piano
// samples (services.audio: Salamander + VCSL, nothing new is loaded).
//
// Times are in beats; the clock is AudioContext.currentTime. Graphics read beatNow() on every
// animation frame, so what is drawn always follows what is heard. stop() cancels every pending
// note (token), so nothing sounds after the act is left.

const LOOKAHEAD = 0.3;   // seconds scheduled ahead
const TICK = 40;         // ms between scheduling passes
const SAMPLE_VELOCITY = 0.6;

/**
 * Track: {id, events: [{beat, dur, midi, vel}], loop: beats | 0, from: beat it starts at,
 *         until: beat it stops at (optional), gain: 0..1}
 */
export function createMixer(audio) {
  let ctx = null, provider = null, master = null, origin = 0, spb = 0.5, timer = null, token = 0;
  const tracks = new Map();
  const voices = new Set();

  const timeOf = beat => origin + beat * spb;
  const beatNow = () => ctx ? (ctx.currentTime - origin) / spb : -1;

  function sound(midi, at, dur, vel, output) {
    try {
      // One sample layer (prepared in start) for every note; loudness comes from the peak.
      const node = provider({context: ctx, output, midi, start: at, duration: Math.max(0.08, dur), peak: 0.2 * vel, velocity: SAMPLE_VELOCITY});
      voices.add(node);
      if (globalThis.__festDebug) (globalThis.__festNotes ??= []).push({midi, at, vel});
      node.osc.onended = () => { voices.delete(node); try { node.osc.disconnect(); node.gain.disconnect(); } catch { /* gone */ } };
    } catch (error) { if (globalThis.__festDebug) console.warn("festival note", midi, error); }
  }

  function schedule(own) {
    if (own !== token || !ctx) return;
    const horizon = ctx.currentTime + LOOKAHEAD;
    for (const t of tracks.values()) {
      while (true) {
        const e = t.queue();
        if (!e) break;
        const at = timeOf(e.beat);
        if (at > horizon) break;
        t.advance();
        if (t.until != null && e.beat >= t.until) continue;
        if (at >= ctx.currentTime - 0.02) sound(e.midi, Math.max(at, ctx.currentTime + 0.005), e.dur * spb, e.vel, t.bus);
      }
    }
  }

  function makeTrack(spec) {
    const bus = ctx.createGain();
    bus.gain.value = spec.gain ?? 1;
    bus.connect(master);
    const events = [...spec.events].sort((a, b) => a.beat - b.beat);
    let i = 0, cycle = 0;
    const from = spec.from ?? 0, loop = spec.loop || 0;
    // Skip what already lies in the past when a track enters late.
    const now = Math.max(0, beatNow());
    if (loop) cycle = Math.max(0, Math.floor((now - from) / loop));
    const track = {id: spec.id, bus, until: spec.until ?? null, gainValue: spec.gain ?? 1,
      queue: () => {
        if (!events.length) return null;
        if (i >= events.length) { if (!loop) return null; i = 0; cycle++; }
        const e = events[i];
        return {...e, beat: from + cycle * loop + e.beat};
      },
      advance: () => { i++; }};
    while (track.queue() && track.queue().beat < now - 0.01) { track.advance(); if (!loop && i >= events.length) break; }
    return track;
  }

  return {
    get running() { return Boolean(ctx) && token > 0 && timer !== null; },
    beatNow,
    secondsPerBeat: () => spb,
    /** Starts a new ensemble (stops any earlier one) at tempo `bpm`. Resolves when sound is ready. */
    async start({bpm, tracks: specs = [], keys = [], lead = 0.25}) {
      this.stop();
      const own = ++token;
      audio.stop?.();
      ctx = await audio.prepare();
      const midis = new Set(keys);
      specs.forEach(s => s.events.forEach(e => midis.add(e.midi)));
      provider = await audio.prepareInstrument(ctx, [...midis].map(midi => ({midi, velocity: SAMPLE_VELOCITY})));
      if (own !== token) return false;
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(audio.output ?? ctx.destination);
      spb = 60 / bpm;
      origin = ctx.currentTime + lead;
      tracks.clear();
      specs.forEach(s => tracks.set(s.id, makeTrack(s)));
      schedule(own);
      timer = setInterval(() => schedule(own), TICK);
      return true;
    },
    /** Adds a track that enters at `from` (beats) without stopping the others. */
    add(spec) { if (!ctx) return; tracks.get(spec.id)?.bus.disconnect(); tracks.set(spec.id, makeTrack(spec)); schedule(token); },
    /** Ends a track at a beat (default: now). */
    end(id, beat = beatNow()) { const t = tracks.get(id); if (t) t.until = beat; },
    /** Mute (0) or bring back (1) a track smoothly, on the running clock. */
    setGain(id, value, ramp = 0.35) {
      const t = tracks.get(id);
      if (!t || !ctx) return;
      const g = t.bus.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(value, now + ramp);
      t.gainValue = value;
    },
    gainOf: id => tracks.get(id)?.gainValue ?? 0,
    /** The visitor's note, now or at the next grid point (`grid` beats; 0 = immediately). Returns its beat. */
    play(midi, {grid = 0, dur = 0.9, vel = 0.7} = {}) {
      if (!ctx || !provider) return null;
      const now = beatNow();
      const beat = grid ? Math.ceil((now - 0.02) / grid) * grid : now;
      sound(midi, Math.max(ctx.currentTime + 0.005, timeOf(beat)), dur * spb, vel, master);
      return beat;
    },
    stop() {
      token++;
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (ctx) {
        const now = ctx.currentTime;
        for (const node of voices) {
          try { node.gain.gain.cancelScheduledValues(now); node.gain.gain.setTargetAtTime(0, now, 0.04); node.osc.stop(now + 0.25); } catch { /* already stopped */ }
        }
      }
      voices.clear();
      for (const t of tracks.values()) setTimeout(() => { try { t.bus.disconnect(); } catch { /* gone */ } }, 400);
      tracks.clear();
      if (master) { const m = master; setTimeout(() => { try { m.disconnect(); } catch { /* gone */ } }, 400); }
      master = null;
    }
  };
}
