// First run (V5, app/01 A02–A07): welcome, optional experience and goals, an optional
// short orientation for those who know the basics, and a recommendation. «Пропустити»
// is on every step. Nothing here awards XP or marks a lesson as passed. After the last
// step the short tour of the real interface (Tour.jsx) starts on the Courses screen.
import {startTarget} from '../personal/start-target.js';
import {useEffect, useMemo, useRef, useState} from 'react';
import AmbientToggle from './AmbientToggle.jsx';
import {startAmbient} from '../audio/ambient.js';
import {artImage} from '../design/art-v7.js';
import {EXPERIENCES, GOALS, FIRST_RUN_EXPERIENCES, FIRST_RUN_GOALS} from '../personal/profile.js';
import {placementItems, placementScore, placementAdvice, expressAdvice, UNKNOWN} from '../personal/placement.js';
import ExpressCheck from './ExpressCheck.jsx';
import {lessonMedallion} from '../design/medallions.js';
import {COURSE} from '../design/tokens.js';
import '../theme/onboarding.css';

const STEP = {welcome: 0, experience: 1, goals: 2, offer: 3, check: 4, advice: 5};
const emblem = step => lessonMedallion(['music', 'pitch', 'melody', 'pulse', 'mission', 'creative'][step], 'onboarding-' + step, COURSE[step % 6 + 1], 'onboarding-' + step);

