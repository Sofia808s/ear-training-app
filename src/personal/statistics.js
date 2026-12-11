import { loadProgress,validateResult } from '../core/progress.js';
import { validPracticeResult,validMelody } from '../core/workspace-store.js';
import { availableLessons } from '../core/home-state.js';
import { validActivity } from './activity.js';
import { localDay,validDate,streaks } from './calendar.js';
import { SKILLS,skillForKind,categorySkill } from './taxonomy.js';
export function progressFor(data,id){const r=data?.lessons?.[id]||{};return loadProgress({getItem:key=>r[key]===undefined?null:JSON.stringify(r[key])});}
export function historyOf(data,catalog,now=new Date()){
 const rows=new Map(),validLessons=new Set(availableLessons(catalog.lessons,catalog.levels).map(l=>l.id));
 const put=e=>{if(validActivity(e)&&Date.parse(e.at)<=new Date(now).getTime()&&(!e.lessonId||validLessons.has(e.lessonId))){const key=e.type==='lesson'?`lesson:${e.lessonId}:${e.result.lastAttemptAt}`:['practice','diagnostic'].includes(e.type)?`practice:${e.result.id}`:e.id;if(!rows.has(key))rows.set(key,{...e,id:key});}};
 for(const e of Array.isArray(data?.activity?.events)?data.activity.events:[])put(e);
 for(const id of validLessons){const p=progressFor(data,id);for(const r of [p?.lastAttempt,p?.bestAttempt])if(validateResult(r)&&r.completed)put({id:`lesson:${id}:${r.lastAttemptAt}`,type:'lesson',lessonId:id,at:r.lastAttemptAt,result:r,source:'earlier-record'});}
 for(const r of Array.isArray(data?.practice?.sessions)?data.practice.sessions:[])if(validPracticeResult(r))put({id:`practice:${r.id}`,type:r.settings.diagnostic?'diagnostic':'practice',at:r.lastAttemptAt,result:r});
 for(const m of Array.isArray(data?.creations?.melodies)?data.creations.melodies:[])if(validMelody(m)&&m.notes.length>=3)put({id:`melody:${m.id}`,type:'creation',tool:'melody',at:m.updatedAt});
 return [...rows.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
}
export function firstWasAssisted(e){return typeof e.firstAssisted==='boolean'?e.firstAssisted:e.assisted!==false;}
export function sampleOf(result){
 if(Array.isArray(result.evidence)){const checks=result.evidence.filter(e=>e?.independent&&typeof e.first==='boolean');if(checks.length===result.total&&checks.every(e=>typeof e.assisted==='boolean'))return {known:true,correct:checks.filter(e=>!firstWasAssisted(e)&&e.first).length,total:checks.filter(e=>!firstWasAssisted(e)).length,assisted:checks.filter(e=>e.assisted).length,checks};}
 if(Array.isArray(result.assessmentAnswers)&&result.assessmentAnswers.length===result.total&&result.assessmentAnswers.every(e=>e&&typeof e.correct==='boolean'&&(e.assisted===undefined||typeof e.assisted==='boolean')))return {known:true,correct:result.assessmentAnswers.filter(e=>!e.assisted&&e.correct).length,total:result.assessmentAnswers.filter(e=>!e.assisted).length,assisted:result.assessmentAnswers.filter(e=>e.assisted).length,checks:[]};
 return {known:false,correct:0,total:0,assisted:0,checks:[]};
}
function evidenceSkill(e,lesson){return Object.hasOwn(SKILLS,e.skill)?e.skill:e.kind==='keyboard'?'memory':e.kind==='rhythm-write'?'rhythm':skillForKind(e.kind)||(!lesson?.spec?.mixed?skillForKind(lesson?.spec?.main?.kind):null);}
export function statistics(data,catalog,now=new Date()){
 const available=availableLessons(catalog.lessons,catalog.levels),completed=available.filter(l=>progressFor(data,l.id)?.completed),history=historyOf(data,catalog,now),practice=history.filter(e=>e.type==='practice'&&e.result.completed===true),scored=history.filter(e=>['lesson','practice'].includes(e.type)&&e.result.completed===true),skills=Object.fromEntries(Object.keys(SKILLS).map(id=>[id,{id,label:SKILLS[id],correct:0,total:0,lesson:{correct:0,total:0},trainer:{correct:0,total:0}}]));
 let correct=0,total=0,assisted=0,unknown=0,hints=0,replays=0,retries=0;const trend=[];
 for(const e of scored){const r=e.result,s=sampleOf(r),lesson=available.find(l=>l.id===e.lessonId);correct+=s.correct;total+=s.total;assisted+=s.assisted;unknown+=s.known?0:r.total;hints+=Number.isInteger(r.hints)&&r.hints>=0?r.hints:0;replays+=Number.isInteger(r.replays)&&r.replays>=0?r.replays:0;retries+=(Array.isArray(r.evidence)?r.evidence:[]).reduce((sum,e)=>sum+(Number.isInteger(e.retryCount)&&e.retryCount>0?e.retryCount:0),0);if(s.total)trend.push({id:e.id,at:e.at,correct:s.correct,total:s.total,percent:Math.round(s.correct/s.total*100)});
  if(s.checks.length)for(const check of s.checks){if(firstWasAssisted(check))continue;const skill=e.type==='practice'?categorySkill[r.settings.category]||evidenceSkill(check,null):e.lessonId==='pitch-direction'?'pitch':e.lessonId==='feel-pulse'?'rhythm':evidenceSkill(check,lesson);if(skills[skill]){const src=skills[skill][e.type==='practice'?'trainer':'lesson'];skills[skill].total++;src.total++;if(check.first){skills[skill].correct++;src.correct++;}}}
  else if(s.known){const skill=e.lessonId==='pitch-direction'?'pitch':categorySkill[r.settings?.category];if(skills[skill]){const src=skills[skill][e.type==='practice'?'trainer':'lesson'];skills[skill].correct+=s.correct;skills[skill].total+=s.total;src.correct+=s.correct;src.total+=s.total;}}
 }
 const days=history.map(e=>localDay(e.at));for(const e of Array.isArray(data?.mentor?.events)?data.mentor.events:[])if(validDate(e?.at)&&Date.parse(e.at)<=new Date(now).getTime())days.push(localDay(e.at));
 const streak=streaks(days.filter(Boolean),now),confusions=Object.values(data?.mentor?.pairs&&typeof data.mentor.pairs==='object'?data.mentor.pairs:{}).filter(p=>p&&typeof p.kind==='string'&&typeof p.expected==='string'&&typeof p.actual==='string'&&Number.isInteger(p.count)&&p.count>0&&p.expected!==p.actual).sort((a,b)=>b.count-a.count).slice(0,6);
 const recommendations=Object.values(skills).filter(s=>s.total>=6&&s.correct/s.total<.8).sort((a,b)=>a.correct/a.total-b.correct/b.total);
 return {available,completed,history,practice,scored,skills,correct,total,accuracy:total?Math.round(correct/total*100):null,assisted,unknown,hints,replays,retries,trend,streak,confusions,recommendations,activeDays:streak.days.length,coursePercent:available.length?Math.round(completed.length/available.length*100):0};
}
