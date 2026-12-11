import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { announceBuild, allowsBuildTools } from './core/build-info.js';
import { playbackLog } from './core/playback-status.js';
import { registerEnglish, setLanguage } from './i18n/index.js';
import './components/lesson-base.css';
import './styles.css';
/* global __MUSIC_CHANNEL__ */
announceBuild(document, {dev: import.meta.env.DEV, channel: typeof __MUSIC_CHANNEL__ === 'string' ? __MUSIC_CHANNEL__ : 'public'});
// English: imported packages; switchable only in the preview channel (?lang=en or the stored
// choice), never in the public build until the owner accepts the localisation.
{
  const preview = typeof __MUSIC_CHANNEL__ === 'string' && __MUSIC_CHANNEL__ === 'preview';
  if (preview) {
    registerEnglish(Object.values(import.meta.glob('./i18n/en/*.json', {eager: true, import: 'default'})));
    const asked = new URLSearchParams(location.search).get('lang');
    if (asked === 'en' || asked === 'uk') try { localStorage.setItem('ear-training-language-v1', asked); } catch { /* private mode */ }
    let stored = 'uk'; try { stored = localStorage.getItem('ear-training-language-v1') || 'uk'; } catch { /* private mode */ }
    setLanguage(stored, {allowed: true});
  } else setLanguage('uk');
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
import './theme/dark-theme.css';
