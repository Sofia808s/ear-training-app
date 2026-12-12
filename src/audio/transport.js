import {validateScore} from '../core/score.js';
import {PLAYBACK_TEXT} from '../core/playback-status.js';
// The cursor stays on the audio timeline. Sample voices resume from their own source offset.
export function sliceScore(score,offset){validateScore(score);const at=Math.max(0,Math.min(score.duration,Number(offset)||0)),events=score.events.flatMap((event,index)=>{const start=Math.max(event.at,at),end=event.at+event.duration;if(end-start<.04)return [];return [{...event,at:start-at,duration:end-start,offset:(event.offset||0)+start-event.at,originIndex:index}];}),duration=Math.max(.05,score.duration-at);return validateScore({events:events.length?events:[{at:0,duration:.04,notes:[60],gain:0,originIndex:-1}],duration});}
export function createStoryTransport(engine,score,{onFrame=()=>{},onState=()=>{},position=0,heard=[]}={}){
 validateScore(score);let cursor=Math.max(0,Math.min(score.duration,position)),playing=false,dead=false,version=0,error='',complete=false;const seen=new Set(heard.filter(i=>Number.isInteger(i)&&i>=0&&i<score.events.length));
 // V15: a note counts as heard once its onset has really sounded during playback, even when no
 // animation frame fell inside it (a short note, a throttled or hidden tab). Seeking past a note
 // never counts it.
 function markPassed(clip,elapsed){for(const event of clip.events)if(event.at<=elapsed+.001&&event.originIndex>=0)seen.add(event.originIndex);}
 const snapshot=()=>({position:cursor,playing,complete,error,heard:[...seen].sort((a,b)=>a-b)}),notify=()=>onState(snapshot());
 function pause(){version++;engine.stop();playing=false;onFrame({elapsed:cursor,active:[],index:-1});notify();}
 async function play(){if(dead||playing)return false;if(cursor>=score.duration){complete=true;notify();return false;}const offset=cursor,clip=sliceScore(score,offset),ticket=++version;playing=true;error='';notify();try{const ok=await engine.playScore(clip,frame=>{if(dead||ticket!==version)return;cursor=Math.min(score.duration,offset+Math.max(0,frame.elapsed||0));const active=(frame.active||[]).map(i=>clip.events[i]?.originIndex).filter(i=>i>=0);active.forEach(i=>seen.add(i));markPassed(clip,frame.elapsed||0);onFrame({...frame,elapsed:cursor,active});});if(dead||ticket!==version)return false;playing=false;if(ok){markPassed(clip,Infinity);cursor=score.duration;complete=true;}else error=PLAYBACK_TEXT.interrupted;onFrame({elapsed:cursor,active:[],index:-1});notify();return ok;}catch(e){if(dead||ticket!==version)return false;engine.stop();playing=false;error=e.message;notify();return false;}}
 function seek(value){const resume=playing;pause();cursor=Math.max(0,Math.min(score.duration,Number(value)||0));complete=false;onFrame({elapsed:cursor,active:[],index:-1});notify();if(resume)return play();return Promise.resolve(false);}
 return {snapshot,play,pause,seek,replay(){pause();cursor=0;complete=false;return play();},dispose(){if(dead)return;dead=true;version++;engine.stop();playing=false;}};
}

export const createTimelineTransport=createStoryTransport;
