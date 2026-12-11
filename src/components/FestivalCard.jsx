// Announcement card on top of the course map: «Різдвяна мандрівка Україною» with its live countdown.
// Shown only while the festival is announced or running (or in the preview channel); the public
// build still needs approved dates (src/festivals/model.js), so nothing is activated by this file.
import {currentFestival} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import FestivalStar from './FestivalStar.jsx';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {JOURNEY, countdownText, journeyProgress, sceneProgress} from '../festivals/journey.js';
import '../course-map/festival-card.css';


export default function FestivalCard({navigate, now = new Date()}) {
  const preview = previewFromLocation();
  const found = currentFestival([christmas], undefined, now, preview);
  if (!found || !(found.preview || ['announce', 'active'].includes(found.state.phase))) return null;
  let journey = {acts: {}};
  try { journey = createFestivalStore(globalThis.localStorage, found.preview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY).journey(JOURNEY.id); } catch { /* no saved progress */ }
  const progress = journeyProgress(journey);
  const text = countdownText(now);
  return <section className="festival-card" aria-labelledby="festival-card-title">
    <span className="festival-card-star"><FestivalStar done={progress.rays} total={8} id="fc"/></span>
    <div className="festival-card-copy">
      <span className="festival-card-eyebrow">Сезонна музична пригода</span>
      <h2 id="festival-card-title">{JOURNEY.title}</h2>
      <p>Три святкові концерти: колядницька площа, зимовий салон і сцена Карнеґі-холу.</p>
      <div className="festival-card-season" role="img" aria-label={`${text}. Зіграно дій: ${progress.done} із ${progress.total}`}>
        <span className="festival-card-dots" aria-hidden="true">{JOURNEY.scenes.map(sc => <i key={sc.id} className={sceneProgress(sc, journey).complete ? 'is-lit' : ''}/>)}</span>
        <strong>{text}</strong>
      </div>
    </div>
    <button type="button" className="primary festival-card-go" onClick={() => navigate('festival')}>Відкрити мандрівку</button>
  </section>;
}
