// Interface preferences (inside the profile) and one-time hints. No AI, no voice.
import {useState} from 'react';
import {t} from '../i18n/index.js';
import {preferences} from '../personal/preferences.js';
import {unlockAll, setUnlockAll} from '../course-map/unlock.js';
import {ambientEnabled, setAmbientEnabled} from '../audio/ambient.js';
import {MUSIC_CHANNEL} from '../music/registry.js';
import {readDaily, setReminder, REMINDER_TIMES} from '../personal/daily.js';
import '../course-map/daily-plate.css';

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
  return <fieldset className="settings-card"><legend>Щоденні нагадування</legend>
    <label className="settings-switch"><input type="checkbox" checked={reminder.on} onChange={e => toggle(e.target.checked)}/>
      <span>Нагадувати про 5 хвилин музики</span></label>
    {reminder.on && <>
      <div className="reminder-times" role="radiogroup" aria-label="Час нагадування">
        {REMINDER_TIMES.map(r => <button key={r.time} type="button" role="radio" aria-checked={reminder.time === r.time} onClick={() => setState(setReminder({time: r.time, lastShown: null}))}>{r.time} {r.label}</button>)}
      </div>
      <p className="reminder-note">{permissionText(permission)} Якщо мету дня вже виконано, нагадування не з'явиться.</p>
    </>}
  </fieldset>;
}

/** Interface preferences shown inside the profile's «Налаштування» tab:
 *  one-time hints (theme and language choices return when complete). Sound, motion and backup stay in the profile form. */
export default function InterfacePreferences({onState, onTour, store}) {
  const [volume, setVolume] = useState(() => store?.profileState?.().volume ?? .24);
  function changeVolume(value) {
    setVolume(value);
    const p = store?.profileState?.();
    if (p && store.saveProfile({...p, volume: value})) onState?.();
  }
  const [prefs, setPrefs] = useState(preferences.read());
  const [message, setMessage] = useState('');
  const [unlocked, setUnlocked] = useState(() => unlockAll());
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
        <div className="settings-choices"><button type="button" aria-pressed="true">Українська</button><button type="button" disabled>English · готується</button></div>
      </fieldset>
      <fieldset className="settings-card"><legend>Тур і підказки</legend>
        {onTour && <button type="button" className="secondary" onClick={onTour}>Пройти тур знову</button>}
        <button type="button" className="secondary" onClick={() => { save(() => preferences.resetHints()); setMessage(t('settings.hintsReset')); }}>{t('settings.showHints')}</button>
        {message && <p role="status">{message}</p>}
      </fieldset>
      {MUSIC_CHANNEL === 'preview' && <fieldset className="settings-card"><legend>Режим перегляду</legend>
        <label className="settings-switch"><input type="checkbox" checked={unlocked} onChange={e => { setUnlockAll(e.target.checked); setUnlocked(e.target.checked); }}/>
          <span>Відкрити всі уроки для перегляду</span></label>
        <p className="note">Лише для перевірки: послідовне відкриття уроків вимикається на цьому пристрої (те саме робить ?unlock-all=1).</p>
      </fieldset>}
    </div>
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
