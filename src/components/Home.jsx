import {musicalEvent} from '../personal/events.js';
import {rewards} from '../personal/rewards.js';
import {Avatar} from './PersonalArt.jsx';
import { selectHomeState, checkpointLabel } from '../core/home-state.js';

export default function Home({store,catalog,start,navigate,now}) {
 const view=selectHomeState({...catalog,data:store.read()}),{current,level,completed,total,percent,known,kind,action}=view;
 const profile=store.profileState(),event=musicalEvent('daily',store.read(),catalog,now);
 const title=kind==='complete'?'Усі доступні уроки пройдено':current?.lesson.title||'Зараз немає доступних уроків';
 const detail=kind==='resume'?checkpointLabel(current.lesson,current.checkpoint):kind==='complete'?'Повертайся до знайомих вправ у розділі «Навчання».':kind==='next'?'Наступний крок твого музичного шляху.':kind==='new'?'Почни зі звуків. Знання й досвід збиратимуться поступово.':'Доступні уроки з’являтимуться в розділі «Навчання».';
 return <section className="home-screen personal-home" aria-labelledby="home-title">
  <div className="home-intro"><span className="eyebrow">EAR TRAINING · У ВЛАСНОМУ ТЕМПІ</span><h1 id="home-title">{profile.name?`Привіт, ${profile.name}.`:'Твій музичний простір'}</h1><p className="personal-greeting">{profile.dailyMinutes} хвилин · орієнтир на день</p></div>
  <section className="learning-card" aria-labelledby="learning-title">
   <h2 id="learning-title">Твоє навчання</h2>
   {level&&<p className="learning-level">Рівень {level.number} · {level.title}</p>}
   <h3>{title}</h3><p className="learning-detail">{detail}</p>
   <div className="learning-bottom"><button className="primary" {...(action.id?{'data-start':action.id}:{})} onClick={()=>action.name==='lesson'?start(action.id):navigate(action.name)}>{action.label}<span aria-hidden="true"> →</span></button>
   {total>0&&<div className="course-meter"><span>Доступна частина курсу</span><progress max={total} value={completed} aria-label="Прогрес доступної частини курсу" aria-valuetext={`${completed} із ${total} уроків завершено`}/></div>}</div>
  </section>
  <section className="home-event"><Avatar kind="wave" size={68}/><div><span className="eyebrow">МУЗИЧНА ЗУСТРІЧ СЬОГОДНІ</span><h2>{event.title}</h2><p>{event.completed?'Сьогоднішню місію завершено. Можна повернутися до своєї музики.':event.description}</p></div>{event.completed?<span className="event-done">✓ Виконано</span>:<button className="secondary" onClick={()=>navigate('practice','daily')}>{store.practiceState().eventCheckpoints[event.id]?'Продовжити місію':'Спробувати 6 завдань'}</button>}</section>
  <div className="home-support">
   <section className="home-knowledge" aria-labelledby="home-knowledge-title"><span className="home-knowledge-mark" aria-hidden="true">◇</span><h2 id="home-knowledge-title">Скарбничка знань</h2><p>{known?`Збережено правил: ${known}. Повертайся до пояснень і звукових прикладів.`:'Тут збиратимуться правила й звукові приклади з уроків.'}</p><button className="secondary" onClick={()=>navigate('knowledge')}>Відкрити скарбничку<span aria-hidden="true"> ↗</span></button></section>
   <section className="home-progress" aria-labelledby="home-progress-title"><h2 id="home-progress-title">Твій поступ</h2><p className="progress-percent">{percent}<span>%</span></p><p>Завершено <strong>{completed} із {total}</strong> доступних уроків.</p>{kind==='complete'&&<p className="progress-note">Можна закріпити почуте, повторивши урок.</p>}</section>
  </div><div className="home-free-entry"><button className="quiet" onClick={()=>navigate('profile')}>Мій профіль ↗</button><button className="quiet" onClick={()=>navigate('practice')}>Вільна практика ↗</button><button className="quiet" onClick={()=>navigate('lab')}>Лабораторія ↗</button></div>
 </section>;
}
