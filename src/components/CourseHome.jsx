// «Курси»: the home screen of the product (V5, app/01 §3).
// A compact continue band, then six musical corners in course order (3×2 on desktop,
// two columns on a tablet, compact rows on a phone). Each corner is one button that opens
// the course; there is no second «Відкрити» inside the card and no fantasy island.
// When all 60 lessons are done the band becomes the programme summary.
import {courseMapState} from '../course-map/model.js';
import {courseIdentity} from '../design/courses.js';
import {rewards} from '../personal/rewards.js';
import {formatNumber, currentLanguage} from '../i18n/index.js';
import {goalCourses, GOALS} from '../personal/profile.js';
import {openLessons} from '../course-map/unlock.js';
import {startTarget} from '../personal/start-target.js';
import {progressFor} from '../personal/statistics.js';
import FestivalCard from './FestivalCard.jsx';
import DailyPlate from './DailyPlate.jsx';
import LanguageSwitch from './LanguageSwitch.jsx';
import '../course-map/course-home.css';

/** Goal names in the nominative, for the recommendation line on the home page. */
const GOAL_NAMES = {
  ear: {uk: 'музичний слух', en: 'Musical ear'}, rhythm: {uk: 'ритм', en: 'Rhythm'},
  memory: {uk: 'мелодична пам’ять', en: 'Melodic memory'}, harmony: {uk: 'гармонія', en: 'Harmony'},
  school: {uk: 'підготовка до іспиту', en: 'Exam preparation'}, instrument: {uk: 'гра на інструменті', en: 'Playing an instrument'},
  improv: {uk: 'імпровізація', en: 'Improvisation'}, discovery: {uk: 'загальний розвиток', en: 'General growth'},
  pleasure: {uk: 'музика для себе', en: 'Music for yourself'}, explore: {uk: 'вільно досліджувати музику', en: 'Exploring music freely'}
};

const TEXT = {
  title: 'Курси',
  subtitle: 'Твоя музична подорож',
  course: 'Курс',
  lessons: (done, total) => `${done} із ${total} уроків`,
  begin: 'Почати перший урок',
  start: 'Почати урок',
  resume: 'Продовжити',
  next: 'Наступний урок',
  current: 'Зараз тут',
  done: 'Завершено',
  xp: 'XP навчального досвіду',
  programme: 'Програму завершено',
  programmeText: 'Усі шість курсів пройдено. Повторюй уроки, тренуйся в тренажері й відкривай нову музику.',
  medals: 'Колекція медальйонів',
  stats: 'Статистика',
  trainer: 'Тренажер'
};

function ContinueBand({course, lesson, resuming, fresh, start}) {
  const identity = courseIdentity(course.number);
  const label = resuming ? TEXT.resume : fresh ? TEXT.begin : TEXT.start;
  return <section className="courses-band" style={{'--course-main': identity.colors.main, '--course-second': identity.colors.accent}} aria-labelledby="courses-band-title">
    <div className="courses-band-copy">
      <span className="courses-band-eyebrow">{TEXT.course} {course.number} · {course.title}</span>
      <h2 id="courses-band-title">{lesson.title}</h2>
    </div>
    <div className="courses-band-progress">
      <span className="course-corner-bar" aria-hidden="true"><span style={{width: `${course.total ? course.completed / course.total * 100 : 0}%`}}/></span>
      <small>{TEXT.lessons(course.completed, course.total)}</small>
    </div>
    <button className="primary courses-band-action" onClick={() => start(lesson.id)}>{label}</button>
  </section>;
}

/** The start the learner's own goal points at: a bright card with one clear action. */
function StartBand({target, start, navigate}) {
  const go = () => (target.kind === 'lesson' ? start(target.lesson) : navigate(...target.route));
  return <section className="courses-band start-band" aria-labelledby="start-band-title">
    <div className="courses-band-copy">
      <span className="courses-band-eyebrow">★ Рекомендовано для твоєї мети</span>
      <h2 id="start-band-title">{target.title}</h2>
      <p>{target.why}.</p>
    </div>
    <button className="primary courses-band-action" onClick={go}>{target.kind === 'lesson' ? 'Почати' : 'Відкрити'}</button>
  </section>;
}

function ProgrammeBand({navigate}) {
  return <section className="courses-band courses-band-complete" aria-labelledby="courses-band-title">
    <div className="courses-band-copy">
      <span className="courses-band-eyebrow">60 / 60</span>
      <h2 id="courses-band-title">{TEXT.programme}</h2>
      <p>{TEXT.programmeText}</p>
    </div>
    <div className="courses-band-links">
      <button className="secondary" onClick={() => navigate('profile', 'achievements')}>{TEXT.medals}</button>
      <button className="secondary" onClick={() => navigate('profile', 'stats')}>{TEXT.stats}</button>
      <button className="primary" onClick={() => navigate('explore', 'trainer')}>{TEXT.trainer}</button>
    </div>
  </section>;
}

