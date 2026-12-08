import {availableLessons,selectHomeState,safeCheckpoint} from '../core/home-state.js';
import {loadProgress} from '../core/progress.js';
export function routeEntries(catalog,data,level){const lessons=availableLessons(catalog.lessons,catalog.levels).filter(l=>l.level===level),view=selectHomeState({...catalog,lessons,data});return lessons.map(lesson=>{const value=data.lessons?.[lesson.id]||{},completed=Boolean(loadProgress({getItem:key=>value[key]?JSON.stringify(value[key]):null})?.completed),pending=Boolean(safeCheckpoint(lesson,value.checkpoint));const progress=loadProgress({getItem:key=>value[key]?JSON.stringify(value[key]):null}),last=progress?.lastAttempt,practise=Boolean(completed&&last&&last.total>0&&last.correct/last.total<.6);return {lesson,completed,pending,practise,current:view.current?.lesson.id===lesson.id};});}
export const bends=[42,57,38,53,43,60];
export function lessonRoutePath(count,vertical=false){const pts=Array.from({length:count},(_,i)=>vertical?[i%2?570:430,130+i*210]:[145+i*230,bends[i%bends.length]*6]);return pts.length?'M'+pts[0].join(' ')+pts.slice(1).map((b,i)=>{const a=pts[i];return vertical?` C${a[0]} ${a[1]+105},${b[0]} ${b[1]-105},${b.join(' ')}`:` C${a[0]+115} ${a[1]},${b[0]-115} ${b[1]},${b.join(' ')}`;}).join(''):'';}

export function scrollEdges(left,width,total){return {left:left>2,right:left+width<total-2};}
