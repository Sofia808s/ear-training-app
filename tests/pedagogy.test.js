import test from 'node:test';
import assert from 'node:assert/strict';
import { atlas,intervalData,chordData,validateAtlas,prerequisiteClosure } from '../src/pedagogy/atlas.js';
import { SOURCES } from '../src/pedagogy/sources.js';
import { lessons,getLesson,rules } from '../src/core/catalog.js';
import { pedagogyForLesson,preparation } from '../src/pedagogy/plans.js';
import { localResponse,errorStrategy,confusionMatrix,createMentorProvider } from '../src/pedagogy/mentor.js';
import { buildLesson,makeReviewTask,newRecord } from '../src/learning/session.js';
import { makeTask,rng,INTERVALS,CHORDS } from '../src/learning/generators.js';
import { validateScore } from '../src/core/score.js';
import { createStore,KEY } from '../src/core/storage.js';
import { saveResult,loadProgress } from '../src/core/progress.js';
import { harness,afterDemos } from './helpers/course-harness.js';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map};};
test('all 60 lessons have complete pedagogical coverage; every prerequisite precedes its concept and all sound examples validate',()=>{
 assert.equal(validateAtlas(),true);assert.equal(Object.keys(atlas).length,58);
 for(const lesson of lessons){const p=pedagogyForLesson(lesson);assert.ok(p.concepts.length&&p.benefit.length>10);for(const id of p.sequence){const c=atlas[id];assert.ok(c.associations.length>=2,id);for(const prior of c.prerequisites)assert.ok(p.sequence.indexOf(prior)<p.sequence.indexOf(id),id);for(const example of c.demonstrations)validateScore(example.score);}assert.deepEqual(prerequisiteClosure(p.concepts),p.sequence);}
 for(const c of Object.values(atlas))for(const id of c.sources)assert.ok(SOURCES[id]?.url.startsWith('https://'));
 assert.ok(pedagogyForLesson(getLesson('step-or-leap')).sequence.includes('semitone'));
 assert.ok(pedagogyForLesson(getLesson('major-minor-chords')).sequence.includes('interval:M3'));
});
test('authored interval associations keep exact direction, chord thirds and inversions retain correct pitches',()=>{
 for(const [id,[,steps]]of Object.entries(intervalData)){assert.equal(INTERVALS[id].steps,steps);const examples=atlas['interval:'+id].demonstrations;assert.equal(examples[0].score.events[1].notes[0]-examples[0].score.events[0].notes[0],steps);assert.equal(examples[1].score.events[1].notes[0]-examples[1].score.events[0].notes[0],0-steps);}
 for(const [id,[,steps]]of Object.entries(chordData)){assert.deepEqual(CHORDS[id].steps,steps);assert.deepEqual(atlas['chord:'+id].demonstrations[0].score.events[0].notes.map(n=>n-60),steps);}
 assert.deepEqual(atlas.inversion.demonstrations.map(e=>e.score.events[0].notes),[[60,64,67],[64,67,72],[67,72,76]]);
});
test('interactive prerequisite introduction is unscored, requires successful sound and restores its exact concept/example',async()=>{
 const l=getLesson('seconds'),h=harness(l);h.click('begin');assert.ok(h.c.snapshot().teaching.ids.includes('semitone'));h.click('next');assert.equal(h.c.snapshot().teaching.index,0);h.engine.playScore=async()=>false;await h.listen();assert.equal(h.c.snapshot().teaching.heard,false);h.engine.playScore=async()=>true;await h.listen();h.click('next');const cp=h.c.snapshot();assert.equal(l.validateCheckpoint(cp,l),true);h.c.destroy();const restored=harness(l,h.mem);assert.deepEqual(restored.c.snapshot().teaching,cp.teaching);assert.ok(restored.c.snapshot().records.every(r=>r.first===null));assert.ok(restored.store.mentorState().concepts[cp.teaching.ids[0]]);const bad={...cp,teaching:{...cp.teaching,example:999}};assert.equal(l.validateCheckpoint(bad,l),false);
});
test('known knowledge is reused and an experienced learner can skip theory without fabricating listening or resetting completion',()=>{
 const l=getLesson('seconds'),mem=memory(),store=createStore(mem);store.unlockRule(l.ruleIds[0]);assert.ok(preparation(l,store).includes('semitone'));assert.ok(!preparation(l,store).includes('interval:m2'));saveResult(store.adapter(l.id),{version:1,correct:3,total:6,completed:true,replays:0,hints:0,lastAttemptAt:new Date().toISOString()});const h=harness(l,mem);assert.ok(h.host.innerHTML.includes('skip-theory'));h.click('skip-theory');const cp=h.c.snapshot();assert.notEqual(buildLesson(l,cp.seed)[cp.cursor].phase,'demo');assert.ok(cp.records.slice(0,cp.cursor).every(r=>r.skipped&&!r.heard&&r.first===null));assert.equal(l.validateCheckpoint(cp,l),true);assert.equal(loadProgress(store.adapter(l.id)).completed,true);
});
test('local advice depends on actual wrong answer, confusion history, replays and help use but never claims a known cause',()=>{
 const task=makeTask({kind:'interval',pool:['m3','M3','P5']},rng(3),0),r={...newRecord(),heard:true,first:false,failures:1,answers:[{value:'M3',correct:false}]};const a=localResponse({task,record:r,history:{}},'listen');assert.match(a.text.join(' '),/терці/);r.answers=[{value:'P5',correct:false}];const b=localResponse({task,record:r,history:{}},'listen');assert.notDeepEqual(a.text,b.text);r.answers=[{value:'M3',correct:false}];r.replays=3;r.supportActions=['contrast'];const e=errorStrategy(task,r,{pairs:{x:{kind:'interval',expected:'m3',actual:'M3',count:3}}});assert.equal(e.count,3);assert.match(e.text,/вже траплялася/);assert.match(e.text,/паузу/);assert.match(e.text,/крок за кроком/);assert.ok(!e.text.includes(task.explanation));assert.equal(createMentorProvider().kind,'local');assert.ok(confusionMatrix.length>=10);
});
test('contrasting chords share one root and expose the changed third through arpeggios, not a mood label',()=>{
 const task=makeTask({kind:'chord',pool:['major','minor']},rng(1),0),r={...newRecord(),heard:true,answers:[{value:'minor',correct:false}],failures:1};const response=localResponse({task,record:r,history:{}},'contrast');assert.equal(response.assisted,true);const [a,b]=response.examples.map(e=>e.score);assert.equal(a.events[0].notes[0],b.events[0].notes[0]);assert.equal(a.events[0].notes[1]-b.events[0].notes[1],1);assert.ok(a.events.slice(1).every(e=>e.notes.length===1));assert.equal(response.reveals,undefined);
});
test('three errors, voluntary demonstration and optional analogous task preserve first score and checkpoint',async()=>{
 const l=getLesson('seconds'),h=harness(l);await afterDemos(h);while(h.task.phase==='practice'){await h.completeTask();h.click('next');}await h.listen();const original=h.task,wrong=original.options.find(o=>o.id!==original.answer).id;
 for(let i=0;i<3;i++){h.click('answer',{answer:wrong});const r=h.c.snapshot().records[h.c.snapshot().cursor];assert.equal(r.failures,i+1);assert.equal(r.revealed,i===2);assert.equal(r.first,false);if(i<2)assert.ok(!h.host.innerHTML.includes(original.explanation));}
 const cursor=h.c.snapshot().cursor;h.click('similar');const cp=h.c.snapshot();assert.ok(cp.review);assert.equal(l.validateCheckpoint(cp,l),true);assert.equal(h.task.independent,false);assert.notDeepEqual(h.task.score,original.score);h.c.destroy();const again=harness(l,h.mem);assert.deepEqual(again.c.snapshot().review,cp.review);await again.completeTask();again.click('next');assert.equal(again.c.snapshot().review,null);assert.equal(again.c.snapshot().cursor,cursor);assert.equal(again.c.snapshot().records[cursor].first,false);let guard=0;while(!again.store.lesson(l.id).progress?.completed&&guard++<30){await again.completeTask();again.click('next');}const result=loadProgress(again.store.adapter(l.id)).lastAttempt;assert.equal(result.total,6);assert.equal(result.correct,5);
});
test('mentor opens/closes without losing task; structural help before answering cannot earn independent credit',async()=>{
 const h=harness(getLesson('seconds'));await afterDemos(h);while(h.task.phase==='practice'){await h.completeTask();h.click('next');}await h.listen();const cursor=h.c.snapshot().cursor;h.click('help');await h.panel.onClick({target:{closest:()=>({dataset:{action:'mentor-action',mentorAction:'structure'}})}});assert.equal(h.c.snapshot().records[cursor].assisted,true);h.panels.close();assert.equal(h.c.snapshot().cursor,cursor);h.click('answer',{answer:h.task.answer});assert.equal(h.c.snapshot().records[cursor].first,false);assert.equal(h.c.snapshot().records[cursor].lastCorrect,true);
});
test('mentor memory is additive and idempotent; malformed optional memory and quota failures never erase old progress',()=>{
 const mem=memory(),store=createStore(mem);store.unlockRule('pitch-height');store.checkpoint('old',{cursor:3});const before=JSON.stringify(store.read().lessons),knowledge=JSON.stringify(store.read().knowledge),e={id:'event-1',kind:'interval',expected:'m3',actual:'M3',correct:false};store.observeLearning(e);store.observeLearning(e);assert.equal(store.mentorState().pairs['interval|m3|M3'].count,1);store.learnConcept('semitone');assert.ok(createStore(mem).mentorState().concepts.semitone);assert.equal(JSON.stringify(store.read().lessons),before);assert.equal(JSON.stringify(store.read().knowledge),knowledge);const raw=JSON.parse(mem.getItem(KEY));raw.mentor='bad';mem.setItem(KEY,JSON.stringify(raw));assert.equal(store.learnConcept('new'),false);assert.equal(JSON.parse(mem.getItem(KEY)).mentor,'bad');
});
test('older checkpoint without teacher, answer history or mentor metadata still resumes exactly',async()=>{
 const l=getLesson('seconds'),h=harness(l);await afterDemos(h);await h.listen();h.click('answer',{answer:h.task.answer});const cp=h.c.snapshot();delete cp.teaching;delete cp.review;cp.records.forEach(r=>{delete r.answers;delete r.supportActions;delete r.replays;});assert.equal(l.validateCheckpoint(cp,l),true);h.store.checkpoint(l.id,cp);h.c.destroy();h.store.checkpoint(l.id,cp);const restored=harness(l,h.mem);assert.equal(restored.c.snapshot().cursor,cp.cursor);assert.equal(restored.c.snapshot().seed,cp.seed);assert.equal(restored.c.snapshot().teaching,undefined);
});
test('seventh-chord structural help teaches an actual four-note chord; concept selector is independent of the hidden answer',()=>{
 const task=makeTask({kind:'chord',pool:['dominant7','major7','minor7']},rng(9),2),record=newRecord(),context={task,record,history:{}};
 const r=localResponse(context,'structure');assert.equal(r.selectedConcept,'chord:dominant7');assert.equal(r.examples[0].score.events[0].notes.length,4);assert.equal(r.conceptOptions.length,3);
 const other=localResponse(context,'structure','chord:major7');assert.equal(other.selectedConcept,'chord:major7');assert.equal(other.examples[0].score.events[0].notes[3]-other.examples[0].score.events[0].notes[0],11);assert.equal(other.reveals,undefined);
});
test('display spellings match diatonic intervals rather than misleading enharmonic keyboard aliases',()=>{
 assert.deepEqual(atlas['interval:m7'].demonstrations[0].score.events.map(e=>e.labels[0]),['До4','Сі♭4']);
 assert.deepEqual(atlas['chord:minor'].demonstrations[0].score.events[0].labels,['До4','Мі♭4','Соль4']);
 for(const [id,[,steps]]of Object.entries(intervalData))for(let seed=0;seed<10;seed++)for(const direction of ['ascending','descending','harmonic']){const t=makeTask({kind:'interval',pool:[id],direction},rng(seed));assert.ok(t.score.events.every(e=>e.labels.length===e.notes.length));assert.equal(Math.abs(t.score.events.at(-1).notes.at(-1)-t.score.events[0].notes[0]),steps);}
});
test('dictation advice identifies the actual mistaken position without disclosing the needed pitch',()=>{
 const t=makeTask({kind:'combined-dictation'},rng(6)),r={...newRecord(),heard:true,first:false,lastCorrect:false,failures:1},notes=[...t.target];notes[1]=t.keys.find(n=>n!==notes[1]);r.answers=[{value:JSON.stringify({notes,durations:t.targetDurations}),correct:false}];const a=localResponse({task:t,record:r,history:{}},'listen');assert.match(a.text.join(' '),/звука 2/);
 const other=[...t.target];other[3]=t.keys.find(n=>n!==other[3]);r.answers=[{value:JSON.stringify({notes:other,durations:t.targetDurations}),correct:false}];const b=localResponse({task:t,record:r,history:{}},'listen');assert.match(b.text.join(' '),/звука 4/);assert.notDeepEqual(a.text,b.text);assert.equal(b.reveals,undefined);
});
test('an old unstarted checkpoint gets the new preparation when learning begins, without touching existing records',()=>{
 const l=getLesson('seconds'),h=harness(l),cp=h.c.snapshot();delete cp.teaching;delete cp.review;h.c.destroy();h.store.checkpoint(l.id,cp);const again=harness(l,h.mem);again.click('begin');assert.ok(again.c.snapshot().teaching.ids.includes('semitone'));assert.deepEqual(again.c.snapshot().records,cp.records);
});
test('dialog keyboard wrap skips audio buttons in collapsed knowledge entries even when they report layout rectangles',async()=>{
 const {createPanels}=await import('../src/components/panels.js'),handlers={};globalThis.document={activeElement:null};const dialog={open:false,addEventListener:(n,f)=>handlers[n]=f,removeEventListener(){},contains:()=>true},details={tagName:'DETAILS',open:false,parentElement:dialog};const node=(tag,parent)=>({tagName:tag,parentElement:parent,hidden:false,getClientRects:()=>[{}],focus(){document.activeElement=this;}}),close=node('BUTTON',dialog),example=node('BUTTON',dialog),summary=node('SUMMARY',details),hiddenAudio=node('BUTTON',details);dialog.querySelectorAll=()=>[close,example,summary,hiddenAudio];const panels=createPanels(dialog,{stop(){}});document.activeElement=close;let prevented=false;handlers.keydown({key:'Tab',shiftKey:true,preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(document.activeElement,summary);handlers.keydown({key:'Tab',shiftKey:false,preventDefault(){}});assert.equal(document.activeElement,close);panels.dispose();
});
