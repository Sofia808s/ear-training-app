import { INTERVALS,CHORDS } from '../learning/generators.js';
import { SCALES } from '../core/music-material.js';
export function confusionLabel(p){const bank=({interval:INTERVALS,chord:CHORDS,mode:SCALES})[p.kind];if(bank?.[p.expected]&&bank?.[p.actual])return `${bank[p.expected].label} / ${bank[p.actual].label}`;if(p.kind==='degree'&&/^\d$/.test(p.expected)&&/^\d$/.test(p.actual))return `Ступені ${p.expected} і ${p.actual}`;return ({rhythm:'Початки ударів і паузи','advanced-rhythm':'Ритмічні поділи','rhythmic-dictation':'Запис ритму','combined-dictation':'Висоти та тривалості',echo:'Послідовність звуків',memory:'Мелодична пам’ять','two-voices':'Мелодичні лінії',duration:'Довший і коротший звук',stability:'Стійкість у тональності',pitch:'Напрям висоти',meter:'Групування долей'})[p.kind]||'Порівняння музичних прикладів';}
export function shortDate(value){return new Date(value).toLocaleDateString('uk-UA',{day:'numeric',month:'short'});}

export function dayWord(n){return n%10===1&&n%100!==11?'день':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'дні':'днів';}
