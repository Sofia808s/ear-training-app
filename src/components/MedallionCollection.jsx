// Profile → «Досягнення»: one medallion per completed lesson, in course order.
// Derived from saved lesson progress only; no new storage and no extra XP.
import {lessonMedallion} from '../design/medallions.js';
import {COURSE} from '../design/tokens.js';
import {objectFamily} from '../stage03/themes.js';

export default function MedallionCollection({lessons, available}) {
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
    </section>
  );
}
