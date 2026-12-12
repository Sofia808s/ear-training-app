// Interface preferences (inside the profile) and one-time hints. No AI, no voice.
import {useEffect, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {preferences} from '../personal/preferences.js';
import {ambientEnabled, setAmbientEnabled} from '../audio/ambient.js';
import {readDaily, setReminder, REMINDER_TIMES, GOAL_CHOICES, setGoalMinutes, goalMinutes, resetDays} from '../personal/daily.js';
import '../course-map/daily-plate.css';
import LanguageSwitch from './LanguageSwitch.jsx';
import {PATREON_URL, supportAvailable} from '../core/support.js';

const NOTIFY = typeof Notification !== 'undefined';
const permissionText = state => state === 'granted' ? 'Сповіщення дозволено: нагадування прийде, якщо застосунок відкритий у фоні.'
  : state === 'denied' ? 'Сповіщення заборонено в браузері. Нагадаємо м\'яко всередині застосунку, щойно ти його відкриєш.'
  : !NOTIFY ? 'Цей браузер не показує сповіщень. Нагадаємо м\'яко всередині застосунку, щойно ти його відкриєш.'
  : 'Без дозволу на сповіщення нагадаємо м\'яко всередині застосунку, щойно ти його відкриєш.';

/** «Щоденні нагадування»: on/off, one of three times; the browser is asked for permission once, on turning it on. */
function ReminderCard() {
  const [reminder, setState] = useState(() => readDaily().reminder);
  const [permission, setPermission] = useState(() => NOTIFY ? Notification.permission : 'unsupported');
  async function toggle(on) {
    setState(setReminder({on}));
    if (on && NOTIFY && Notification.permission === 'default') {
      try { setPermission(await Notification.requestPermission()); } catch { setPermission(Notification.permission); }
    }
  }
  const [goal, setGoal] = useState(() => goalMinutes());
  return <fieldset className="settings-card"><legend>Мета дня й нагадування</legend>
    <div className="goal-choice">
      <span id="goal-choice-label">Мета дня</span>
      <div className="goal-choices" role="radiogroup" aria-labelledby="goal-choice-label">
        {GOAL_CHOICES.map(n => <button key={n} type="button" role="radio" aria-checked={goal === n} onClick={() => { setGoalMinutes(n); setGoal(n); }}>{n} хв</button>)}
      </div>
    </div>
    <label className="settings-switch"><input type="checkbox" checked={reminder.on} onChange={e => toggle(e.target.checked)}/>
      <span>Нагадувати про {goal} хвилин музики</span></label>
    {reminder.on && <>
      <div className="reminder-times" role="radiogroup" aria-label="Час нагадування">
        {REMINDER_TIMES.map(r => <button key={r.time} type="button" role="radio" aria-checked={reminder.time === r.time} onClick={() => setState(setReminder({time: r.time, lastShown: null}))}>{r.time} {r.label}</button>)}
      </div>
      <p className="reminder-note">{permissionText(permission)} Якщо мету дня вже виконано, нагадування не з'явиться.</p>
    </>}
  </fieldset>;
}

/**
 * «Скинути прогрес»: a quiet button, then a confirmation dialog. Clears the lessons (and their XP and
 * awards, which are counted from them) and the days of the streak; the name, settings, own melodies
 * and favourites stay, so a fresh start does not wipe the person's own work.
 */
function ResetCard({store, onReset}) {
  const dialog = useRef(null);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    if (!open && d.open) d.close();
  }, [open]);
  function confirm() {
    const result = store.resetProgress({confirmed: true});
    if (!result?.ok) { setMessage(result?.error || 'Не вдалося скинути прогрес.'); setOpen(false); return; }
    resetDays();
    setOpen(false);
    setMessage('Прогрес очищено. Можна починати з чистого аркуша.');
    onReset?.();
  }
  return <fieldset className="settings-card settings-reset"><legend>Скинути прогрес</legend>
    <p className="settings-note">Почати навчання з нуля на цьому пристрої. Ім’я, налаштування, власні мелодії й обране залишаться.</p>
    <button type="button" className="secondary settings-reset-button" onClick={() => { setMessage(''); setOpen(true); }}>Скинути прогрес</button>
    {message && <p role="status">{message}</p>}
    <dialog ref={dialog} className="settings-reset-dialog" aria-labelledby="reset-dialog-title" aria-describedby="reset-dialog-text" onClose={() => setOpen(false)} onCancel={() => setOpen(false)}>
      <h3 id="reset-dialog-title">Скинути прогрес?</h3>
      <p id="reset-dialog-text">Ти впевнений(а), що хочеш очистити прогрес уроків, серію днів та нагороди?</p>
      <p className="settings-note">Повернути їх можна лише з резервної копії.</p>
      <div className="actions">
        <button type="button" className="quiet" autoFocus onClick={() => setOpen(false)}>Скасувати</button>
        <button type="button" className="primary danger" onClick={confirm}>Так, скинути</button>
      </div>
    </dialog>
  </fieldset>;
}

