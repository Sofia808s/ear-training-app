import { profileOf,validProfile,object } from './profile.js';
import { addActivity,hashText } from './activity.js';
import { parseBackup } from './backup.js';
import { localDay } from './calendar.js';
export function personalStore(read,write,replace){
 return {
  profileState:()=>profileOf(read()),
  saveProfile(profile){if(!validProfile(profile))return false;return write(data=>{if(data.profile!==undefined&&!validProfile(data.profile))throw Error('Некоректний попередній профіль.');data.profile=JSON.parse(JSON.stringify(profile));});},
  markAchievementsSeen(ids){if(!Array.isArray(ids)||!ids.every(id=>typeof id==='string'))return false;return write(data=>{data.preferences.seenAchievements=[...new Set(ids)];data.preferences.achievementsInitialized=true;});},
  recordCreativeSession(tool,signature,now=new Date()){if(!['rhythm','melody','chord','piano'].includes(tool)||typeof signature!=='string'||!signature)return false;return write(data=>addActivity(data,{id:`creative:${tool}:${localDay(now)}:${hashText(signature)}`,type:'creation',tool,at:new Date(now).toISOString()}));},
  /** S06: clears lessons, treasury, history, practice and mentor memory; keeps profile, settings and saved works. */
  resetProgress({confirmed=false}={}){if(!confirmed)return {ok:false,error:'Спочатку підтвердь скидання.'};const data=read();return replace({version:1,lessons:{},knowledge:{},preferences:{},...(data.profile?{profile:data.profile}:{}),...(data.creations?{creations:data.creations}:{})});},
  importBackup(value,{confirmed=false}={}){if(!confirmed)return {ok:false,error:'Спочатку підтвердь заміну поточних даних.'};try{const parsed=parseBackup(value);return replace(parsed.data);}catch(e){return {ok:false,error:e.message};}}
 };
}
