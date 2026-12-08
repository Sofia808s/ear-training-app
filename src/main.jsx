import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { announceBuild, showsBuildBadge } from './core/build-info.js';
import { playbackLog } from './core/playback-status.js';
import './components/lesson-base.css';
import './styles.css';
announceBuild(document, {dev: import.meta.env.DEV});
// The timing log (acceptance B01) runs only where the build badge is allowed.
playbackLog.enabled = showsBuildBadge({dev: import.meta.env.DEV, search: location.search});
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
