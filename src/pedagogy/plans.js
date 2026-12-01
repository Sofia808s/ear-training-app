import { atlas,prerequisiteClosure } from './atlas.js';
export function conceptsForConfig(c={}){
 if(c.kind==='interval')return ['interval',...(c.pool||[]).map(id=>`interval:${id}`),...((c.pool||[]).includes('tritone')?['dissonance']:[])];
 if(c.kind==='step')return ['semitone','interval','melody'];
 if(c.kind==='meter')return [c.notation?'meter':'accent'];
 if(c.kind==='texture'&&c.chord)return ['chord'];
 if(c.kind==='mode')return ['mode',...(c.pool||['major','minor']).map(id=>`mode:${id}`)];
 if(c.kind==='chord')return ['chord',...(c.pool||['major','minor']).map(id=>`chord:${id}`)];
 if(c.kind==='degree')return ['degree',...(c.pool||[]).map(n=>`degree:${n}`)];
 if(['advanced-rhythm','rhythmic-dictation'].includes(c.kind))return ['rhythm',...(c.elements||[c.element]).filter(Boolean).map(e=>({eighths:'rhythm',dotted:'dotted',triplets:'triplets',syncopation:'syncopation'})[e]),...(c.kind==='rhythmic-dictation'?['dictation']:[])];
 if(c.kind==='creative')return [c.tool==='duration'?'duration':c.tool==='rhythm'?'rhythm':'melody'];
 return [{pitch:'pitch',duration:'duration',contour:'melody',step:'melody',memory:'memory',distance:'interval',texture:'interval',cadence:'tonic',stability:'stability',meter:'meter',inversion:'inversion',bass:'chord',progression:'progression',echo:'memory','complete-melody':'memory',rhythm:'rhythm','complete-rhythm':'rhythm','arpeggio-match':'chord',motif:'phrase',variation:'phrase','melodic-dictation':'dictation','combined-dictation':'dictation','two-voices':'voices','phrase-creative':'creative'}[c.kind]||'memory'];
}
export function pedagogyForLesson(lesson){
 const configs=lesson.spec?[lesson.spec.main,...(lesson.spec.mixed||[]),...(lesson.spec.application?[lesson.spec.application]:[])]:[{kind:lesson.id==='pitch-direction'?'pitch':'rhythm'}];
 const concepts=[...new Set(configs.flatMap(conceptsForConfig))],all=prerequisiteClosure(concepts);
 return {concepts,prerequisites:all.filter(id=>!concepts.includes(id)),sequence:all,benefit:lesson.goal||lesson.description||'Почуй, порівняй і застосуй у власній музиці.'};
}
export function focusConcept(task,{specific=false}={}){
 if(task.conceptId&&atlas[task.conceptId])return atlas[task.conceptId];
 const config=task.config||{kind:task.material},ids=conceptsForConfig(config);
 if(specific&&task.answer!==null){const prefix={interval:'interval',chord:'chord',mode:'mode',degree:'degree'}[config.kind];if(prefix&&atlas[`${prefix}:${task.answer}`])return atlas[`${prefix}:${task.answer}`];}
 if(task.element&&task.element!=='eighths')return atlas[task.element];
 return atlas[ids[0]];
}
export function preparation(lesson,store){const plan=pedagogyForLesson(lesson),known={...(store.mentorState?.().concepts||{})};for(const rule of Object.keys(store.read().knowledge))for(const id of lesson.pedagogy?.priorConceptsByRule?.[rule]||[])known[id]=true;return plan.sequence.filter(id=>!known[id]);}
