import { openMentor } from './components/MentorPanel.js';
import Practice from './components/Practice.jsx';
import Laboratory from './components/Laboratory.jsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as Catalog from './core/catalog.js';
import * as Progress from './core/progress.js';
import { CONFIG } from './core/music.js';
import { LessonAudio } from './core/audio.js';
import { createStore } from './core/storage.js';
import { parseRoute, routeHash } from './core/routing.js';
import { createPanels } from './components/panels.js';
import { openKnowledge } from './components/KnowledgePanel.js';
import Course from './components/Course.jsx';
import Home from './components/Home.jsx';
import { availableLessons, safeCheckpoint, checkpointLabel } from './core/home-state.js';
import LessonHost from './components/LessonHost.jsx';

function checkpoint(store,lesson){return safeCheckpoint(lesson,store.lesson(lesson.id).checkpoint);}
const stageLabel=checkpointLabel;
function useAppRoute(){
  const [route,setRoute]=useState(()=>parseRoute(location.hash));
  const navigate=useCallback((name,id)=>{history.pushState(null,'',routeHash(name,id));setRoute({name,id});},[]);
  useEffect(()=>{const sync=()=>setRoute(parseRoute(location.hash));window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);if(!location.hash)history.replaceState(null,'','#home');return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};},[]);
  return [route,navigate];
}
function Knowledge({store,start,open}){const ids=Object.keys(store.read().knowledge).filter(id=>Catalog.rules[id]);return <section className="library-screen"><span className="eyebrow">СКАРБНИЧКА ЗНАНЬ</span><h1>Почуте стає зрозумілим.</h1>{ids.length?<><p>Повертайся до пояснень і слухай приклади, коли потрібно.</p><div className="knowledge-list">{ids.map(id=><button className="knowledge-entry" data-rule={id} key={id} onClick={()=>open(id)}><span aria-hidden="true">◇</span><span><strong>{Catalog.rules[id].title}</strong><small>Пояснення та {Catalog.rules[id].examples.length} {Catalog.rules[id].examples.length===1?'звуковий приклад':Catalog.rules[id].examples.length<5?'звукові приклади':'звукових прикладів'}</small></span><span aria-hidden="true">↗</span></button>)}</div></>:<><p>Правила з’являються тут після навчальних прикладів уроків.</p><button className="primary" onClick={()=>start(Catalog.lessons[0].id)}>Почати навчання</button></>}</section>;}
export default function App(){
  const [route,navigate]=useAppRoute(),[panels,setPanels]=useState(null),[,refresh]=useState(0);
  const dialog=useRef(null),live=useRef(null),page=useRef(null);
  const services=useMemo(()=>{let storage;try{storage=window.localStorage;}catch{}return {audio:new LessonAudio(CONFIG),store:createStore(storage),controller:null};},[]);
  const onState=useCallback(()=>refresh(n=>n+1),[]);
  const home=useCallback(()=>navigate('home'),[navigate]);
  const onRule=useCallback(id=>{services.store.unlockRule(id);onState();},[services,onState]);
  useLayoutEffect(()=>{const panel=createPanels(dialog.current,services.audio);setPanels(panel);return ()=>{panel.dispose();services.audio.stop();};},[services]);
  useEffect(()=>{const hide=()=>{if(document.hidden){services.audio.stop();document.querySelectorAll('[data-rule-position],[data-rule-pulse]').forEach(el=>el.classList.remove('active'));document.querySelectorAll('[data-example]').forEach(el=>{el.classList.remove('playing');el.setAttribute('aria-pressed','false');});}};document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);};},[services]);
  const lesson=route.name==='lesson'?Catalog.getLesson(route.id):null,screen=route.name==='lesson'&&!lesson?'home':route.name;
  useLayoutEffect(()=>{panels?.close();services.audio.stop();if(live.current)live.current.textContent='';if(screen!=='lesson'){page.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[route.name,route.id,screen,panels,services]);
  const start=useCallback(id=>navigate('lesson',id),[navigate]);
  const open=useCallback(id=>{if(panels&&Catalog.rules[id])openKnowledge(Catalog.rules[id],{panels,audio:services.audio,controller:services.controller});},[panels,services]);
  const legacyMentor=()=>{services.controller?.stop();const kind=lesson.id==='pitch-direction'?'pitch':'rhythm';openMentor({panels,audio:services.audio,context:()=>({task:{kind:'demo',material:kind,config:{kind},options:[],answer:null,help:kind==='pitch'?'Порівнюй висоту другого звука з першим.':'Утримай рівні долі та відділи їх від ударів малюнка.'},record:{heard:false,resolved:false,failures:0,answers:[],attempts:[]},history:services.store.mentorState()})});};

  services.store.read();
  const error=services.store.error();
  return <><div className="app"><header className="app-header"><button className="brand" onClick={home} aria-label="Ear Training — головна">ear training<span> / слух у дії</span></button><nav aria-label="Основна навігація" hidden={Boolean(lesson)}>{[['home','Головна','Головна'],['course','Навчальна подорож','Курс'],['practice','Вільна практика','Практика'],['lab','Лабораторія','Студія'],['knowledge','Скарбничка знань','Знання']].map(([name,label,short])=><button key={name} data-route={name} aria-label={label} aria-current={screen===name?'page':undefined} onClick={()=>navigate(name)}><span className="nav-long">{label}</span><span className="nav-short" aria-hidden="true">{short}</span></button>)}</nav><div className="session-nav" hidden={!lesson}><button className="quiet" onClick={home}>← До головної</button>{lesson&&['pitch-direction','feel-pulse'].includes(lesson.id)&&<button className="quiet" onClick={legacyMentor}>? Наставник</button>}<button className="secondary" id="theory" onClick={()=>open(lesson.ruleIds[0])}>◇ Теорія</button></div></header><div id="storage-error" className="error" role="alert" hidden={!error}>{error}</div>{lesson&&panels?<LessonHost key={lesson.id} lesson={lesson} services={services} panels={panels} onExit={home} onRule={onRule} onState={onState} live={live}/>:screen==='practice'?<Practice services={services} panels={panels} onState={onState} live={live} pageRef={page}/>:<main id="main" className="app-screen" ref={page} tabIndex={-1}>{screen==='lab'?<Laboratory services={services} onState={onState}/>:screen==='course'?<Course store={services.store} start={start}/>:screen==='knowledge'?<Knowledge store={services.store} start={start} open={open}/>:<Home store={services.store} catalog={Catalog} start={start} navigate={navigate}/>}</main>}<footer className="app-footer"><span>Ear Training · Розвивай музичний слух</span></footer></div><dialog id="panel" ref={dialog} aria-labelledby="panel-title"/><div id="live" ref={live} className="sr" role="status" aria-live="polite"/></>;
}
