// Profile → «Досягнення»: one medallion per completed lesson, in course order.
// Derived from saved lesson progress only; no new storage and no extra XP.
import {lessonMedallion} from '../design/medallions.js';
import {COURSE} from '../design/tokens.js';
import {objectFamily} from '../stage03/themes.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {previewFromLocation} from '../festivals/preview.js';
import {festivalProgress} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {JOURNEY} from '../festivals/journey.js';
import {artImage} from '../design/art-v7.js';

export default function MedallionCollection({lessons, available}) {
  let star = null;
  let trophy = null;
  try {
    const store = createFestivalStore(globalThis.localStorage, previewFromLocation() ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY);
    star = festivalProgress(christmas, store.record(christmas.id)).reward;
    trophy = store.journey(JOURNEY.id).trophyAt ?? null;
  } catch { star = null; }
  const earned = [...lessons].sort((a, b) => (a.level - b.level) || (a.number - b.number));
  return (
    <section className="medallion-collection" aria-labelledby="medallion-collection-title">
      <h2 id="medallion-collection-title">Колекція медальйонів</h2>
      <p>Кожен завершений урок залишає медальйон із власною нотною прикметою. Зібрано {earned.length} із {available}.</p>
      {earned.length ? (
        <ul className="medallion-grid">
          {earned.map(lesson => (
            <li key={lesson.id}>
              <span
                className="collection-medal"
                aria-hidden="true"
                dangerouslySetInnerHTML={{__html: lessonMedallion(objectFamily(lesson), 'collection-' + lesson.id, COURSE[lesson.level] || COURSE[1], lesson.id)}}
              />
              <strong>{lesson.title}</strong>
              <small>Курс {lesson.level} · урок {lesson.number}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="medallion-empty">Перший медальйон з’явиться після першого завершеного уроку.</p>
      )}
      {trophy && (
        <article className="festival-star-award festival-trophy-award">
          <img {...artImage('festival-trophy', '96px')} alt="" loading="lazy" decoding="async"/>
          <div><strong>{JOURNEY.trophy.title} {JOURNEY.trophy.season}</strong><p>Зіграно всі дев'ять дій «{JOURNEY.title}» · {new Date(trophy).toLocaleDateString('uk-UA')}</p></div>
        </article>
      )}
      {star && (
        <article className="festival-star-award">
          <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#fff6dc" stroke="#d8ae4f" strokeWidth="3"/><path d="M40 14 l7 17 18 2 -14 12 5 18 -16 -10 -16 10 5 -18 -14 -12 18 -2z" fill="#f2c45a" stroke="#b88a2a" strokeWidth="1.5"/></svg>
          <div><strong>{star.title}</strong><p>{star.text}</p></div>
        </article>
      )}
    </section>
  );
}