/** Interface preferences shown inside the profile's «Налаштування» tab:
 *  one-time hints (theme and language choices return when complete). Sound, motion and backup stay in the profile form. */
export default function InterfacePreferences({onState, onTour, store, onReset}) {
  const [volume, setVolume] = useState(() => store?.profileState?.().volume ?? .24);
  function changeVolume(value) {
    setVolume(value);
    const p = store?.profileState?.();
    if (p && store.saveProfile({...p, volume: value})) onState?.();
  }
  const [prefs, setPrefs] = useState(preferences.read());
  const [message, setMessage] = useState('');
  const [ambient, setAmbient] = useState(() => ambientEnabled());
  const save = fn => { fn(); setPrefs({...preferences.read()}); onState?.(); };
  const THEME_CARDS = [['light', 'Світла', 'Тепла слонова кістка й лаванда'], ['dark', 'Темна', 'Вечірній концертний зал']];
  return <section className="interface-preferences settings-cozy" aria-labelledby="interface-preferences-title">
    <h2 id="interface-preferences-title">Налаштування</h2>
    <p className="settings-lead">Підлаштуй застосунок під себе: вигляд, звук і підказки.</p>
    <div className="settings-cards">
      <fieldset className="settings-card"><legend>Тема</legend>
        <div className="theme-choices" role="radiogroup" aria-label="Тема">
          {THEME_CARDS.map(([id, title, text]) => <button key={id} type="button" role="radio" aria-checked={prefs.theme === id} className={`theme-card theme-${id}`} onClick={() => save(() => preferences.setTheme(id))}>
            <span className="theme-swatch" aria-hidden="true"><i/><i/><i/></span>
            <strong>{title}</strong><small>{text}</small>
          </button>)}
        </div>
      </fieldset>
      <fieldset className="settings-card"><legend>Звук</legend>
        <label className="settings-switch"><input type="checkbox" checked={ambient} onChange={e => { setAmbientEnabled(e.target.checked); setAmbient(e.target.checked); }}/>
          <span>Тиха фонова музика у вступі й турі</span></label>
        {store && <label className="settings-volume">Гучність інструмента
          <input type="range" min=".05" max=".8" step=".01" value={volume} onChange={e => changeVolume(Number(e.target.value))} aria-valuetext={`${Math.round(volume / .8 * 100)}%`}/>
          <output>{Math.round(volume / .8 * 100)}%</output></label>}
      </fieldset>
      <ReminderCard/>
      <fieldset className="settings-card"><legend>Мова</legend>
        <LanguageSwitch/>
      </fieldset>
      <fieldset className="settings-card"><legend>Тур і підказки</legend>
        {onTour && <button type="button" className="secondary" onClick={onTour}>Пройти тур знову</button>}
        <button type="button" className="secondary" onClick={() => { save(() => preferences.resetHints()); setMessage(t('settings.hintsReset')); }}>{t('settings.showHints')}</button>
        {message && <p role="status">{message}</p>}
      </fieldset>
      {store?.resetProgress && <ResetCard store={store} onReset={onReset}/>}
    </div>
    {supportAvailable() && <p className="settings-support">
      <span>Ear to Ear безкоштовний і без реклами.</span>{' '}
      <a href={PATREON_URL} target="_blank" rel="noopener noreferrer">Підтримати на Patreon</a>
    </p>}
  </section>;
}

/** A one-time hint: shown until closed, never again (unless hints are reset in settings). */
export function OneTimeHint({id, children}) {
  const [hidden, setHidden] = useState(preferences.hintSeen(id));
  if (hidden) return null;
  return <aside className="one-time-hint" role="note">
    <span>{children}</span>
    <button className="quiet" aria-label={t('settings.closeHint')} onClick={() => { preferences.markHint(id); setHidden(true); }}>×</button>
  </aside>;
}
