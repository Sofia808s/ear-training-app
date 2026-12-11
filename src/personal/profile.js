export const EXPERIENCES={new:'Починаю з нуля',basics:'Знаю основи',returning:'Повертаюся до музики',learning:'Уже навчаюся',experienced:'Маю музичний досвід'};
// V5 first run (app/01 A03–A04) offers these; older values stay valid for saved profiles.
export const FIRST_RUN_EXPERIENCES=['new','basics','experienced'];
export const FIRST_RUN_GOALS=['ear','rhythm','memory','harmony','explore'];
export const GOALS={ear:'Музичний слух',rhythm:'Ритм',memory:'Мелодичну пам’ять',harmony:'Гармонію',explore:'Просто досліджувати музику',pleasure:'Музика для себе',school:'Підготовка до іспиту',instrument:'Гра на інструменті',improv:'Імпровізація',discovery:'Загальний розвиток'};
export const AVATARS=['wave','keys','orbit','beat'];
export const DAILY_MINUTES=[5,10,15,20,30];
export const DEFAULT_PROFILE={version:1,name:'',avatar:'wave',experience:'new',goals:['pleasure'],dailyMinutes:10,volume:.24,motion:'system',onboarding:{status:'new',step:0}};
export const object=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
export function validProfile(p){return Boolean(object(p)&&p.version===1&&typeof p.name==='string'&&p.name.length<=40&&AVATARS.includes(p.avatar)&&Object.hasOwn(EXPERIENCES,p.experience)&&Array.isArray(p.goals)&&p.goals.length>0&&p.goals.length<=5&&new Set(p.goals).size===p.goals.length&&p.goals.every(g=>Object.hasOwn(GOALS,g))&&DAILY_MINUTES.includes(p.dailyMinutes)&&Number.isFinite(p.volume)&&p.volume>=.05&&p.volume<=.8&&(p.muted===undefined||typeof p.muted==='boolean')&&['system','reduced'].includes(p.motion)&&object(p.onboarding)&&['new','in-progress','completed','skipped'].includes(p.onboarding.status)&&Number.isInteger(p.onboarding.step)&&p.onboarding.step>=0&&p.onboarding.step<=5);}
export function profileOf(data){return validProfile(data?.profile)?JSON.parse(JSON.stringify(data.profile)):JSON.parse(JSON.stringify(DEFAULT_PROFILE));}
export function recommendation(profile,diagnostic=null){
 const familiar=['basics','learning','experienced'].includes(profile.experience);
 if(diagnostic){const first=Array.isArray(diagnostic.evidence)?diagnostic.evidence.filter(e=>e?.independent&&!(e.firstAssisted??e.assisted)&&typeof e.first==='boolean'):[],correct=first.filter(e=>e.first).length,total=first.length,weak=first.find(e=>!e.first&&['pitch','intervals','rhythm','mode','harmony','memory'].includes(e.skill)),labels={pitch:'порівняння висот',intervals:'інтервали',rhythm:'ритм',mode:'лади',harmony:'акорди',memory:'мелодичну пам’ять'},categories={pitch:'pitch',intervals:'intervals',rhythm:'rhythm',mode:'scales',harmony:'chords',memory:'memory'};return {title:weak?'Є тема для спокійного повторення':total?'Обери зручну точку входу':'Продовжуй із навчальними опорами',text:(total?`У короткому орієнтуванні: ${correct} із ${total} перших відповідей без допомоги. `:'У цій спробі немає окремих незалежних відповідей; можна продовжити навчання з допомогою. ')+(weak?`У цьому зразку варто ще послухати ${labels[weak.skill]}. `:'')+'Це невелика вибірка, а не визначення рівня. Жоден урок не зараховується автоматично.',practiceCategory:weak?categories[weak.skill]:null,lessonId:'pitch-direction'};}
 return {title:familiar?'Обери зручну точку входу':'Почни з руху звуків',text:familiar?'Коротка діагностика допоможе обрати, що повторити. У каталозі можна відкрити знайому тему; жоден урок не зараховується автоматично.':profile.goals.includes('school')?'Послідовно закріплюй висоту й пульс, а потім інтервали та ритм. Почни з першого уроку.':'Перший урок допоможе почути рух звуків без знання нот. Далі поступово додаватимуться пульс, мелодія та гармонія.',lessonId:'pitch-direction'};
}

/** Course that best fits a chosen goal (first-run goals only); 1 for «explore» and unknown goals. */
export const GOAL_COURSE = Object.freeze({rhythm: 1, ear: 2, memory: 5, harmony: 4, explore: 1});
export function goalCourses(goals = []) {
  const courses = goals.filter(g => Object.hasOwn(GOAL_COURSE, g)).map(g => GOAL_COURSE[g]);
  return [...new Set(courses)].sort((a, b) => a - b);
}
