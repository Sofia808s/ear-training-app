import {UI} from './copy.js';
import pulse from './data/feel-pulse.js';
import thirds from './data/thirds.js';
import tonic from './data/tonic.js';
import inversions from './data/chord-inversions.js';
import dictation from './data/melodic-dictation.js';
import {validateScore} from '../core/score.js';
import {STORIES} from './art/index.js';
export const PACKAGES={'feel-pulse':pulse,thirds,tonic,'chord-inversions':inversions,'melodic-dictation':dictation};
export const PILOT_IDS=Object.keys(PACKAGES);
export const KEYS=[60,62,64,65,67,69,71,72];
export const KEY_NAMES=UI.noteNames;
export const PHASES=['intro','lab','guided','independent','mission','outro','summary'];
export const STAGE_NAMES=UI.stageNames;
export function rng(seed){let v=seed>>>0;return ()=>{v+=0x6D2B79F5;let t=v;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
export function shuffle(a,r=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function score(events,duration){return validateScore({events:[...events].sort((a,b)=>a.at-b.at),duration:duration??Math.max(.1,...events.map(e=>e.at+e.duration))+.2});}
export function clipScore(clip,shift=0){const t=60/clip.bpm;return score(clip.events.map(e=>({at:e.start*t,duration:e.duration*t,notes:[e.midi+shift],velocity:e.velocity/127})));}
export function clip(id,name,shift=0){return clipScore(PACKAGES[id].clips[name],shift);}
export function line(notes,{bpm=80,spacing=1,duration=.75,simultaneous=false}={}){const t=60/bpm;return score(notes.map((n,i)=>({at:simultaneous?0:i*spacing*t,duration:duration*t,notes:[n],velocity:76/127})));}
export function concat(scores,gap=.4){let at=0,events=[];for(const s of scores){events.push(...s.events.map(e=>({...e,at:e.at+at})));at+=s.duration+gap;}return score(events,at-gap);}
export function makeStory(id,kind){if(STORIES[id]?.[kind])return STORIES[id][kind]();const data=PACKAGES[id],parts=data[kind].map((p,i)=>({...p,start:p.startSec,end:p.endSec,index:i,layout:id+'-'+kind+'-'+i,groups:p.audioCues.map(c=>({clipId:c.clipId,events:clip(id,c.clipId).events.map(e=>({...e,at:e.at+p.startSec+c.offsetSec}))}))}));return {kind,parts,score:score(parts.flatMap(p=>p.groups.flatMap(g=>g.events)),parts.at(-1).end)};}
/** Repair v2 timing in seconds (bpm 60 makes one beat one second): arpeggio 0.9 s per note + 0.2 s gap; block chord 1.6 s; velocity 76. */
export function inversionScore(notes,mode){return mode==='simultaneous'?line(notes,{bpm:60,simultaneous:true,duration:1.6}):line(notes,{bpm:60,spacing:1.1,duration:.9});}
export const inversionNotes=(root,kind)=>[0,1,2].map(i=>root+[[0,4,7],[4,7,12],[7,12,16]][kind][i]);
// generation 5 = attempts started before Stage 04.7 (kept so their saved items still validate);
// generation 6 = Repair v2 ranges: thirds lower MIDI 55..72, inversion bass 55..67, arpeggio 0.9 s + 0.2 s gap, block chord 1.6 s.
export const GENERATION=6;
/** Checkpoints the production pilot can resume: v5 (before Stage 04.7) and the current generation. */
export const isProductionCheckpoint=c=>[5,GENERATION].includes(c?.version);
export function generateItems(id,seed,generation=GENERATION){const r=rng(seed),pick=a=>a[Math.floor(r()*a.length)];
 if(id==='thirds'){const used=new Set();return ['ascending','descending','harmonic'].flatMap(mode=>shuffle([3,4],r).map(size=>{let lower;do{lower=55+Math.floor(r()*(generation>=6?18:15));}while(used.has(lower+':'+size));used.add(lower+':'+size);let notes=[lower,lower+size];if(mode==='descending')notes.reverse();return {mode,size,notes,answer:String(size),score:line(notes,{simultaneous:mode==='harmonic',duration:mode==='harmonic'?1.5:.75})};}));}
 if(id==='chord-inversions')return ['broken','simultaneous'].flatMap(mode=>shuffle([0,1,2],r).map(kind=>{const bass=55+Math.floor(r()*(generation>=6?13:11)),root=bass-[0,4,7][kind],notes=inversionNotes(root,kind);return {mode,kind,notes,answer:String(kind),score:generation>=6?inversionScore(notes,mode):line(notes,{spacing:.75,duration:mode==='broken'?.65:2,simultaneous:mode==='simultaneous'})};}));
 if(id==='tonic'){const roots=shuffle([60,62,65,67],r),positions=shuffle([0,0,1,1],r);return roots.map((root,i)=>{const notes=(i<2?[0,4,7,5,2]:[0,2,4,5,7]).map(n=>root+n),isHigh=i%2===1,candidate=root+(isHigh?12:0),distractor=root+(i%2?4:7),options=positions[i]?[distractor,candidate]:[candidate,distractor];return {root,notes,options,answer:String(positions[i]),score:tonalPhrase(root,notes),candidates:options.map(n=>tonalPhrase(root,[...notes,n]))};});}
 if(id==='melodic-dictation')return [4,5,5].map(length=>{let index=pick([0,1,2]),leaps=0,notes=[KEYS[index]];for(let j=1;j<length;j++){const steps=[0,-1,1,...leaps?[]:[-2,2]].filter(n=>index+n>=0&&index+n<8);let step=pick(steps);if(j===length-1&&notes.every(n=>n===notes[0]))step=index<7?1:-1;index+=step;if(Math.abs(step)===2)leaps++;notes.push(KEYS[index]);}return {notes,answer:notes.slice(1),score:line(notes,{bpm:72,duration:.8})};});
 if(id==='feel-pulse')return [{kind:'choice',order:shuffle(['steady','irregular'],r)}, {kind:'tap',bpm:pick([72,80]),count:4,silent:true},{kind:'tap',bpm:pick([88,96]),count:4,silent:true},{kind:'tap',bpm:80,count:8,phrase:true}];
 throw Error('Unknown pilot');
}
export function tonalPhrase(root,notes){return concat([clip('tonic','context_I_V_I',root-60),line(notes,{duration:1})],.55);}
export function freshState(id,completed=false,previousSeed=null){let seed=crypto.getRandomValues(new Uint32Array(1))[0];if(seed===previousSeed)seed=(seed+1)>>>0;if(previousSeed!==null){const prior=JSON.stringify(generateItems(id,previousSeed));for(let i=0;i<100&&JSON.stringify(generateItems(id,seed))===prior;i++)seed=(seed+1)>>>0;}return {version:GENERATION,lessonId:id,seed,items:generateItems(id,seed),phase:completed?'independent':'intro',index:0,labStep:0,records:{guided:[],independent:[],mission:[]},heard:[],selection:null,input:[],slot:1,story:{intro:{position:0,heard:[],done:completed,timing:2},outro:{position:0,heard:[],done:false,timing:2}},pattern:[true,false,true,false,true,false,true,false],patternChanged:false,patternHeard:false,missionTried:false,hints:0,replays:0};}
/** Stories were rebuilt in Stage 04.7: an old saved position or heard index may no longer fit. Clamp, keep `done`. */
export function normalizeStories(s,id){
  if(!s?.story||typeof s.story!=='object')return;
  for(const kind of ['intro','outro']){
    const saved=s.story[kind];if(!saved||typeof saved!=='object')continue;
    const story=makeStory(id,kind),count=story.score.events.length;
    if(!Number.isFinite(saved.position)||saved.position<0||saved.position>story.score.duration)saved.position=0;
    if(Array.isArray(saved.heard))saved.heard=saved.heard.filter(i=>Number.isInteger(i)&&i>=0&&i<count);
  }
}
export function validState(s,id){try{
 normalizeStories(s,id);
 if(!s||!isProductionCheckpoint(s)||s.lessonId!==id||!Number.isInteger(s.seed)||!PHASES.includes(s.phase)||!Array.isArray(s.items)||JSON.stringify(s.items)!==JSON.stringify(generateItems(id,s.seed,s.version)))return false;
 const limits={lab:{'feel-pulse':6,thirds:5,tonic:3,'chord-inversions':3,'melodic-dictation':5}[id],guided:id==='chord-inversions'?9:3,independent:s.items.length,mission:['thirds','tonic'].includes(id)?2:1,intro:1,outro:1,summary:1};
 const record=r=>r===null||r&&typeof r==='object'&&(!r.first?r.assisted===true:typeof r.first.correct==='boolean'&&typeof r.first.assisted==='boolean'&&typeof r.resolved==='boolean');
 return Boolean(Number.isInteger(s.index)&&s.index>=0&&s.index<limits[s.phase]&&['guided','independent','mission'].every(k=>Array.isArray(s.records?.[k])&&s.records[k].length<=limits[k]&&s.records[k].every(record))&&Array.isArray(s.heard)&&s.heard.length<500&&s.heard.every(k=>typeof k==='string')&&Array.isArray(s.input)&&s.input.length<=16&&s.input.every(n=>n===null||KEYS.includes(n))&&s.pattern?.length===8&&s.pattern.every(n=>typeof n==='boolean')&&Number.isInteger(s.hints)&&s.hints>=0&&Number.isInteger(s.replays)&&s.replays>=0&&['intro','outro'].every(k=>{const st=makeStory(id,k);return s.story[k]&&Number.isFinite(s.story[k].position)&&s.story[k].position>=0&&s.story[k].position<=st.score.duration&&typeof s.story[k].done==='boolean'&&Array.isArray(s.story[k].heard)&&s.story[k].heard.every(i=>Number.isInteger(i)&&i>=0&&i<st.score.events.length);}));
 }catch{return false;}}
export function submitFirst(record,{correct,assisted=false,details={}}){return {...record,first:record?.first??{correct:correct&&!assisted,assisted,...details},correct,resolved:true};}
export function tapScore({bpm=80,count=4,silent=false,phrase=false,pattern=null,visual=true,reference=true,countIn=4,timeoutBeats=null}){const T=60/bpm,events=Array.from({length:countIn},(_,i)=>({at:i*T,duration:.1,notes:[72],velocity:76/127}));if(pattern){pattern.forEach((on,i)=>{if(on)events.push({at:(countIn+i/2)*T,duration:.2*T,notes:[60],velocity:76/127});});}else if(phrase){const source=clip('feel-pulse','rhythm');for(let i=0;i<2;i++)events.push(...source.events.map(e=>({...e,at:e.at+(countIn+i*4)*T})));}else if(!silent)for(let i=0;i<count;i++)events.push({at:(countIn+i)*T,duration:.1,notes:[72],velocity:76/127});return {score:score(events,(timeoutBeats??(countIn+(pattern?4:count)+.5))*T),T,countIn,count:pattern?4:count,expected:Array.from({length:pattern?4:count},(_,i)=>countIn*T+i*T),visual};}
export function assessTaps(taps,expected,T,{silent=false}={}){const used=new Set(),matched=[];for(const tap of taps){let best=-1,dist=Infinity;expected.forEach((e,i)=>{if(!used.has(i)&&Math.abs(tap-e)<dist){dist=Math.abs(tap-e);best=i;}});if(dist<=.2*T){used.add(best);matched.push({tap,expected:expected[best]});}}const extras=taps.length-matched.length,missed=expected.length-matched.length,ioi=taps.slice(1).map((x,i)=>x-taps[i]),sorted=[...ioi].sort((a,b)=>a-b),median=sorted.length?(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.ceil((sorted.length-1)/2)])/2:0;const good=silent?taps.length===expected.length&&Math.abs(taps[0]-expected[0])<=.25*T&&median>=.85*T&&median<=1.15*T&&ioi.every(x=>Math.abs(x-T)<=.25*T)&&Math.abs(taps.at(-1)-expected.at(-1))<=.35*T:matched.length>=.75*expected.length&&extras<=1&&taps.length>=expected.length-1;return {good,taps,expected,matched,extras,missed,medianIOI:median};}
