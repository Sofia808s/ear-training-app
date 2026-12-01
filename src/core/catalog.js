import { createPulseLesson } from '../lessons/feel-pulse/controller.js';
import { validPulseCheckpoint } from '../lessons/feel-pulse/session.js';
import { INITIAL_PATTERN, SECOND_PATTERN } from './rhythm-pattern.js';
import { PULSE_TEXT } from '../lessons/feel-pulse/data.js';
import { createPitchLesson } from '../lessons/pitch-direction/controller.js';
import { valid } from '../lessons/pitch-direction/session.js';

const rules={
 'musical-pulse':{id:'musical-pulse',title:'Музичний пульс',lessonId:'feel-pulse',text:PULSE_TEXT,examples:[{label:'Повільний пульс',type:'pulse',bpm:72,beats:6},{label:'Швидший пульс',type:'pulse',bpm:104,beats:6},{label:'Два малюнки — один пульс',type:'pattern-comparison',bpm:84,reference:true,patterns:[INITIAL_PATTERN,SECOND_PATTERN]}]},
 'pitch-height':{id:'pitch-height',title:'Висота звуку',lessonId:'pitch-direction',text:'Висота звуку залежить від частоти коливань: чим більша частота, тим вищим ми чуємо звук. Щоб порівняти два звуки, послухай, який із них звучить вище або нижче. Висота — не те саме, що гучність.',examples:[{label:'Другий звук вищий',notes:[60,67]},{label:'Другий звук нижчий',notes:[67,60]},{label:'Однакова висота',notes:[64,64]}]}
};
const levels=[{number:1,title:'Початок слухання'}];
const lessons=[{id:'pitch-direction',level:1,number:1,title:'Куди рухається звук?',validateCheckpoint:(snapshot,definition)=>valid(snapshot,definition),description:'Почуй різницю у висоті, створи власну пару та досліди рух мелодії.',ruleIds:['pitch-height'],stages:[{id:'A',title:'Навчання',count:3},{id:'C',title:'Слухова практика',count:6},{id:'D',title:'Власні звуки',count:3},{id:'E',title:'Рух у мелодії',count:1}],create:options=>createPitchLesson(options)}];
lessons.push({id:'feel-pulse',level:1,number:2,title:'Відчуй пульс',entryHint:'Рівні кроки музики',resultLabel:'Самостійне продовження',validateCheckpoint:validPulseCheckpoint,description:'Розпізнай рівномірні удари, відстукуй разом і продовж пульс без звука.',ruleIds:['musical-pulse'],stages:[{id:'A',title:'Знайомство з пульсом',count:2},{id:'B',title:'Відчуй рівномірність',count:2},{id:'C',title:'Відстукуй разом',count:2},{id:'D',title:'Продовж пульс',count:3},{id:'E',title:'Створи свій ритм',count:1}],create:createPulseLesson});
const getLesson=id=>lessons.find(l=>l.id===id);
export { levels, lessons, rules, getLesson };
