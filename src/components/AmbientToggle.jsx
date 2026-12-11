// Mute button for the quiet first-run music. The choice is the same device setting that
// Settings shows, so it is remembered.
import {useState} from 'react';
import {ambientEnabled, setAmbientEnabled, startAmbient, stopAmbient} from '../audio/ambient.js';

export default function AmbientToggle({audio}) {
  const [on, setOn] = useState(() => ambientEnabled());
  const toggle = () => {
    const next = !on;
    setAmbientEnabled(next); setOn(next);
    if (next) startAmbient(audio); else stopAmbient(audio);
  };
  return <button type="button" className="ambient-toggle quiet" aria-pressed={!on} onClick={toggle}>
    <span aria-hidden="true">{on ? '♪' : '✕'}</span> {on ? 'Вимкнути музику' : 'Увімкнути музику'}
  </button>;
}
