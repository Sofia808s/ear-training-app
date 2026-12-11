// First entry into the festival: a short winter-sky scene, the brass star settles into place
// and a quiet bell chord sounds. The chord starts only from the visitor's tap on «Увійти».
import {useEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import FestivalStar from './FestivalStar.jsx';
import '../course-map/festival-intro.css';

const SEEN_KEY = 'ear-training-festival-intro';
export const introSeen = (id, storage = globalThis.localStorage) => { try { return storage?.getItem(`${SEEN_KEY}:${id}`) === '1'; } catch { return true; } };
const markSeen = (id, storage = globalThis.localStorage) => { try { storage?.setItem(`${SEEN_KEY}:${id}`, '1'); } catch { /* private mode */ } };

// Bell-like open chord (G major add9), soft.
const BELLS = {duration: 5, events: [[67, 0], [74, .35], [79, .7], [71, 1.1], [86, 1.6]].map(([m, at]) => ({at, duration: 3, notes: [m], velocity: .32}))};

export default function FestivalIntro({festival, audio, onDone}) {
  const button = useRef(null);
  useEffect(() => { button.current?.focus({preventScroll: true}); }, []);
  const enter = () => {
    markSeen(festival.id);
    try { audio?.playScore({...BELLS, events: BELLS.events.map(e => ({...e}))}).catch(() => {}); } catch { /* sound is optional */ }
    onDone();
  };
  const skip = () => { markSeen(festival.id); onDone(); };
  return createPortal(<div className="festival-intro" role="dialog" aria-modal="true" aria-labelledby="festival-intro-title">
    <div className="festival-intro-sky" aria-hidden="true">
      {Array.from({length: 28}, (_, i) => <i key={i} style={{left: `${(i * 37) % 100}%`, top: `${(i * 23) % 70}%`, animationDelay: `${(i % 7) * .4}s`}}/>)}
      <div className="festival-intro-snow">{Array.from({length: 18}, (_, i) => <b key={i} style={{left: `${(i * 53) % 100}%`, animationDelay: `${(i % 6) * .9}s`, animationDuration: `${7 + i % 4}s`}}/>)}</div>
      <svg className="festival-intro-constellations" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {[[[20, 120], [70, 80], [120, 95], [160, 50]], [[250, 40], [300, 70], [340, 40], [370, 90]], [[210, 130], [255, 115], [290, 150]]].map((c, k) => <g key={k}>
          <polyline points={c.map(p => p.join(',')).join(' ')} className="constellation-line" style={{animationDelay: `${k * .8}s`}}/>
          {c.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2.4 : 3.2} className="constellation-dot" style={{animationDelay: `${(k + i) * .3}s`}}/>)}
        </g>)}
      </svg>
      <div className="festival-intro-star"><FestivalStar done={7} size={150} id="fi"/></div>
      <div className="festival-intro-hill"/>
    </div>
    <div className="festival-intro-card">
      <h2 id="festival-intro-title">{festival.title}</h2>
      <p>{festival.intro.text}</p>
      <div className="festival-intro-actions">
        <button type="button" className="quiet" onClick={skip}>Пропустити</button>
        <button type="button" className="primary" ref={button} onClick={enter}>Увійти</button>
      </div>
    </div>
  </div>, document.body);
}
