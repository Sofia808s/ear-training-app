import { beatMilliseconds } from './rhythm.js';

export const INITIAL_PATTERN = Object.freeze([true, false, true, false, true, false, true, false]);
export const SECOND_PATTERN = Object.freeze([true, false, false, true, true, false, true, true]);
export const validPattern = pattern => Array.isArray(pattern) && pattern.length === 8 && pattern.every(value => typeof value === 'boolean');
export function createWorkshop() {
 return {pattern:[...INITIAL_PATTERN],reference:true,edited:false,revision:0,heardRevision:null,reproduction:null};
}
export function validReproduction(r,w) {
 return r===undefined||r===null||Boolean(r&&r.revision===w.revision&&Number.isInteger(r.tapCount)&&r.tapCount>0&&Array.isArray(r.offsets)&&r.offsets.length===r.tapCount&&r.offsets.every(Number.isFinite));
}
export function validWorkshop(w) {
 return Boolean(w && validPattern(w.pattern) && typeof w.reference === 'boolean' && typeof w.edited === 'boolean' && Number.isInteger(w.revision) && w.revision >= 0 && (w.heardRevision === null || Number.isInteger(w.heardRevision) && w.heardRevision >= 0 && w.heardRevision <= w.revision) && validReproduction(w.reproduction,w));
}
export function workshopReady(w) {
 return validWorkshop(w) && w.edited && w.pattern.some(Boolean) && w.heardRevision === w.revision;
}
// Every bar has four beats, each split into two equal positions. No UI timer drives audio.
export function patternSequence(patterns, bpm, reference = true) {
 if (!Array.isArray(patterns) || !patterns.length || !patterns.every(validPattern) || typeof reference !== 'boolean') throw Error('Некоректний ритмічний малюнок.');
 const beat = beatMilliseconds(bpm) / 1000, events = [];
 patterns.forEach((pattern, bar) => {
  pattern.forEach((on, i) => {if (on) events.push({offset:(bar * 4 + i / 2) * beat,voice:'rhythm'});});
  if (reference) for (let i = 0; i < 4; i++) events.push({offset:(bar * 4 + i) * beat,voice:'pulse'});
 });
 return {events:events.sort((a,b)=>a.offset-b.offset),stepSeconds:beat/2,positions:patterns.length*8,durationSeconds:patterns.length*4*beat};
}

// Match individual sound onsets, not the regular pulse: gaps may contain rests.
export function comparePatternTaps(taps, pattern, start, step) {
 if(!validPattern(pattern))throw Error('Некоректне порівняння ритму.');
 return compareTimedPatternTaps(taps,pattern,start,step);
}
export function compareTimedPatternTaps(taps,pattern,start,step){
 if(!Array.isArray(pattern)||pattern.length<2||pattern.length>96||!pattern.every(n=>typeof n==='boolean')||!Number.isFinite(start)||!Number.isFinite(step)||step<=0)throw Error('Некоректне порівняння ритму.');
 const tolerance=Math.min(180,step*.42),actual=[...new Set(taps.filter(Number.isFinite))].sort((a,b)=>a-b),used=new Set();
 const cells=pattern.map((on,index)=>({planned:on,matched:false,extra:0}));
 const matches=[];
 for(let slot=0;slot<pattern.length;slot++)if(pattern[slot]){
  const target=start+slot*step;let best=-1,error=Infinity;
  for(let i=0;i<actual.length;i++)if(!used.has(i)&&Math.abs(actual[i]-target)<=tolerance&&Math.abs(actual[i]-target)<error){best=i;error=Math.abs(actual[i]-target);}
  if(best>=0){used.add(best);cells[slot].matched=true;matches.push({slot,offset:actual[best]-start,error:actual[best]-target});}
 }
 const extra=[];actual.forEach((time,i)=>{if(!used.has(i)){const slot=Math.max(0,Math.min(pattern.length-1,Math.round((time-start)/step)));cells[slot].extra++;extra.push({slot,offset:time-start});}});
 return {cells,matches,extra,tapCount:actual.length,matched:matches.length,expected:pattern.filter(Boolean).length,missing:pattern.filter(Boolean).length-matches.length,tolerance,offsets:actual.map(t=>t-start)};
}
export function workshopFinished(w) {
 return workshopReady(w)&&w.reproduction?.revision===w.revision&&w.reproduction.tapCount>0;
}
