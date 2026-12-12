// Announcement card on top of the course map: «Різдвяна мандрівка Україною» with its live countdown.
// Shown only while the festival is announced or running (or in the preview channel); the public
// build still needs approved dates (src/festivals/model.js), so nothing is activated by this file.
import {currentFestival} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import FestivalStar from './FestivalStar.jsx';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {JOURNEY} from '../festivals/journey.js';
import {festivalProgress, weekProgress, festivalClock, WEEKS} from '../festival/progress.js';
import {tx, plural} from '../festival/lang.js';
import '../course-map/festival-card.css';


export default function FestivalCard({navigate, now = new Date()}) {
  const preview = previewFromLocation();
  const found = currentFestival([christmas], undefined, now, preview);
  if (!found || !(found.preview || ['announce', 'active'].includes(found.state.phase))) return null;
  let journey = {acts: {}};
  try { journey = createFestivalStore(globalThis.localStorage, found.preview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY).journey(JOURNEY.id); } catch { /* no saved progress */ }
  const progress = festivalProgress(journey);
  const clock = festivalClock(now);
  const text = tx(clock.before ? {uk: 'Фестиваль скоро · з 11 грудня', en: 'The festival is coming · from 11 December'}
    : clock.after ? {uk: 'Фестиваль завершився', en: 'The festival is over'}
      : {uk: 'Фестиваль триває · залишилось {d}', en: 'The festival is on · {d} left'}, {d: plural(clock.daysLeft, ['день', 'дні', 'днів'], ['day', 'days'])});
  return <section className="festival-card" aria-labelledby="festival-card-title" data-no-translate>
    <span className="festival-card-star"><FestivalStar done={progress.rays} total={8} id="fc"/></span>
    <div className="festival-card-copy">
      <span className="festival-card-eyebrow">{tx({uk: 'Сезонна музична пригода', en: 'A seasonal musical adventure'})}</span>
      <h2 id="festival-card-title">{tx({uk: 'Різдвяна мандрівка Україною', en: 'A Christmas journey through Ukraine'})}</h2>
      <p>{tx({uk: 'Три тижні, 21 концерт і щоденна святкова скринька: колядницька площа, зимовий салон і сцена Карнеґі-холу.', en: 'Three weeks, 21 concerts and a festive box every day: the carollers’ square, a winter salon and the stage of Carnegie Hall.'})}</p>
      <div className="festival-card-season" role="img" aria-label={tx({uk: '{t}. Зіграно концертів: {d} із {n}', en: '{t}. Concerts played: {d} of {n}'}, {t: text, d: progress.done, n: progress.total})}>
        <span className="festival-card-dots" aria-hidden="true">{WEEKS.map(w => <i key={w.id} className={weekProgress(journey, w.id).complete ? 'is-lit' : ''}/>)}</span>
        <strong>{text}</strong>
      </div>
    </div>
    <button type="button" className="primary festival-card-go" onClick={() => navigate('festival')}>{tx({uk: 'Відкрити мандрівку', en: 'Open the journey'})}</button>
  </section>;
}
