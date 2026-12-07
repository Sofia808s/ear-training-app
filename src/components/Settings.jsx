// Interface preferences (inside the profile) and one-time hints. No AI, no voice.
import {useState} from 'react';
import {t} from '../i18n/index.js';
import {preferences, THEMES, LANGUAGES} from '../personal/preferences.js';

/** Interface preferences shown inside the profile's «Налаштування» tab:
 *  theme, language and one-time hints. Sound, motion and backup stay in the profile form. */
export default function InterfacePreferences({onState}) {
  const [prefs, setPrefs] = useState(preferences.read());
  const [message, setMessage] = useState('');
  const save = fn => { fn(); setPrefs({...preferences.read()}); onState?.(); };
  return <section className="interface-preferences" aria-labelledby="interface-preferences-title">
    <h2 id="interface-preferences-title">{t('settings.interface')}</h2>
    <fieldset className="settings-group"><legend>{t('settings.theme')}</legend>
      <div className="settings-choices">{THEMES.map(id => <button type="button" key={id} aria-pressed={prefs.theme === id} onClick={() => save(() => preferences.setTheme(id))}>{t(`settings.themes.${id}`)}</button>)}</div>
      <p className="note">{t('settings.themeNote')}</p>
    </fieldset>
    <fieldset className="settings-group"><legend>{t('settings.language')}</legend>
      <div className="settings-choices">{LANGUAGES.map(l => <button type="button" key={l.id} aria-pressed={prefs.language === l.id} disabled={!l.available} onClick={() => save(() => preferences.setLanguage(l.id))}>{t(`settings.languages.${l.id}`)}</button>)}</div>
      <p className="note">{t('settings.languageNote')}</p>
    </fieldset>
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
