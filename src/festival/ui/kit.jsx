// Shared pieces of the festival screens (V10): the stage hooks, the wood-and-gold keys, the voice
// desk with pulsing waves, answer buttons and the part frame.
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createStage} from '../stage-audio.js';
import {tx, W, noteName} from '../lang.js';
import {voiceName} from '../material.js';

// ───────── stage hooks ─────────

export function useStage(audio) {
  const stage = useMemo(() => createStage(audio), [audio]);
  useEffect(() => () => stage.stop(), [stage]);
  return stage;
}
/** The ensemble's beat on every animation frame: graphics follow the audio clock. */
export function useBeat(stage, on) {
  const [beat, setBeat] = useState(-1);
  useEffect(() => {
    if (!on) { setBeat(-1); return undefined; }
    let raf = 0;
    const tick = () => { setBeat(stage.beatNow()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, on]);
  return beat;
}
/** Calls fn once when the ensemble reaches `at` (beats). A new `at` value re-arms it. */
export function useWhen(stage, at, fn) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    if (at == null) return undefined;
    const id = setInterval(() => { if (stage.beatNow() >= at) { clearInterval(id); latest.current(); } }, 30);
    return () => clearInterval(id);
  }, [stage, at]);
}
/** Calls fn(note) at the moment each note of the ensemble actually sounds (not when it is scheduled). */
export function useSounding(stage, fn) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    const timers = new Set();
    const off = stage.onNote(e => {
      const id = setTimeout(() => { timers.delete(id); latest.current(e); }, Math.max(0, (e.at - stage.now()) * 1000));
      timers.add(id);
    });
    return () => { off(); timers.forEach(clearTimeout); };
  }, [stage]);
}
/** Plays a one-shot score on the stage and resolves when it has sounded completely (true), or false
 *  when something else stopped it. */
export async function playOnce(stage, {tempo, tracks, keys = [], space = 'square', tail = 0.6}) {
  await stage.start({tempo, tracks, keys, space});
  const length = Math.max(0, ...tracks.flatMap(t => t.events.map(e => (t.from ?? 0) + e.beat + e.dur)));
  return new Promise(resolve => {
    const id = setInterval(() => {
      // Stopped from outside (another start, leaving the part): resolve false. The count-in before
      // the first beat is negative on the clock and must not end the demonstration early.
      if (!stage.running) { clearInterval(id); resolve(false); return; }
      if (stage.beatNow() >= length + tail) { clearInterval(id); resolve(true); }
    }, 40);
  });
}

// ───────── frame of a part ─────────

export function Rounds({current, total}) {
  return <div className="f10-rounds" aria-label={`${tx(W.round)} ${Math.min(current + 1, total)} ${tx(W.of)} ${total}`}>
    {Array.from({length: total}, (_, i) => <i key={i} className={i < current ? 'is-done' : i === current ? 'is-now' : ''}/>)}
  </div>;
}
export function Note({tone = 'info', children}) {
  // A new hint that appears under the bottom navigation (phones) scrolls up just enough to be read.
  const ref = useRef(null);
  const text = typeof children === 'string' ? children : null;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    const nav = document.querySelector('.app-nav');
    const cover = nav && getComputedStyle(nav).bottom === '0px' ? nav.getBoundingClientRect().height : 0;
    const box = el.getBoundingClientRect();
    if (box.bottom > window.innerHeight - cover - 8 && box.top > 0) el.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }, [text, tone]);
  return <p ref={ref} className={`f10-note is-${tone}`} role="status" aria-live="polite">{children}</p>;
}
export function Choice({options, onPick, disabled = false, picked = null, answer = null, wide = false}) {
  return <div className={`f10-choices${wide ? ' is-wide' : ''}`} role="group">
    {options.map(o => {
      const state = picked == null ? '' : o.id === answer ? ' is-right' : o.id === picked ? ' is-wrong' : '';
      return <button key={o.id} type="button" className={`f10-choice${state}`} disabled={disabled || picked != null} onClick={() => onPick(o.id)}>
        {o.icon && <span className="f10-choice-icon" aria-hidden="true">{o.icon}</span>}
        <span>{tx(o.label)}</span>
        {picked != null && o.id === answer && <span className="sr-only"> ✓</span>}
      </button>;
    })}
  </div>;
}
export function ListenButton({onClick, busy = false, label = W.listen, className = ''}) {
  return <button type="button" className={`f10-listen ${className}${busy ? ' is-busy' : ''}`} onClick={onClick} aria-pressed={busy}>
    <span className="f10-listen-wave" aria-hidden="true"><i/><i/><i/></span>{tx(label)}
  </button>;
}
export function PartDone({text, onNext}) {
  useEffect(() => { document.querySelector('.f10-part-done button')?.focus({preventScroll: true}); }, []);
  return <div className="f10-part-done" role="status">
    <span className="f10-done-star" aria-hidden="true">✦</span>
    <p>{tx(text)}</p>
    <button type="button" className="f10-primary" onClick={onNext}>{tx(W.next)}</button>
  </div>;
}
/** One hint button: a concrete hint, an X to close it, no sound after closing. */
export function Hint({text, onOpen}) {
  const [open, setOpen] = useState(false);
  return <div className="f10-hint">
    {!open && <button type="button" className="f10-quiet" onClick={() => { setOpen(true); onOpen?.(); }}>{tx(W.help)}</button>}
    {open && <p className="f10-hint-text">{tx(text)}<button type="button" className="f10-x" aria-label={tx(W.close)} onClick={() => setOpen(false)}>×</button></p>}
  </div>;
}

