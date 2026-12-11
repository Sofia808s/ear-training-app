// Interface preferences (inside the profile) and one-time hints. No AI, no voice.
import {useState} from 'react';
import {t} from '../i18n/index.js';
import {preferences} from '../personal/preferences.js';
import {unlockAll, setUnlockAll} from '../course-map/unlock.js';
import {ambientEnabled, setAmbientEnabled} from '../audio/ambient.js';
import {MUSIC_CHANNEL} from '../music/registry.js';

/** Interface preferences shown inside the profile's «Налаштування» tab:
 *  one-time hints (theme and language choices return when complete). Sound, motion and backup stay in the profile form. */
export default function InterfacePreferences({onState}) {
  const [prefs, setPrefs] = useState(preferences.read());
  const [message, setMessage] = useState('');
  const [unlocked, setUnlocked] = useState(() => unlockAll());
  const [ambient, setAmbient] = useState(() => ambientEnabled());
  const save = fn => { fn(); setPrefs({...preferences.read()}); onState?.(); };
  return <section className="interface-preferences" aria-labelledby="interface-preferences-title">
    <h2 id="interface-preferences-title">{t('settings.interface')}</h2>
    {/* S01–S02: the dark theme and English are not complete yet, so they are not offered (V5 app/05). */}
    <p className="note">Світла тема · українська мова. Інші варіанти з’являться, коли будуть готові на всіх екранах.</p>
    <fieldset className="settings-group"><legend>Звук</legend>
      <label className="settings-switch"><input type="checkbox" checked={ambient} onChange={e => { setAmbientEnabled(e.target.checked); setAmbient(e.target.checked); }}/>
        <span>Тиха фонова музика у вступі й турі</span></label>
      <p className="note">Гучність інструмента змінюється нижче, у формі профілю.</p>
    </fieldset>
    {MUSIC_CHANNEL === 'preview' && <fieldset className="settings-group"><legend>Режим перегляду</legend>
      <label className="settings-switch"><input type="checkbox" checked={unlocked} onChange={e => { setUnlockAll(e.target.checked); setUnlocked(e.target.checked); }}/>
        <span>Відкрити всі уроки для перегляду</span></label>
      <p className="note">Лише для перевірки: послідовне відкриття уроків вимикається на цьому пристрої. Те саме робить адреса з ?unlock-all=1.</p>
    </fieldset>}
    <fieldset className="settings-group"><legend>{t('settings.hints')}</legend>
      <button type="button" className="secondary" onClick={() => { save(() => preferences.resetHints()); setMessage(t('settings.hintsReset')); }}>{t('settings.showHints')}</button>
      {message && <p role="status">{message}</p>}
    </fieldset>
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
