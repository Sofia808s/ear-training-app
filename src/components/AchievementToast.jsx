import {useEffect,useState} from 'react';
import { rewards } from '../personal/rewards.js';
import { Avatar } from './PersonalArt.jsx';
export default function AchievementToast({store,catalog,revision}){const [notice,setNotice]=useState(null),data=store.read(),result=rewards(data,catalog),ids=result.achievements.filter(a=>a.unlocked).map(a=>a.id),key=ids.join('|');
 useEffect(()=>{const current=store.read(),seen=Array.isArray(current.preferences.seenAchievements)?current.preferences.seenAchievements:[];if(!current.preferences.achievementsInitialized){store.markAchievementsSeen(ids);return;}const fresh=result.achievements.filter(a=>a.unlocked&&!seen.includes(a.id));if(fresh.length&&store.markAchievementsSeen(ids))setNotice(fresh[0]);},[key]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(null),6000);return()=>clearTimeout(timer);},[notice]);
 return notice?<aside className="achievement-toast" role="status"><Avatar kind={notice.avatar} size={48}/><div><span>Нове музичне відкриття</span><strong>{notice.title}</strong></div><button aria-label="Закрити повідомлення" onClick={()=>setNotice(null)}>✕</button></aside>:null;
}
