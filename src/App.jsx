import {createAppAudio} from './audio/app-audio.js';
import {isRepresentative} from './stage03/themes.js';
import CourseRoute from './components/CourseRoute.jsx';
import CourseIslands from './components/CourseIslands.jsx';
import {t} from './i18n/index.js';
import {MusicWorld,PlaySpace,EventsSpace} from './components/ExperienceSpaces.jsx';
const Profile=lazy(()=>import('./components/Profile.jsx'));
const Onboarding=lazy(()=>import('./components/Onboarding.jsx'));
const Explore=lazy(()=>import('./components/Explore.jsx'));
const Settings=lazy(()=>import('./components/Settings.jsx'));
import {preferences,resolvedTheme} from './personal/preferences.js';
const FestivalPage=lazy(()=>import('./components/FestivalPage.jsx'));
import AchievementToast from './components/AchievementToast.jsx';
import {Avatar} from './components/PersonalArt.jsx';
import { openMentor } from './components/MentorPanel.js';
import Practice from './components/Practice.jsx';
import { lazy,Suspense,useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as Catalog from './core/catalog.js';
import { CONFIG } from './core/music.js';
import { createStore } from './core/storage.js';
import { parseRoute, routeHash } from './core/routing.js';
import { createPanels } from './components/panels.js';
import { openKnowledge } from './components/KnowledgePanel.js';
import LessonHost from './components/LessonHost.jsx';

function useAppRoute(){
  const [route,setRoute]=useState(()=>parseRoute(location.hash));
  const navigate=useCallback((name,id)=>{history.pushState(null,'',routeHash(name,id));setRoute({name,id});},[]);
  useEffect(()=>{const sync=()=>setRoute(parseRoute(location.hash));window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);if(!location.hash)history.replaceState(null,'','#home');return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};},[]);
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
  useLayoutEffect(()=>{setNow(new Date());panels?.close();services.audio.stop();if(live.current)live.current.textContent='';if(screen!=='lesson'){page.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[route.name,route.id,screen,panels,services]);
  const routeLevel=screen==='course'&&route.id?Catalog.levels.find(l=>String(l.number)===route.id):null,isPitchArt=isRepresentative(lesson?.id);
  const isCourseMap=screen==='home'||screen==='course'&&!routeLevel,isArtShell=isCourseMap||Boolean(routeLevel)||isPitchArt;
  const pitchExit=useCallback(()=>navigate('course',String(lesson?.level||1)),[navigate,lesson?.level]);
  useLayoutEffect(()=>{document.documentElement.toggleAttribute('data-light-shell',['explore','festival','settings'].includes(screen)||(!lesson&&screen!=='practice'&&resolvedTheme(preferences.read().theme)==='light'));return()=>document.documentElement.removeAttribute('data-light-shell');},[screen,revision,lesson]);
  useLayoutEffect(()=>{document.documentElement.toggleAttribute('data-course-map',isArtShell);document.documentElement.toggleAttribute('data-pitch-art',isPitchArt);return()=>{document.documentElement.removeAttribute('data-course-map');document.documentElement.removeAttribute('data-pitch-art');};},[isArtShell,isPitchArt]);
  const start=useCallback(id=>{if(['pitch-direction','feel-pulse','thirds','tonic','chord-inversions','melodic-dictation'].includes(id))services.audio.prepare().catch(()=>{});navigate('lesson',id);},[navigate,services]);
  const open=useCallback(id=>{if(panels&&Catalog.rules[id])openKnowledge(Catalog.rules[id],{panels,audio:services.audio,controller:services.controller});},[panels,services]);
  const legacyMentor=()=>{services.controller?.stop();const kind=lesson.id==='pitch-direction'?'pitch':'rhythm';openMentor({panels,audio:services.audio,context:()=>({task:{kind:'demo',material:kind,config:{kind},options:[],answer:null,help:kind==='pitch'?'Порівнюй висоту другого звука з першим.':'Утримай рівні долі та відділи їх від ударів малюнка.'},record:{heard:false,resolved:false,failures:0,answers:[],attempts:[]},history:services.store.mentorState()})});};

  const localProfile=services.store.profileState();
  useEffect(()=>{services.audio.setVolume(localProfile.volume);document.documentElement.toggleAttribute('data-reduced-motion',localProfile.motion==='reduced');},[services,localProfile.volume,localProfile.motion]);
  useEffect(()=>{const tick=()=>setNow(new Date()),id=setInterval(tick,60000);window.addEventListener('focus',tick);return()=>{clearInterval(id);window.removeEventListener('focus',tick);};},[]);
  useEffect(()=>{if(screen==='profile'&&route.id==='events')navigate('events');},[screen,route.id,navigate]);
  services.store.read();
  const error=services.store.error();
  return <><div className={`app ${isArtShell?'course-world-app':''}`} >{!isArtShell&&<header className="app-header"><button className="brand" onClick={home} aria-label={t('nav.home')}><span className="brand-symbol" aria-hidden="true">e<span>♪</span></span>ear training</button><nav aria-label={t('nav.label')} hidden={Boolean(lesson)||screen==='onboarding'}>{[['home','journey','⌁'],['explore','explore','✦'],['events','events','✳'],['profile','profile','○'],['settings','settings','⚙']].map(([name,key,icon])=><button key={name} data-route={name} aria-current={(screen===name||name==='home'&&screen==='course'||name==='explore'&&['play','world','knowledge','lab'].includes(screen))?'page':undefined} onClick={()=>navigate(name)}><span className="nav-icon" aria-hidden="true">{name==='profile'?<Avatar kind={localProfile.avatar} size={24}/>:icon}</span><span>{t(`nav.${key}`)}</span></button>)}</nav><div className="session-nav" hidden={!lesson}><button className="quiet" onClick={home}>← {t('nav.exit')}</button>{lesson&&['pitch-direction','feel-pulse'].includes(lesson.id)&&<button className="quiet" onClick={legacyMentor}>? {t('nav.mentor')}</button>}<button className="secondary" id="theory" onClick={()=>open(lesson.ruleIds[0])}>◇ {t('nav.theory')}</button></div></header>}<div id="storage-error" className="error" role="alert" hidden={!error}>{error}</div>{lesson&&panels?<LessonHost key={lesson.id} lesson={lesson} services={services} panels={panels} onExit={isPitchArt?pitchExit:home} onRule={onRule} onState={onState} live={live} onStart={start}/>:screen==='practice'?<Practice key={route.id||'free'} intent={route.id} navigate={navigate} catalog={Catalog} services={services} panels={panels} onState={onState} live={live} pageRef={page}/>:<main id="main" className={isCourseMap?'course-map-main':routeLevel?'course-route-main':'app-screen'} ref={page} tabIndex={-1}>{screen==='onboarding'?<Suspense fallback={<p role="status">Відкриваємо знайомство…</p>}><Onboarding store={services.store} onState={onState} navigate={navigate}/></Suspense>:screen==='profile'?<Suspense fallback={<p role="status">Відкриваємо профіль…</p>}><Profile key={route.id||'overview'} initialTab={route.id} store={services.store} catalog={Catalog} onState={onState} navigate={navigate} now={now}/></Suspense>:screen==='settings'?<Suspense fallback={<p role="status">…</p>}><Settings store={services.store} services={services} onState={onState} navigate={navigate}/></Suspense>:screen==='festival'?<Suspense fallback={<p role="status">…</p>}><FestivalPage navigate={navigate} now={now}/></Suspense>:screen==='explore'?<Suspense fallback={<p role="status">Відкриваємо «Відкриття»…</p>}><Explore key="explore" section={route.id||''} navigate={navigate} services={services} store={services.store} catalog={Catalog}/></Suspense>:screen==='play'?<PlaySpace navigate={navigate} store={services.store}/>:screen==='events'?<EventsSpace store={services.store} catalog={Catalog} now={now} navigate={navigate}/>:['world','knowledge','lab'].includes(screen)?<MusicWorld key={route.name+':'+(route.id||'')} store={services.store} catalog={Catalog} open={open} start={start} services={services} onState={onState} initial={screen==='lab'?'studio':route.id||'knowledge'}/>:routeLevel?<CourseRoute catalog={Catalog} store={services.store} level={routeLevel} start={start} navigate={navigate}/>:<CourseIslands store={services.store} catalog={Catalog} start={start} navigate={navigate} now={now}/>}</main>}<AchievementToast store={services.store} catalog={Catalog} revision={revision}/><footer className="app-footer" hidden={isArtShell}><span>{t('nav.footer')}</span><a style={{color:'inherit',marginLeft:'1rem'}} href="/audio-credits.html">Фортепіано · авторство</a></footer></div><dialog id="panel" ref={dialog} aria-labelledby="panel-title"/><div id="live" ref={live} className="sr" role="status" aria-live="polite"/></>;
}
