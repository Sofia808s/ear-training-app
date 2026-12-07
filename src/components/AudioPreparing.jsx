import { useEffect, useState } from 'react';
import { audioStatus, PLAYBACK_TEXT } from '../core/playback-status.js';

/** How long sound may take to start before the wait is announced (ms). */
const ANNOUNCE_AFTER = 180;

/**
 * One shared «Готуємо звук…» notice for every lesson, game and music page (V4 §3):
 * while samples load the app says so instead of showing a fake playing state.
 */
export default function AudioPreparing() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let timer = 0;
    const update = state => {
      clearTimeout(timer);
      if (state === 'preparing') timer = setTimeout(() => setVisible(true), ANNOUNCE_AFTER);
      else setVisible(false);
    };
    const unsubscribe = audioStatus.subscribe(update);
    update(audioStatus.state);
    return () => { clearTimeout(timer); unsubscribe(); };
  }, []);
  return <div className="audio-preparing" role="status" aria-live="polite" hidden={!visible}>{visible ? PLAYBACK_TEXT.preparing : ''}</div>;
}
