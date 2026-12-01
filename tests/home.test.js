import test from 'node:test';
import assert from 'node:assert/strict';
import { selectHomeState,availableLessons,checkpointLabel,safeCheckpoint } from '../src/core/home-state.js';
import * as fullCatalog from '../src/core/catalog.js';
const catalog={...fullCatalog,lessons:fullCatalog.lessons.slice(0,2)};
import { createStore,KEY } from '../src/core/storage.js';
import { saveResult } from '../src/core/progress.js';
import { generateSession } from '../src/core/music.js';
import { createPulseSession } from '../src/core/rhythm.js';

const date='2026-11-06T12:00:00.000Z';
const result=(completed=true)=>({version:1,correct:2,total:3,completed,replays:0,hints:0,lastAttemptAt:date});
function memory(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};}
function fixture(){const storage=memory(),store=createStore(storage);return {storage,store,view:()=>selectHomeState({...catalog,data:store.read()})};}
function finish(store,id){assert.ok(saveResult(store.adapter(id),result()).ok);}
function pitchCheckpoint(){return {version:1,lessonId:'pitch-direction',phase:'A',index:1,session:generateSession(),updatedAt:date,missionChoices:['','',''],answers:[],missionStates:[null,null,null],extraExamples:[],creationPassed:[],heard:[],responses:[],helpOpened:[],listeningExamples:[],missionHelpSlot:0,selected:null,listening:{started:0,completed:0,interrupted:0,replays:0},creationDone:0,hints:0};}
function pulseCheckpoint(){return {version:1,lessonId:'feel-pulse',phase:'B',index:1,session:createPulseSession(),updatedAt:date,recognition:[{choice:0,correct:true},null],together:Array.from({length:2},()=>({first:null,attempts:[]})),continuation:Array.from({length:3},()=>({first:null,attempts:[]})),heard:[],creativeBpm:84,creative:null,pending:false,hints:0,replays:0};}

