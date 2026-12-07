import {DEFAULT_PRACTICE} from '../practice/settings.js';
import { useState,useEffect,useRef } from 'react';
import { EXPERIENCES,GOALS,DAILY_MINUTES,recommendation } from '../personal/profile.js';
import { lessonMedallion } from '../design/medallions.js';
import { COURSE } from '../design/tokens.js';
// One porcelain medallion per step, with a little real notation: the same emblem language as the lessons.
const STEP_EMBLEM=['music','creative','pitch','melody','pulse','mission'];
const emblem=step=>lessonMedallion(STEP_EMBLEM[step],'onboarding-'+step,COURSE[(step%6)+1],'onboarding-'+step);
export default function Onboarding({store,onState,navigate}){
 const [profile,setProfile]=useState(()=>store.profileState()),[error,setError]=useState(''),heading=useRef(null),step=profile.onboarding.step;
 const diagnostics=store.practiceState().sessions.filter(s=>s.settings.diagnostic),rec=recommendation(profile,diagnostics.at(-1));
 useEffect(()=>{heading.current?.focus({preventScroll:true});window.scrollTo(0,0);},[step]);
 function save(next){if(!store.saveProfile(next)){setError(store.error()||'Не вдалося зберегти відповіді.');return false;}setProfile(next);setError('');onState();return true;}
 function move(index){save({...profile,goals:profile.goals.length?profile.goals:['pleasure'],name:profile.name.trim(),onboarding:{status:'in-progress',step:index}});}
 function finish(skip=false){if(save({...profile,name:profile.name.trim(),goals:profile.goals.length?profile.goals:['pleasure'],onboarding:{status:skip?'skipped':'completed',step:0}}))navigate('home');}
 const titles=['Почуй більше в музиці.','Як до тебе звертатися?','Який у тебе музичний досвід?','Для чого тобі музика?','Скільки часу хочеться приділяти?','Твій перший музичний крок'];
 return <section className="onboarding-screen"><div className="onboarding-top"><span className="eyebrow">ЗНАЙОМСТВО · {step+1} / 6</span><button className="quiet" onClick={()=>finish(true)}>Пропустити знайомство</button></div><progress max="6" value={step+1} aria-label="Знайомство із застосунком"/><div className="onboarding-art onboarding-emblem" aria-hidden="true" dangerouslySetInnerHTML={{__html:emblem(step)}}/><h1 ref={heading} tabIndex={-1}>{titles[step]}</h1>
 <form onSubmit={e=>{e.preventDefault();if(step<5)move(step+1);else finish();}}>
 {step===0&&<p className="onboarding-lead">Вчися розрізняти звуки, відчувати пульс і запам’ятовувати мелодії. Почуй → зрозумій → спробуй у власній музиці.</p>}
 {step===1&&<label className="personal-field">Ім’я або бажане звертання<input autoComplete="given-name" maxLength="40" value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/><small>Можна залишити порожнім.</small></label>}
 {step===2&&<div className="personal-options" role="group" aria-label="Музичний досвід">{Object.entries(EXPERIENCES).map(([id,label])=><button type="button" key={id} aria-pressed={profile.experience===id} onClick={()=>setProfile({...profile,experience:id})}>{label}</button>)}</div>}
 {step===3&&<><p>Можна обрати кілька цілей.</p><div className="personal-options" role="group" aria-label="Навчальні цілі">{Object.entries(GOALS).map(([id,label])=><button type="button" key={id} aria-pressed={profile.goals.includes(id)} onClick={()=>setProfile({...profile,goals:profile.goals.includes(id)?profile.goals.filter(g=>g!==id):[...profile.goals,id]})}>{label}</button>)}</div>{!profile.goals.length&&<p role="status">Обери хоча б одну ціль.</p>}</>}
 {step===4&&<><div className="minute-options" role="group" aria-label="Щоденна мета">{DAILY_MINUTES.map(n=><button type="button" key={n} aria-pressed={profile.dailyMinutes===n} onClick={()=>setProfile({...profile,dailyMinutes:n})}>{n}<span>хвилин</span></button>)}</div><p>Це орієнтир для власного ритму, а не обов’язковий план.</p></>}
 {step===5&&<><h2>{rec.title}</h2><p>{rec.text}</p><p className="onboarding-plan">{profile.dailyMinutes} хвилин на день · {profile.goals.map(g=>GOALS[g]).join(' · ')}</p>{rec.practiceCategory&&<button type="button" className="secondary" onClick={()=>{if(save({...profile,onboarding:{status:'completed',step:0}})){store.savePracticeSettings({...DEFAULT_PRACTICE,category:rec.practiceCategory,count:6});navigate('practice');}}}>Відкрити рекомендовану практику</button>}{profile.experience!=='new'&&<button type="button" className="secondary" onClick={()=>{if(save({...profile,onboarding:{status:'completed',step:5}}))navigate('practice','diagnostic');}}>Необов’язково: 6 звукових завдань</button>}</>}
 {error&&<p className="error" role="alert">{error}</p>}<div className="actions onboarding-actions">{step>0&&<button type="button" className="quiet" onClick={()=>move(step-1)}>Назад</button>}<button className="primary" disabled={!profile.goals.length}>{step===0?'Познайомитися':step===5?'До мого навчання':'Далі'}</button></div></form><p className="local-profile-note">Профіль і прогрес зберігаються на цьому пристрої. Відповіді можна змінити пізніше.</p></section>;
}
