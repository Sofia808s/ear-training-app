import {validExperience} from '../experience/pilots.js';
import { atlas } from '../pedagogy/atlas.js';
import { pedagogyForLesson } from '../pedagogy/plans.js';
import { DURATIONS } from '../core/music-material.js';
import { validateScore } from '../core/score.js';
import { makeTask,taskSeries,optionsFor,rng } from './generators.js';
export function buildLesson(definition,seed){
 const r=rng(seed),spec=definition.spec,tasks=[],demoConfigs=[...(spec.mixed||[spec.main])];
 if(spec.application&&!demoConfigs.some(c=>c.kind===spec.application.kind&&c.tool===spec.application.tool))demoConfigs.push(spec.application);
 const add=(task,phase,independent=false)=>tasks.push({...task,id:`task-${tasks.length}`,phase,independent});
 if(!spec.skipDemos)for(const config of demoConfigs){const count=spec.mixed?1:Math.max(1,optionsFor(config).length);for(let i=0;i<count;i++){const task=makeTask(config,r,i);if(config.kind==='chord'){const notes=task.score.events[0].notes;task.score=validateScore({events:[...task.score.events,...notes.map((n,index)=>({at:1.65+index*.52,duration:.4,notes:[n]}))],duration:1.65+(notes.length-1)*.52+.55});}add({...task,interaction:task.kind,kind:'demo'},'demo');}}
 if(['creative','phrase-creative'].includes(spec.main.kind))add(makeTask(spec.main,r),'apply');
 else {for(const task of taskSeries(spec.main,spec.guided,r))add(task,'practice');
  if(spec.mixed){if(spec.mixCount){const groups=spec.mixed.map((config,i)=>taskSeries(config,Math.floor(spec.mixCount/spec.mixed.length)+(i<spec.mixCount%spec.mixed.length?1:0),r));const mixed=groups.flat();for(let i=mixed.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[mixed[i],mixed[j]]=[mixed[j],mixed[i]];}for(const t of mixed)add(t,'check',true);}else for(const config of spec.mixed)add(makeTask(config,r,Math.floor(r()*Math.max(1,optionsFor(config).length))),'check',true);}
  else for(const task of taskSeries(spec.main,spec.checks,r))add(task,'check',true);
 }
 if(spec.application){const application=makeTask(spec.application,r,Math.floor(r()*Math.max(1,optionsFor(spec.application).length)));add(application,'apply',application.kind!=='creative');}
 return tasks;
}
export const newRecord=()=>({heard:false,examples:[],first:null,firstAssisted:null,lastCorrect:null,failures:0,resolved:false,revealed:false,assisted:false,input:[],durations:[],selectedDuration:.5,editIndex:null,edited:false,createdHeard:null,attempts:[],answers:[],supportActions:[],replays:0});
export function inputSignature(task,record){return task.notation?JSON.stringify({notes:record.input,durations:record.durations}):JSON.stringify(record.input);}
export function creativeInputValid(task,record){return task.tool==='rhythm'?record.input.some(Boolean):task.tool==='duration'?[1,4].includes(record.input.length):task.tool==='phrase'?record.input.length>=3&&Math.abs(record.durations.reduce((a,b)=>a+b,0)-task.targetBeats)<.000001:record.input.length>=3;}
export function initialInput(task){return task.kind==='rhythm-write'?task.pattern.map(()=>false): task.kind==='complete-rhythm'?task.pattern.map((on,i)=>i<6?on:false):task.kind==='creative'&&task.tool==='rhythm'?[true,false,true,false,true,false,true,false]:[];}
export function phaseIndex(tasks,cursor){return tasks.slice(0,cursor).filter(t=>t.phase===tasks[cursor].phase).length;}
export function validCourseCheckpoint(v,lesson){
 try{
  if(!v||(v.specRevision??1)!==(lesson.spec.revision??1)||v.version!==1||v.schema!=='shared-course-1'||v.lessonId!==lesson.id||!Number.isInteger(v.seed)||v.seed<0||v.seed>4294967295||typeof v.started!=='boolean'||typeof v.pending!=='boolean'||!Number.isInteger(v.hints)||v.hints<0||!Number.isInteger(v.replays)||v.replays<0)return false;
  const tasks=buildLesson(lesson,v.seed);if(!Number.isInteger(v.cursor)||v.cursor<0||v.cursor>=tasks.length||!Array.isArray(v.records)||v.records.length!==tasks.length)return false;
  if(!v.started&&v.cursor!==0)return false;
  if(v.phase!==(v.started?tasks[v.cursor].phase:'intro')||v.index!==(v.started?phaseIndex(tasks,v.cursor):0))return false;
  if(!validExperience(v.experience,lesson))return false;
  if(!validRecords(tasks,v.records))return false;
  if(v.teaching!==undefined){const q=v.teaching,allowed=pedagogyForLesson(lesson).sequence;if(!q||!Array.isArray(q.ids)||q.ids.some(id=>!allowed.includes(id))||new Set(q.ids).size!==q.ids.length||!Number.isInteger(q.index)||q.index<0||q.index>q.ids.length||typeof q.heard!=='boolean'||q.index<q.ids.length&&(!Number.isInteger(q.example??0)||(q.example??0)<0||(q.example??0)>=atlas[q.ids[q.index]].demonstrations.length))return false;}
  if(v.review!==undefined&&v.review!==null){const q=v.review;if(!q||q.origin!==v.cursor||!Number.isInteger(q.seed)||q.seed<0||q.seed>4294967295||!v.records[v.cursor].resolved||!validRecords([makeReviewTask(lesson,v.seed,q.origin,q.seed)],[q.record]))return false;}
  if(v.records.slice(0,v.cursor).some((s,i)=>tasks[i].kind==='demo'?!(s.heard||s.skipped===true):!s.resolved))return false;
  return true;
 }catch{return false;}
}