test('new user: one start action for the first available lesson, truthful zero totals',()=>{
 const h=fixture(),v=h.view();assert.equal(v.kind,'new');assert.deepEqual(v.action,{label:'Почати навчання',name:'lesson',id:'pitch-direction'});assert.equal(v.total,2);assert.equal(v.completed,0);assert.equal(v.percent,0);assert.equal(v.known,0);assert.equal(v.level.title,'Відкриваємо музику');
});
test('only lesson one completed: recommend the next actual lesson',()=>{
 const h=fixture();finish(h.store,'pitch-direction');const v=h.view();assert.equal(v.kind,'next');assert.equal(v.action.label,'Наступний урок');assert.equal(v.action.id,'feel-pulse');assert.equal(v.completed,1);assert.equal(v.percent,50);
});
test('unfinished lesson two resumes the exact validated saved stage',()=>{
 const h=fixture();finish(h.store,'pitch-direction');const cp=pulseCheckpoint();h.store.checkpoint('feel-pulse',cp);const v=h.view();assert.equal(v.kind,'resume');assert.equal(v.action.id,'feel-pulse');assert.deepEqual(v.current.checkpoint,cp);assert.equal(checkpointLabel(v.current.lesson,cp),'Відчуй рівномірність · 2 із 2');assert.equal(v.completed,1);
});
test('all actual lessons completed: course action, no fake next lesson',()=>{
 const h=fixture();for(const lesson of catalog.lessons)finish(h.store,lesson.id);const v=h.view();assert.equal(v.kind,'complete');assert.equal(v.percent,100);assert.deepEqual(v.action,{label:'Переглянути навчання',name:'course'});assert.equal(v.completed,v.total);
});
test('a new implemented catalogue lesson becomes the recommendation automatically',()=>{
 const h=fixture();catalog.lessons.forEach(l=>finish(h.store,l.id));const third={...catalog.lessons[1],id:'third',number:3,title:'Новий урок'};
 const v=selectHomeState({...catalog,lessons:[third,...catalog.lessons],data:h.store.read()});assert.equal(v.kind,'next');assert.equal(v.total,3);assert.equal(v.completed,2);assert.equal(v.percent,67);assert.equal(v.action.id,'third');
});
test('most recently active unfinished lesson wins, independent of catalogue order',()=>{
 const h=fixture(),first=pitchCheckpoint(),second=pulseCheckpoint();first.updatedAt='2026-11-06T12:10:00Z';h.store.checkpoint('pitch-direction',first);h.store.checkpoint('feel-pulse',second);assert.equal(h.view().action.id,'pitch-direction');second.updatedAt='2026-11-06T12:20:00Z';h.store.checkpoint('feel-pulse',second);assert.equal(h.view().action.id,'feel-pulse');
});
test('unfinished replay remains resumable without removing previously earned completion',()=>{
 const h=fixture();catalog.lessons.forEach(l=>finish(h.store,l.id));h.store.checkpoint('pitch-direction',pitchCheckpoint());const v=h.view();assert.equal(v.kind,'resume');assert.equal(v.action.id,'pitch-direction');assert.equal(v.completed,2);assert.equal(v.percent,100);
});
test('unavailable, archived, unimplemented and unknown-level lessons never enter counts or resume choice',()=>{
 const h=fixture(),base=catalog.lessons[1],inactive=[{...base,id:'old',archived:true},{...base,id:'off',active:false},{...base,id:'later',available:false},{...base,id:'draft',status:'draft'},{...base,id:'no-controller',create:undefined},{...base,id:'wrong-level',level:99}];inactive.forEach(l=>{finish(h.store,l.id);h.store.checkpoint(l.id,{...pulseCheckpoint(),lessonId:l.id,updatedAt:'2099-01-01T00:00:00Z'});});
 const v=selectHomeState({...catalog,lessons:[...inactive,...catalog.lessons],data:h.store.read()});assert.equal(v.total,2);assert.equal(v.completed,0);assert.equal(v.kind,'new');assert.equal(v.action.id,'pitch-direction');
});
test('stale or malformed progress and checkpoints do not create completion or crash selection',()=>{
 const h=fixture();const data={version:1,lessons:{'pitch-direction':{progress:{completed:true},checkpoint:{phase:'gone',updatedAt:date}},'feel-pulse':{progress:{...result(),version:99},checkpoint:{...pulseCheckpoint(),index:20}},removed:{progress:{completed:true}}},knowledge:{},preferences:{}};
 h.storage.setItem(KEY,JSON.stringify(data));const before=h.storage.getItem(KEY),v=h.view();assert.equal(v.kind,'new');assert.equal(v.completed,0);assert.equal(v.action.id,'pitch-direction');assert.equal(h.storage.getItem(KEY),before);
});
test('legacy valid results are read through the existing migration without writing or resetting',()=>{
 const h=fixture();h.storage.setItem(KEY,JSON.stringify({version:1,lessons:{'pitch-direction':{legacy:result()}},knowledge:{},preferences:{}}));const before=h.storage.getItem(KEY);assert.equal(h.view().completed,1);assert.equal(h.view().action.id,'feel-pulse');assert.equal(h.storage.getItem(KEY),before);
});
test('incomplete records, throwing validators and invalid dates have safe deterministic fallbacks',()=>{
 const cp=pulseCheckpoint();cp.updatedAt='bad date';const input={...catalog,data:{lessons:{'feel-pulse':{checkpoint:cp}},knowledge:{}}};assert.equal(selectHomeState(input).kind,'resume');assert.equal(safeCheckpoint({...catalog.lessons[0],validateCheckpoint(){throw Error('old');}},{}),null);
 for(const data of [null,{}, {lessons:null,knowledge:[]}, {lessons:{'pitch-direction':null,'feel-pulse':[]}}, {lessons:'bad'}]){assert.doesNotThrow(()=>selectHomeState({...catalog,data}));assert.equal(selectHomeState({...catalog,data}).completed,0);}
});
test('unknown rules and invalid unlock dates are excluded; an empty catalogue has no lesson action',()=>{
 const v=selectHomeState({...catalog,data:{knowledge:{'pitch-height':{unlockedAt:date},'musical-pulse':{unlockedAt:'bad'},fake:{unlockedAt:date}}}});assert.equal(v.known,1);
 const empty=selectHomeState({...catalog,lessons:[]});assert.equal(empty.total,0);assert.equal(empty.percent,0);assert.equal(empty.current,null);assert.equal(empty.action.name,'course');assert.equal(empty.action.id,undefined);assert.deepEqual(availableLessons(null,null),[]);
});
test('selection scales to 100 lessons and stable counts exclude duplicate ids',()=>{
 const lessons=Array.from({length:100},(_,i)=>({...catalog.lessons[0],id:`lesson-${i}`,number:i+1})),h=fixture();lessons.slice(0,99).forEach(l=>finish(h.store,l.id));const data=h.store.read(),before=JSON.stringify(data);const v=selectHomeState({...catalog,lessons:[...lessons,lessons[0]],data});assert.equal(v.total,100);assert.equal(v.completed,99);assert.equal(v.percent,99);assert.equal(v.action.id,'lesson-99');assert.equal(JSON.stringify(data),before);
});
