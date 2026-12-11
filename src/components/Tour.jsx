// Short tour of the real interface (V5, app/01 A08): four or five steps on the actual navigation,
// one highlight at a time, «Далі» and «Пропустити» on every step. It starts no assessment
// and creates no progress. The last step shows how a lesson pauses and resumes, on a
// silent temporary example. It can be repeated from Profile → Налаштування → «Як користуватися».
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import '../theme/onboarding.css';

const ALL_STEPS = [
  {target: 'courses', title: 'Курси', text: 'Тут ти навчаєшся крок за кроком: шість курсів, кожен урок має історію, лабораторію й практику.'},
  {target: 'explore', title: 'Відкриття', text: 'Музика, ігри, тренажер і експерименти. Відкриття доступне завжди, незалежно від курсів.'},
  {target: 'festival', title: 'Фестиваль', text: 'Тимчасова святкова подорож вечорами. З’являється лише тоді, коли фестиваль доступний.'},
  {target: 'profile', title: 'Профіль', text: 'Тут прогрес, рекорди, твої роботи й налаштування.'},
  {target: null, title: 'Урок', text: 'Можеш зупинити й продовжити з того самого місця.'}
];

function LessonDemo() {
  const [paused, setPaused] = useState(false);
  return <div className="tour-demo" aria-label="Тимчасовий приклад, без звуку">
    <div className="tour-demo-bar">
      <button type="button" className="tour-demo-pause" aria-pressed={paused} onClick={() => setPaused(p => !p)}>
        <span aria-hidden="true">{paused ? '▶' : '❚❚'}</span> {paused ? 'Продовжити' : 'Пауза'}
      </button>
      <span className="tour-demo-progress"><span className={paused ? 'is-paused' : ''}/></span>
    </div>
    <p className="tour-demo-state" aria-live="polite">{paused ? 'Зупинено. Наступне натискання продовжить з цього місця.' : 'Йде приклад уроку.'}</p>
  </div>;
}

// The festival step is shown only when the festival is actually in the navigation.
const hasTarget = target => !target || target !== 'festival' || Boolean(document.querySelector('.app-nav-item[data-nav-id="festival"]'));

export default function Tour({onClose}) {
  const [STEPS] = useState(() => ALL_STEPS.filter(step => hasTarget(step.target)));
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState(null);
  const card = useRef(null);
  const step = STEPS[index];

  useLayoutEffect(() => {
    function measure() {
      if (!step.target) { setBox(null); return; }
      const items = [...document.querySelectorAll('.app-nav-item')];
      const el = items.find(b => b.dataset.navId === step.target);
      const r = el?.getBoundingClientRect();
      setBox(r && r.width ? {x: r.left, y: r.top, w: r.width, h: r.height} : null);
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [step]);
  useEffect(() => { card.current?.querySelector('h2')?.focus({preventScroll: true}); }, [index]);
  useEffect(() => {
    const key = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const next = () => index + 1 < STEPS.length ? setIndex(index + 1) : onClose();
  const pad = 6;
  const narrow = typeof window !== 'undefined' && window.innerWidth < 900;
  let style = {};
  if (box) style = narrow
    ? {left: 16, right: 16, bottom: window.innerHeight - box.y + 14}
    : {left: box.x + box.w + 18, top: Math.max(16, Math.min(box.y - 10, window.innerHeight - 260))};
  return <div className="tour-layer" role="dialog" aria-modal="true" aria-labelledby="tour-title">
    {box ? <div className="tour-spot" style={{left: box.x - pad, top: box.y - pad, width: box.w + pad * 2, height: box.h + pad * 2}}/> : <div className="tour-dim"/>}
    <div className={`tour-card${box ? '' : ' is-centered'}`} style={style} ref={card}>
      <span className="tour-count">{index + 1} / {STEPS.length}</span>
      <h2 id="tour-title" tabIndex={-1}>{step.title}</h2>
      <p>{step.text}</p>
      {!step.target && <LessonDemo/>}
      <div className="tour-actions">
        <button type="button" className="quiet" onClick={onClose}>Пропустити</button>
        <button type="button" className="primary" onClick={next}>{index + 1 < STEPS.length ? 'Далі' : 'Готово'}</button>
      </div>
    </div>
  </div>;
}
