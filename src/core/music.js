import { DEMOS, MOTIFS } from '../lessons/pitch-direction/data.js';
'use strict';

const CONFIG=Object.freeze({minMidi:60,maxMidi:72,visualCenterMidi:66,toneSeconds:.62,gapSeconds:.32,attackSeconds:.035,releaseSeconds:.13,startLeadSeconds:.09,stopFadeSeconds:.012,stopTailSeconds:.07,stopPaddingSeconds:.015,toneGain:.8,volume:.24,passingScore:5,assessmentCount:6});
const LABELS={up:'Вищий',same:'Такий самий',down:'Нижчий'};

function direction(a,b){return b>a?'up':b<a?'down':'same';}
function frequency(midi){return 440*2**((midi-69)/12);}
function shuffle(items,rng=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function pick(a,rng){return a[Math.floor(rng()*a.length)];}
function key(pair){return pair.join(',');}
// Every allowed starting pitch supports ALL answers. Root selection precedes
// answer assignment is independent and never clamps a note at a boundary.
function block(difficulty,rng,excluded){
 const usedRoots=new Set([...excluded].map(k=>Number(k.split(',')[0])));
 const roots=(difficulty==='wide'?[65,66,67]:[62,63,65,66,67,68,69,70]).filter(r=>!usedRoots.has(r));
 if(!roots.length)throw Error('Немає вільних початкових нот.');
 for(let retry=0;retry<500;retry++){
  const answers=shuffle(['up','same','down'],rng),tasks=[];
  for(const answer of answers){const first=pick(roots,rng);const max=Math.min(first-CONFIG.minMidi,CONFIG.maxMidi-first,difficulty==='wide'?6:4);const steps=answer==='same'?0:pick(Array.from({length:max-(difficulty==='wide'?5:1)+1},(_,i)=>i+(difficulty==='wide'?5:1)),rng);const second=first+(answer==='down'?-steps:steps);tasks.push({pair:[first,second],answer,difficulty});}
  const keys=tasks.map(t=>key(t.pair));if(new Set(keys).size===3&&keys.every(k=>!excluded.has(k)))return tasks;
 }
 throw Error('Не вдалося створити унікальний набір завдань.');
}
// Short diatonic phrases: every two-step prefix allows all three endings.
function generateSession(rng=Math.random,previousCreationReference=null){const creationReferences=shuffle([62,64,65,67,69],rng).slice(0,3);if(creationReferences[0]===previousCreationReference)[creationReferences[0],creationReferences[1]]=[creationReferences[1],creationReferences[0]];const excluded=new Set(DEMOS.map(key));const assessment=[...block('wide',rng,excluded)];assessment.forEach(t=>excluded.add(key(t.pair)));assessment.push(...block('narrow',rng,excluded));assessment.forEach(t=>excluded.add(key(t.pair)));return{demos:DEMOS.map(pair=>({pair:[...pair],answer:direction(...pair)})),assessment:shuffle(assessment,rng),creation:shuffle(['up','same','down'],rng),creationReferences,motif:[...pick(MOTIFS,rng).notes]};}
// A retry can teach, but the first independent response never changes.
function submitDirection(previous,choice,answer){
 if(previous&&(previous.resolved||previous.choice===choice))return previous;
 const correct=choice===answer,attempts=[...(previous?.attempts||[]),{choice,correct}];
 const failures=attempts.filter(a=>!a.correct).length,resolved=correct||failures>=3;
 return {choice,correct,firstChoice:previous?.firstChoice??choice,firstCorrect:previous?.firstCorrect??correct,attempts,failures,ready:!resolved,resolved,revealed:resolved};
}
// Kept for existing model consumers; the interface no longer needs a retry step.
function retryDirection(state){return state;}
function revealDirection(previous){
 if(previous?.resolved)return previous;
 return {...(previous||{}),choice:previous?.choice??null,correct:false,firstChoice:previous?.firstChoice??null,firstCorrect:previous?.firstCorrect??false,attempts:previous?.attempts||[],failures:previous?.failures||0,ready:false,resolved:true,revealed:true,voluntary:true};
}
function generateReinforcement(source,excluded=[],rng=Math.random){
 const used=new Set(excluded.map(pair=>pair.join(',')));used.add(source.join(','));
 const gap=Math.abs(source[1]-source[0])||3;
 const candidates=[];
 for(const distance of [gap,...[1,2,3,4,5,6].filter(d=>d!==gap)]){
  for(let first=CONFIG.minMidi+distance;first<=CONFIG.maxMidi-distance;first++)for(const delta of [-distance,0,distance]){
   const pair=[first,first+delta];if(!used.has(pair.join(',')))candidates.push({pair,answer:direction(...pair)});
  }
  if(candidates.length)break;
 }
 if(!candidates.length)throw Error('Немає нового прикладу для закріплення.');
 return pick(candidates,rng);
}
function summarize(answers){return{correct:answers.filter(a=>a.correct).length,total:answers.length,passed:answers.length===6&&answers.filter(a=>a.correct).length>=CONFIG.passingScore};}
// Completed repeats count only after the same example has already finished once.
// Interrupted starts are tracked separately; failed/before-onset requests count zero.
class ListeningLedger{
 constructor(){this.started=0;this.completed=0;this.interrupted=0;this.replays=0;this.examples=new Map();}
 ticket(id){return {id,started:false,settled:false};}
 start(ticket){if(!ticket.started&&!ticket.settled){ticket.started=true;this.started++;}}
 finish(ticket,completed){if(ticket.settled)return;ticket.settled=true;if(!ticket.started)return;if(!completed){this.interrupted++;return;}this.completed++;const previous=this.examples.get(ticket.id)||0;if(previous>0)this.replays++;this.examples.set(ticket.id,previous+1);}
 snapshot(){return {started:this.started,completed:this.completed,interrupted:this.interrupted,replays:this.replays};}
}
export { CONFIG, LABELS, DEMOS, MOTIFS, ListeningLedger, submitDirection, retryDirection, revealDirection, generateReinforcement, direction, frequency, shuffle, generateSession, summarize };
