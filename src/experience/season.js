import {DEFAULT_PRACTICE} from '../practice/settings.js';
import {localDay} from '../personal/calendar.js';
export const SEASON_START='2026-12-01',SEASON_END='2027-02-28';
export function seasonalEvent(data,now=new Date()){
 const day=localDay(now),active=day>=SEASON_START&&day<=SEASON_END,sessions=Array.isArray(data.practice?.sessions)?data.practice.sessions:[],completedStages=[0,1,2].filter(i=>sessions.some(r=>r&&Number.isFinite(Date.parse(r.lastAttemptAt))&&r.completed&&r.total>=6&&r.settings?.eventId===`season:winter-2026:${i}`&&localDay(r.lastAttemptAt)>=SEASON_START&&localDay(r.lastAttemptAt)<=SEASON_END&&Date.parse(r.lastAttemptAt)<=now.getTime())),index=[0,1,2].find(i=>!completedStages.includes(i))??2,id=`season:winter-2026:${index}`;
 return {active,done:completedStages.length,completedStages,completed:completedStages.length===3,resumable:Boolean(data.practice?.eventCheckpoints?.[id]),settings:{...DEFAULT_PRACTICE,count:6,category:['intervals','rhythm','chords'][index],eventType:'season',eventId:id},index};
}
