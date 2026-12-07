import {useCallback, useEffect, useRef, useState} from 'react';

/** One audio channel per screen: a new play cancels the old one; stale frames are ignored. */
export function usePlayer(audio) {
  const token = useRef(0);
  const [playing, setPlaying] = useState(false);
  const stop = useCallback(() => { token.current++; audio.stop(); setPlaying(false); }, [audio]);
  const play = useCallback(async (score, onFrame = () => {}, onSchedule = () => {}) => {
    const mine = ++token.current;
    audio.stop();
    setPlaying(true);
    try {
      await audio.playScore(score, frame => { if (mine === token.current) onFrame(frame); }, s => { if (mine === token.current) onSchedule(s); });
    } catch { /* playback errors leave the screen usable */ }
    if (mine === token.current) { setPlaying(false); onFrame({active: [], elapsed: score.duration, done: true}); }
    return mine === token.current;
  }, [audio]);
  useEffect(() => () => { token.current++; audio.stop(); }, [audio]);
  return {play, stop, playing};
}

