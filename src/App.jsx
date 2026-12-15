import {createAppAudio} from './audio/app-audio.js';
import { Analytics } from '@vercel/analytics/react';
import AudioPreparing from './components/AudioPreparing.jsx';
import {isRepresentative} from './stage03/themes.js';
import {V4_IDS} from './pilots-v4/index.js';
import CourseRoute from './components/CourseRoute.jsx';
import CourseHome from './components/CourseHome.jsx';
import {preferences,resolvedTheme} from './personal/preferences.js';
import {ambientPlaying} from './audio/ambient.js';
import Tour,{ProfileWink,winkPending} from './components/Tour.jsx';
import {t} from './i18n/index.js';
import {MusicWorld,PlaySpace,EventsSpace} from './components/ExperienceSpaces.jsx';
const Profile=lazy(()=>import('./components/Profile.jsx'));
const Onboarding=lazy(()=>import('./components/Onboarding.jsx'));
const Explore=lazy(()=>import('./components/Explore.jsx'));
const FestivalPage=lazy(()=>import('./components/FestivalPage.jsx'));
import AchievementToast from './components/AchievementToast.jsx';
import {Avatar} from './components/PersonalArt.jsx';
import { openMentor } from './components/MentorPanel.js';
import Practice from './components/Practice.jsx';
import { lazy,Suspense,useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as Catalog from './core/catalog.js';
import { CONFIG } from './core/music.js';
import { createStore } from './core/storage.js';
import { parseRoute, routeHash, canonicalRoute } from './core/routing.js';
import AppNav from './components/AppNav.jsx';
import { createPanels } from './components/panels.js';
import { openKnowledge } from './components/KnowledgePanel.js';
import LessonHost from './components/LessonHost.jsx';
import { useMusicTime, musicSource, useReminders } from './personal/use-music-time.js';
import { ReminderToast } from './components/DailyPlate.jsx';

function useAppRoute(){
  const read=()=>{const parsed=parseRoute(location.hash),route=canonicalRoute(parsed);if(route!==parsed)history.replaceState(null,'',routeHash(route.name,route.id));return route;};
  const [route,setRoute]=useState(read);
  const navigate=useCallback((name,id)=>{const next=canonicalRoute({name,id});history.pushState(null,'',routeHash(next.name,next.id));setRoute(next);},[]);
  useEffect(()=>{const sync=()=>setRoute(read());window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);if(!location.hash)history.replaceState(null,'','#home');return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};},[]);
  return [route,navigate];
}
export default function App(){
  const [route,navigate]=useAppRoute(),[panels,setPanels]=useState(null),[revision,refresh]=useState(0),[now,setNow]=useState(()=>new Date());
  const dialog=useRef(null),live=useRef(null),page=useRef(null);
  const services=useMemo(()=>{let storage;try{storage=window.localStorage;}catch{}return {audio:createAppAudio(CONFIG,{instrument:new URLSearchParams(window.location.search).get('audio')}),store:createStore(storage),controller:null};},[]);
  const onState=useCallback(()=>{setNow(new Date());refresh(n=>n+1);},[]);
  const home=useCallback(()=>navigate('home'),[navigate]);
  const onRule=useCallback(id=>{services.store.unlockRule(id);onState();},[services,onState]);
  useLayoutEffect(()=>{const panel=createPanels(dialog.current,services.audio);setPanels(panel);return ()=>{panel.dispose();services.audio.stop();};},[services]);
  useEffect(()=>{const hide=()=>{if(document.hidden){services.audio.stop();document.querySelectorAll('[data-rule-position],[data-rule-pulse]').forEach(el=>el.classList.remove('active'));document.querySelectorAll('[data-example]').forEach(el=>{el.classList.remove('playing');el.setAttribute('aria-pressed','false');});}};document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);};},[services]);
  const lesson=route.name==='lesson'?Catalog.getLesson(route.id):null,screen=route.name==='lesson'&&!lesson?'home':route.name;
  useLayoutEffect(()=>{setNow(new Date());panels?.close();if(!ambientPlaying())services.audio.stop();if(live.current)live.current.textContent='';if(screen!=='lesson'){page.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[route.name,route.id,screen,panels,services]);
  const routeLevel=screen==='course'&&route.id?Catalog.levels.find(l=>String(l.number)===route.id):null,isPitchArt=isRepresentative(lesson?.id)||V4_IDS.includes(lesson?.id);
  const isCourseMap=screen==='home'||screen==='course'&&!routeLevel,isArtShell=isCourseMap||Boolean(routeLevel)||isPitchArt;
  const pitchExit=useCallback(()=>navigate('course',String(lesson?.level||1)),[navigate,lesson?.level]);
  useLayoutEffect(()=>{document.documentElement.toggleAttribute('data-light-shell',true /* One light lavender system everywhere: lessons, practice, dialogs. A stored dark choice is not applied (hidden theme). */);document.documentElement.dataset.theme=resolvedTheme(preferences.read().theme);return()=>document.documentElement.removeAttribute('data-light-shell');},[screen,revision,lesson]);
  useLayoutEffect(()=>{document.documentElement.toggleAttribute('data-course-map',isArtShell);document.documentElement.toggleAttribute('data-pitch-art',isPitchArt);return()=>{document.documentElement.removeAttribute('data-course-map');document.documentElement.removeAttribute('data-pitch-art');};},[isArtShell,isPitchArt]);
  const start=useCallback(id=>{if(['pitch-direction','feel-pulse','thirds','tonic','chord-inversions','melodic-dictation'].includes(id))services.audio.prepare().catch(()=>{});navigate('lesson',id);},[navigate,services]);
  const open=useCallback(id=>{if(panels&&Catalog.rules[id])openKnowledge(Catalog.rules[id],{panels,audio:services.audio,controller:services.controller});},[panels,services]);
  const legacyMentor=()=>{services.controller?.stop();const kind=lesson.id==='pitch-direction'?'pitch':'rhythm';openMentor({panels,audio:services.audio,context:()=>({task:{kind:'demo',material:kind,config:{kind},options:[],answer:null,help:kind==='pitch'?'Порівнюй висоту другого звука з першим.':'Утримай рівні долі та відділи їх від ударів малюнка.'},record:{heard:false,resolved:false,failures:0,answers:[],attempts:[]},history:services.store.mentorState()})});};

  const localProfile=services.store.profileState();
  useEffect(()=>{services.audio.setVolume(localProfile.muted?0:localProfile.volume);document.documentElement.toggleAttribute('data-reduced-motion',localProfile.motion==='reduced');},[services,localProfile.volume,localProfile.muted,localProfile.motion]);
  useEffect(()=>{const tick=()=>setNow(new Date()),id=setInterval(tick,60000);window.addEventListener('focus',tick);return()=>{clearInterval(id);window.removeEventListener('focus',tick);};},[]);
  useEffect(()=>{if(screen==='profile'&&route.id==='events')navigate('events');},[screen,route.id,navigate]);
  services.store.read();
  const error=services.store.error();
  // First run (V5 A02): a brand-new device opens the welcome once; saved data never re-runs it.
  const firstRun=localProfile.onboarding.status==='new'&&!Object.keys(services.store.read().lessons||{}).length;
  useEffect(()=>{if(firstRun&&screen==='home')navigate('onboarding');},[firstRun,screen,navigate]);
  // After a first run that ended in Explore or the trainer, the tour waits for the course map.
  const tourDeferred=(()=>{try{if(screen==='home')sessionStorage.removeItem('ear-tour-deferred');return sessionStorage.getItem('ear-tour-deferred')==='1';}catch{return false;}})();
  const tourOpen=localProfile.tour==='pending'&&!tourDeferred&&['home','course','explore','profile','festival'].includes(screen)&&!lesson;
  const [wink,setWink]=useState(()=>winkPending());
  useEffect(()=>{if(!tourOpen)setWink(winkPending());},[tourOpen]);
  // Daily goal: real music time per section; reminder at the chosen time (FINAL V7, block 4).
  useMusicTime(musicSource(screen,route.id));
  const [remind,setRemind]=useState(false),showRemind=useCallback(()=>setRemind(true),[]);
  useReminders(showRemind);
  const closeTour=useCallback(()=>{const p=services.store.profileState();if(services.store.saveProfile({...p,tour:'done'}))onState();},[services,onState]);
  return <><Analytics /><div className={`app ${isArtShell?'course-world-app':''}`} >{!isArtShell&&lesson&&<header className="app-header"><div className="session-nav" hidden={!lesson}><button className="quiet" onClick={home}>← {t('nav.exit')}</button>{lesson&&['pitch-direction','feel-pulse'].includes(lesson.id)&&<button className="quiet" onClick={legacyMentor}>? {t('nav.mentor')}</button>}<button className="secondary" id="theory" onClick={()=>open(lesson.ruleIds[0])}>◇ {t('nav.theory')}</button></div></header>}<div id="storage-error" className="error" role="alert" hidden={!error}>{error}</div>{lesson&&panels?<LessonHost key={lesson.id} lesson={lesson} services={services} panels={panels} onExit={isPitchArt?pitchExit:home} onRule={onRule} onState={onState} live={live} onStart={start}/>:screen==='practice'?<Practice key={route.id||'free'} intent={route.id} navigate={navigate} catalog={Catalog} services={services} panels={panels} onState={onState} live={live} pageRef={page}/>:<main id="main" className={isCourseMap?'course-map-main':routeLevel?'course-route-main':'app-screen'} ref={page} tabIndex={-1}>{screen==='onboarding'?<Suspense fallback={<p role="status">Відкриваємо знайомство…</p>}><Onboarding store={services.store} catalog={Catalog} audio={services.audio} onState={onState} navigate={navigate}/></Suspense>:screen==='profile'?<Suspense fallback={<p role="status">Відкриваємо профіль…</p>}><Profile key={route.id||'overview'} initialTab={route.id} audio={services.audio} store={services.store} catalog={Catalog} onState={onState} navigate={navigate} now={now}/></Suspense>:screen==='festival'?<Suspense fallback={<p role="status">…</p>}><FestivalPage navigate={navigate} services={services} now={now}/></Suspense>:screen==='explore'?<Suspense fallback={<p role="status">Відкриваємо «Відкриття»…</p>}><Explore key="explore" section={route.id||''} navigate={navigate} services={services} store={services.store} catalog={Catalog} open={open} start={start} onState={onState}/></Suspense>:screen==='play'?<PlaySpace navigate={navigate} store={services.store}/>:screen==='events'?<EventsSpace store={services.store} catalog={Catalog} now={now} navigate={navigate}/>:['world','knowledge','lab'].includes(screen)?<MusicWorld key={route.name+':'+(route.id||'')} store={services.store} catalog={Catalog} open={open} start={start} services={services} onState={onState} initial={screen==='lab'?'studio':route.id||'knowledge'}/>:routeLevel?<CourseRoute catalog={Catalog} store={services.store} level={routeLevel} start={start} navigate={navigate}/>:<CourseHome store={services.store} catalog={Catalog} start={start} navigate={navigate} now={now}/>}</main>}{!lesson&&!['practice','onboarding'].includes(screen)&&!(screen==='explore'&&/^(work|lab|game):/.test(route.id||''))&&<AppNav screen={screen} navigate={navigate} now={now} profile={localProfile} xp={null}/>}{tourOpen&&<Tour onClose={closeTour} audio={services.audio} navigate={navigate}/>}<ProfileWink key={route.name} active={wink&&!tourOpen&&!lesson&&route.name==='home'} onDone={()=>setWink(false)}/><AchievementToast store={services.store} catalog={Catalog} revision={revision}/><AudioPreparing/><footer className="app-footer" hidden={isArtShell||Boolean(lesson)||screen==='onboarding'}><span>{t('nav.footer')}</span></footer></div><dialog id="panel" ref={dialog} aria-labelledby="panel-title"/><div id="live" ref={live} className="sr" role="status" aria-live="polite"/>{remind&&!lesson&&<ReminderToast onStart={()=>{setRemind(false);navigate('home');}} onLater={()=>setRemind(false)}/>}</>;
}
