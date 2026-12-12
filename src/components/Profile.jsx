import { useState,useRef,useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AVATARS,EXPERIENCES,GOALS,DAILY_MINUTES,validProfile } from '../personal/profile.js';
import { statistics } from '../personal/statistics.js';
import { rewards,XP_RULES } from '../personal/rewards.js';
import { makeBackup,parseBackup,BACKUP_LIMIT } from '../personal/backup.js';
import { localDay } from '../personal/calendar.js';
import { Avatar,AchievementArt,AVATAR_LABELS } from './PersonalArt.jsx';
import InterfacePreferences from './Settings.jsx';
import MedallionCollection from './MedallionCollection.jsx';
import { CollectionPanel,AboutPanel,ResetPanel } from './ProfileExtras.jsx';
import { ProfileHero,ProfileShowcase,SupportCard,rankOf } from './ProfileHome.jsx';
import { collectExtras,applyExtras,extrasSummary } from '../personal/backup-extras.js';
import '../theme/profile-scene.css';
// FINAL V8: the profile is three calm blocks (hero, open settings, awards with support); the name,
// backup and the about page open as sheets. Detailed statistics are no longer shown.
// FINAL V9: the name is edited with a pencil on the hero card; backup and reset live inside that sheet.
const SHEETS={account:'Ім’я та образ',achievements:'Усі нагороди',works:'Роботи й обране',about:'Про застосунок, права та ліцензії'};
export default function Profile({store,catalog,navigate,onState,now,initialTab,audio}){
 const [sheet,setSheet]=useState(['account','works','achievements','about'].includes(initialTab)?initialTab:null),settingsRef=useRef(null),[form,setForm]=useState(()=>store.profileState()),[message,setMessage]=useState(''),[backup,setBackup]=useState(null),[confirmed,setConfirmed]=useState(false),panelHeading=useRef(null),data=store.read(),stats=statistics(data,catalog,now),reward=rewards(data,catalog,now),profile=store.profileState(),rank=rankOf(stats.completed.length);
 // V13: the velvet study behind the whole page (src/theme/profile-scene.css).
 useEffect(()=>{document.documentElement.setAttribute('data-profile-scene','');return()=>document.documentElement.removeAttribute('data-profile-scene');},[]);
 useEffect(()=>{if(sheet)panelHeading.current?.focus({preventScroll:true});},[sheet]);
 useEffect(()=>{if(initialTab==='settings')setTimeout(()=>settingsRef.current?.scrollIntoView({block:'start'}),60);},[initialTab]);
 useEffect(()=>{if(!sheet)return;const onKey=e=>{if(e.key==='Escape')setSheet(null);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[sheet]);
 function save(e){e.preventDefault();const next={...form,name:form.name.trim()};if(!store.saveProfile(next)){setMessage(store.error()||'Перевір відповіді профілю.');return;}setForm(next);setMessage('Зміни збережено.');onState();setSheet(null);}
 function restart(){const next={...profile,tour:'pending'};if(store.saveProfile(next)){onState();navigate('home');}else setMessage(store.error());}
 function exportData(){try{const blob=new Blob([JSON.stringify(makeBackup(store.read(),new Date(),collectExtras()),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`ear-training-${localDay()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Резервну копію підготовлено до завантаження.');}catch(e){setMessage(e.message);}}
 async function chooseFile(e){setBackup(null);setConfirmed(false);const file=e.target.files?.[0];if(!file)return;try{if(file.size>BACKUP_LIMIT)throw Error('Файл перевищує 8 МБ.');const parsed=parseBackup(await file.text());setBackup(parsed);setMessage('Перевір копію та підтвердь заміну, якщо готово.');}catch(e){setMessage(e.message);}}
 function importData(){const result=store.importBackup(backup,{confirmed});if(result.ok){try{applyExtras(backup.extras);}catch{}setForm(store.profileState());setBackup(null);setConfirmed(false);onState();navigate('home');}else setMessage(result.error);}
 return <section className="profile-screen profile-v2">
 <ProfileHero profile={profile} rank={rank} stats={stats} xp={reward.xp} now={now} onEdit={()=>setSheet('account')} onSettings={()=>settingsRef.current?.scrollIntoView({behavior:'smooth',block:'start'})}/>
 <div className="profile-settings-open" ref={settingsRef} id="profile-settings">
  <InterfacePreferences store={store} onState={onState} onTour={restart} onReset={()=>{setForm(store.profileState());onState();}}/>
 </div>
 <ProfileShowcase achievements={reward.achievements} stats={stats} onMore={id=>setSheet(id)}/>
 <SupportCard/>
 <p className="profile-about-link"><button type="button" className="quiet" onClick={()=>setSheet('about')}>Про застосунок, права та ліцензії</button></p>
 {message&&<p className="profile-message" role="status">{message}</p>}
 {sheet&&createPortal(<div className="profile-sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget)setSheet(null);}}><div className={`profile-sheet sheet-${sheet}`} role="dialog" aria-modal="true" aria-labelledby="profile-sheet-title">
  <header><h2 id="profile-sheet-title" ref={panelHeading} tabIndex={-1}>{SHEETS[sheet]}</h2><button type="button" className="profile-sheet-close" aria-label="Закрити" onClick={()=>setSheet(null)}>×</button></header>
  <div className="profile-sheet-body">
   {sheet==='account'&&<><form className="profile-form" onSubmit={save}><label>Ім’я або звертання<input maxLength="40" autoComplete="given-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><fieldset><legend>Образ профілю</legend><div className="avatar-options">{AVATARS.map(kind=><button type="button" key={kind} aria-pressed={form.avatar===kind} aria-label={`Аватар: ${AVATAR_LABELS[kind]}`} onClick={()=>setForm({...form,avatar:kind})}><Avatar kind={kind} size={60}/><span>{AVATAR_LABELS[kind]}</span></button>)}</div></fieldset><label>Музичний досвід<select value={form.experience} onChange={e=>setForm({...form,experience:e.target.value})}>{Object.entries(EXPERIENCES).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label><fieldset><legend>Навчальні цілі</legend>{Object.entries(GOALS).map(([id,title])=><label className="check-label" key={id}><input type="checkbox" checked={form.goals.includes(id)} onChange={()=>setForm({...form,goals:form.goals.includes(id)?form.goals.filter(g=>g!==id):[...form.goals,id]})}/>{title}</label>)}</fieldset><label className="check-label"><input type="checkbox" checked={Boolean(form.muted)} onChange={e=>setForm({...form,muted:e.target.checked})}/>Вимкнути звук</label><label className="check-label"><input type="checkbox" checked={form.motion==='reduced'} onChange={e=>setForm({...form,motion:e.target.checked?'reduced':'system'})}/>Зменшити анімації</label><p className="note">Системне налаштування зменшення руху враховується завжди.</p><button className="primary" disabled={!validProfile(form)}>Зберегти налаштування</button></form>
 <details className="backup-section"><summary>Резервна копія та скидання</summary><h2>Твої дані залишаються твоїми</h2><p>Хмарного облікового запису немає. Збережи копію, щоб перенести профіль, результати, скарбничку та власну музику.</p><button className="secondary" onClick={exportData}>Експортувати резервну копію</button><label className="backup-file">Імпортувати резервну копію<input type="file" accept=".json,application/json" onChange={chooseFile}/></label>{backup&&<div className="backup-preview"><h3>Перевір перед заміною</h3><p>Копія від {new Date(backup.exportedAt).toLocaleString('uk-UA')}. Уроків із записами: {Object.keys(backup.data.lessons).length}; збережених мелодій: {backup.data.creations?.melodies?.length||0}.{backup.extras&&(()=>{const x=extrasSummary(backup.extras);return ` Обраних творів: ${x.favourites}; мотивів: ${x.motifs}; фестивальних вечорів: ${x.festivalEvenings}${x.gift?'; є подарунок':''}.`;})()}</p><label className="check-label"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Розумію: поточні дані на цьому пристрої буде замінено цією копією.</label><div className="actions"><button className="primary" disabled={!confirmed} onClick={importData}>Підтвердити заміну даних</button><button className="quiet" onClick={()=>{setBackup(null);setConfirmed(false);}}>Скасувати</button></div></div>}<ResetPanel store={store} onDone={()=>{onState();navigate('home');}}/></details></>}
   {sheet==='about'&&<AboutPanel/>}
   {sheet==='achievements'&&<section><h2>Музичні відкриття</h2><p>Відкриваються за реальні дії. Нічого не зникає через пропущений день.</p><div className="achievement-grid">{reward.achievements.map(a=><article key={a.id} className={a.unlocked?'earned':''}><AchievementArt id={a.id} unlocked={a.unlocked}/><h3>{a.title}</h3><p>{a.condition}</p><progress max={a.target} value={a.value} aria-label={`Поступ досягнення: ${a.title}`}/><span>{a.unlocked?'✓ Відкрито':`${a.value} із ${a.target}`}</span></article>)}</div><MedallionCollection lessons={stats.completed} available={stats.available.length}/></section>}
   {sheet==='works'&&<CollectionPanel data={data} audio={audio} navigate={navigate} practice={store.practiceState()}/>}
  </div></div></div>,document.body)}
</section>;
}
