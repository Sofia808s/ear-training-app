
'use strict';
import {recordActivity} from '../personal/daily.js';
const CONFIG={storageKey:'legacy',progressStorageKey:'progress'};
function validateResult(v){return Boolean(v&&v.version===1&&typeof v.completed==='boolean'&&Number.isInteger(v.correct)&&v.correct>=0&&v.correct<=v.total&&Number.isInteger(v.total)&&(v.total>0||v.total===0&&v.assessmentMode==='creative'&&v.correct===0)&&Number.isInteger(v.replays)&&v.replays>=0&&Number.isInteger(v.hints)&&v.hints>=0&&typeof v.lastAttemptAt==='string'&&Number.isFinite(Date.parse(v.lastAttemptAt)));}
function validProgress(v){return Boolean(v&&v.version===2&&typeof v.completed==='boolean'&&validateResult(v.lastAttempt)&&validateResult(v.bestAttempt)&&v.bestAttempt.correct>=v.lastAttempt.correct&&(!v.lastAttempt.completed||v.completed)&&(!v.bestAttempt.completed||v.completed));}
function migrateLegacy(result){return {version:2,completed:result.completed,completedAt:result.completed?result.lastAttemptAt:null,lastAttempt:{...result},bestAttempt:{...result}};}
function loadProgress(storage){try{const raw=storage.getItem(CONFIG.progressStorageKey);if(raw){const value=JSON.parse(raw);return validProgress(value)?value:null;}const legacy=JSON.parse(storage.getItem(CONFIG.storageKey));return validateResult(legacy)?migrateLegacy(legacy):null;}catch{return null;}}
function saveResult(storage,result){
 if(!validateResult(result))return {ok:false,error:'Не вдалося зберегти результат.'};
 try{
  // Never erase the legacy record. Read-only migration is committed on next save.
  const raw=storage.getItem(CONFIG.progressStorageKey);
  const previous=loadProgress(storage);
  if(raw&&!previous)return {ok:false,error:'Не вдалося прочитати попередній результат. Поточний результат не збережено.'};
  const oldBest=previous?.bestAttempt;
  const useNew=!oldBest||result.correct>oldBest.correct||(result.correct===oldBest.correct&&(!oldBest.completed||result.completed));
  const progress={...(previous||{}),version:2,completed:Boolean(previous?.completed||result.completed),completedAt:previous?.completedAt||(result.completed?result.lastAttemptAt:null),lastAttempt:{...result},bestAttempt:{...(useNew?result:oldBest)}};
  storage.setItem(CONFIG.progressStorageKey,JSON.stringify(progress));
  // A completed lesson (or trainer session) counts as a win of the day: goal, streak, profile.
  if(result.completed){try{recordActivity(String(result.id||'').startsWith('practice-')?'trainer':'lesson',{win:true});}catch{/* the habit record is optional */}}
  return {ok:true};
 }catch{return {ok:false,error:'Не вдалося зберегти результат. Можна продовжити урок.'};}
}
function loadResult(storage){return loadProgress(storage)?.lastAttempt||null;}
export { validateResult, validProgress, loadProgress, loadResult, saveResult };
