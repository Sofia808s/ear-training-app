import {t} from '../i18n/index.js';
import * as Catalog from '../core/catalog.js';
import { loadProgress } from '../core/progress.js';
import { selectHomeState, safeCheckpoint, checkpointLabel } from '../core/home-state.js';

export default function Course({store,start,levelFilter=null}){
 const view=selectHomeState({...Catalog,data:store.read()}),currentId=view.current?.lesson.id;
 return <section className="course-screen musical-journey">{!levelFilter&&<><span className="eyebrow">{t('journey.eyebrow')}</span><h1>{t('journey.title')}</h1><p className="journey-intro">{t('journey.intro')}</p></>}
 <div className="journey-levels">{Catalog.levels.filter(level=>!levelFilter||level.number===levelFilter).map(level=>{
  const all=Catalog.curriculum.filter(l=>l.level===level.number),ready=Catalog.lessons.filter(l=>l.level===level.number),completed=ready.filter(l=>loadProgress(store.adapter(l.id))?.completed).length,levelComplete=ready.length===all.length&&completed===all.length;
  return <details className="journey-level" key={level.number} open={Boolean(levelFilter)||level.number===view.current?.lesson.level} style={{'--level-accent':level.accent}}><summary><span className="level-emblem" aria-hidden="true">{levelComplete?'✓':String(level.number).padStart(2,'0')}</span><span><span className="eyebrow">РІВЕНЬ {level.number}</span><strong>{level.title}</strong><small>{levelComplete?t('journey.done'):t('journey.progress',{done:completed,total:ready.length})}</small></span><span className="level-toggle" aria-hidden="true">＋</span></summary><p className="level-description">{level.description}</p>
  <ol className="lesson-route">{all.map(def=>{const lesson=Catalog.getLesson(def.id),p=lesson?loadProgress(store.adapter(lesson.id)):null,cp=lesson?safeCheckpoint(lesson,store.lesson(lesson.id).checkpoint):null,current=lesson?.id===currentId,status=!lesson?'planned':cp?'current':p?.completed?'completed':current?'current':'available';
   return <li key={def.id} className={`lesson-node ${status} ${lesson?.spec?.mixed?'mission-node':''}`}><span className="route-marker" aria-hidden="true">{status==='completed'?'✓':def.number}</span><div className="route-copy"><span className="route-status">{status==='planned'?'У програмі курсу':cp?checkpointLabel(lesson,cp):status==='completed'?t('journey.completed'):current?t('journey.current'):t('journey.available')}</span>{lesson?.spec?.mixed&&<span className="mission-label">{t('journey.mission')}</span>}<h3>{def.title}</h3><p>{def.goal}</p></div>{lesson&&<button className={current&&!levelFilter?'primary':'secondary'} data-start={lesson.id} onClick={()=>start(lesson.id)}>{cp?t('journey.resume'):p?.completed?t('journey.repeat'):t('journey.begin')}<span aria-hidden="true"> →</span></button>}</li>;
  })}</ol></details>;
 })}</div></section>;
}
