import { mentorMemory } from '../pedagogy/memory.js';
import { workspaceAPI } from './workspace-store.js';

'use strict';
const KEY='ear-training-app-v1';
function createStore(storage){
 let memory={version:1,lessons:{},knowledge:{},preferences:{}},error='';
 function read(){try{const raw=storage?.getItem(KEY);if(!raw)return memory;const v=JSON.parse(raw);if(v?.version!==1||![v.lessons,v.knowledge,v.preferences].every(x=>x&&typeof x==='object'&&!Array.isArray(x))||!Object.values(v.lessons).every(x=>x&&typeof x==='object'&&!Array.isArray(x))||!Object.values(v.knowledge).every(x=>x&&typeof x.unlockedAt==='string'&&Number.isFinite(Date.parse(x.unlockedAt))))throw Error('format');memory=v;error='';return v;}catch{error='Не вдалося прочитати збережені дані. Попередній запис не буде перезаписано.';return memory;}}
 function write(change){read();if(error)return false;const next=JSON.parse(JSON.stringify(memory));try{change(next);if(!storage)throw Error('unavailable');storage.setItem(KEY,JSON.stringify(next));memory=next;error='';return true;}catch{error='Не вдалося зберегти зміни. Залишайся на цій сторінці, щоб не втратити проходження.';memory=next;return false;}}
 return {...mentorMemory(read,write),...workspaceAPI(read,write),read,error:()=>error,lesson:id=>read().lessons[id]||{},
  adapter:id=>({getItem(key){const v=read().lessons[id]?.[key];return v?JSON.stringify(v):null;},setItem(key,value){const v=JSON.parse(value);if(!write(data=>{data.lessons[id]??={};data.lessons[id][key]=v;}))throw Error(error);}}),
  checkpoint(id,value){return write(data=>{data.lessons[id]??={};data.lessons[id].checkpoint=value;});},
  clearCheckpoint(id){return write(data=>{if(data.lessons[id])delete data.lessons[id].checkpoint;});},
  unlockRule(id){if(read().knowledge[id])return true;return write(data=>{data.knowledge[id]={unlockedAt:new Date().toISOString()};});},
  seenHelp:()=>Boolean(read().preferences.helpSeen),markHelpSeen:()=>write(data=>{data.preferences.helpSeen=true;})};
}
export { KEY, createStore };
