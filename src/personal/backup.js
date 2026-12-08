import { object,validProfile } from './profile.js';
import { validDate } from './calendar.js';
import { validActivity } from './activity.js';
import { validateResult,validProgress } from '../core/progress.js';
import { validateExtras } from './backup-extras.js';
import { validPracticeResult,validMelody } from '../core/workspace-store.js';
export const BACKUP_LIMIT=8*1024*1024;
function safeTree(value,depth=0){if(depth>90)throw Error('Резервна копія має надто складну структуру.');if(value&&typeof value==='object')for(const [key,v]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))throw Error('Недопустимі поля резервної копії.');safeTree(v,depth+1);}}
export function validateBackupData(data){
 if(!object(data)||data.version!==1||![data.lessons,data.knowledge,data.preferences].every(object))throw Error('Непідтримуваний формат даних.');safeTree(data);
 for(const r of Object.values(data.lessons)){if(!object(r)||r.progress!==undefined&&!validProgress(r.progress)||r.legacy!==undefined&&!validateResult(r.legacy)||r.checkpoint!==undefined&&!object(r.checkpoint))throw Error('Некоректний запис уроку.');}
 if(Object.values(data.knowledge).some(v=>!object(v)||!validDate(v.unlockedAt)))throw Error('Некоректна скарбничка.');
 if(data.profile!==undefined&&!validProfile(data.profile))throw Error('Некоректний профіль.');
 if(data.activity!==undefined&&(!object(data.activity)||data.activity.version!==1||!Array.isArray(data.activity.events)||!data.activity.events.every(validActivity)))throw Error('Некоректна історія.');
 if(data.practice!==undefined&&(!object(data.practice)||data.practice.sessions!==undefined&&(!Array.isArray(data.practice.sessions)||!data.practice.sessions.every(validPracticeResult))||data.practice.checkpoint!==undefined&&!object(data.practice.checkpoint)))throw Error('Некоректні тренування.');
 if(data.practice?.eventCheckpoints!==undefined&&(!object(data.practice.eventCheckpoints)||Object.entries(data.practice.eventCheckpoints).some(([key,v])=>!/^(?:(daily|personal|weekly):\d{4}-\d{2}-\d{2}|season:winter-2026:[0-2]|game:(echo|rhythm-game))$/.test(key)||!object(v)||!object(v.settings)||!object(v.snapshot))))throw Error('Некоректний поступ музичних подій.');
 if(data.practice?.diagnosticCheckpoint!==undefined&&(!object(data.practice.diagnosticCheckpoint)||!object(data.practice.diagnosticCheckpoint.settings)||!object(data.practice.diagnosticCheckpoint.snapshot)))throw Error('Некоректна незавершена діагностика.');
 if(data.creations!==undefined&&(!object(data.creations)||data.creations.melodies!==undefined&&(!Array.isArray(data.creations.melodies)||!data.creations.melodies.every(validMelody))||data.creations.drafts!==undefined&&!object(data.creations.drafts)))throw Error('Некоректна музична лабораторія.');
 if(data.mentor!==undefined&&(!object(data.mentor)||!object(data.mentor.concepts)||!object(data.mentor.pairs)||!Array.isArray(data.mentor.events)))throw Error('Некоректна пам’ять наставника.');
 return data;
}
// `extras` (optional, same format version): Explore, festival and interface data from their own keys.
export function makeBackup(data,now=new Date(),extras){validateBackupData(data);const out={format:'ear-training-backup',version:1,exportedAt:new Date(now).toISOString(),data:JSON.parse(JSON.stringify(data))};if(extras&&Object.keys(extras).length){safeTree(extras);out.extras=JSON.parse(JSON.stringify(validateExtras(extras)));}return out;}
export function parseBackup(input){let value;if(typeof input==='string'){if(new TextEncoder().encode(input).length>BACKUP_LIMIT)throw Error('Файл перевищує 8 МБ.');try{value=JSON.parse(input);}catch{throw Error('Це не коректний JSON-файл.');}}else value=input;if(!object(value)||value.format!=='ear-training-backup'||value.version!==1||!validDate(value.exportedAt))throw Error('Це не підтримувана резервна копія Ear Training.');validateBackupData(value.data);if(value.extras!==undefined){safeTree(value.extras);validateExtras(value.extras);}return JSON.parse(JSON.stringify(value));}
