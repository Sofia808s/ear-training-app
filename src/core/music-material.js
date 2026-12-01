import { archivedOffsets } from '../course/adapted-bank.js';
export const SCALES={major:{label:'Мажор',steps:archivedOffsets('scales','Major scale')},minor:{label:'Натуральний мінор',steps:archivedOffsets('scales','Natural minor')},dorian:{label:'Дорійський лад',steps:archivedOffsets('scales','Dorian')},pentatonic:{label:'Мажорна пентатоніка',steps:archivedOffsets('scales','Pentatonic')},mixolydian:{label:'Міксолідійський лад',steps:[0,2,4,5,7,9,10,12]},harmonicMinor:{label:'Гармонічний мінор',steps:[0,2,3,5,7,8,11,12]}};
export const NOTE_NAMES=['До','До♯','Ре','Ре♯','Мі','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Сі'];
export const LATIN_NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
export function noteName(midi){return `${NOTE_NAMES[midi%12]}${Math.floor(midi/12)-1}`;}
export function chordNotes(root,steps,inversion=0){if(!Number.isInteger(root)||root<36||root>84||!Array.isArray(steps)||inversion<0||inversion>=steps.length)throw Error('Некоректний акорд.');return steps.map((n,i)=>root+n+(i<inversion?12:0)).sort((a,b)=>a-b);}
export function sequenceScore(notes,bpm=84){const beat=60/bpm;let at=0;const events=notes.map(note=>{const event={at,duration:note.beats*beat*.9,notes:[note.midi]};at+=note.beats*beat;return event;});return {events,duration:at+.12};}
export const DURATIONS=[.25,1/3,.5,.75,1,1.5,2,3];
export const durationName=value=>Math.abs(value-1/3)<.001?'⅓ долі':`${({'0.25':'¼','0.5':'½','0.75':'¾','1.5':'1½'})[String(value)]||value} ${value===1?'доля':'долі'}`;
