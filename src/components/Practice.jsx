import { useState,useEffect,useCallback } from 'react';
import LessonHost from './LessonHost.jsx';
import { createCourseLesson } from '../learning/controller.js';
import { INTERVALS,CHORDS } from '../learning/generators.js';
import { SCALES } from '../core/music-material.js';
import { DEFAULT_PRACTICE,PRACTICE_CATEGORIES,RHYTHM_ELEMENTS,loadPracticeSettings,validPracticeSettings,difficultyPreset,createPracticeDefinition } from '../practice/settings.js';
const noop=()=>{};
export default function Practice({services,panels,onState,live,pageRef}){
 const {store}=services,[settings,setSettings]=useState(()=>loadPracticeSettings(store.read().preferences.practiceSettings)),[active,setActive]=useState(null),[message,setMessage]=useState('');
 const exit=useCallback(()=>{setActive(null);onState();},[onState]);
 useEffect(()=>{if(!active)pageRef?.current?.focus({preventScroll:true});},[active,pageRef]);
 function change(patch){const value={...settings,...patch};setSettings(value);setMessage('');if(validPracticeSettings(value)&&!store.savePracticeSettings(value))setMessage(store.error());}
 function start(value,resume=false){if(!validPracticeSettings(value))return;if(store.practiceState().invalid){setMessage('Не вдалося прочитати збережені тренування. Дані курсу не змінено.');return;}if(!resume)store.clearPracticeCheckpoint();store.savePracticeSettings(value);setSettings(value);setActive({...createPracticeDefinition(value),create:createCourseLesson});}
 function pool(key,items){return <fieldset className="practice-pool"><legend>Що тренуємо</legend>{Object.entries(items).map(([id,value])=><label key={id}><input type="checkbox" checked={settings[key].includes(id)} onChange={()=>change({[key]:settings[key].includes(id)?settings[key].filter(x=>x!==id):[...settings[key],id]})}/>{value.label||value}</label>)}</fieldset>;}
 if(active&&panels)return <LessonHost lesson={active} services={services} panels={panels} onExit={exit} onRule={noop} onState={onState} live={live}/>;
 const practice=store.practiceState(),saved=practice.checkpoint,canResume=saved&&validPracticeSettings(saved.settings),last=practice.sessions.at(-1);
 return <main id="main" className="app-screen" ref={pageRef} tabIndex={-1}><section className="practice-screen"><span className="eyebrow">СЛУХОВА ЛАБОРАТОРІЯ · ВІЛЬНА ПРАКТИКА</span><h1>Тренуй те, що хочеш чути.</h1><p>Обирай навичку й складність незалежно від проходження курсу.</p>
 {canResume&&<div className="resume-practice"><p>Є незавершене тренування.</p><button className="secondary" onClick={()=>start(saved.settings,true)}>Продовжити тренування</button></div>}
 <div className="practice-categories" role="group" aria-label="Категорія тренування">{PRACTICE_CATEGORIES.map(c=><button key={c.id} aria-pressed={settings.category===c.id} onClick={()=>change({category:c.id,...(c.id==='scales'&&settings.direction==='harmonic'?{direction:'ascending'}:{})})}><strong>{c.title}</strong><span>{c.description}</span></button>)}</div>
 <form className="practice-settings" onSubmit={e=>{e.preventDefault();start(settings);}}><div className="settings-row"><label>Складність<select value={settings.difficulty} onChange={e=>{const value=difficultyPreset(settings,e.target.value);change(value);}}><option value="beginner">Початкова</option><option value="intermediate">Середня</option><option value="advanced">Складніша</option></select></label><label>Кількість завдань<select value={settings.count} onChange={e=>change({count:Number(e.target.value)})}>{[6,8,12,18,24].map(n=><option key={n}>{n}</option>)}</select></label></div>
 {['intervals','mixed'].includes(settings.category)&&pool('intervals',INTERVALS)}{['chords','mixed'].includes(settings.category)&&pool('chords',CHORDS)}{['scales','mixed'].includes(settings.category)&&pool('scales',SCALES)}{['rhythm','mixed'].includes(settings.category)&&pool('rhythms',RHYTHM_ELEMENTS)}
 {['intervals','scales','mixed'].includes(settings.category)&&<label>Спосіб відтворення<select value={settings.direction} onChange={e=>change({direction:e.target.value})}><option value="ascending">Висхідне</option><option value="descending">Низхідне</option>{settings.category!=='scales'&&<option value="harmonic">Одночасне — для інтервалів</option>}<option value="random">Змінювати напрям</option></select></label>}
 {['chords','mixed'].includes(settings.category)&&<label>Звучання акордів<select value={settings.playback} onChange={e=>change({playback:e.target.value})}><option value="together">Разом</option><option value="arpeggio">Арпеджіо</option><option value="both">Разом, потім арпеджіо</option></select></label>}
 {['rhythm','mixed'].includes(settings.category)&&<label>Ритмічна дія<select value={settings.rhythmMode} onChange={e=>change({rhythmMode:e.target.value})}><option value="tap">Відстукувати</option><option value="write">Записувати клітинками</option></select></label>}
 {['memory','mixed'].includes(settings.category)&&<label>Мелодична дія<select value={settings.memoryMode} onChange={e=>change({memoryMode:e.target.value})}><option value="repeat">Відтворювати клавішами</option><option value="compare">Порівнювати два приклади</option></select></label>}
 {!validPracticeSettings(settings)&&<p role="alert">Обери принаймні один елемент у кожній групі.</p>}<button type="submit" className="primary" disabled={!validPracticeSettings(settings)||!panels}>{saved?'Почати нове тренування':'Почати тренування'}</button></form>
 {last&&<section className="practice-history"><h2>Остання сесія</h2><p>{last.correct} із {last.total} перших відповідей · {Math.round(last.correct/last.total*100)}%</p><p>Завершених тренувань: {practice.sessions.length}</p></section>}{message&&<p role="alert">{message}</p>}
 </section></main>;
}