function Orientation({audio, onDone, onSkip}) {
  const seed = useMemo(() => (Date.now() % 100000) + 1, []);
  const items = useMemo(() => placementItems(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [playing, setPlaying] = useState(null);
  const [heard, setHeard] = useState([]);
  const ticket = useRef(0);
  const item = items[index];
  // Leaving the short check silences its own sounds, then the one groove carries on.
  useEffect(() => () => { ticket.current++; audio?.stop(); startAmbient(audio); }, [audio]);
  async function listen(example) {
    const mine = ++ticket.current;
    audio?.stop();
    setPlaying(example.id);
    try {
      await audio?.prepare?.().catch(() => {});
      if (mine !== ticket.current) return;
      await audio?.playScore(example.score);
    } catch { /* the buttons stay usable; a failed sound is announced by the audio layer */ }
    if (mine !== ticket.current) return;
    setPlaying(null);
    setHeard(h => h.includes(example.id) ? h : [...h, example.id]);
  }
  function answer(id) {
    ticket.current++;
    audio?.stop();
    const next = [...answers];
    next[index] = id;
    setAnswers(next);
    setPlaying(null);
    setHeard([]);
    if (index + 1 < items.length) setIndex(index + 1);
    else onDone(placementScore(items, next));
  }
  const ready = item.examples.every(e => heard.includes(e.id));
  return <div className="orientation">
    <div className="orientation-meta"><span>Приклад {index + 1} із {items.length}</span><progress max={items.length} value={index} aria-label="Коротка перевірка"/></div>
    <h2 className="orientation-prompt">{item.prompt}</h2>
    <p className="orientation-hint">{item.hint}</p>
    {index === 0 && <p className="orientation-note">Слухай кожен приклад кнопкою, скільки потрібно. Відповідь не оцінюється як іспит.</p>}
    {item.examples.length > 1 && index === 4 && <p className="orientation-note">Приклади звучать лише тоді, коли ти натискаєш. Спершу A, потім B, або в будь-якому порядку.</p>}
    <div className="orientation-listen" role="group" aria-label="Прослухати">
      {item.examples.map(e => <button key={e.id} type="button" className={`listen-button${playing === e.id ? ' is-playing' : ''}`} aria-pressed={playing === e.id} onClick={() => listen(e)}>
        <span aria-hidden="true">{playing === e.id ? '◼' : '▶'}</span> {e.label}
      </button>)}
    </div>
    <div className="orientation-answers" role="group" aria-label="Відповідь">
      {item.options.map(o => <button key={o.id} type="button" className="secondary" disabled={!ready} onClick={() => answer(o.id)}>{o.label}</button>)}
      <button type="button" className="quiet" onClick={() => answer(UNKNOWN)}>Не знаю</button>
    </div>
    {!ready && <p className="orientation-wait" aria-live="polite">Спершу послухай {item.examples.length > 1 ? 'обидва приклади' : 'приклад'}.</p>}
    <button type="button" className="quiet orientation-stop" onClick={onSkip}>Почати з першого уроку</button>
  </div>;
}

export default function Onboarding({store, catalog, audio, onState, navigate}) {
  const [profile, setProfile] = useState(() => store.profileState());
  const [step, setStep] = useState(() => Math.min(profile.onboarding.step, STEP.offer));
  const [advice, setAdvice] = useState(null);
  const [error, setError] = useState('');
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({preventScroll: true}); window.scrollTo(0, 0); }, [step]);

  function save(next) {
    if (!store.saveProfile(next)) { setError(store.error() || 'Не вдалося зберегти відповіді.'); return false; }
    setProfile(next); setError(''); onState(); return true;
  }
  function go(nextStep, patch = {}) {
    const stored = Math.min(nextStep, STEP.offer);
    if (save({...profile, ...patch, onboarding: {status: 'in-progress', step: stored}})) setStep(nextStep);
  }
  function finish(status, target = null) {
    const next = {...profile, onboarding: {status, step: 0}, tour: 'pending'};
    if (!save(next)) return;
    if (target) { navigate('course', String(target)); return; }
    // The chosen goal decides where the first run ends (FINAL V8): harmony opens the chord trainer,
    // exploring opens «Відкриття → Музика»; rhythm and ear go to the course map, where the start
    // lesson (1.2 or 1.1) is open and highlighted.
    const goal = status === 'completed' ? startTarget(next.goals) : null;
    if (goal?.kind === 'route') {
      // The tour waits until the course map is opened, so the chosen space stays on screen.
      try { sessionStorage.setItem('ear-tour-deferred', '1'); } catch { /* private mode */ }
      navigate(...goal.route);
    } else navigate('home');
  }
  function afterExperience() {
    go(STEP.goals);
  }
  function afterGoals() {
    if (profile.experience === 'new') finish('completed');
    else go(STEP.offer);
  }
  const expert = profile.experience === 'experienced';
  function orientationDone(skills) {
    const result = (expert ? expressAdvice : placementAdvice)(skills, catalog.lessons);
    const next = {...profile, placement: {at: new Date().toISOString(), skills, lessonId: result.lessonId}};
    save(next);
    setAdvice(result);
    setStep(STEP.advice);
  }

  const total = profile.experience === 'new' ? 2 : 5;
  const position = Math.min(step, total);
  const skip = <button type="button" className="quiet" onClick={() => finish('skipped')}>Пропустити</button>;
  const titles = {
    [STEP.welcome]: 'EarTrainingApp',
    [STEP.experience]: 'З чого почнемо?',
    [STEP.goals]: 'Що хочеш розвинути?',
    [STEP.offer]: expert ? 'Експрес-діагностика слуху' : 'Хочеш перевірити, з чого зручніше почати?',
    [STEP.check]: expert ? 'Експрес-діагностика слуху' : 'Коротка перевірка',
    [STEP.advice]: advice ? `Радимо почати з уроку «${catalog.getLesson(advice.lessonId)?.title}»` : ''
  };
  const recommended = advice && catalog.getLesson(advice.lessonId);

  return <section className="onboarding-screen v5-onboarding" aria-labelledby="onboarding-title">
    <div className="onboarding-top">
      <span className="eyebrow">{step === STEP.welcome ? 'Вітаємо' : `Знайомство · ${position} / ${total}`}</span>
      {skip}
    </div>
    {step === STEP.welcome && <div className="welcome-stage">
      <img className="onboarding-room welcome-art" {...artImage('onboarding-welcome', '(max-width: 700px) 100vw, 860px')} alt="Рояль у світлій залі, над ним золоті звукові хвилі" decoding="async" fetchPriority="high"/>
      <span className="welcome-note n1" aria-hidden="true">♪</span><span className="welcome-note n2" aria-hidden="true">♫</span><span className="welcome-note n3" aria-hidden="true">♩</span>
    </div>}
    {step !== STEP.check && step !== STEP.welcome && <div className="onboarding-art onboarding-emblem" aria-hidden="true" dangerouslySetInnerHTML={{__html: emblem(step)}}/>}
    <h1 id="onboarding-title" ref={heading} tabIndex={-1}>{titles[step]}</h1>

    {step === STEP.welcome && <>
      <p className="onboarding-lead">Ласкаво просимо у світ живого музичного слуху.</p>
      <p className="onboarding-sub">Шість курсів, музика з нот, ігри й власна майстерня — усе, щоб слухати уважніше й чути більше.</p>
      <ul className="welcome-chips" aria-label="Можливості"><li>Слухай</li><li>Відкривай</li><li>Створюй</li></ul>
      <div className="actions onboarding-actions">
        <button type="button" className="primary" onClick={() => { startAmbient(audio); go(STEP.experience); }}>Почати</button>
        <button type="button" className="secondary" onClick={() => { if (save({...profile, onboarding: {status: 'skipped', step: 0}})) navigate('profile', 'settings'); }}>Відновити з резервної копії</button>
      </div>
    </>}

    {step === STEP.experience && <>
      <div className="personal-options" role="radiogroup" aria-label="Музичний досвід">
        {FIRST_RUN_EXPERIENCES.map(id => <button type="button" role="radio" key={id} aria-checked={profile.experience === id} onClick={() => setProfile({...profile, experience: id})}>{EXPERIENCES[id]}</button>)}
      </div>
      <p className="onboarding-note">Це лише орієнтир. Відповідь нічого не закриває й не зараховує.</p>
      <div className="actions onboarding-actions"><button type="button" className="primary" onClick={afterExperience}>Далі</button></div>
    </>}

    {step === STEP.goals && <>
      <p className="onboarding-note">Можна обрати кілька або жодної.</p>
      <div className="personal-options" role="group" aria-label="Що хочеш розвинути">
        {FIRST_RUN_GOALS.map(id => {
          const on = profile.goals.includes(id);
          const goals = on ? profile.goals.filter(g => g !== id) : [...profile.goals.filter(g => FIRST_RUN_GOALS.includes(g)), id];
          return <button type="button" key={id} aria-pressed={on} onClick={() => setProfile({...profile, goals: goals.length ? goals : ['pleasure']})}>{GOALS[id]}</button>;
        })}
      </div>
      <div className="actions onboarding-actions">
        <button type="button" className="quiet" onClick={() => setStep(STEP.experience)}>Назад</button>
        <button type="button" className="primary" onClick={afterGoals}>Далі</button>
      </div>
    </>}

    {step === STEP.offer && <>
      <p className="onboarding-lead">{expert ? 'Чотири живі завдання: інтервал, акорд, лад і мелодична пам’ять на клавішах. Хвилина — і ми підкажемо, з чого почати.' : 'Вісім коротких прикладів допоможуть підказати точку входу. Без балів і без XP.'}</p>
      <div className="actions onboarding-actions">
        <button type="button" className="secondary" onClick={() => finish('completed', 1)}>Почати з першого уроку</button>
        <button type="button" className="primary" onClick={() => setStep(STEP.check)}>{expert ? 'Почати діагностику' : 'Коротка перевірка'}</button>
      </div>
    </>}

    {step === STEP.check && (expert
      ? <ExpressCheck audio={audio} onDone={orientationDone} onSkip={() => finish('completed', 1)}/>
      : <Orientation audio={audio} onDone={orientationDone} onSkip={() => finish('completed', 1)}/>)}

    {step === STEP.advice && advice && <>
      <p className="onboarding-lead">{advice.reason}</p>
      <p className="onboarding-note">{advice.note} Жоден урок не зараховано автоматично.</p>
      <div className="actions onboarding-actions">
        <button type="button" className="secondary" onClick={() => finish('completed', 1)}>Почати спочатку</button>
        <button type="button" className="primary" onClick={() => finish('completed', recommended?.level || 1)}>Перейти до курсу</button>
      </div>
    </>}

    {step !== STEP.welcome && step !== STEP.check && <div className="onboarding-music"><AmbientToggle audio={audio}/></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {step !== STEP.check && <p className="local-profile-note">Усе зберігається лише на цьому пристрої. Відповіді можна змінити в профілі.</p>}
  </section>;
}
