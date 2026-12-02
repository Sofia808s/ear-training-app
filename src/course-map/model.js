import {selectHomeState,availableLessons} from '../core/home-state.js';
import {SEASON_START,SEASON_END} from '../experience/season.js';
import {localDay,dayNumber} from '../personal/calendar.js';
export const ISLAND_ART=['headphones','violin','guitar','trumpet','synth'];
export function courseMapState(catalog,data){
 const available=availableLessons(catalog.lessons,catalog.levels),overall=selectHomeState({...catalog,data});
 const courses=catalog.levels.flatMap(level=>{const lessons=available.filter(l=>l.level===level.number);if(!lessons.length)return [];const state=selectHomeState({...catalog,lessons,data});const art=ISLAND_ART[level.number-1]||ISLAND_ART[0];return [{...level,art,temporaryArt:!ISLAND_ART[level.number-1],completed:state.completed,total:state.total,current:overall.current?.lesson.level===level.number,recommended:state.current?.lesson.id,resuming:state.kind==='resume',done:state.completed===state.total}];});
 return {courses,current:overall.current?.lesson.id,total:overall.total,completed:overall.completed};
}
export function festivalVisible(now=new Date()){const day=localDay(now);return day<=SEASON_END&&dayNumber(day)>=dayNumber(SEASON_START)-14;}
export function islandLayout(count,columns){const rows=Math.ceil(count/columns);return Array.from({length:count},(_,i)=>{const row=Math.floor(i/columns),offset=i%columns,col=row%2?columns-1-offset:offset;const jitter=columns===3?[-1,2.2,-1.8,1,-1.5,1.6][i%6]:columns===2?[.3,-.3][i%2]:0;return {x:columns===1?(i%2?54:46):100*(col+.5)/columns,y:100*(row+.5)/rows+jitter};});}
export function islandPath(points){if(!points.length)return '';const at=({x,y})=>`${x*10} ${y*10}`;return 'M'+at(points[0])+points.slice(1).map((b,i)=>{const a=points[i],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dy)<.001)return ` C${a.x*10+dx*4} ${a.y*10-65},${b.x*10-dx*4} ${b.y*10+65},${at(b)}`;if(Math.abs(dx)<.001){const bend=a.x>50?120:-120;return ` C${a.x*10+bend} ${a.y*10+dy*3},${b.x*10+bend} ${b.y*10-dy*3},${at(b)}`;}return ` C${a.x*10} ${a.y*10+dy*5},${b.x*10} ${b.y*10-dy*5},${at(b)}`;}).join('');}
