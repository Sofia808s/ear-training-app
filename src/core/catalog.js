import { createPitchLesson } from '../lessons/pitch-direction/controller.js';
import { valid } from '../lessons/pitch-direction/session.js';

const rules={
 'pitch-height':{id:'pitch-height',title:'Висота звуку',lessonId:'pitch-direction',text:'Висота звуку залежить від частоти коливань: чим більша частота, тим вищим ми чуємо звук. Щоб порівняти два звуки, послухай, який із них звучить вище або нижче. Висота — не те саме, що гучність.',examples:[{label:'Другий звук вищий',notes:[60,67]},{label:'Другий звук нижчий',notes:[67,60]},{label:'Однакова висота',notes:[64,64]}]}
};
const levels=[{number:1,title:'Початок слухання'}];
const lessons=[{id:'pitch-direction',level:1,number:1,title:'Куди рухається звук?',validateCheckpoint:(snapshot,definition)=>valid(snapshot,definition),description:'Почуй різницю у висоті, створи власну пару та досліди рух мелодії.',ruleIds:['pitch-height'],stages:[{id:'A',title:'Навчання',count:3},{id:'C',title:'Слухова практика',count:6},{id:'D',title:'Власні звуки',count:3},{id:'E',title:'Рух у мелодії',count:1}],create:options=>createPitchLesson(options)}];
const getLesson=id=>lessons.find(l=>l.id===id);
export { levels, lessons, rules, getLesson };
