import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as Catalog from './core/catalog.js';
import * as Progress from './core/progress.js';
import { CONFIG } from './core/music.js';
import { LessonAudio } from './core/audio.js';
import { createStore } from './core/storage.js';
import { parseRoute, routeHash } from './core/routing.js';
import { createPanels } from './components/panels.js';
import { openKnowledge } from './components/KnowledgePanel.js';
import LessonHost from './components/LessonHost.jsx';

function checkpoint(store,lesson){const value=store.lesson(lesson.id).checkpoint;return lesson.validateCheckpoint(value,lesson)?value:null;}
function stageLabel(lesson,cp){const stage=lesson.stages.find(s=>s.id===cp.phase);return stage?`${stage.title} · ${cp.index+1} із ${stage.count}`:cp.phase==='bridge'?'Готово до практики':'Початок уроку';}
function useAppRoute(){
  const [route,setRoute]=useState(()=>parseRoute(location.hash));
  const navigate=useCallback((name,id)=>{history.pushState(null,'',routeHash(name,id));setRoute({name,id});},[]);
  useEffect(()=>{const sync=()=>setRoute(parseRoute(location.hash));window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);if(!location.hash)history.replaceState(null,'','#home');return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};},[]);
  return [route,navigate];
}
function Home({store,start,navigate}){
  const lesson=Catalog.lessons[0],p=Progress.loadProgress(store.adapter(lesson.id)),cp=checkpoint(store,lesson),known=Object.keys(store.read().knowledge).filter(id=>Catalog.rules[id]).length;
  return <section className="home-screen"><span className="eyebrow">ТВОЯ МУЗИЧНА ПРАКТИКА</span><h1>Чути більше.<br/><span>Розуміти музику.</span></h1><p>Від двох звуків — до руху мелодії. Навчайся у власному темпі.</p><div className="home-next"><span className="eyebrow">РІВЕНЬ {lesson.level} · УРОК {lesson.number}</span><h2>{lesson.title}</h2><p>{cp?stageLabel(lesson,cp):p?.completed?'Урок завершено. Можна повторити з новими звуками.':'Знайомство з висотою звуку'}</p><button className="primary" data-start={lesson.id} onClick={()=>start(lesson.id)}>{cp?'Продовжити навчання':p?.completed?'Повторити урок':'Почати навчання'}</button></div><div className="home-facts"><span>{p?.completed?'1 із 1 доступних уроків завершено':'1 доступний урок'}</span>{p&&<span>Остання слухова перевірка: {p.lastAttempt.correct} із {p.lastAttempt.total}</span>}<button className="quiet" onClick={()=>navigate('knowledge')}>Скарбничка знань · {known}</button></div></section>;
}
function Course({store,start}){return <section className="course-screen"><span className="eyebrow">НАВЧАННЯ</span><h1>Твій музичний шлях</h1>{Catalog.levels.map(level=><section className="course-level" key={level.number}><h2>Рівень {level.number} · {level.title}</h2><ol>{Catalog.lessons.filter(l=>l.level===level.number).map(lesson=>{const p=Progress.loadProgress(store.adapter(lesson.id)),cp=checkpoint(store,lesson);return <li key={lesson.id}><div className="lesson-number" aria-hidden="true">{lesson.number}</div><div><h3>{lesson.title}</h3><p>{lesson.description}</p><span className="lesson-state">{cp?stageLabel(lesson,cp):p?.completed?'✓ Завершено':'Доступно'}</span></div><button className="secondary" data-start={lesson.id} onClick={()=>start(lesson.id)}>{cp?'Продовжити':p?.completed?'Повторити':'Почати'}</button></li>;})}</ol></section>)}</section>;}
function Knowledge({store,start,open}){const ids=Object.keys(store.read().knowledge).filter(id=>Catalog.rules[id]);return <section className="library-screen"><span className="eyebrow">СКАРБНИЧКА ЗНАНЬ</span><h1>Почуте стає зрозумілим.</h1>{ids.length?<><p>Повертайся до пояснень і слухай приклади, коли потрібно.</p><div className="knowledge-list">{ids.map(id=><button className="knowledge-entry" data-rule={id} key={id} onClick={()=>open(id)}><span aria-hidden="true">◇</span><span><strong>{Catalog.rules[id].title}</strong><small>Пояснення та три звукові приклади</small></span><span aria-hidden="true">↗</span></button>)}</div></>:<><p>Правило «Висота звуку» з’явиться тут після трьох навчальних прикладів першого уроку.</p><button className="primary" onClick={()=>start(Catalog.lessons[0].id)}>Почати навчання</button></>}</section>;}
export default function App(){
  const [route,navigate]=useAppRoute(),[panels,setPanels]=useState(null),[,refresh]=useState(0);
  const dialog=useRef(null),live=useRef(null),page=useRef(null);
  const services=useMemo(()=>{let storage;try{storage=window.localStorage;}catch{}return {audio:new LessonAudio(CONFIG),store:createStore(storage),controller:null};},[]);
  const onState=useCallback(()=>refresh(n=>n+1),[]);
  const home=useCallback(()=>navigate('home'),[navigate]);
  const onRule=useCallback(id=>{services.store.unlockRule(id);onState();},[services,onState]);
  useLayoutEffect(()=>{const panel=createPanels(dialog.current,services.audio);setPanels(panel);return ()=>{panel.dispose();services.audio.stop();};},[services]);
  useEffect(()=>{const hide=()=>{if(document.hidden){services.audio.stop();document.querySelectorAll('[data-rule-position]').forEach(el=>el.classList.remove('active'));document.querySelectorAll('[data-example]').forEach(el=>{el.classList.remove('playing');el.setAttribute('aria-pressed','false');});}};document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide);return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);};},[services]);
  const lesson=route.name==='lesson'?Catalog.getLesson(route.id):null,screen=route.name==='lesson'&&!lesson?'home':route.name;
  useLayoutEffect(()=>{panels?.close();services.audio.stop();if(live.current)live.current.textContent='';if(screen!=='lesson'){page.current?.focus({preventScroll:true});window.scrollTo(0,0);}},[route.name,route.id,screen,panels,services]);
  const start=useCallback(id=>navigate('lesson',id),[navigate]);
  const open=useCallback(id=>{if(panels&&Catalog.rules[id])openKnowledge(Catalog.rules[id],{panels,audio:services.audio,controller:services.controller});},[panels,services]);
  const error=services.store.error();
  return <><div className="app"><header className="app-header"><button className="brand" onClick={home} aria-label="Ear Training — головна">ear training<span> / слух у дії</span></button><nav aria-label="Основна навігація" hidden={Boolean(lesson)}>{[['home','Головна'],['course','Навчання'],['knowledge','Скарбничка']].map(([name,label])=><button key={name} data-route={name} aria-current={screen===name?'page':undefined} onClick={()=>navigate(name)}>{label}</button>)}</nav><div className="session-nav" hidden={!lesson}><button className="quiet" onClick={home}>← До головної</button><button className="secondary" id="theory" onClick={()=>open(lesson.ruleIds[0])}>◇ Теорія</button></div></header><div id="storage-error" className="error" role="alert" hidden={!error}>{error}</div>{lesson&&panels?<LessonHost key={lesson.id} lesson={lesson} services={services} panels={panels} onExit={home} onRule={onRule} onState={onState} live={live}/>:<main id="main" className="app-screen" ref={page} tabIndex={-1}>{screen==='course'?<Course store={services.store} start={start}/>:screen==='knowledge'?<Knowledge store={services.store} start={start} open={open}/>:<Home store={services.store} start={start} navigate={navigate}/>}</main>}<footer className="app-footer"><span>Ear Training · Розвивай музичний слух</span></footer></div><dialog id="panel" ref={dialog} aria-labelledby="panel-title"/><div id="live" ref={live} className="sr" role="status" aria-live="polite"/></>;
}
