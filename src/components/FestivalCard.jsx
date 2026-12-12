// Announcement card on top of the course map: «Різдвяна мандрівка Україною» with its live countdown.
// Shown only while the festival is announced or running (or in the preview channel); the public
// build still needs approved dates (src/festivals/model.js), so nothing is activated by this file.
import {currentFestival} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import FestivalStar from './FestivalStar.jsx';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {JOURNEY} from '../festivals/journey.js';
import {festivalProgress, weekProgress, festivalClock, weekOpen, WEEKS, CONCERTS, BOX_ACT_IDS} from '../festival/progress.js';
import {artImage} from '../design/art-v7.js';
import {tx, plural} from '../festival/lang.js';
import '../course-map/festival-card.css';


/**
 * Every number on the card comes from the festival data itself (weeks, concerts, the acts of the
 * daily box) and the Kyiv calendar, so the card can never promise what the festival does not hold.
 */
export function festivalFacts(now = new Date()) {
  const clock = festivalClock(now);
  const perWeek = WEEKS.map(w => ({week: w, count: CONCERTS.filter(c => c.week === w.id).length}));
  // The week line follows the real Kyiv calendar (the preview channel may open every week early).
  const open = perWeek.filter(x => weekOpen(x.week, now));
  const current = open[open.length - 1] ?? perWeek[0];
  return {clock, weeks: WEEKS.length, concerts: CONCERTS.length, acts: BOX_ACT_IDS.length, current};
}

export default function FestivalCard({navigate, now = new Date()}) {
  const preview = previewFromLocation();
  const found = currentFestival([christmas], undefined, now, preview);
  if (!found || !(found.preview || ['announce', 'active'].includes(found.state.phase))) return null;
  let journey = {acts: {}};
  try { journey = createFestivalStore(globalThis.localStorage, found.preview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY).journey(JOURNEY.id); } catch { /* no saved progress */ }
  const progress = festivalProgress(journey);
  const facts = festivalFacts(now);
  const {clock} = facts;
  const concertsWord = n => plural(n, ['концерт', 'концерти', 'концертів'], ['concert', 'concerts']);
  const weeksWord = n => plural(n, ['тиждень', 'тижні', 'тижнів'], ['week', 'weeks']);
  const actsWord = n => plural(n, ['дія', 'дії', 'дій'], ['act', 'acts']);
  const status = tx(clock.before ? {uk: 'До початку: {d} · з 11 грудня', en: '{d} to go · from 11 December'}
    : clock.after ? {uk: 'Фестиваль завершився 7 січня', en: 'The festival ended on 7 January'}
      : {uk: 'До 7 січня залишилось {d}', en: '{d} left until 7 January'},
  {d: plural(clock.before ? clock.daysToStart : clock.daysLeft, ['день', 'дні', 'днів'], ['day', 'days'])});
  const weekLine = clock.after ? null : tx({uk: 'Тиждень {w} відкрито · {c}: {t}', en: 'Week {w} is open · {c}: {t}'},
    {w: facts.current.week.number, c: concertsWord(facts.current.count), t: tx(facts.current.week.title)});
  const art = artImage('festival-hero', '(max-width: 720px) 100vw, 560px');
  return <section className="festival-card" aria-labelledby="festival-card-title" data-no-translate>
    {art && <img className="festival-card-art" {...art} alt="" loading="lazy" decoding="async"/>}
    <span className="festival-card-star"><FestivalStar done={progress.rays} total={8} id="fc"/></span>
    <div className="festival-card-copy">
      <span className="festival-card-eyebrow">{tx({uk: 'Сезонна музична пригода · 11 грудня – 7 січня', en: 'A seasonal musical adventure · 11 December – 7 January'})}</span>
      <h2 id="festival-card-title">{tx({uk: 'Різдвяна мандрівка Україною', en: 'A Christmas journey through Ukraine'})}</h2>
      <p>{tx({uk: '{w}, {c} і щоденна святкова скринька на {a}: колядницька площа, зимовий салон і сцена Карнеґі-холу.', en: '{w}, {c} and a festive box of {a} every day: the carollers’ square, a winter salon and the stage of Carnegie Hall.'},
        {w: weeksWord(facts.weeks), c: concertsWord(facts.concerts), a: actsWord(facts.acts)})}</p>
      {weekLine && <p className="festival-card-week">{weekLine}</p>}
      <div className="festival-card-season" role="img" aria-label={tx({uk: '{t}. Зіграно концертів: {d} із {n}', en: '{t}. Concerts played: {d} of {n}'}, {t: status, d: progress.done, n: progress.total})}>
        <span className="festival-card-dots" aria-hidden="true">{WEEKS.map(w => <i key={w.id} className={weekProgress(journey, w.id).complete ? 'is-lit' : ''}/>)}</span>
        <strong>{status}</strong>
        <span className="festival-card-count">{tx({uk: 'Зіграно {d} із {n}', en: 'Played {d} of {n}'}, {d: progress.done, n: progress.total})}</span>
      </div>
    </div>
    <button type="button" className="primary festival-card-go" onClick={() => navigate('festival')}>{tx({uk: 'Відкрити мандрівку', en: 'Open the journey'})}</button>
  </section>;
}