// ───────── wood-and-gold keys ─────────

/**
 * The festival keyboard: white keys of warm wood with a gold inlay, black keys of ebony.
 * `keys` are the playable notes (only these exist, so nothing can be false where a mode is set).
 * Keyboard: digits 1–9 and 0 play the keys from the left.
 */
export function GoldKeys({keys, onPlay, disabled = false, hint = null, lit = null, marks = {}, flats = null, label = W.keys}) {
  const play = useCallback(m => { if (!disabled) onPlay(m); }, [disabled, onPlay]);
  useEffect(() => {
    if (disabled) return undefined;
    const down = e => {
      if (e.repeat || e.target.closest?.('input,textarea,select')) return;
      const i = e.key === '0' ? 9 : Number(e.key) - 1;
      if (i >= 0 && i < keys.length && i < 10) { e.preventDefault(); play(keys[i]); }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [keys, play, disabled]);
  // Real keyboard geometry: white keys in a row, black keys over the joins between them.
  // A black key at either end gets half a key of wood under it.
  const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const lead = keys.length && isBlack(keys[0]) ? 0.5 : 0, tail = keys.length && isBlack(keys.at(-1)) ? 0.5 : 0;
  let whites = 0;
  const placed = keys.map(m => {
    const black = isBlack(m);
    if (!black) whites++;
    return {m, black, at: black ? lead + whites : whites - 1};
  });
  const total = Math.max(1, whites + lead + tail);
  return <div className="f10-keys" role="group" aria-label={tx(label)} style={{'--n': total}}>
    <div className="f10-keybed" style={{gridTemplateColumns: `${lead}fr repeat(${Math.max(1, whites)}, 1fr) ${tail}fr`}}>
      {placed.map(({m, black, at}, i) => {
        const cls = `f10-key${black ? ' is-black' : ''}${hint === m ? ' is-hint' : ''}${lit === m ? ' is-lit' : ''}${marks[m] ? ' is-' + marks[m] : ''}`;
        return <button key={m} type="button" className={cls} disabled={disabled} style={black ? {'--at': at} : {gridColumn: at + 2, gridRow: 1}}
          onPointerDown={e => { e.preventDefault(); play(m); }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(m); } }}
          aria-label={`${noteName(m, {flats})} (${i + 1})`}>
          <span className="f10-key-name">{noteName(m, {flats})}</span>
          <span className="f10-key-num" aria-hidden="true">{i + 1 <= 10 ? (i + 1) % 10 : ''}</span>
        </button>;
      })}
    </div>
  </div>;
}
/** Flash a key for a moment. */
export function useFlash() {
  const [lit, setLit] = useState(null);
  const flash = useCallback((m, ms = 240) => { setLit(m); setTimeout(() => setLit(x => (x === m ? null : x)), ms); }, []);
  return [lit, flash];
}

