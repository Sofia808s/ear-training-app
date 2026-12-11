// Announcement card on top of the course map: the seasonal festival «Різдвяна мандрівка».
// Shown only while the festival is announced or running (or in the preview channel); the public
// build still needs approved dates (src/festivals/model.js), so nothing is activated by this file.
import {currentFestival, APPROVED_DATES} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import FestivalStar from './FestivalStar.jsx';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {festivalProgress} from '../festivals/model.js';
import '../course-map/festival-card.css';

import {seasonState, daysWord} from '../festivals/season.js';

export default function FestivalCard({navigate, now = new Date()}) {
  const preview = previewFromLocation();
  const found = currentFestival([christmas], undefined, now, preview);
  if (!found || !(found.preview || ['announce', 'active'].includes(found.state.phase))) return null;
  const dates = found.preview ? preview.dates : APPROVED_DATES[found.festival.id];
  const season = seasonState(dates, now);
  const text = season.kind === 'soon' ? `Старт через ${season.days} ${daysWord(season.days)}` : season.kind === 'now' ? `Фестиваль триває · ${season.range}` : 'Сезон завершено';
  const f = found.festival;
  let done = 0;
  try { done = festivalProgress(f, createFestivalStore(globalThis.localStorage, found.preview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY).record(f.id)).done; } catch { /* no saved progress */ }
  return <section className="festival-card" aria-labelledby="festival-card-title">
    <span className="festival-card-star"><FestivalStar done={done} total={f.chapters.length} id="fc"/></span>
    <div className="festival-card-copy">
      <span className="festival-card-eyebrow">Сезонна музична пригода</span>
      <h2 id="festival-card-title">{f.title}</h2>
      <p>{f.teaser}</p>
      <div className="festival-card-season" role="img" aria-label={`${text}. ${f.chapters.length} вечорів`}>
        <span className="festival-card-dots" aria-hidden="true">{f.chapters.map((c, i) => <i key={c.id} className={i < done ? 'is-lit' : ''}/>)}</span>
        <strong>{text}</strong>
      </div>
    </div>
    <button type="button" className="primary festival-card-go" onClick={() => navigate('festival')}>Відкрити мандрівку</button>
  </section>;
}
