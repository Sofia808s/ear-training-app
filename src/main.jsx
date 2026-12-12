import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { announceBuild, allowsBuildTools } from './core/build-info.js';
import { playbackLog } from './core/playback-status.js';
import { registerEnglish, setLanguage } from './i18n/index.js';
import { startEnglish, storedLanguage, LANGUAGE_KEY, addContent, retranslate, addressWithoutLang } from './i18n/en-dom.js';
import './components/lesson-base.css';
import './styles.css';
/* global __MUSIC_CHANNEL__ */
announceBuild(document, {dev: import.meta.env.DEV, channel: typeof __MUSIC_CHANNEL__ === 'string' ? __MUSIC_CHANNEL__ : 'public'});
// English (FINAL V8, owner decision 11.12.2026): a working UA / EN switch in every channel.
// The choice is stored on the device; the English layer translates the rendered interface.
{
  registerEnglish(Object.values(import.meta.glob('./i18n/en/*.json', {eager: true, import: 'default'})));
  const asked = new URLSearchParams(location.search).get('lang');
  if (asked === 'en' || asked === 'uk') {
    try { localStorage.setItem(LANGUAGE_KEY, asked); } catch { /* private mode */ }
    // ?lang= is a one-time choice: it is stored and removed, so the switch keeps working afterwards.
    history.replaceState(history.state, '', addressWithoutLang());
  }
  const lang = storedLanguage();
  setLanguage(lang, {allowed: true});
  if (lang === 'en') {
    queueMicrotask(() => startEnglish(document.body));
    // Lessons, works and festival texts: a separate chunk, loaded only for English.
    import('./i18n/en-content/index.js').then(m => { addContent(m.ENTRIES); retranslate(); }).catch(() => {});
  }
}
// The timing log (acceptance B01) runs only where the build badge is allowed.
playbackLog.enabled = allowsBuildTools({dev: import.meta.env.DEV, search: location.search});
window.__earPlaybackLog = playbackLog.enabled ? playbackLog : undefined;
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
// Retire only this application's previous worker. Never cache Vite source modules:
// the offline worker (/app-sw.js) is registered in the production build only.
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(registrations=>{
  for(const registration of registrations){
    const url=registration.active?.scriptURL || registration.waiting?.scriptURL;
    if(url===new URL('/sw.js',location.origin).href) registration.unregister();
  }
  if (import.meta.env.PROD) return navigator.serviceWorker.register('/app-sw.js');
}).catch(()=>{});

import './experience/experience.css';

import './course-map/course-map.css';

import './lesson-art/lesson-art.css';

import './stage03/stage03.css';
import './design/tokens.css';
import './theme/light-shell.css';
import './theme/dark-palette.css';
import './theme/dark-theme.css';