export function makeReviewTask(lesson,seed,cursor,reviewSeed){const original=buildLesson(lesson,seed)[cursor],r=rng(reviewSeed),config=original.config;const index=Math.floor(r()*Math.max(1,optionsFor(config).length));return {...makeTask(config,r,index),phase:'apply',independent:false,id:'reinforcement'};}
function validRecords(tasks,records){
  if(!records.every((s,i)=>s&&['heard','resolved','revealed','assisted','edited'].every(k=>typeof s[k]==='boolean')&&(s.first===null||typeof s.first==='boolean')&&Number.isInteger(s.failures)&&s.failures>=0&&s.failures<=3&&Array.isArray(s.input)&&s.input.length<=64&&s.input.every(n=>typeof n==='boolean'||Number.isInteger(n)&&n>=21&&n<=108||tasks[i].tool==='duration'&&[.25,.95].includes(n))&&Array.isArray(s.examples)&&s.examples.every(x=>Number.isInteger(x)&&x>=0&&x<2)&&Array.isArray(s.attempts)&&s.attempts.length<=100&&(s.createdHeard===null||typeof s.createdHeard==='string')&&(tasks[i].kind!=='complete-rhythm'||s.input.length===8)))return false;
  for(let i=0;i<tasks.length;i++){
   const t=tasks[i],s=records[i];
   if(['keyboard','complete-melody','notation'].includes(t.kind)&&(s.input.length>t.target.length||!s.input.every(n=>t.keys.includes(n))))return false;
   if(t.kind==='creative'&&(t.tool==='rhythm'?(s.input.length!==8||!s.input.every(n=>typeof n==='boolean')):t.tool==='duration'?(![0,1,4].includes(s.input.length)||!s.input.every(n=>[.25,.95].includes(n))):(s.input.length>(t.maxNotes||8)||!s.input.every(n=>t.keys.includes(n)))))return false;
   if(['complete-rhythm','rhythm-write'].includes(t.kind)&&(s.input.length!==t.pattern.length||!s.input.every(n=>typeof n==='boolean')))return false;
   if(t.notation&&(!Array.isArray(s.durations)||s.durations.length!==s.input.length||!s.durations.every(n=>DURATIONS.some(d=>Math.abs(d-n)<.00001))||!DURATIONS.some(d=>Math.abs(d-s.selectedDuration)<.00001)))return false;
   if(s.editIndex!==undefined&&s.editIndex!==null&&(!Number.isInteger(s.editIndex)||s.editIndex<0||s.editIndex>=s.input.length))return false;
   if(s.firstAssisted!==undefined&&s.firstAssisted!==null&&typeof s.firstAssisted!=='boolean')return false;
   if(!s.attempts.every(a=>a&&Array.isArray(a.offsets)&&a.offsets.length<=64&&a.offsets.every(n=>Number.isFinite(n)&&n>=-1000&&n<=10000)))return false;
   if(s.resolved&&(t.kind==='creative'?(!s.edited||s.createdHeard!==inputSignature(t,s)):(!s.heard||typeof s.first!=='boolean')))return false;
  }
  if(records.some(s=>s.answers!==undefined&&(!Array.isArray(s.answers)||s.answers.length>100||s.answers.some(a=>typeof a.value!=='string'||a.value.length>10000||typeof a.correct!=='boolean'))))return false;
 return true;
}
