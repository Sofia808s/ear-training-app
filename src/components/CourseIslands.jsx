import {themeVars} from '../stage03/themes.js';
import {trapDialogFocus} from '../course-map/dialog-focus.js';
import {useRef,useEffect,useState} from 'react';
import {rewards} from '../personal/rewards.js';
import {courseMapState,islandLayout,islandPath} from '../course-map/model.js';
import {courseMapCopy as text} from '../course-map/copy.js';
import {formatNumber} from '../i18n/index.js';
import {courseIdentity} from '../design/courses.js';
function RouteLayer({count,columns}){const points=islandLayout(count,columns);return <svg className={`island-route route-columns-${columns}`} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path className="route-halo" d={islandPath(points)}/><path className="route-ribbon" d={islandPath(points)}/><path className="route-thread" d={islandPath(points)}/></svg>;}
function ContinueCard({course,lesson,start}){
 const identity=courseIdentity(course.number);
 return <section className="continue-card" style={{'--course-main':identity.colors.main,'--course-second':identity.colors.accent}} aria-labelledby="continue-title">
  <div className="continue-copy"><span className="continue-eyebrow">{text.level} {course.number} · {course.title}</span><h2 id="continue-title">{lesson.title}</h2><p>{identity.skill}</p></div>
  <div className="continue-progress" aria-hidden="true"><progress max={course.total} value={course.completed}/><small>{course.completed} / {course.total}</small></div>
  <button className="continue-action" onClick={()=>start(lesson.id)}>{course.resuming?text.resume:text.begin}</button>
 </section>;
}
export default function CourseIslands({store,catalog,start,navigate,now}){
 const data=store.read(),{courses,current:currentId}=courseMapState(catalog,data),currentLesson=currentId&&catalog.getLesson?catalog.getLesson(currentId):catalog.lessons.find(l=>l.id===currentId),currentCourse=courses.find(c=>c.current),xp=rewards(data,catalog,now).xp,[panel,setPanel]=useState(null),dialog=useRef(null),opener=useRef(null);
 useEffect(()=>{const node=dialog.current;if(panel!==null&&!node.open){node.showModal();node.querySelector('[data-map-close]')?.focus();}else if(panel===null&&node.open){node.close();if(opener.current?.isConnected)opener.current.focus({preventScroll:true});}},[panel]);
 useEffect(()=>()=>{dialog.current?.close();},[]);
 function open(value,e){opener.current=e.currentTarget;setPanel(value);}
 function go(name,id){setPanel(null);navigate(name,id);}
 return <section className="course-islands" aria-labelledby="islands-title"><header className="islands-header"><div className="islands-brand"><svg viewBox="0 0 52 44" aria-hidden="true"><path d="M6 19v6m10-16v26M26 4v36M36 12v20m10-13v6" stroke="currentColor" strokeWidth="7" strokeLinecap="round"/></svg><div><strong>{text.brand}</strong><h1 id="islands-title">{text.title}</h1></div></div>{currentLesson&&currentCourse&&<ContinueCard course={currentCourse} lesson={currentLesson} start={start}/>}<div className="islands-account"><span className="islands-xp" aria-label={`${text.xp}: ${formatNumber(xp)} XP`}><span aria-hidden="true">✧</span><strong>{formatNumber(xp)}</strong><small>XP</small></span></div></header>
 <div className="archipelago" style={{'--course-count':courses.length,'--map-rows':Math.ceil(courses.length/3)}} aria-label={text.map}>
  <div className="island-cloud cloud-one" aria-hidden="true"/><div className="island-cloud cloud-two" aria-hidden="true"/>
  {[3,2,1].map(columns=><RouteLayer key={columns} count={courses.length} columns={columns}/>)}
  {courses.map((course,index)=>{const positions=[3,2,1].map(n=>islandLayout(courses.length,n)[index]);return <button className={`music-island island-${course.art}${course.current?' island-current':''}${course.done?' island-complete':''}${course.art==='scene'?' island-scene':''}`} key={course.number} style={{...themeVars(course.number),'--x-wide':positions[0].x+'%','--y-wide':positions[0].y+'%','--x-mid':positions[1].x+'%','--y-mid':positions[1].y+'%','--x-small':positions[2].x+'%','--y-small':positions[2].y+'%','--float-delay':`${index*-.85}s`}} aria-label={`${text.level} ${course.number}. ${course.title}. ${text.courseProgress}: ${course.completed} ${'/'} ${course.total}. ${text.open}.`} aria-current={course.current?'step':undefined} onClick={()=>go('course',String(course.number))}>
   <span className="island-aura" aria-hidden="true"/><span className="island-art-float"><img className="island-art" src={courseIdentity(course.number).art.src} alt="" draggable="false" loading={index<3?'eager':'lazy'} decoding="async" width={courseIdentity(course.number).art.width} height={courseIdentity(course.number).art.height}/></span>
   <span className="island-caption"><span className="island-course-number">{text.level} {course.number}</span><span className="island-course-title">{course.title}</span><span className="island-course-skill">{courseIdentity(course.number).skill}</span><span className="island-progress"><progress max={course.total} value={course.completed} aria-hidden="true"/><small>{course.completed} / {course.total}</small></span></span>
   {course.current&&<span className="island-current-label">{course.done?'✓ '+text.completed:text.current}</span>}{course.done&&!course.current&&<span className="island-done-mark" aria-hidden="true">✓</span>}
  </button>;})}
 </div>
 <dialog className={`island-dialog ${panel==='menu'?'island-menu-dialog':'island-lessons-dialog'}`} ref={dialog} id="course-map-dialog" aria-labelledby="map-dialog-title" onKeyDown={trapDialogFocus} onCancel={e=>{e.preventDefault();setPanel(null);}} onClick={e=>{if(e.target===e.currentTarget)setPanel(null);}}><div className="island-dialog-inner"><div className="island-dialog-heading"><h2 id="map-dialog-title">{text.title}</h2><button data-map-close aria-label={text.close} onClick={()=>setPanel(null)}>×</button></div></div></dialog>
 </section>;
}
