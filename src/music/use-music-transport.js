import {useEffect, useState} from 'react';
import {createMusicTransport} from './transport.js';

/**
 * One music transport per screen, on the app's shared LessonAudio.
 * React state receives transport events (status, speed, loop, voices), not positions:
 * positions are read with transport.frame() inside requestAnimationFrame.
 * Leaving the screen disposes the transport, which silences its voices and stops scheduling.
 */
export function useMusicTransport(audio) {
  const [transport, setTransport] = useState(null);
  const [state, setState] = useState(null);
  useEffect(() => {
    const created = createMusicTransport(audio);
    setTransport(created);
    // Dev server only: lets browser QA read the same transport state the screen uses.
    if (import.meta.env?.DEV) globalThis.__musicTransport = created;
    const unsubscribe = created.subscribe(setState);
    return () => {
      unsubscribe();
      created.dispose();
    };
  }, [audio]);
  return [transport, state];
}
