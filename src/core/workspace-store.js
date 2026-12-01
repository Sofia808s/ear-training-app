const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const validDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
export function validMelody(v){return Boolean(v&&typeof v.id==='string'&&typeof v.name==='string'&&v.name.length<=100&&validDate(v.updatedAt)&&Array.isArray(v.notes)&&v.notes.length>=1&&v.notes.length<=128&&v.notes.every(n=>Number.isInteger(n.midi)&&n.midi>=21&&n.midi<=108&&Number.isFinite(n.beats)&&n.beats>=.125&&n.beats<=4)&&Number.isFinite(v.bpm)&&v.bpm>=60&&v.bpm<=112);}
export function validPracticeResult(v){return Boolean(v&&typeof v.id==='string'&&validDate(v.lastAttemptAt)&&Number.isInteger(v.total)&&v.total>0&&Number.isInteger(v.correct)&&v.correct>=0&&v.correct<=v.total&&object(v.settings)&&Array.isArray(v.breakdown)&&v.breakdown.every(b=>b&&typeof b.label==='string'&&Number.isInteger(b.total)&&b.total>0&&Number.isInteger(b.correct)&&b.correct>=0&&b.correct<=b.total));}
export function workspaceAPI(read,write){
 function branch(data,key){if(data[key]!==undefined&&!object(data[key]))throw Error('Некоректні додаткові дані.');return data[key]??=(key==='practice'?{sessions:[]}:{melodies:[],drafts:{}});}
 return {
  practiceState(){const v=read().practice;return {sessions:object(v)&&Array.isArray(v.sessions)?v.sessions.filter(validPracticeResult):[],checkpoint:object(v)&&object(v.checkpoint)?v.checkpoint:null,invalid:v!==undefined&&!object(v)};},
  savePracticeSettings(settings){return write(data=>{data.preferences.practiceSettings=settings;});},
  practiceCheckpoint(value){return write(data=>{branch(data,'practice').checkpoint=value;});},
  clearPracticeCheckpoint(){return write(data=>{delete branch(data,'practice').checkpoint;});},
  recordPracticeSession(result){if(!validPracticeResult(result))return false;return write(data=>{const p=branch(data,'practice');if(p.sessions!==undefined&&!Array.isArray(p.sessions))throw Error('Некоректна історія тренувань.');p.sessions??=[];if(!p.sessions.some(s=>s.id===result.id))p.sessions.push(result);delete p.checkpoint;});},
  labState(){const v=read().creations;return {melodies:object(v)&&Array.isArray(v.melodies)?v.melodies.filter(validMelody):[],drafts:object(v)&&object(v.drafts)?v.drafts:{},invalid:v!==undefined&&!object(v)};},
  saveLabDraft(tool,value){if(!['rhythm','melody','chord','piano'].includes(tool))return false;return write(data=>{const lab=branch(data,'creations');if(lab.drafts!==undefined&&!object(lab.drafts))throw Error('Некоректні чернетки.');lab.drafts??={};lab.drafts[tool]=value;});},
  saveMelody(value){if(!validMelody(value))return false;return write(data=>{const lab=branch(data,'creations');if(lab.melodies!==undefined&&!Array.isArray(lab.melodies))throw Error('Некоректна бібліотека.');lab.melodies??=[];const index=lab.melodies.findIndex(m=>m.id===value.id);if(index<0)lab.melodies.push(value);else lab.melodies[index]=value;});}
 };
}
