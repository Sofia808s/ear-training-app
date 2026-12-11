import {validateScore} from '../core/score.js';
export const LABELS={up:'Вищий',down:'Нижчий',same:'Такий самий'};
export const direction=(a,b)=>b>a?'up':b<a?'down':'same';
export const explanation=pair=>pair[1]>pair[0]?'Другий звук вищий за перший.':pair[1]<pair[0]?'Другий звук нижчий за перший.':'Обидва звуки мають однакову висоту.';
export const GUIDED=[[62,65],[65,62],[57,57]];
export const INDEPENDENT=[[60,64],[69,65],[55,55],[62,59],[65,69],[59,59]];
export const MOTIF=[67,64,64,65,62];
export const ODE=[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62];
export const ODE_BEATS=[...Array(12).fill(1),1.5,.5,2];
export function noteEvents(notes,start=0,{spacing=.8,tone=.65,beats=null,bpm=96}={}){let time=start;return notes.map((midi,i)=>{const duration=beats?beats[i]*60/bpm:tone,at=beats?time:start+i*spacing;time+=duration;return {at,duration:beats?Math.max(.08,duration-.04):i===notes.length-1&&notes.length>2?.95:tone,notes:[midi],velocity:.72};});}
export function pairScore(pair){return validateScore({events:noteEvents(pair),duration:1.65});}
export function motifScore(notes=MOTIF){const events=noteEvents(notes);return validateScore({events,duration:events.at(-1).at+events.at(-1).duration+.2});}
export function shuffledPairs(random=Math.random,previous=[]){
 const signature=p=>JSON.stringify(p.map(n=>Array.isArray(n)?n.join(','):'').sort()),old=signature(previous);let pairs;
 for(let attempt=0;attempt<8;attempt++){
  const used=new Set();pairs=['up','up','down','down','same','same'].map(d=>{
   let a,b;for(let tries=0;tries<30;tries++){a=60+Math.floor(random()*5);const limit=Math.min(a-55,69-a,7),gap=1+Math.floor(random()*limit);b=d==='up'?a+gap:d==='down'?a-gap:a;if(!used.has(a+','+b))break;}if(used.has(a+','+b)){outer:for(let n=60;n<=64;n++)for(let gap=1;gap<=Math.min(n-55,69-n,7);gap++){const next=d==='up'?n+gap:d==='down'?n-gap:n;if(!used.has(n+','+next)){a=n;b=next;break outer;}}}used.add(a+','+b);return [a,b];
  });
  for(let i=pairs.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pairs[i],pairs[j]]=[pairs[j],pairs[i]];}
  if(signature(pairs)!==old)return pairs;
 }
 // A bounded fallback also avoids an identical set with a deterministic RNG.
 if(signature(pairs)===old){const kind=direction(...pairs[0]),used=new Set(pairs.map(p=>p.join(',')));outer:for(let a=60;a<=64;a++)for(let gap=1;gap<=Math.min(a-55,69-a,7);gap++){const b=kind==='up'?a+gap:kind==='down'?a-gap:a;if(!used.has(a+','+b)){pairs[0]=[a,b];break outer;}}}
 return pairs;
}
export const STORY_DURATIONS={intro:49,outro:47};
const introParts=[
 {start:0,end:6,text:'Мелодія змінюється. Як саме?',image:'studio-neutral',live:['wave'],layout:'opening',notes:[60,64,62,62,67],sound:1},
 {start:6,end:12.5,text:'Другий звук вищий за перший.',detail:'Почуй рух угору.',layout:'rise',concept:'Вище',notes:[60,67],sound:7.1},
 {start:12.5,end:19,text:'Другий звук нижчий за перший.',detail:'Тепер рух змінюється.',layout:'fall',concept:'Нижче',notes:[67,60],sound:13.6},
 {start:19,end:25.5,text:'Два звуки — однакова висота.',detail:'Новий звук, той самий рівень.',layout:'level',concept:'Однакова висота',notes:[64,64],sound:20.1},
 {start:25.5,end:36,text:'Три способи руху звуку.',layout:'compare',groups:[{notes:[60,67],sound:26.3,concept:'Вище'},{notes:[67,60],sound:29.5,concept:'Нижче'},{notes:[64,64],sound:32.7,concept:'Однакова висота'}]},
 {start:36,end:44.5,text:'А тепер — рух усієї мелодії.',detail:'Кожний звук пов’язаний із попереднім.',layout:'melody',notes:[60,64,62,62,67],sound:37.2},
 {start:44.5,end:49,text:'Тепер досліди три напрями самостійно.',layout:'model',groups:[{notes:[60,67],silent:true,concept:'Вище'},{notes:[67,60],silent:true,concept:'Нижче'},{notes:[64,64],silent:true,concept:'Однакова висота'}]}
];
const outroParts=[
 {start:0,end:12,text:'Бетховен. «Ода до радості».',detail:'Тема з Дев’ятої симфонії. Спершу просто послухай.',image:'ode-editorial',live:['staff','keys'],layout:'opening',notes:ODE,sound:1,beats:ODE_BEATS,conceal:true},
 {start:12,end:20.5,text:'Мелодія починається з повторення.',detail:'Два однакові звуки. Потім — рух угору.',layout:'closeup',concept:'Повторення → підйом',notes:ODE.slice(0,4),sound:13.3,beats:[1,1,1,1]},
 {start:20.5,end:30,text:'Тепер напрям змінюється.',detail:'На межі фраз — повторення. Далі мелодія спускається.',layout:'descent',concept:'Повторення → спуск',notes:[67,67,65,64,62],sound:21.5,beats:[1,1,1,1,1]},
 {start:30,end:42.2,text:'Почуй мелодію як одну траєкторію.',detail:'Знайомі рухи складаються в музику.',layout:'ribbon',notes:ODE,sound:31,beats:ODE_BEATS},
 {start:42.2,end:47,text:'У знайомій музиці вже можна шукати рух.',detail:'Повторення. Підйом. Спуск.',layout:'reflection',notes:ODE,silent:true}
];
export function makePilotStory(kind='intro'){const parts=structuredClone(kind==='intro'?introParts:outroParts),events=[];for(const part of parts){part.groups??=[{notes:part.notes,sound:part.sound,beats:part.beats,silent:part.silent}];for(const g of part.groups){g.events=g.silent?[]:noteEvents(g.notes,g.sound,{beats:g.beats});events.push(...g.events);}}return {kind,parts,score:validateScore({events,duration:STORY_DURATIONS[kind]})};}
export function storyPartAt(story,time){return story.parts.find(p=>time>=p.start&&time<p.end)||story.parts.at(-1);}
export function submit(record,choice,answer){if(record?.resolved)return record;const first=record?.first??choice,failures=(record?.failures||0)+(choice!==answer?1:0),correct=choice===answer;return {...record,first,choice,failures,firstCorrect:record?.firstCorrect??(correct&&!record?.assisted),correct,resolved:correct||failures>=3,revealed:correct||failures>=3};}
export function reveal(record){return {...record,first:record?.first??null,firstCorrect:record?.firstCorrect??false,assisted:true,resolved:true,revealed:true,correct:false};}
export function previousPairs(result){return Array.isArray(result?.assessmentAnswers)?result.assessmentAnswers.map(r=>r?.pair).filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)):[];}
export function freshPilot(completed=false,previous=[]){return {version:4,lessonId:'pitch-direction',phase:completed?'C':'intro',practiceOnly:completed,index:0,order:shuffledPairs(Math.random,previous),guided:[null,null,null],records:Array(6).fill(null),heard:[],selected:null,created:[],choices:Array(4).fill(''),missionSlot:0,missionPlayback:'full',mission:null,hints:0,replays:0,story:{intro:{position:0,heard:[],done:completed,timing:2},outro:{position:0,heard:[],done:false,timing:2}},updatedAt:new Date().toISOString()};}
function validRecord(r,pair){if(r===null)return true;if(!r||typeof r!=='object'||typeof r.resolved!=='boolean'||typeof r.firstCorrect!=='boolean')return false;if(r.first===undefined)return r.assisted===true&&!r.resolved&&!r.firstCorrect;return (r.first===null||Object.hasOwn(LABELS,r.first))&&typeof r.revealed==='boolean'&&(!r.firstCorrect||r.first===direction(...pair)&&!r.assisted)&&Number.isInteger(r.failures??0)&&(r.failures??0)>=0&&(r.failures??0)<=3;}
export function validPilot(s){const ints=(a,n)=>Array.isArray(a)&&a.length===n;return Boolean(s&&s.version===4&&(s.missionPlayback===undefined||['full','pair'].includes(s.missionPlayback))&&(s.missionSlot===undefined||Number.isInteger(s.missionSlot)&&s.missionSlot>=0&&s.missionSlot<4)&&(!s.transition||s.transition.phase===s.phase&&['D','B','C','E','outro','summary'].includes(s.phase))&&s.lessonId==='pitch-direction'&&['intro','D','B','C','E','outro','summary'].includes(s.phase)&&Number.isInteger(s.index)&&s.index>=0&&s.index<({D:3,B:3,C:6}[s.phase]||1)&&ints(s.order,6)&&s.order.every(p=>ints(p,2)&&p.every(n=>Number.isInteger(n)&&n>=55&&n<=69))&&['up','down','same'].every(d=>s.order.filter(p=>direction(...p)===d).length===2)&&ints(s.guided,3)&&ints(s.records,6)&&s.guided.every((r,i)=>validRecord(r,GUIDED[i]))&&s.records.every((r,i)=>validRecord(r,s.order[i]))&&ints(s.choices,4)&&s.choices.every(c=>c===''||Object.hasOwn(LABELS,c))&&Array.isArray(s.heard)&&s.heard.every(k=>typeof k==='string')&&Array.isArray(s.created)&&s.created.length<=3&&s.created.every(p=>ints(p,2)&&p[0]===60&&Number.isInteger(p[1])&&p[1]>=55&&p[1]<=67)&&(s.selected===null||Number.isInteger(s.selected)&&s.selected>=55&&s.selected<=67)&&Number.isInteger(s.hints)&&s.hints>=0&&Number.isInteger(s.replays)&&s.replays>=0&&['intro','outro'].every(k=>s.story?.[k]&&Number.isFinite(s.story[k].position)&&s.story[k].position>=0&&s.story[k].position<=(s.story[k].timing===2?STORY_DURATIONS[k]:k==='intro'?75:62)&&Array.isArray(s.story[k].heard)&&s.story[k].heard.every(n=>Number.isInteger(n)&&n>=0)&&typeof s.story[k].done==='boolean')&&(s.mission===null||ints(s.mission.choices,4)&&s.mission.choices.every(c=>Object.hasOwn(LABELS,c))&&s.mission.correct===s.mission.choices.filter((c,i)=>c===direction(MOTIF[i],MOTIF[i+1])).length));}
