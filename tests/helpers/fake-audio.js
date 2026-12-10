// A small, deterministic stand-in for the Web Audio API, enough for LessonAudio and the V6.1
// music transport. Time moves only when a test calls advance().
import {LessonAudio} from '../../src/core/audio.js';

class FakeParam {
  constructor(value) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(value, time) { this.events.push({kind: 'set', value, time}); }
  linearRampToValueAtTime(value, time) { this.events.push({kind: 'ramp', value, time}); this.value = value; }
  cancelScheduledValues(time) { this.events.push({kind: 'cancel', time}); }
  cancelAndHoldAtTime(time) { this.events.push({kind: 'hold', time}); }
  setTargetAtTime(value) { this.value = value; }
}

class FakeNode {
  constructor() { this.connections = []; }
  connect(target) { this.connections.push(target); return target; }
  disconnect() { this.connections = []; }
}

export class FakeContext {
  constructor() {
    this.currentTime = 0;
    this.state = 'running';
    this.destination = new FakeNode();
    FakeContext.last = this;
  }
  createGain() {
    const node = new FakeNode();
    node.gain = new FakeParam(1);
    return node;
  }
  createDynamicsCompressor() {
    const node = new FakeNode();
    for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release']) node[key] = new FakeParam(0);
    return node;
  }
  addEventListener() {}
  async resume() { this.state = 'running'; }
}

/** LessonAudio on a fake context with a recording instrument, plus manual timers. */
export function fakeMusicAudio() {
  globalThis.AudioContext = FakeContext;
  globalThis.cancelAnimationFrame ??= () => {};
  const audio = new LessonAudio({volume: 0.24, stopTailSeconds: 0.07});
  const voices = [];
  const prepared = [];
  const instrument = args => {
    const node = {
      osc: {
        stopAt: null,
        stop(time) { this.stopAt = time; },
        disconnect() {},
        onended: null
      },
      gain: {gain: new FakeParam(0), disconnect() {}},
      start: args.start,
      envelope: {toneSeconds: args.duration, attackSeconds: 0.002, releaseSeconds: 0.05, toneGain: args.peak},
      args
    };
    voices.push(node);
    return node;
  };
  instrument.prepare = async (context, requests) => {
    prepared.push(requests);
    return instrument;
  };
  audio.setInstrument(instrument);

  const queue = new Map();
  let nextId = 1;
  const timers = {
    set(fn) { const id = nextId++; queue.set(id, fn); return id; },
    clear(id) { queue.delete(id); }
  };
  const context = () => audio.context;
  return {
    audio,
    voices,
    prepared,
    timers,
    pending: () => queue.size,
    now: () => (audio.context ? audio.context.currentTime * 1000 : 0),
    /** Moves the audio clock and runs the scheduler wake-ups that are due. */
    advance(seconds, step = 0.04) {
      const ctx = context();
      const end = ctx.currentTime + seconds;
      while (ctx.currentTime < end - 1e-9) {
        ctx.currentTime = Math.min(end, ctx.currentTime + step);
        const due = [...queue];
        queue.clear();
        for (const [, fn] of due) fn();
      }
    }
  };
}
