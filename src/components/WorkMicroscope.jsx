// «Нотний мікроскоп» inside the modern work page (V13). The same engraved excerpt the earlier
// piece pages drew, now in place of the sound contour: listen with the sounding notes lit, switch
// the parts on and off. No page change, no second copy of the sources and licences (those live
// once, in «Про застосунок і права»).
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {usePlayer} from '../explore/use-player.js';
import {LAYER_NAMES} from '../explore/catalog.js';
import {microscopeSvg, excerptAudio} from '../explore/score-view.js';

export default function WorkMicroscope({excerpt, audio, onBeforePlay, onListened}) {
  const [hidden, setHidden] = useState([]);
  const {play, stop, playing} = usePlayer(audio);
  const paper = useRef(null);
  // The score is engraved for the room the paper really has, so short notes keep their spacing.
  // The room is measured before the first paint (no first draw at a guessed width), then followed.
  const [room, setRoom] = useState(null);
  useLayoutEffect(() => {
    const host = paper.current;
    if (!host) return undefined;
    const measure = width => setRoom(Math.max(200, Math.floor(width)));
    const style = getComputedStyle(host);
    measure(host.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0));
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(host);
    return () => observer.disconnect();
  }, [excerpt]);
  const view = useMemo(() => (excerpt && room ? microscopeSvg(excerpt, {hidden, width: room, fit: true}) : null), [excerpt, hidden, room]);
  useEffect(() => () => stop(), [stop]);
  if (!excerpt) return <p className="section-note">{t('explore.music.preparingText')}</p>;

  async function listen() {
    if (playing) { stop(); return; }
    onBeforePlay?.();
    const {score, index} = excerptAudio(excerpt, {hidden});
    onListened?.(hidden.length > 0);
    await play(score, frame => {
      const host = paper.current;
      if (!host) return;
      const on = new Set(frame.active || []);
      for (const [staffName, list] of Object.entries(index)) {
        list.forEach((scoreIndex, noteIndex) => host.querySelector(`[data-staff="${staffName}"] [data-event="${noteIndex}"]`)?.classList.toggle('is-sounding', on.has(scoreIndex)));
      }
      // A wide score follows the sounding notes sideways.
      const lit = host.querySelector('.is-sounding');
      if (lit && host.scrollWidth > host.clientWidth) {
        const box = lit.getBoundingClientRect(), frameBox = host.getBoundingClientRect();
        if (box.left < frameBox.left + 24 || box.right > frameBox.right - 24) host.scrollTo({left: host.scrollLeft + box.left - frameBox.left - frameBox.width * 0.3, behavior: 'smooth'});
      }
    });
  }
  const toggleLayer = name => { stop(); setHidden(list => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])); };
  const staves = Object.keys(excerpt.staves);

  return <div className="work-microscope">
    <p className="section-note">{t('explore.music.microscopeText')}</p>
    <div className="work-microscope-frame">
      <div className={`microscope-paper${view && !view.fits ? ' is-fit' : ''}`} ref={paper} dangerouslySetInnerHTML={{__html: view ? view.svg : ''}}/>
    </div>
    <div className="transport-row">
      <button type="button" className="play-button" aria-pressed={playing} onClick={listen}>
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
        <span>{playing ? t('explore.music.stop') : t('explore.music.listen')}</span>
      </button>
      {staves.length > 1 && <div className="work-microscope-layers" role="group" aria-label={t('explore.music.layers')}>
        {staves.map(name => <label key={name} className="check-label">
          <input type="checkbox" checked={!hidden.includes(name)} onChange={() => toggleLayer(name)}/>
          {(excerpt.layerNames || LAYER_NAMES)[name]}
        </label>)}
      </div>}
    </div>
  </div>;
}
