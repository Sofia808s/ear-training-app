import { validWorkshop, validPattern } from '../../core/rhythm-pattern.js';
import { RHYTHM } from '../../core/rhythm.js';
export function validPulseCheckpoint(v,lesson){
 if(!v||v.version!==1||v.lessonId!==lesson.id||!['intro','A','bridge','B','C','D','E'].includes(v.phase))return false;
 const counts={intro:1,A:2,bridge:1,B:2,C:2,D:3,E:1};if(!Number.isInteger(v.index)||v.index<0||v.index>=counts[v.phase])return false;
 const tempo=n=>Number.isFinite(n)&&n>=RHYTHM.minBpm&&n<=RHYTHM.maxBpm;
 const session=v.session;if(!session||!Array.isArray(session.demos)||session.demos.length!==2||!session.demos.every(tempo)||!Array.isArray(session.together)||session.together.length!==2||!session.together.every(tempo)||!Array.isArray(session.continuation)||session.continuation.length!==3||!session.continuation.every(tempo)||!Array.isArray(session.comparisons)||session.comparisons.length!==2)return false;
 if(!session.comparisons.every(t=>tempo(t.bpm)&&[0,1].includes(t.answer)&&Array.isArray(t.examples)&&t.examples.length===2&&t.examples.every(a=>Array.isArray(a)&&a.length===6&&a[0]===0&&a.every((x,i)=>Number.isFinite(x)&&x>=0&&(!i||x>a[i-1])))))return false;
 const outcome=r=>r===null||Boolean(r&&typeof r.good==='boolean'&&Number.isInteger(r.tapCount)&&r.tapCount>=0&&typeof r.kind==='string'&&typeof r.message==='string');
 const rounds=(a,count)=>Array.isArray(a)&&a.length===count&&a.every(r=>r&&outcome(r.first)&&Array.isArray(r.attempts)&&r.attempts.every(outcome));
 if(!rounds(v.together,2)||!rounds(v.continuation,3)||!Array.isArray(v.recognition)||v.recognition.length!==2||!v.recognition.every(r=>r===null||(r&&[0,1].includes(r.choice)&&typeof r.correct==='boolean')))return false;
 if(!Array.isArray(v.heard)||!v.heard.every(id=>typeof id==='string')||!tempo(v.creativeBpm)||!(outcome(v.creative)||v.creative?.kind==='pattern'&&validPattern(v.creative.pattern)&&tempo(v.creative.bpm)&&typeof v.creative.reference==='boolean')||typeof v.pending!=='boolean'||!Number.isInteger(v.hints)||v.hints<0||!Number.isInteger(v.replays)||v.replays<0)return false;
 if(v.workshop!==undefined&&!validWorkshop(v.workshop))return false;
 if(['C','D','E'].includes(v.phase)&&!v.recognition.every(Boolean))return false;
 if(['D','E'].includes(v.phase)&&!v.together.every(r=>r.first))return false;
 if(v.phase==='E'&&!v.continuation.every(r=>r.first))return false;
 return true;
}
