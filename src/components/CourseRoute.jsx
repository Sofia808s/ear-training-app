// Course page (V5, app/01 §3): header «Курс X · Назва», progress, then the lessons in order
// as medallions with real notation and a readable status. Desktop reads left to right in
// rows that wrap (no horizontal scrolling); a phone shows one vertical list. A click starts
// the lesson directly, or resumes the saved attempt. Nothing is locked.
// A completed course shows a short summary of what was practised and the way on.
import {startLessonOf} from '../personal/start-target.js';
import {routeEntries} from '../course-map/lesson-route.js';
import {openLessons} from '../course-map/unlock.js';
import {objectFamily} from '../stage03/themes.js';
import {courseIdentity, COURSE_SKILLS} from '../design/courses.js';
import {lessonMedallion} from '../design/medallions.js';
import '../course-map/course-route.css';

const TEXT = {
  back: 'Курси',
  course: 'Курс',
  done: (n, total) => `${n} із ${total} завершено`,
  status: {done: 'Завершено', practise: 'Потренувати', pending: 'Продовжити', next: 'Рекомендовано', open: 'Відкрито', locked: 'Закрито'},
  doneTitle: 'Курс завершено',
  doneLead: 'Що ти тепер практикуєш:',
  nextCourse: n => `Далі: курс ${n}`,
  allCourses: 'До всіх курсів',
  repeat: 'Будь-який урок можна пройти ще раз. Глобальні досягнення й XP при цьому зберігаються.'
};

function statusOf(entry, recommended, locked) {
  if (locked) return 'locked';
  if (entry.pending) return 'pending';
  if (entry.completed) return entry.practise ? 'practise' : 'done';
  if (recommended) return 'next';
  return 'open';
}
const ICON = {done: '✓', practise: '↻', pending: '▶', next: '●', open: '', locked: '🔒'};

/** Winding road through the medallion lanes (left lane 11 %, right lane 89 %), one bend per lesson. */
function roadPath(count) {
  if (!count) return '';
  const pts = Array.from({length: count}, (_, i) => [i % 2 ? 89 : 11, (i + .5) / count * 100]);
  return 'M' + pts[0].join(' ') + pts.slice(1).map((b, i) => { const a = pts[i], mid = (a[1] + b[1]) / 2; return ` C${a[0]} ${mid},${b[0]} ${mid},${b.join(' ')}`; }).join('');
}
import {artImage} from '../design/art-v7.js';

export default function CourseRoute({catalog, store, level, start, navigate}) {
  const data = store.read();
  const list = routeEntries(catalog, data, level.number);
  const open = openLessons(catalog, data);
  const identity = courseIdentity(level.number);
  const completed = list.filter(e => e.completed).length;
  // The lesson the first-run check placed the learner at leads, then the goal's start lesson.
  const placedId = data.profile?.onboarding?.status === 'completed' ? data.profile?.placement?.lessonId : null;
  const startId = (placedId && list.some(e => e.lesson.id === placedId && !e.completed) ? placedId : null) ?? startLessonOf(data.profile);
  const startEntry = startId && list.find(e => e.lesson.id === startId && !e.completed);
  const recommendedId = startEntry?.lesson.id ?? (list.find(e => e.pending) || list.find(e => e.current) || list.find(e => !e.completed))?.lesson.id;
  const finished = list.length > 0 && completed === list.length;
  const nextLevel = catalog.levels.find(l => l.number === level.number + 1);
  return <section className="course-page" style={{'--course-main': identity.colors.main, '--course-second': identity.colors.accent}} aria-labelledby="course-page-title">
    <header className="course-page-head">
      <button className="course-page-back" onClick={() => navigate('home')}>← {TEXT.back}</button>
      {artImage(`course-${level.number}`) && <figure className="course-banner">
        <img {...artImage(`course-${level.number}`, '(max-width: 700px) 100vw, 1100px')} alt="" decoding="async" fetchPriority="high"/>
      </figure>}
      <h1 id="course-page-title">{TEXT.course} {level.number} · {level.title}</h1>
      <p className="course-page-skill">{identity.skill}</p>
      <div className="course-page-progress">
        <span className="course-corner-bar" aria-hidden="true"><span style={{width: `${list.length ? completed / list.length * 100 : 0}%`}}/></span>
        <span>{TEXT.done(completed, list.length)}</span>
      </div>
    </header>

    {finished && <section className="course-complete" aria-labelledby="course-complete-title">
      <div>
        <h2 id="course-complete-title">✓ {TEXT.doneTitle}</h2>
        <p>{TEXT.doneLead}</p>
        <ul>{(COURSE_SKILLS[level.number] || []).map(s => <li key={s}>{s}</li>)}</ul>
        <p className="course-complete-note">{TEXT.repeat}</p>
      </div>
      <div className="course-complete-actions">
        {nextLevel
          ? <button className="primary" onClick={() => navigate('course', String(nextLevel.number))}>{TEXT.nextCourse(nextLevel.number)}</button>
          : <button className="primary" onClick={() => navigate('home')}>{TEXT.allCourses}</button>}
      </div>
    </section>}

    <div className="course-path-wrap">
      <svg className="course-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={roadPath(list.length)} className="course-road-edge" vectorEffect="non-scaling-stroke"/>
        <path d={roadPath(list.length)} className="course-road-lane" vectorEffect="non-scaling-stroke"/>
      </svg>
      <ol className="course-lessons course-path">
        {list.map((entry, i) => {
          const locked = !open.has(entry.lesson.id);
          const status = statusOf(entry, entry.lesson.id === recommendedId, locked);
          return <li key={entry.lesson.id} className={`course-lesson is-${status}`} data-side={i % 2 ? 'right' : 'left'}>
            <button onClick={() => !locked && start(entry.lesson.id)} aria-disabled={locked || undefined} aria-current={entry.lesson.id === recommendedId ? 'step' : undefined}
              aria-label={`${level.number}.${i + 1}. ${entry.lesson.title}. ${TEXT.status[status]}.`}>
              <span className="course-lesson-medal" aria-hidden="true" dangerouslySetInnerHTML={{__html: lessonMedallion(objectFamily(entry.lesson), 'route-' + entry.lesson.id, identity.colors, entry.lesson.id)}}/>
              <span className="course-lesson-copy" aria-hidden="true">
                <span className="course-lesson-number">{level.number}.{i + 1}</span>
                <span className="course-lesson-title">{entry.lesson.title}</span>
                <span className="course-lesson-status">{ICON[status] && <b>{ICON[status]}</b>} {TEXT.status[status]}</span>
              </span>
            </button>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}
