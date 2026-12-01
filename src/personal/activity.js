import { object } from './profile.js';
import { validateResult } from '../core/progress.js';
import { validPracticeResult,validMelody } from '../core/workspace-store.js';
import { validDate } from './calendar.js';
export function validActivity(e){return Boolean(object(e)&&typeof e.id==='string'&&e.id.length<300&&['lesson','practice','diagnostic','creation'].includes(e.type)&&validDate(e.at)&&(e.type==='creation'?['rhythm','melody','chord','piano'].includes(e.tool):e.type==='lesson'?typeof e.lessonId==='string'&&validateResult(e.result)&&e.at===e.result.lastAttemptAt:validPracticeResult(e.result)&&e.at===e.result.lastAttemptAt&&((e.type==='diagnostic')===Boolean(e.result.settings.diagnostic))));}
export function activityBranch(data){if(data.activity!==undefined&&(!object(data.activity)||data.activity.version!==1||!Array.isArray(data.activity.events)||!data.activity.events.every(validActivity)))throw Error('Некоректна історія активності.');return data.activity??={version:1,events:[]};}
export function addActivity(data,event){if(!validActivity(event))throw Error('Некоректна подія.');const v=activityBranch(data);if(!v.events.some(e=>e.id===event.id))v.events.push(event);}
export function trackChanges(previous,next){
 const candidates=[];
 for(const [id,record]of Object.entries(next.lessons||{})){const r=record.progress?.lastAttempt||record.legacy,old=previous.lessons?.[id]?.progress?.lastAttempt||previous.lessons?.[id]?.legacy;if(validateResult(r)&&r.completed&&JSON.stringify(r)!==JSON.stringify(old))candidates.push({id:`lesson:${id}:${r.lastAttemptAt}`,type:'lesson',lessonId:id,at:r.lastAttemptAt,result:r});}
 const prior=new Set((previous.practice?.sessions||[]).filter(object).map(s=>s.id));for(const r of next.practice?.sessions||[])if(validPracticeResult(r)&&!prior.has(r.id))candidates.push({id:`practice:${r.id}`,type:r.settings.diagnostic?'diagnostic':'practice',at:r.lastAttemptAt,result:r});
 const oldMelodies=new Set((previous.creations?.melodies||[]).filter(object).map(m=>m.id));for(const m of next.creations?.melodies||[])if(validMelody(m)&&m.notes.length>=3&&!oldMelodies.has(m.id))candidates.push({id:`melody:${m.id}`,type:'creation',tool:'melody',at:m.updatedAt});
 for(const e of candidates)addActivity(next,e);
}
export function hashText(text){let n=2166136261;for(const c of text){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0).toString(16);}
