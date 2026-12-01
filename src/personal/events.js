import { DEFAULT_PRACTICE,validPracticeSettings,difficultyPreset } from '../practice/settings.js';
import { localDay,weekKey } from './calendar.js';
import { profileOf } from './profile.js';
import { statistics } from './statistics.js';
import { categorySkill,skillForKind } from './taxonomy.js';
export const EVENT_TYPES=['daily','personal','weekly'];
export function recommendedPractice(data,catalog,now=new Date()){
 const s=statistics(data,catalog,now),repeat=s.confusions.find(p=>p.count>=2&&['interval','chord','mode','degree','rhythm'].includes(p.kind));
 let category=repeat?({interval:'intervals',chord:'chords',mode:'scales',degree:'scales',rhythm:'rhythm'})[repeat.kind]:Object.keys(categorySkill).find(c=>categorySkill[c]===s.recommendations[0]?.id)||'mixed';
 let settings={...DEFAULT_PRACTICE,count:6,category},reason=repeat?'Повторення пари понять, яка траплялася серед помилок.':s.recommendations.length?'Коротке повторення навички з найменшою точністю у збережених відповідях.':'Ще замало даних для вузької рекомендації — спробуй коротку змішану практику.';
 if(repeat&&['interval','chord','mode'].includes(repeat.kind)){const key={interval:'intervals',chord:'chords',mode:'scales'}[repeat.kind];settings[key]=[...new Set([repeat.expected,repeat.actual])];}
 if(!validPracticeSettings(settings)){settings={...DEFAULT_PRACTICE,count:6,category:'mixed'};reason='Ще замало надійних даних для вузької рекомендації — спробуй коротку змішану практику.';}
 return {settings,reason,skill:categorySkill[category]||null};
}
export function musicalEvent(type,data,catalog,now=new Date()){
 if(!EVENT_TYPES.includes(type))throw Error('Невідома подія.');const day=localDay(now),week=weekKey(now),s=statistics(data,catalog,now),recommended=recommendedPractice(data,catalog,now),profile=profileOf(data),id=`${type}:${type==='weekly'?week:day}`;
 const settings={...(type==='personal'?recommended.settings:profile.experience==='experienced'?difficultyPreset(DEFAULT_PRACTICE,'intermediate'):DEFAULT_PRACTICE),category:type==='personal'?recommended.settings.category:profile.experience==='new'?'pitch':'mixed',count:6,eventId:id,eventType:type};
 const matching=s.practice.filter(e=>e.result.settings.eventId===id&&e.result.total>=6&&(type==='weekly'?weekKey(e.at)===week:localDay(e.at)===day)),target=type==='weekly'?3:1,done=Math.min(target,matching.length);
 return {id,type,resumable:Boolean(data.practice?.eventCheckpoints?.[id]),title:type==='daily'?'Шість звуків сьогодні':type==='personal'?'Твоє слухове повторення':'Тиждень музичних відкриттів',description:type==='weekly'?'Заверши три короткі сесії цього тижня. Точність не є умовою завершення.':type==='personal'?recommended.reason:profile.goals.includes('school')?'Коротко поєднай різні слухові навички. Заверши шість завдань у власному темпі.':'Невелика зустріч із різними музичними явищами: шість завдань без поспіху.',settings,target,done,completed:done>=target,period:type==='weekly'?week:day};
}
export function diagnosticSettings(){return {...DEFAULT_PRACTICE,category:'mixed',count:6,diagnostic:true};}
