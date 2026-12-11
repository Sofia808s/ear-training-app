// Announcement card on top of the course map: the seasonal festival «Різдвяна мандрівка».
// Shown only while the festival is announced or running (or in the preview channel); the public
// build still needs approved dates (src/festivals/model.js), so nothing is activated by this file.
import {currentFestival, APPROVED_DATES} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import '../course-map/festival-card.css';

import {seasonState, daysWord} from '../festivals/season.js';

export default function FestivalCard({navigate, now = new Date()}) {
  const preview = previewFromLocation();
  const found = currentFestival([christmas], undefined, now, preview);
  if (!found || !(found.preview || ['announce', 'active'].includes(found.state.phase))) return null;
  const dates = found.preview ? preview.dates : APPROVED_DATES[found.festival.id];
  const season = seasonState(dates, now);
  const text = season.kind === 'soon' ? `Старт через ${season.days} ${daysWord(season.days)}` : season.kind === 'now' ? `Залишилось ${season.days} ${daysWord(season.days)}` : 'Сезон завершено';
  const f = found.festival;
  return <section className="festival-card" aria-labelledby="festival-card-title">
    <svg className="festival-card-star" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="fc-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".9"/><stop offset="1" stopColor="#ffe9a8" stopOpacity="0"/></radialGradient>
        <linearGradient id="fc-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3d27a"/><stop offset=".55" stopColor="#c99a3b"/><stop offset="1" stopColor="#8f6420"/></linearGradient>
      </defs>
      <circle cx="60" cy="60" r="58" fill="url(#fc-glow)"/>
      <path d="M60 14 L71 45 L104 46 L78 66 L87 98 L60 79 L33 98 L42 66 L16 46 L49 45 Z" fill="url(#fc-brass)" stroke="#8f6420" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M60 24 L67 47 L60 60 L53 47 Z" fill="#fff4cf" opacity=".6"/>
    </svg>
    <div className="festival-card-copy">
      <span className="festival-card-eyebrow">Сезонна музична пригода · {season.range}</span>
      <h2 id="festival-card-title">{f.title}</h2>
      <p>{f.teaser}</p>
      <div className="festival-card-season" role="img" aria-label={`${text}. ${f.chapters.length} вечорів`}>
        <span className="festival-card-dots" aria-hidden="true">{f.chapters.map((c, i) => <i key={c.id} className={i < Math.ceil(season.passed / season.total * f.chapters.length) ? 'is-lit' : ''}/>)}</span>
        <strong>{text}</strong>
      </div>
    </div>
    <button type="button" className="primary festival-card-go" onClick={() => navigate('festival')}>Відкрити мандрівку</button>
  </section>;
}
