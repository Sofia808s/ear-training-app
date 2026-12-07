import {validState,PILOT_IDS} from '../pilots-v1/material.js';
import {validPilot} from '../pitch-pilot/material.js';
import {SCENARIOS as V4_SCENARIOS} from '../pilots-v4/scenarios/index.js';
import {validState as validV4State} from '../pilots-v4/state.js';
import { atlas } from '../pedagogy/atlas.js';
import { pedagogyForLesson } from '../pedagogy/plans.js';
import { courseLevels, curriculum } from '../course/curriculum.js';
import { createCourseLesson } from '../learning/controller.js';
import { buildLesson, validCourseCheckpoint } from '../learning/session.js';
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
const levels=courseLevels;
const lessons=[{id:'pitch-direction',level:1,number:1,title:'Куди рухається звук?',validateCheckpoint:(snapshot,definition)=>validPilot(snapshot)||valid(snapshot,definition),description:'Почуй різницю у висоті, створи власну пару та досліди рух мелодії.',ruleIds:['pitch-height'],stages:[{id:'A',title:'Навчання',count:3},{id:'C',title:'Слухова практика',count:6},{id:'D',title:'Власні звуки',count:3},{id:'E',title:'Рух у мелодії',count:1}],create:options=>createPitchLesson(options)}];
lessons.push({id:'feel-pulse',level:1,number:2,title:'Відчуй пульс',entryHint:'Рівні кроки музики',resultLabel:'Самостійне продовження',validateCheckpoint:validPulseCheckpoint,description:'Розпізнай рівномірні удари, відстукуй разом і продовж пульс без звука.',ruleIds:['musical-pulse'],stages:[{id:'A',title:'Знайомство з пульсом',count:2},{id:'B',title:'Відчуй рівномірність',count:2},{id:'C',title:'Відстукуй разом',count:2},{id:'D',title:'Продовж пульс',count:3},{id:'E',title:'Створи свій ритм',count:1}],create:createPulseLesson});
for(const definition of curriculum.filter(item=>item.ready&&!item.existing)){
 const demos=buildLesson(definition,1).filter(t=>t.kind==='demo');
 rules[definition.rule.id]={...definition.rule,lessonId:definition.id,examples:demos.slice(0,4).map((task,i)=>({label:task.options?.find(o=>o.id===task.answer)?.label||`Звуковий приклад ${i+1}`,type:'score',score:task.score}))};
 const built=buildLesson(definition,1),stages=['demo','practice','check','apply'].flatMap(id=>{const count=built.filter(t=>t.phase===id).length;return count?[{id,title:{demo:'Знайомство',practice:'Практика',check:'Самостійно',apply:'Застосування'}[id],count}]:[]});
 lessons.push({...definition,description:definition.goal,ruleIds:[definition.rule.id],stages,validateCheckpoint:validCourseCheckpoint,create:createCourseLesson});
}
for(const lesson of lessons)if(PILOT_IDS.includes(lesson.id)){const previous=lesson.validateCheckpoint;lesson.validateCheckpoint=(snapshot,definition)=>validState(snapshot,lesson.id)||previous(snapshot,definition);}
// Lessons of the shared V4/V5 engine resume their own checkpoints (version 7); older attempts stay valid for their old controller.
for(const lesson of lessons)if(V4_SCENARIOS[lesson.id]){const previous=lesson.validateCheckpoint;lesson.validateCheckpoint=(snapshot,definition)=>validV4State(snapshot,V4_SCENARIOS[lesson.id])||previous(snapshot,definition);}
for(const lesson of lessons){lesson.pedagogy=pedagogyForLesson(lesson);if(rules[lesson.ruleIds[0]])rules[lesson.ruleIds[0]].conceptIds=lesson.pedagogy.concepts;}
for(const l of lessons){const rule=rules[l.ruleIds[0]];if(/0[–-]\d/.test(rule.text)){const c=atlas[l.pedagogy.concepts[0]];rule.text=c.definition+' '+c.structure[0];}}
const priorConceptsByRule=Object.fromEntries(lessons.flatMap(l=>l.ruleIds.map(id=>[id,l.pedagogy.concepts])));for(const l of lessons)l.pedagogy.priorConceptsByRule=priorConceptsByRule;
for(const lesson of lessons)lesson.levelLessonIds=lessons.filter(other=>other.level===lesson.level).map(other=>other.id);
const getLesson=id=>lessons.find(l=>l.id===id);
export { levels, lessons, rules, getLesson, curriculum };
