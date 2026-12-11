// Tour of the real interface: every step opens the actual screen and a small floating bubble with an
// arrow points at the exact card or button it talks about. There is no bottom panel. After the last
// step the Profile item winks with «Заглянь у свій профіль» until it is clicked (ProfileWink).
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {startAmbient, fadeOutAmbient} from '../audio/ambient.js';
import {bubbleCandidates, pickSpot} from './tour-placement.js';
import '../theme/onboarding.css';

const ALL_STEPS = [
  {id: 'courses', route: ['home'], target: ['.start-band', '.courses-band', '.course-corner'], title: 'Мапа курсів', text: 'Шість курсів. Обери картку й мандруй уроками по черзі.'},
  {id: 'explore', route: ['explore'], target: ['.explore-entry'], title: 'Відкриття', text: 'Музика, ігри, тренажер і майстерня: тут завжди відкрито.'},
  {id: 'festival', route: ['festival'], needsNav: 'festival', target: ['.fest-scenes', '.fest-hero-star'], title: 'Фестиваль', text: 'Три святкові концерти: кожна зіграна дія засвічує промінь зірки.'},
  {id: 'settings', route: ['profile', 'settings'], target: ['.profile-settings-open .theme-choices', '.profile-gear'], title: 'Налаштування', text: 'Тема, звук і мова. Тут же можна пройти тур знову.'}
];
const WINK_KEY = 'ear-training-profile-wink';
export const winkPending = (storage = globalThis.localStorage) => { try { return storage?.getItem(WINK_KEY) === '1'; } catch { return false; } };
const setWink = (on, storage = globalThis.localStorage) => { try { if (on) storage?.setItem(WINK_KEY, '1'); else storage?.removeItem(WINK_KEY); } catch { /* private mode */ } };

const findTarget = selectors => { for (const s of selectors) { const el = document.querySelector(s); if (el && el.getBoundingClientRect().width) return el; } return null; };

/** Where the bubble sits: below the target when there is room, otherwise above; the arrow points at its centre. */
export function bubblePlacement(rect, view, size = {w: 300, h: 150}) {
  const margin = 14, gap = 16;
  const below = rect.bottom + gap + size.h + margin <= view.h;
  const top = below ? rect.bottom + gap : Math.max(margin, rect.top - gap - size.h);
  const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - size.w / 2, view.w - size.w - margin));
  const arrow = Math.max(22, Math.min(rect.left + rect.width / 2 - left, size.w - 22));
  return {top, left, arrow, side: below ? 'below' : 'above'};
}

const controlRects = target => [...document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="radio"], [role="button"]')]
  .filter(el => !el.closest('.tour-layer') && !el.closest('.wink-bubble') && !(target && (target === el || target.contains(el) || el.contains(target))))
  .map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);

export default function Tour({onClose, audio, navigate}) {
  const [steps, setSteps] = useState(ALL_STEPS.filter(s => !s.needsNav));
  useLayoutEffect(() => { setSteps(ALL_STEPS.filter(s => !s.needsNav || document.querySelector(`.app-nav-item[data-nav-id="${s.needsNav}"]`))); }, []);
  const [index, setIndex] = useState(0);
  const [place, setPlace] = useState(null);
  const bubble = useRef(null);
  const step = steps[Math.min(index, steps.length - 1)];

  useEffect(() => { document.documentElement.setAttribute('data-tour', ''); return () => document.documentElement.removeAttribute('data-tour'); }, []);
  useEffect(() => { startAmbient(audio); return () => { fadeOutAmbient(audio); }; }, [audio]);
  useEffect(() => { if (navigate && step.route) navigate(...step.route); }, [step, navigate]);
  useEffect(() => {
    let frame = 0, tries = 0;
    function measure() {
      const el = findTarget(step.target);
      if (!el) { if (tries++ < 20) frame = setTimeout(measure, 120); else setPlace(null); return; }
      el.scrollIntoView?.({block: 'center', behavior: 'instant'});
      const r = el.getBoundingClientRect();
      const size = {w: Math.min(300, window.innerWidth - 28), h: bubble.current?.offsetHeight || 150};
      const rect = {left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom, right: r.right};
      const spot = pickSpot(bubbleCandidates(rect, {w: window.innerWidth, h: window.innerHeight}, size), size, controlRects(el)) ?? bubblePlacement(r, {w: window.innerWidth, h: window.innerHeight}, size);
      setPlace({rect, ...spot, width: size.w});
    }
    setPlace(null); measure();
    const again = () => { tries = 0; measure(); };
    window.addEventListener('resize', again);
    return () => { clearTimeout(frame); window.removeEventListener('resize', again); };
  }, [step]);
  useEffect(() => { bubble.current?.querySelector('h2')?.focus({preventScroll: true}); }, [index]);
  useEffect(() => { const key = e => { if (e.key === 'Escape') finish(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });

  function finish() { setWink(true); navigate?.('home'); onClose(); }
  const next = () => index + 1 < steps.length ? setIndex(index + 1) : finish();
  const style = place ? {top: place.top, left: place.left, width: place.width, '--arrow': `${place.arrow}px`} : {left: 14, right: 14, bottom: 96};
  return <div className="tour-layer" role="dialog" aria-modal="true" aria-labelledby="tour-title">
    {place && <div className="tour-spot is-ring" style={{left: place.rect.left - 6, top: place.rect.top - 6, width: place.rect.width + 12, height: place.rect.height + 12}}/>}
    <div className={`tour-bubble${place ? ` is-${place.side}` : ' is-floating'}`} style={style} ref={bubble}>
      <span className="tour-count">{index + 1} / {steps.length}</span>
      <h2 id="tour-title" tabIndex={-1}>{step.title}</h2>
      <p>{step.text}</p>
      <div className="tour-actions">
        <button type="button" className="quiet" onClick={finish}>Пропустити</button>
        <button type="button" className="primary" onClick={next}>{index + 1 < steps.length ? 'Далі' : 'Готово'}</button>
      </div>
    </div>
  </div>;
}

/** After the tour the Profile item winks with a short hint; one click on it ends the wink for good. */
export function ProfileWink({active, onDone}) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    if (!active) return undefined;
    const el = document.querySelector('.app-nav-item[data-nav-id="profile"]');
    if (!el) return undefined;
    el.classList.add('is-winking');
    const r = el.getBoundingClientRect();
    setPos({left: r.left + r.width / 2, top: r.top, right: r.right});
    const done = () => { setWink(false); onDone(); };
    el.addEventListener('click', done, {once: true});
    return () => { el.classList.remove('is-winking'); el.removeEventListener('click', done); };
  }, [active, onDone]);
  if (!active || !pos) return null;
  const narrow = window.innerWidth < 900;
  const style = narrow ? {left: Math.max(14, Math.min(pos.left - 130, window.innerWidth - 274)), bottom: window.innerHeight - pos.top + 12} : {left: pos.right + 14, top: pos.top};
  return <div className={`wink-bubble ${narrow ? 'is-above' : 'is-side'}`} style={style} role="status"><b>Заглянь у свій профіль</b><span>Там твої нагороди й налаштування.</span></div>;
}
