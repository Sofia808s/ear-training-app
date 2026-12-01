import {messages} from '../i18n/index.js';
import {validateScore} from '../core/score.js';
export const PILOT_IDS=['sound-duration','thirds','tonic'];
const event=(at,duration,...notes)=>({at,duration,notes});
const score=(events,duration)=>validateScore({events,duration});
export function durationMotif(durations,root=60){let at=0;const events=durations.map(d=>{const e=event(at,d,root);at+=d+.18;return e;});return score(events,at+.12);}
const join=(a,b,gap=.7)=>score([...a.events,...b.events.map(e=>({...e,at:e.at+a.duration+gap}))],a.duration+gap+b.duration);
const context=()=>score([event(0,.65,60,64,67),event(.9,.65,55,59,62),event(1.8,.65,60,64,67),event(2.7,.65,60)],3.65);
const phrase=end=>score([event(0,.4,60),event(.65,.4,64),event(1.3,.4,67),event(1.95,.65,end)],2.85);
const third=n=>score([event(0,.55,60),event(.9,.65,n)],1.85);
export function pilotScenes(id){if(!PILOT_IDS.includes(id))return [];const data=messages.pilot[id];let scores,types;
 if(id==='sound-duration'){scores=[score([event(0,.28,60),event(1.05,1.05,60)],2.4),join(durationMotif([.25,.25,.25,.25]),durationMotif([.25,.25,.25,.95])),score([event(0,.9,64),event(1.5,.35,64)],2.2)];types=['duration','duration','duration'];}
 if(id==='thirds'){scores=[join(third(63),third(64)),third(63),third(64)];types=['interval','interval','interval'];}
 if(id==='tonic'){scores=[context(),join(context(),phrase(62),.6),join(context(),phrase(60),.6)];types=['tonic','tonic','tonic'];}
 return data.stages.map((copy,index)=>({...copy,id:`${id}-${index}`,type:types[index],score:scores[index]}));
}
export function validExperience(value,lesson){if(value===undefined)return true;return Boolean(PILOT_IDS.includes(lesson.id)&&value&&value.version===1&&Number.isInteger(value.index)&&value.index>=0&&value.index<=pilotScenes(lesson.id).length&&typeof value.heard==='boolean'&&['scenes','bridge','practice'].includes(value.phase)&&['simple','extended'].includes(value.style)&&!(value.phase==='scenes'&&value.index>=pilotScenes(lesson.id).length));}
export const newExperience=()=>({version:1,index:0,heard:false,phase:'scenes',style:'simple'});

export function pilotProgress(tasks,cursor){const start=tasks.findIndex(task=>task.phase!=='demo');return {step:Math.max(1,cursor-start+1),total:tasks.length-start,value:Math.max(0,cursor-start)};}
