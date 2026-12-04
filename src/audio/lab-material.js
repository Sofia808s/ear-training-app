import {validateScore,melodyScore} from '../core/score.js';
const melody=(notes,spacing=.85,duration=.65)=>melodyScore(notes,{spacing,duration});
const chords=notes=>validateScore({events:notes.map((notes,i)=>({at:i*1.8,duration:1.25,notes,velocity:.72})),duration:notes.length*1.8});
const thirds=[[60,63],[60,64],[62,65],[62,66]];
export const LAB_MATERIAL=[
 {id:'up',label:'C4 → G4',score:melody([60,67])},{id:'down',label:'G4 → C4',score:melody([67,60])},{id:'same',label:'E4 → E4',score:melody([64,64])},
 {id:'phrase',label:'C4 · E4 · D4 · D4 · G4',score:melody([60,64,62,62,67])},
 {id:'registers',label:'Регістри · C2, C3, C4, C5, C6',score:melody([36,48,60,72,84],1.1,.9)},
 {id:'repeated',label:'Повторення C4',score:melody([60,60,60,60,60],.32,.23)},
 {id:'thirds-melodic',label:'Чотири терції · послідовно',score:validateScore({events:thirds.flatMap((pair,i)=>pair.map((n,j)=>({at:i*2+j*.8,duration:.6,notes:[n]}))),duration:8})},
 {id:'thirds-harmonic',label:'Чотири терції · разом',score:chords(thirds)},
 {id:'triads',label:'Мажорний і мінорний тризвуки',score:chords([[60,64,67],[60,63,67]])},
 {id:'inversions',label:'Три вигляди мажорного тризвуку',score:chords([[60,64,67],[64,67,72],[67,72,76]])},
 {id:'slow',label:'Повільний мотив · Ода до радості',score:melody([64,64,65,67,67,65,64,62,60,60,62,64],.85,.68)},
 {id:'fast',label:'Швидкий мотив · Ода до радості',score:melody([64,64,65,67,67,65,64,62,60,60,62,64],.22,.15)},
 {id:'dynamics',label:'Тихо · помірно · виразно',score:validateScore({events:[.25,.65,.98].map((velocity,i)=>({at:i*1.6,duration:1.2,notes:[60,64,67],velocity})),duration:4.8})}
];
export const labMaterial=id=>LAB_MATERIAL.find(m=>m.id===id)||LAB_MATERIAL[0];
export function scientificNote(midi){return ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][midi%12]+(Math.floor(midi/12)-1);}
