// Compact settings: theme, language, sound, motion, one-time hints, data. No AI, no voice.
import {useState} from 'react';
import {t} from '../i18n/index.js';
import {preferences, THEMES, LANGUAGES} from '../personal/preferences.js';
import '../explore/explore.css';

export default function Settings({store, services, onState, navigate}) {
  const [prefs, setPrefs] = useState(preferences.read());
  const [profile, setProfile] = useState(store.profileState());
  const [message, setMessage] = useState('');
  const savePrefs = fn => { fn(); setPrefs({...preferences.read()}); onState(); };
  const saveProfile = patch => {
    const next = {...profile, ...patch};
    if (store.saveProfile(next)) { setProfile(next); onState(); }
  };
  const testSound = () => services.audio.playScore({events: [{at: 0, duration: .6, notes: [60, 64, 67], velocity: .6}], duration: .8}).catch(() => {});
  return <section className="explore settings">
    <header className="explore-head compact"><h1>{t('settings.title')}</h1><p>{t('settings.intro')}</p></header>

    <fieldset className="piece-section settings-group"><legend>{t('settings.theme')}</legend>
      <div className="explore-tabs">{THEMES.map(id => <button key={id} aria-pressed={prefs.theme === id} onClick={() => savePrefs(() => preferences.setTheme(id))}>{t(`settings.themes.${id}`)}</button>)}</div>
      <p className="section-note">{t('settings.themeNote')}</p>
    </fieldset>

    <fieldset className="piece-section settings-group"><legend>{t('settings.language')}</legend>
      <div className="explore-tabs">{LANGUAGES.map(l => <button key={l.id} aria-pressed={prefs.language === l.id} disabled={!l.available} onClick={() => savePrefs(() => preferences.setLanguage(l.id))}>{t(`settings.languages.${l.id}`)}</button>)}</div>
      <p className="section-note">{t('settings.languageNote')}</p>
    </fieldset>

    <fieldset className="piece-section settings-group"><legend>{t('settings.sound')}</legend>
      <label className="settings-range">{t('settings.volume')}
        <input type="range" min="0.05" max="0.8" step="0.01" value={profile.volume} onChange={e => saveProfile({volume: Number(e.target.value)})}/>
      </label>
      <button className="secondary" onClick={testSound}>▶ {t('settings.testSound')}</button>
    </fieldset>

    <fieldset className="piece-section settings-group"><legend>{t('settings.motion')}</legend>
      <div className="explore-tabs">{['system', 'reduced'].map(id => <button key={id} aria-pressed={profile.motion === id} onClick={() => saveProfile({motion: id})}>{t(`settings.motions.${id}`)}</button>)}</div>
    </fieldset>

    <fieldset className="piece-section settings-group"><legend>{t('settings.hints')}</legend>
      <button className="secondary" onClick={() => { savePrefs(() => preferences.resetHints()); setMessage(t('settings.hintsReset')); }}>{t('settings.showHints')}</button>
      {message && <p role="status">{message}</p>}
    </fieldset>

    <fieldset className="piece-section settings-group"><legend>{t('settings.data')}</legend>
      <p className="section-note">{t('settings.dataNote')}</p>
      <button className="secondary" onClick={() => navigate('profile', 'settings')}>{t('settings.backup')}</button>
    </fieldset>

    <p className="section-note"><a href="/audio-credits.html">{t('settings.credits')}</a></p>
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
