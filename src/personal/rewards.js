import { localDay,weekKey } from './calendar.js';
import { statistics,sampleOf } from './statistics.js';
export const XP_RULES=['Перше завершення уроку — 40 XP; навчальної місії — 50 XP.','Повторне завершення того самого уроку — 10 XP один раз на день.','Завершена практика з 6+ завдань — 10 XP за перші три сесії дня. Діагностика без XP.','Щоденна чи персональна подія — 15 XP за завершення; тижневий виклик — 30 XP за три сесії.','Творча активність — 5 XP за кожний інструмент лабораторії один раз на день.'];
export function rewards(data,catalog,now=new Date()){
 const s=statistics(data,catalog,now),awards=new Map(),award=(id,xp)=>{if(!awards.has(id))awards.set(id,xp);};
 for(const l of s.completed)award('lesson-first:'+l.id,l.spec?.mixed?.length?50:40);
 const seenLesson=new Set(),repeated=new Set(),dayCounts={},eventCounts={};
 for(const e of s.history){const day=localDay(e.at);
  if(e.type==='lesson'&&e.result.completed){if(seenLesson.has(e.lessonId)){const key=e.lessonId+':'+day;if(!repeated.has(key)){award('repeat:'+key,10);repeated.add(key);}}else seenLesson.add(e.lessonId);}
  if(e.type==='practice'&&e.result.completed&&e.result.total>=6){dayCounts[day]=(dayCounts[day]||0)+1;if(dayCounts[day]<=3)award('practice:'+e.id,10);const {eventId,eventType}=e.result.settings;if(['daily','personal','weekly'].includes(eventType)&&eventId===`${eventType}:${eventType==='weekly'?weekKey(e.at):day}`){eventCounts[eventId]=(eventCounts[eventId]||0)+1;if(eventCounts[eventId]>=(eventType==='weekly'?3:1))award('event:'+eventId,eventType==='weekly'?30:15);}}
  if(e.type==='creation')award('creative:'+e.tool+':'+day,5);
 }
 const successfulIntervals=s.practice.filter(e=>e.result.settings.category==='intervals'&&sampleOf(e.result).total>=6&&sampleOf(e.result).correct/sampleOf(e.result).total>=.8).length;
 const pulse=s.history.filter(e=>e.lessonId==='feel-pulse').reduce((n,e)=>Math.max(n,(Array.isArray(e.result.rhythm?.continuation)?e.result.rhythm.continuation.filter(r=>r?.first?.good).length:0)),0),levels=catalog.levels.filter(level=>{const ls=s.available.filter(l=>l.level===level.number);return ls.length&&ls.every(l=>s.completed.some(c=>c.id===l.id));}).length;
 const entries=[
 ['first','Перші звукові відкриття','Заверши один урок.',s.completed.length,1,'wave'],
 ['level','Новий музичний горизонт','Заверши всі доступні уроки одного рівня.',levels,1,'orbit'],
 ['pulse','Внутрішній метроном','У двох із трьох перших самостійних спроб уроку 2 збережи стабільний пульс.',pulse,2,'beat'],
 ['intervals','Впізнавані відстані','Заверши дві інтервальні практики: щонайменше 6 відповідей без допомоги й 80% точності в кожній.',successfulIntervals,2,'orbit'],
 ['harmony','Чую співзвуччя','Дай 12 правильних перших відповідей без допомоги в гармонії при точності від 75%.',s.skills.harmony.total&&s.skills.harmony.correct/s.skills.harmony.total>=.75?s.skills.harmony.correct:0,12,'keys'],
 ['memory','Музика в уяві','Дай 12 правильних перших відповідей без допомоги у мелодичній пам’яті при точності від 75%.',s.skills.memory.total&&s.skills.memory.correct/s.skills.memory.total>=.75?s.skills.memory.correct:0,12,'wave'],
 ['regular','Музика повертається','Будь музично активним у три різні дні. Дні не обов’язково поспіль.',s.activeDays,3,'beat'],
 ['creative','Власний музичний жест','Досліди три різні звуки на клавіатурі, збережи мелодію від трьох нот або прослухай власний малюнок.',s.history.filter(e=>e.type==='creation').length,1,'keys'],
 ['course','Цілісна музична подорож','Заверши всі реально доступні уроки курсу.',s.completed.length,s.available.length||60,'orbit']
 ].map(([id,title,condition,value,target,avatar])=>({id,title,condition,value:Math.min(value,target),target,unlocked:value>=target&&target>0,avatar}));
 return {xp:[...awards.values()].reduce((a,b)=>a+b,0),awards:[...awards.entries()].map(([id,xp])=>({id,xp})),achievements:entries};
}
