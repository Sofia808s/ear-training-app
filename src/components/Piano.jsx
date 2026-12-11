import {useRef} from 'react';
import {pianoLayout, KEY_MAP} from '../lab/model.js';
import {noteName, LATIN_NOTES} from '../core/music-material.js';

// A touch that starts a horizontal scroll of the keyboard must not sound (owner, OC-22).
// A touch press waits this long; if the browser takes the gesture for scrolling
// (pointercancel) or the finger moves sideways first, the note is never started.
const TOUCH_DELAY_MS = 70;
const TOUCH_SLOP_PX = 10;

/**
 * One- or multi-octave keyboard with note names.
 * Live mode (onPress/onRelease): mouse, pen, touch and the keyboard play notes on/off.
 * Select mode (onSelect): a tap toggles a key; scrolling never selects (click only).
 */
export default function Piano({base = 60, octaves = 1, selected = [], active = [], onPress, onRelease, onSelect, disabled = false, unit = 68, label = 'Клавіатура з назвами нот'}) {
  const width = (octaves * 7 + 1) * unit;
  const touches = useRef(new Map());

  const down = (event, midi) => {
    if (event.button !== 0) return;
    const id = `pointer:${event.pointerId}`;
    if (event.pointerType !== 'touch') {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      onPress?.(midi, id);
      return;
    }
    const pending = {x: event.clientX, y: event.clientY, started: false};
    pending.timer = setTimeout(() => { pending.started = true; onPress?.(midi, id); }, TOUCH_DELAY_MS);
    touches.current.set(event.pointerId, pending);
  };
  const move = event => {
    const pending = touches.current.get(event.pointerId);
    if (pending && !pending.started && Math.abs(event.clientX - pending.x) > TOUCH_SLOP_PX) {
      clearTimeout(pending.timer);
      touches.current.delete(event.pointerId);
    }
  };
  const up = event => {
    const pending = touches.current.get(event.pointerId);
    if (pending) {
      clearTimeout(pending.timer);
      touches.current.delete(event.pointerId);
      // A quick tap released before the delay still sounds, briefly.
      if (!pending.started && event.type === 'pointerup') { onPress?.(Number(event.currentTarget.dataset.note), `pointer:${event.pointerId}`, {duration: .4}); return; }
    }
    onRelease?.(`pointer:${event.pointerId}`);
  };

  return <div className="piano-scroll"><div className="studio-piano" style={{minWidth: width}} role="group" aria-label={label}>
    {pianoLayout(base, octaves).map(key => {
      const shortcut = octaves === 1 ? Object.entries(KEY_MAP).find(([, n]) => n === key.midi - base)?.[0] : null;
      const live = !onSelect;
      return <button key={key.midi} disabled={disabled}
        className={`piano-key ${key.sharp ? 'black-key' : 'white-key'} ${selected.includes(key.midi) ? 'selected' : ''} ${active.includes(key.midi) ? 'sounding' : ''}`}
        style={{left: `${key.left}%`, width: `${key.width}%`}} data-note={key.midi}
        aria-label={`${noteName(key.midi)} (${LATIN_NOTES[key.midi % 12]})${shortcut ? `, клавіша ${shortcut.toUpperCase()}` : ''}`}
        aria-pressed={selected.includes(key.midi)}
        onPointerDown={live ? e => down(e, key.midi) : undefined}
        onPointerMove={live ? move : undefined}
        onPointerUp={live ? up : undefined}
        onPointerCancel={live ? up : undefined}
        onLostPointerCapture={live ? e => onRelease?.(`pointer:${e.pointerId}`) : undefined}
        onKeyDown={live ? e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) onPress?.(key.midi, `button:${key.midi}`); } } : undefined}
        onKeyUp={live ? e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); onRelease?.(`button:${key.midi}`); } } : undefined}
        onClick={live ? e => { if (e.detail === 0) onPress?.(key.midi, `assistive:${key.midi}`, {duration: .4}); } : () => onSelect(key.midi)}>
        <span>{noteName(key.midi)}</span>{shortcut && <small>{shortcut.toUpperCase()}</small>}
      </button>;
    })}
  </div></div>;
}
