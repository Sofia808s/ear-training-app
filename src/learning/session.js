import { validateScore } from '../core/score.js';
import { makeTask,taskSeries,optionsFor,rng } from './generators.js';
export function buildLesson(definition,seed){
 const r=rng(seed),spec=definition.spec,tasks=[],demoConfigs=[...(spec.mixed||[spec.main])];
 if(spec.application&&!demoConfigs.some(c=>c.kind===spec.application.kind&&c.tool===spec.application.tool))demoConfigs.push(spec.application);
 const add=(task,phase,independent=false)=>tasks.push({...task,id:`task-${tasks.length}`,phase,independent});
 for(const config of demoConfigs){const count=spec.mixed?1:Math.max(1,optionsFor(config).length);for(let i=0;i<count;i++){const task=makeTask(config,r,i);if(config.kind==='chord'){const notes=task.score.events[0].notes;task.score=validateScore({events:[...task.score.events,...notes.map((n,index)=>({at:1.65+index*.52,duration:.4,notes:[n]}))],duration:1.65+(notes.length-1)*.52+.55});}add({...task,interaction:task.kind,kind:'demo'},'demo');}}
 if(spec.main.kind==='creative')add(makeTask(spec.main,r),'apply');
 else {for(const task of taskSeries(spec.main,spec.guided,r))add(task,'practice');
  if(spec.mixed)for(const config of spec.mixed)add(makeTask(config,r,Math.floor(r()*Math.max(1,optionsFor(config).length))),'check',true);
  else for(const task of taskSeries(spec.main,spec.checks,r))add(task,'check',true);
 }
 if(spec.application)add(makeTask(spec.application,r,Math.floor(r()*Math.max(1,optionsFor(spec.application).length))),'apply',spec.application.kind!=='creative');
 return tasks;
}
export const newRecord=()=>({heard:false,examples:[],first:null,lastCorrect:null,failures:0,resolved:false,revealed:false,assisted:false,input:[],edited:false,createdHeard:null,attempts:[]});
export function initialInput(task){return task.kind==='complete-rhythm'?task.pattern.map((on,i)=>i<6?on:false):task.kind==='creative'&&task.tool==='rhythm'?[true,false,true,false,true,false,true,false]:[];}
export function phaseIndex(tasks,cursor){return tasks.slice(0,cursor).filter(t=>t.phase===tasks[cursor].phase).length;}
export function validCourseCheckpoint(v,lesson){
 try{
  if(!v||(v.specRevision??1)!==(lesson.spec.revision??1)||v.version!==1||v.schema!=='shared-course-1'||v.lessonId!==lesson.id||!Number.isInteger(v.seed)||v.seed<0||v.seed>4294967295||typeof v.started!=='boolean'||typeof v.pending!=='boolean'||!Number.isInteger(v.hints)||v.hints<0||!Number.isInteger(v.replays)||v.replays<0)return false;
  const tasks=buildLesson(lesson,v.seed);if(!Number.isInteger(v.cursor)||v.cursor<0||v.cursor>=tasks.length||!Array.isArray(v.records)||v.records.length!==tasks.length)return false;
  if(!v.started&&v.cursor!==0)return false;
  if(v.phase!==(v.started?tasks[v.cursor].phase:'intro')||v.index!==(v.started?phaseIndex(tasks,v.cursor):0))return false;
  if(!v.records.every((s,i)=>s&&['heard','resolved','revealed','assisted','edited'].every(k=>typeof s[k]==='boolean')&&(s.first===null||typeof s.first==='boolean')&&Number.isInteger(s.failures)&&s.failures>=0&&s.failures<=3&&Array.isArray(s.input)&&s.input.length<=16&&s.input.every(n=>typeof n==='boolean'||Number.isInteger(n)&&n>=21&&n<=108||tasks[i].tool==='duration'&&[.25,.95].includes(n))&&Array.isArray(s.examples)&&s.examples.every(x=>Number.isInteger(x)&&x>=0&&x<2)&&Array.isArray(s.attempts)&&s.attempts.length<=100&&(s.createdHeard===null||typeof s.createdHeard==='string')&&(tasks[i].kind!=='complete-rhythm'||s.input.length===8)))return false;
  for(let i=0;i<tasks.length;i++){
   const t=tasks[i],s=v.records[i];
   if(['keyboard','complete-melody'].includes(t.kind)&&(s.input.length>t.target.length||!s.input.every(n=>t.keys.includes(n))))return false;
   if(t.kind==='creative'&&(t.tool==='rhythm'?(s.input.length!==8||!s.input.every(n=>typeof n==='boolean')):t.tool==='duration'?(s.input.length>1||!s.input.every(n=>[.25,.95].includes(n))):(s.input.length>8||!s.input.every(n=>t.keys.includes(n)))))return false;
   if(t.kind==='complete-rhythm'&&!s.input.every(n=>typeof n==='boolean'))return false;
   if(!s.attempts.every(a=>a&&Array.isArray(a.offsets)&&a.offsets.length<=64&&a.offsets.every(n=>Number.isFinite(n)&&n>=-1000&&n<=10000)))return false;
   if(s.resolved&&(t.kind==='creative'?(!s.edited||s.createdHeard!==JSON.stringify(s.input)):(!s.heard||typeof s.first!=='boolean')))return false;
  }
  if(v.records.slice(0,v.cursor).some((s,i)=>tasks[i].kind==='demo'?!s.heard:!s.resolved))return false;
  return true;
 }catch{return false;}
}