// ───────── the voice desk ─────────

/** The resting shape of a lane's wave: a soft sound wave, louder in the middle. */
const WAVE = Array.from({length: 28}, (_, i) => +(0.25 + 0.75 * Math.abs(Math.sin(i * 0.55)) * Math.sin(Math.PI * (i + 0.5) / 28)).toFixed(2));

/**
 * Mixer lanes of the ensemble: a name, a pulsing wave that rises with every note of the voice,
 * and the lane state (sounding, silent, waiting, woven). `onLane` makes lanes tappable.
 */
export function VoiceDesk({stage, lanes, onLane = null, label = {uk: 'Пульт ансамблю', en: 'Ensemble desk'}}) {
  const [pulse, setPulse] = useState({});
  // A lane pulses only when its voice is really heard (a muted track keeps its clock but stays still).
  useSounding(stage, e => { if (e.track && (e.track === 'visitor' || stage.gainOf(e.track) > 0.05)) setPulse(p => ({...p, [e.track]: (p[e.track] ?? 0) + 1})); });
  return <div className="f10-desk" role="group" aria-label={tx(label)}>
    {lanes.map(l => {
      const Tag = onLane ? 'button' : 'div';
      return <Tag key={l.id} type={onLane ? 'button' : undefined} className={`f10-lane is-${l.state ?? 'on'}${l.mark ? ' is-' + l.mark : ''}`}
        onClick={onLane ? () => onLane(l.id) : undefined} disabled={onLane ? l.disabled : undefined} aria-pressed={onLane && l.pressed != null ? l.pressed : undefined}>
        <span className="f10-lane-name">{l.title ? tx(l.title) : voiceName(l.id)}</span>
        <span className="f10-wave" aria-hidden="true" data-beat={pulse[l.id] ?? 0}>
          {WAVE.map((h, i) => <i key={`${i}-${pulse[l.id] ?? 0}`} style={{'--i': i, '--h': h}}/>)}
        </span>
        <span className="f10-lane-state">{l.status ? tx(l.status) : ''}</span>
      </Tag>;
    })}
  </div>;
}

/** Pulse lamps of one bar on the ensemble clock: the strong beat is the large lamp. */
export function PulseLamps({beat, bar}) {
  const on = beat >= 0 ? Math.floor(beat + 1e-3) % bar : -1;
  const glow = beat >= 0 ? 1 - (beat - Math.floor(beat)) : 0;
  return <div className="f10-lamps" aria-hidden="true">
    {Array.from({length: bar}, (_, i) => <span key={i} className={`f10-lamp${i === 0 ? ' is-strong' : ''}${on === i ? ' is-on' : ''}`} style={{'--glow': on === i ? glow.toFixed(2) : 0}}/>)}
  </div>;
}

/** Lanterns of a phrase: one per note, at the height of the note when `heights` is shown. */
export function Lanterns({notes, heights = false, active = -1, onPick = null, marks = {}, label}) {
  const lo = Math.min(...notes.map(n => n.midi)), hi = Math.max(...notes.map(n => n.midi));
  const span = Math.max(1, hi - lo);
  return <div className={`f10-lanterns${heights ? ' has-heights' : ''}`} role={onPick ? 'group' : 'img'} aria-label={tx(label ?? {uk: 'Ліхтарики фрази', en: 'Lanterns of the phrase'})}>
    {notes.map((n, i) => {
      const y = heights ? (n.midi - lo) / span : 0.5;
      const Tag = onPick ? 'button' : 'span';
      return <Tag key={i} type={onPick ? 'button' : undefined} className={`f10-lantern${active === i ? ' is-on' : ''}${marks[i] ? ' is-' + marks[i] : ''}`}
        style={{'--y': y.toFixed(3)}} onClick={onPick ? () => onPick(i) : undefined}
        aria-label={onPick ? `${tx({uk: 'Ліхтарик', en: 'Lantern'})} ${i + 1}` : undefined}>
        <i aria-hidden="true"/>
      </Tag>;
    })}
  </div>;
}

/** Shuffle with a seed, stable across renders. */
export function seeded(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return {next, pick: list => list[Math.floor(next() * list.length)], shuffle: list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }};
}