function CourseCorner({course, index, navigate, recommended}) {
  const identity = courseIdentity(course.number);
  const status = course.done ? TEXT.done : course.current ? TEXT.current : '';
  return <li>
    <button className={`course-corner${recommended ? ' is-recommended' : ''}${course.current ? ' is-current' : ''}${course.done ? ' is-done' : ''}`}
      style={{'--course-main': identity.colors.main, '--course-second': identity.colors.accent}}
      aria-current={course.current ? 'step' : undefined}
      aria-label={`${TEXT.course} ${course.number}. ${course.title}. ${TEXT.lessons(course.completed, course.total)}.${status ? ' ' + status + '.' : ''}${recommended ? ' Рекомендовано для твоєї мети.' : ''}`}
      onClick={() => navigate('course', String(course.number))}>
      <span className="course-corner-art" data-art={identity.art.kind} aria-hidden="true">
        <img src={identity.art.src} alt="" width={identity.art.width} height={identity.art.height} loading={index < 3 ? 'eager' : 'lazy'} decoding="async" draggable="false"/>
        {recommended && <span className="course-corner-recommended">★ Рекомендовано для твоєї мети</span>}
        {status && !recommended && <span className="course-corner-status">{course.done ? '✓ ' : ''}{status}</span>}
      </span>
      <span className="course-corner-copy" aria-hidden="true">
        <span className="course-corner-number">{TEXT.course} {course.number}</span>
        <span className="course-corner-title">{course.title}</span>
        <span className="course-corner-skill">{identity.skill}</span>
        <span className="course-corner-progress">
          <span className="course-corner-bar"><span style={{width: `${course.total ? course.completed / course.total * 100 : 0}%`}}/></span>
          <small>{TEXT.lessons(course.completed, course.total)}</small>
        </span>
      </span>
    </button>
  </li>;
}

export default function CourseHome({store, catalog, start, navigate, now}) {
  const data = store.read();
  const view = courseMapState(catalog, data);
  const lesson = view.current ? catalog.getLesson(view.current) : null;
  const course = view.courses.find(c => c.current);
  const xp = rewards(data, catalog, now).xp;
  const finished = view.total > 0 && view.completed === view.total;
  // Start recommendation from the goals chosen in the first run: the first matching course
  // whose first lesson is already open; otherwise the plain way in (course 1) is kept.
  const profile = store.profileState?.() || {goals: []};
  const open = openLessons(catalog, data);
  const wanted = goalCourses(profile.goals).find(n => view.courses.find(c => c.number === n && !c.done));
  const wantedOpen = wanted && (() => { const first = catalog.lessons.find(l => l.level === wanted); return Boolean(first && open.has(first.id)); })();
  const goalCourse = wanted;
  // The card to highlight: the first goal course that is already open to start (profile goals only).
  const target = profile.onboarding?.status === 'completed' ? startTarget(profile.goals) : null;
  const targetDone = target?.kind === 'lesson' && Boolean(progressFor(data, target.lesson)?.completed);
  const showStart = Boolean(target) && !targetDone && view.completed === 0;
  const recommendedCourse = showStart && target.kind === 'lesson' ? catalog.lessons.find(l => l.id === target.lesson)?.level ?? null : null;
  const goalTitle = wanted && view.courses.find(c => c.number === wanted)?.title;
  const onlyExplore = profile.goals.length === 1 && profile.goals[0] === 'explore';
  // V15: «Твоя мета: гармонія — тобі пасує Курс 4» / «Your focus: Harmony — Course 4 is your best match».
  const english = currentLanguage() === 'en';
  const goalIds = profile.goals.filter(g => GOAL_NAMES[g]);
  const goalLine = english
    ? `Your focus: ${goalIds.map(g => GOAL_NAMES[g].en).join(', ')} — Course ${goalCourse} is your best match:`
    : `${goalIds.length > 1 ? 'Твої цілі' : 'Твоя мета'}: ${goalIds.map(g => GOAL_NAMES[g].uk).join(', ')} — ${goalIds.length > 1 ? 'їм' : 'тобі'} пасує Курс ${goalCourse}`;
  return <section className="courses-home" aria-labelledby="courses-title">
    <header className="courses-head">
      <div>
        <h1 id="courses-title">{TEXT.title}</h1>
        <p>{TEXT.subtitle}</p>
      </div>
      <div className="courses-head-side">
        <LanguageSwitch compact/>
        {xp > 0 && <span className="courses-xp"><strong>{formatNumber(xp)}</strong> <small>{TEXT.xp}</small></span>}
      </div>
    </header>
    <DailyPlate now={now} navigate={navigate}/>
    <FestivalCard navigate={navigate} now={now}/>
    {finished ? <ProgrammeBand navigate={navigate}/> : showStart ? <StartBand target={target} start={start} navigate={navigate}/> : lesson && course &&
      <ContinueBand course={course} lesson={lesson} resuming={course.resuming && course.recommended === lesson.id} fresh={view.completed === 0} start={start}/>}
    {onlyExplore && <p className="goal-hint">Твоя мета: вільно досліджувати музику — зазирни у розділ «Відкриття» або почни з першого уроку. <button type="button" className="quiet" onClick={() => navigate('explore')}>До Відкриття</button></p>}
    {!onlyExplore && goalCourse && goalCourse !== course?.number && <p className="goal-hint">{wantedOpen
      ? <>{goalLine} <strong>«{goalTitle}»</strong>. <button type="button" className="quiet" onClick={() => navigate('course', String(goalCourse))}>{english ? 'Open the course' : 'Відкрити курс'}</button></>
      : <>{goalLine} <strong>«{goalTitle}»</strong>. {english ? 'You will reach it in order; start with your current course.' : 'Туди ти дійдеш по порядку, а починати варто з поточного курсу.'}</>}</p>}
    <ol className="course-corners" aria-label={TEXT.title}>
      {view.courses.map((c, i) => <CourseCorner key={c.number} course={c} index={i} navigate={navigate} recommended={recommendedCourse === c.number}/>)}
    </ol>
  </section>;
}
