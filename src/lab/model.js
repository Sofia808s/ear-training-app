import { validateScore,chordScore,melodyScore } from '../core/score.js';
import { sequenceScore,DURATIONS,chordNotes } from '../core/music-material.js';
import { CHORDS } from '../learning/generators.js';
export const KEY_MAP={a:0,w:1,s:2,e:3,d:4,f:5,t:6,g:7,y:8,h:9,u:10,j:11,k:12};
export const safeTempo=bpm=>Number.isFinite(bpm)&&bpm>=60&&bpm<=112;
export function defaultRhythm(){return {beats:8,subdivision:2,bpm:84,reference:true,loop:false,pattern:Array.from({length:16},(_,i)=>i%2===0)};}
export function validRhythmDraft(v){return Boolean(v&&[4,8,12,16].includes(v.beats)&&[2,3,4].includes(v.subdivision)&&safeTempo(v.bpm)&&typeof v.reference==='boolean'&&typeof v.loop==='boolean'&&Array.isArray(v.pattern)&&v.pattern.length===v.beats*v.subdivision&&v.pattern.every(n=>typeof n==='boolean'));}
export function studioRhythmScore(v){if(!validRhythmDraft(v))throw Error('Некоректний ритмічний малюнок.');const beat=60/v.bpm,events=v.pattern.flatMap((on,slot)=>on?[{at:slot/v.subdivision*beat,duration:.1,notes:[67],gain:.8,slot}]:[]);if(v.reference)for(let i=0;i<v.beats;i++)events.push({at:i*beat,duration:.055,notes:[48],kind:'click',gain:.35,pulse:true,beat:i});return validateScore({events:events.sort((a,b)=>a.at-b.at),duration:v.beats*beat});}
export function defaultMelody(){return {name:'Моя мелодія',bpm:84,notes:[],id:null};}
export function validMelodyDraft(v){return Boolean(v&&typeof v.name==='string'&&v.name.length<=100&&safeTempo(v.bpm)&&Array.isArray(v.notes)&&v.notes.length<=32&&v.notes.every(n=>Number.isInteger(n.midi)&&n.midi>=36&&n.midi<=96&&DURATIONS.some(d=>Math.abs(d-n.beats)<.000001)));}
export function melodyDraftScore(v){if(!validMelodyDraft(v)||!v.notes.length)throw Error('Додай хоча б один звук.');return validateScore(sequenceScore(v.notes,v.bpm));}
export function presetChord(root,type,inversion){if(!CHORDS[type])throw Error('Невідомий тип акорду.');return chordNotes(root,CHORDS[type].steps,inversion);}
export function customChordScore(notes,arpeggio=false){if(!Array.isArray(notes)||!notes.length||notes.length>8||!notes.every(n=>Number.isInteger(n)&&n>=21&&n<=108))throw Error('Обери від одного до восьми звуків.');const sorted=[...new Set(notes)].sort((a,b)=>a-b);return arpeggio?melodyScore(sorted,{duration:.4,spacing:.5}):chordScore(sorted);}
export function pianoLayout(base,octaves=1){const notes=Array.from({length:octaves*12+1},(_,i)=>base+i),whites=notes.filter(n=>![1,3,6,8,10].includes(n%12)),unit=100/whites.length;let whiteCount=0;return notes.map(midi=>{const sharp=[1,3,6,8,10].includes(midi%12),left=sharp?(whiteCount-.325)*unit:whiteCount++*unit;return {midi,sharp,left,width:sharp?unit*.65:unit};});}
