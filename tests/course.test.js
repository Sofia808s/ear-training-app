import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { lessons,levels,curriculum,rules,getLesson } from '../src/core/catalog.js';
import { buildLesson,newRecord } from '../src/learning/session.js';
import { makeTask,rng,INTERVALS,CHORDS,MAJOR,MINOR,randomPattern,taskSeries } from '../src/learning/generators.js';
import { createCourseLesson } from '../src/learning/controller.js';
import { taskView } from '../src/learning/view.js';
import { createStore } from '../src/core/storage.js';
import { loadProgress,saveResult,validateResult } from '../src/core/progress.js';
import { selectHomeState } from '../src/core/home-state.js';
import { validateScore,synthNote } from '../src/core/score.js';
import { CONFIG,frequency } from '../src/core/music.js';
import { outputClock,performanceAt } from '../src/core/audio-timing.js';
import { RHYTHM } from '../src/core/rhythm.js';
import { patternSequence } from '../src/core/rhythm-pattern.js';
function memory(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};}
function harness(lesson,mem=memory()){
 let scheduled=null,panel=null,now=1000;const handlers={},events={},win={};
 const host={innerHTML:'',classList:{add(){},remove(){},toggle(){}},addEventListener(k,f){handlers[k]=f;},removeEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],focus(){},append(p){this.message=p.textContent;}};
 globalThis.document={hidden:false,createElement:()=>({setAttribute(){}}),addEventListener(k,f){events[k]=f;},removeEventListener(){}};globalThis.window={scrollTo(){},addEventListener(k,f){win[k]=f;},removeEventListener(){}};globalThis.performance={now:()=>now};
 const engine={stop(){scheduled?.resolve(false);},async playScore(score,frame){validateScore(score);frame?.({now:1000,active:[0],index:0,gap:0});return true;},playPulse(config,frame,schedule){let resolve;const p=new Promise(r=>resolve=r);scheduled={config,frame,resolve};schedule({startPerformanceTime:1000});return p;}};
 const store=createStore(mem),panels={isOpen:()=>Boolean(panel),open(p){panel=p;},close(){const p=panel;panel=null;p?.onClose?.();}};
 const c=createCourseLesson({host,live:{},engine,store,lesson,panels,onExit(){},onRule:id=>store.unlockRule(id)});c.start();
 const h={c,mem,store,host,engine,win,events,panels,get scheduled(){return scheduled;},get panel(){return panel;},get task(){const v=c.snapshot();return buildLesson(lesson,v.seed)[v.cursor];},changeDuration(value){handlers.change({target:{id:'entry-duration',value:String(value)}});},click(action,extra={}){handlers.click({target:{closest:()=>({disabled:false,dataset:{action,...extra}})}});},async settle(){await new Promise(setImmediate);},async listen(){const t=this.task;if(t.kind==='compare'){this.click('example',{example:'0'});await this.settle();this.click('example',{example:'1'});await this.settle();}else{this.click('listen');await this.settle();}},key(time,repeat=false){now=time;events.keydown({code:'Space',key:' ',repeat,timeStamp:time,target:{tagName:'BUTTON'},preventDefault(){}});},pointer(time){now=time;handlers.pointerdown({button:0,timeStamp:time,preventDefault(){},target:{closest:()=>true}});},async perform(offsets=null){const t=this.task;this.click('perform');const beat=60000/t.bpm,start=1000+4*beat;for(const offset of offsets||t.pattern.flatMap((on,i)=>on?[i*beat/(t.subdivision||2)]:[]))this.key(start+offset);scheduled.resolve(true);await this.settle();},async completeTask(){const t=this.task;if(t.kind==='demo'){await this.listen();return;}
 if(t.kind==='creative'){if(t.tool==='rhythm')this.click('cell',{slot:'1'});else if(t.tool==='duration')this.click('duration',{duration:'.95'});else if(t.tool==='phrase'){const ds=t.targetBeats===8?[2,2,2,2]:[1,1,2];for(let i=0;i<ds.length;i++){this.changeDuration(ds[i]);this.click('key',{midi:String(t.keys[i])});await this.settle();}}else for(const n of t.keys.slice(0,3)){this.click('key',{midi:String(n)});await this.settle();}this.click('created-play');await this.settle();return;}
 await this.listen();if(t.kind==='choice'||t.kind==='compare')this.click('answer',{answer:t.answer});else if(t.kind==='keyboard'||t.kind==='complete-melody'||t.kind==='notation'){for(const [index,n] of t.target.entries()){if(t.notation)this.changeDuration(t.targetDurations[index]);this.click('key',{midi:String(n)});await this.settle();}this.click('check');}else if(t.kind==='complete-rhythm'||t.kind==='rhythm-write'){const input=c.snapshot().records[c.snapshot().cursor].input;for(let i=t.kind==='rhythm-write'?0:6;i<t.pattern.length;i++)if(input[i]!==t.pattern[i])this.click('cell',{slot:String(i)});this.click('check');}else if(t.kind==='rhythm')await this.perform();
 }};return h;
}
async function afterDemos(h){h.click('begin');while(h.task.kind==='demo'){await h.listen();h.click('next');}}
test('programme has exactly 60 unique lessons in six ordered levels; all 60 implemented entries launch',()=>{
 assert.equal(curriculum.length,60);assert.equal(levels.length,6);assert.equal(lessons.length,60);assert.equal(new Set(curriculum.map(l=>l.id)).size,60);
 assert.deepEqual(levels.map(l=>curriculum.filter(x=>x.level===l.number).length),[12,10,10,10,9,9]);
 for(const def of curriculum){assert.ok(def.goal&&def.prerequisites&&def.exerciseTypes.length&&def.material&&def.rule.id&&def.completion);for(const id of def.prerequisites)assert.ok(curriculum.some(x=>x.id===id));if(!def.ready)assert.equal(getLesson(def.id),undefined);}
});
test('all implemented specifications generate valid scores and deterministic sessions with balanced independent choices',()=>{
 for(const lesson of lessons.filter(l=>!['pitch-direction','feel-pulse'].includes(l.id)))for(let seed=0;seed<100;seed++){
  const tasks=buildLesson(lesson,seed);assert.deepEqual(tasks,buildLesson(lesson,seed));assert.ok(tasks.length>=3);assert.equal(tasks[0].kind,'demo');
  tasks.forEach(t=>{validateScore(t.score);if(t.options.length)assert.ok(t.options.some(o=>o.id===t.answer));if(t.pattern)assert.equal(t.pattern.length,(t.beats||4)*(t.subdivision||2));});
  const checks=tasks.filter(t=>t.phase==='check'&&t.options.length);if(!lesson.spec.mixed&&checks.length){const counts=checks[0].options.map(o=>checks.filter(t=>t.answer===o.id).length);assert.ok(Math.max(...counts)-Math.min(...counts)<=1);}
 }
});
test('intervals, chord structures, scales and accent groupings are musically exact',()=>{
 const expected={unison:0,m2:1,M2:2,m3:3,M3:4,P4:5,tritone:6,P5:7,m6:8,M6:9,m7:10,M7:11,octave:12};for(const [id,steps]of Object.entries(expected)){assert.equal(INTERVALS[id].steps,steps);for(let seed=0;seed<80;seed++){const t=makeTask({kind:'interval',pool:[id]},rng(seed)),notes=t.score.events.map(e=>e.notes[0]);assert.equal(notes[1]-notes[0],steps);}}
 for(const [id,c]of Object.entries(CHORDS)){const t=makeTask({kind:'chord',pool:[id]},rng(8)),notes=t.score.events[0].notes;assert.deepEqual(notes.map(n=>n-notes[0]),c.steps);}
 assert.deepEqual(MAJOR.slice(1).map((n,i)=>n-MAJOR[i]),[2,2,1,2,2,2,1]);assert.deepEqual(MINOR.slice(1).map((n,i)=>n-MINOR[i]),[2,1,2,2,1,2,2]);
 for(const group of [2,3,4]){const t=makeTask({kind:'meter',pool:[group]},rng(1));assert.equal(t.score.events.length,12);assert.equal(t.score.events.filter(e=>e.gain===1).length,12/group);}
});
test('random rhythm patterns include varied starts, endings and rests rather than a fixed answer bank',()=>{const seen=new Set(),ends=new Set(),starts=new Set();for(let seed=0;seed<2000;seed++){const p=randomPattern(rng(seed));seen.add(p.join());ends.add(p.slice(-2).join());starts.add(p[0]);assert.ok(p.filter(Boolean).length>=3&&p.filter(Boolean).length<=6);}assert.ok(seen.size>100);assert.equal(ends.size,4);assert.equal(starts.size,2);});
test('starting pitch cannot force interval answer, and no visual event count gives away texture before listening',()=>{
 const roots=new Map();for(let seed=0;seed<300;seed++)for(let i=0;i<2;i++){const t=makeTask({kind:'interval',pool:['m3','M3']},rng(seed),i),root=t.score.events[0].notes[0];if(!roots.has(root))roots.set(root,new Set());roots.get(root).add(t.answer);}assert.ok([...roots.values()].every(set=>set.size===2));
 const config={kind:'texture'},record=newRecord(),a=makeTask(config,rng(2),0),b=makeTask(config,rng(2),1);assert.equal(taskView({task:a,record,busy:false}),taskView({task:b,record,busy:false}));
});
test('all 58 shared lesson controllers can finish actual teaching, practice, assessment and application handlers',async()=>{
 for(const lesson of lessons.slice(2)){const h=harness(lesson);h.click('begin');let steps=0;while(!h.store.lesson(lesson.id).progress?.completed&&steps++<50){await h.completeTask();assert.equal(lesson.validateCheckpoint(h.c.snapshot(),lesson),true,lesson.id+' checkpoint');h.click('next');}
  const progress=loadProgress(h.store.adapter(lesson.id));assert.ok(progress?.completed,lesson.id+' did not finish');assert.equal(progress.lastAttempt.correct,progress.lastAttempt.total,lesson.id+' first answers');assert.ok(h.store.read().knowledge[lesson.ruleIds[0]],lesson.id+' knowledge');assert.equal(h.store.lesson(lesson.id).checkpoint,undefined);assert.equal((h.host.innerHTML.match(/УРОК ЗАВЕРШЕНО/g)||[]).length,1);
 }
});
test('first wrong response stays incorrect after a correct retry; help reveals only voluntarily or after three errors',async()=>{
 const h=harness(getLesson('seconds'));h.click('begin');while(h.task.kind==='demo'){await h.listen();h.click('next');}await h.listen();const wrong=h.task.options.find(o=>o.id!==h.task.answer).id;h.click('answer',{answer:wrong});let snap=h.c.snapshot();assert.equal(snap.records[snap.cursor].first,false);assert.equal(snap.records[snap.cursor].resolved,false);assert.ok(!h.host.innerHTML.includes('відстань 1 півтонів'));
 h.click('help');assert.ok(!h.panel.body.includes(h.task.explanation));h.panels.close();h.click('answer',{answer:h.task.answer});snap=h.c.snapshot();assert.equal(snap.records[snap.cursor].first,false);assert.equal(snap.records[snap.cursor].lastCorrect,true);
 h.click('next');await h.listen();const wrong2=h.task.options.find(o=>o.id!==h.task.answer).id;for(let i=0;i<3;i++){h.click('answer',{answer:wrong2});const r=h.c.snapshot().records[h.c.snapshot().cursor];assert.equal(r.revealed,i===2);}
});
test('checkpoint resumes seed, exact task, first answer and creative duration; malformed checkpoints preserve prior results',async()=>{
 const lesson=getLesson('sound-duration'),h=harness(lesson);h.click('begin');while(h.task.phase==='demo'){await h.listen();h.click('next');}await h.listen();h.click('answer',{answer:'invalid'});const before=h.c.snapshot();h.c.destroy();const again=harness(lesson,h.mem);assert.deepEqual(again.c.snapshot().records,before.records);assert.deepEqual(again.task,buildLesson(lesson,before.seed)[before.cursor]);assert.equal(lesson.validateCheckpoint({...before,cursor:999},lesson),false);assert.equal(lesson.validateCheckpoint({...before,specRevision:999},lesson),false);
 const c=harness(lesson);c.click('begin');while(c.task.kind!=='creative'){await c.completeTask();c.click('next');}c.click('duration',{duration:'.95'});const cp=c.c.snapshot();assert.equal(lesson.validateCheckpoint(cp,lesson),true);c.c.destroy();const restored=harness(lesson,c.mem);assert.deepEqual(restored.c.snapshot().records[restored.c.snapshot().cursor].input,[.95]);
});
test('creative-only completion stores zero assessed questions honestly, without changing earlier lesson results',async()=>{
 const h=harness(getLesson('first-laboratory'));saveResult(h.store.adapter('pitch-direction'),{version:1,correct:5,total:6,completed:true,hints:0,replays:0,lastAttemptAt:new Date().toISOString()});h.click('begin');for(let i=0;i<10&&!h.store.lesson('first-laboratory').progress?.completed;i++){await h.completeTask();h.click('next');}const r=loadProgress(h.store.adapter('first-laboratory'));assert.equal(r.lastAttempt.total,0);assert.equal(r.lastAttempt.assessmentMode,'creative');assert.ok(!h.host.innerHTML.includes('0 із 1'));assert.equal(loadProgress(h.store.adapter('pitch-direction')).lastAttempt.correct,5);
 assert.equal(validateResult({version:1,correct:0,total:0,completed:true,hints:0,replays:0,lastAttemptAt:new Date().toISOString()}),false);
});
test('rhythm count-in schedules only four beats, bounced events count once, zero taps and interruptions do not resolve',async()=>{
 const h=harness(getLesson('repeat-rhythm'));await afterDemos(h);await h.listen();h.click('perform');assert.equal(h.scheduled.config.offsets.length,4);h.scheduled.resolve(true);await h.settle();assert.equal(h.c.snapshot().records[h.c.snapshot().cursor].resolved,false);
 h.click('perform');h.win.blur();await h.settle();assert.equal(h.c.snapshot().pending,true);assert.equal(h.c.snapshot().records[h.c.snapshot().cursor].first,null);await h.perform();assert.equal(h.c.snapshot().records[h.c.snapshot().cursor].first,true);
});
test('adding all ready lessons updates the existing home with all 60 implemented lessons',()=>{const v=selectHomeState({lessons,levels,rules,data:{}});assert.equal(v.total,60);assert.equal(v.action.id,'pitch-direction');});
function scoreHarness(){let now=1000,id=0;const frames=new Map(),nodes=[];class Param{events=[];setValueAtTime(v,t){this.events.push([v,t]);}linearRampToValueAtTime(v,t){this.events.push([v,t]);}cancelScheduledValues(){}}class Context{state='running';currentTime=1;destination={};baseLatency=.01;outputLatency=.02;createGain(){return {gain:new Param(),connect(){},disconnect(){}};}createOscillator(){const node={frequency:new Param(),connect(){},disconnect(){},start(t){this.startTime=t;},stop(t){this.stopTime=t;}};nodes.push(node);return node;}}
 const scope={frequency,RHYTHM,patternSequence,validateScore,synthNote,outputClock:ctx=>outputClock(ctx,now),performanceAt,AudioContext:Context,performance:{now:()=>now},requestAnimationFrame:cb=>{frames.set(++id,cb);return id;},cancelAnimationFrame:key=>frames.delete(key),Float32Array};vm.createContext(scope);vm.runInContext(fs.readFileSync(new URL('../src/core/audio.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,'').replace(/export \{[^}]+\};/,'globalThis.LessonAudio=LessonAudio;'),scope);const engine=new scope.LessonAudio(CONFIG);return {engine,nodes,advance(time){now=time;engine.context.currentTime=time/1000;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn());}};}
test('shared score audio schedules simultaneous chord notes and later arpeggio exactly; completion and cancellation reset visuals',async()=>{
 const h=scoreHarness(),score={events:[{at:0,duration:.5,notes:[60,64,67]},{at:.8,duration:.3,notes:[72]}],duration:1.3},seen=[];const p=h.engine.playScore(score,f=>seen.push(f.active));await new Promise(setImmediate);assert.equal(h.nodes.length,4);assert.ok(h.nodes.slice(0,3).every(n=>Math.abs(n.startTime-1.18)<1e-10));assert.ok(Math.abs(h.nodes[3].startTime-1.98)<1e-10);assert.ok(Math.abs(h.nodes[1].frequency.events[0][0]-329.6275569)<.0001);h.advance(1220);assert.deepEqual(seen.at(-1),[0]);h.advance(2520);assert.equal(await p,true);assert.deepEqual(Array.from(seen.at(-1)),[]);
 const interrupted=h.engine.playScore(score);await new Promise(setImmediate);h.engine.stop();assert.equal(await interrupted,false);
});
test('invalid scores fail before scheduling and a preloaded instrument provider can share the same transport',async()=>{assert.throws(()=>validateScore({events:[{at:0,duration:1,notes:[999]}],duration:1}));const h=scoreHarness();let called=0;h.engine.setInstrument(args=>{called++;return synthNote(args);});const p=h.engine.playScore({events:[{at:0,duration:.2,notes:[60]}],duration:.4});await new Promise(setImmediate);assert.equal(called,1);h.advance(1700);assert.equal(await p,true);});

test('new checkpoint validation rejects malformed instrument inputs and rhythm evidence',async()=>{
 const h=harness(getLesson('melodic-echo'));await afterDemos(h);let cp=h.c.snapshot(),index=cp.cursor;cp.records[index].input=['bad'];assert.equal(getLesson('melodic-echo').validateCheckpoint(cp,getLesson('melodic-echo')),false);
 const r=harness(getLesson('repeat-rhythm'));await afterDemos(r);cp=r.c.snapshot();cp.records[cp.cursor].attempts=[{}];assert.equal(getLesson('repeat-rhythm').validateCheckpoint(cp,getLesson('repeat-rhythm')),false);
});
test('keyboard reveal shows the concrete correct sequence only after resolution',async()=>{
 const h=harness(getLesson('melodic-echo'));await afterDemos(h);await h.listen();assert.ok(!h.host.innerHTML.includes('Потрібні клавіші'));h.click('help');assert.ok(!h.panel.body.includes('Потрібні клавіші'));h.panel.onClick({target:{closest:()=>true}});assert.ok(h.host.innerHTML.includes('Потрібні клавіші'));assert.equal(h.c.snapshot().records[h.c.snapshot().cursor].first,false);
});
test('chord demonstrations really include a chord followed by an arpeggio; tests keep only the chord',()=>{const tasks=buildLesson(getLesson('major-minor-chords'),2),demo=tasks.find(t=>t.kind==='demo'),check=tasks.find(t=>t.phase==='check');assert.equal(demo.score.events[0].notes.length,3);assert.equal(demo.score.events.length,4);assert.equal(check.score.events.length,1);assert.ok(demo.score.events.slice(1).every(e=>e.notes.length===1));});
test('adapted archived banks retain exact MIDI structures without importing the old application runtime',async()=>{const {adaptedBank}=await import('../src/course/adapted-bank.js');assert.equal(adaptedBank.chords.length,9);assert.deepEqual(adaptedBank.scales.find(s=>s.label==='Natural minor').offsets,MINOR);for(const item of adaptedBank.chords)assert.ok(Object.values(CHORDS).some(c=>JSON.stringify(c.steps)===JSON.stringify(item.offsets)));});

test('duration, distance and inversion answers cannot be inferred from their initial reference alone',()=>{
 for(let seed=0;seed<100;seed++){
  const durations=[0,1,2].map(i=>makeTask({kind:'duration'},rng(seed),i));assert.ok(durations.every(t=>t.score.events[0].duration===durations[0].score.events[0].duration));for(const t of durations){const delta=t.score.events[1].duration-t.score.events[0].duration;assert.equal(delta>0?'long':delta<0?'short':'same',t.answer);}
  const distances=[0,1].map(i=>makeTask({kind:'distance'},rng(seed),i));assert.deepEqual(distances[0].examples[0],distances[1].examples[0]);
  const inversions=[0,1,2].map(i=>makeTask({kind:'inversion'},rng(seed),i));assert.equal(new Set(inversions.map(t=>t.score.events[0].notes[0])).size,1);assert.deepEqual(inversions.map(t=>t.score.events[0].notes.map(n=>n-t.score.events[0].notes[0])),[[0,4,7],[0,3,8],[0,5,9]]);
 }
});
test('repeating a new lesson preserves its previous completion and best independent result',async()=>{const h=harness(getLesson('seconds'));h.click('begin');for(let i=0;i<20&&!h.store.lesson('seconds').progress?.completed;i++){await h.completeTask();h.click('next');}const best=loadProgress(h.store.adapter('seconds')).bestAttempt.correct;h.click('repeat');assert.equal(h.c.snapshot().started,false);assert.equal(loadProgress(h.store.adapter('seconds')).completed,true);assert.equal(loadProgress(h.store.adapter('seconds')).bestAttempt.correct,best);});

test('every new application interaction is demonstrated first and application choices vary between sessions',()=>{
 for(const lesson of lessons.slice(2)){const tasks=buildLesson(lesson,12);for(const application of tasks.filter(t=>t.phase==='apply'))assert.ok(tasks.some(t=>t.kind==='demo'&&t.interaction===application.kind&&(application.kind!=='creative'||t.tool===application.tool)),lesson.id+' application needs a demo');}
 const choices=new Set();for(let seed=0;seed<100;seed++)choices.add(buildLesson(getLesson('interval-texture'),seed).find(t=>t.phase==='apply').answer);assert.equal(choices.size,2);
 const a=buildLesson(getLesson('minor-mode'),1)[0].score.events.map(e=>e.notes[0]);assert.ok(a[0]>a.at(-1));const b=buildLesson(getLesson('mode-recognition'),1)[0].score.events.map(e=>e.notes[0]);assert.ok(b.some((n,i)=>i&&n<b[i-1])&&b.some((n,i)=>i&&n>b[i-1]));
});
test('chord/arpeggio comparisons change only the second example; initial chord is answer-independent',()=>{for(let seed=0;seed<100;seed++){const a=makeTask({kind:'arpeggio-match'},rng(seed),0),b=makeTask({kind:'arpeggio-match'},rng(seed),1);assert.deepEqual(a.examples[0],b.examples[0]);assert.notDeepEqual(a.examples[1],b.examples[1]);}});

test('all 18 advanced lessons require real performance, transcription or creation rather than only verbal choices',()=>{
 for(const lesson of lessons.filter(l=>l.level>=5)){const tasks=buildLesson(lesson,7);assert.ok(tasks.some(t=>t.kind!=='demo'&&['keyboard','notation','rhythm','rhythm-write','creative'].includes(t.kind)),lesson.id);}
 const dotted=buildLesson(getLesson('dotted-rhythm'),5).find(t=>t.kind==='rhythm');assert.equal(dotted.subdivision,4);assert.ok(Math.abs(dotted.score.events.filter(e=>!e.pulse)[0].duration/dotted.score.events.filter(e=>!e.pulse)[1].duration-3)<1e-8);
 const triplet=buildLesson(getLesson('triplets'),5).find(t=>t.kind==='rhythm');assert.equal(triplet.subdivision,3);assert.equal(triplet.pattern.length,12);
 const voices=buildLesson(getLesson('two-voices'),5).find(t=>t.kind==='keyboard');assert.equal(voices.score.events.length,8);assert.ok(voices.score.events.every((event,i)=>i%2===0||event.at===voices.score.events[i-1].at));assert.ok(voices.score.events.some((e,i)=>i%2&&e.notes[0]!==voices.score.events[i-1].notes[0]));
});
test('advanced notation restores note durations; assisted isolated voice cannot earn independent credit',async()=>{
 const h=harness(getLesson('combined-dictation'));await afterDemos(h);await h.listen();h.changeDuration(1.5);h.click('key',{midi:String(h.task.keys[0])});await h.settle();const cp=h.c.snapshot();assert.equal(h.c.snapshot().records[cp.cursor].durations[0],1.5);assert.equal(getLesson('combined-dictation').validateCheckpoint(cp,getLesson('combined-dictation')),true);h.c.destroy();const restored=harness(getLesson('combined-dictation'),h.mem);assert.equal(restored.c.snapshot().records[cp.cursor].durations[0],1.5);
 const v=harness(getLesson('two-voices'));await afterDemos(v);v.click('solo');await v.settle();const t=v.task;for(const midi of t.target){v.click('key',{midi:String(midi)});await v.settle();}v.click('check');const r=v.c.snapshot().records[v.c.snapshot().cursor];assert.equal(r.resolved,true);assert.equal(r.first,false);assert.equal(r.assisted,true);
});
test('each free-practice category finishes independently and mixed count matches settings without unlocking course knowledge',async()=>{
 const {DEFAULT_PRACTICE,PRACTICE_CATEGORIES,createPracticeDefinition}=await import('../src/practice/settings.js');
 for(const category of PRACTICE_CATEGORIES){const settings={...DEFAULT_PRACTICE,category:category.id,count:6},def=createPracticeDefinition(settings),h=harness(def);const before=JSON.stringify(h.store.read().lessons),knowledge=JSON.stringify(h.store.read().knowledge);let steps=0;while(!h.store.practiceState().sessions.length&&steps++<12){await h.completeTask();h.click('next');}const result=h.store.practiceState().sessions.at(-1);assert.ok(result,category.id);assert.equal(result.total,6);assert.equal(result.correct,6);assert.equal(JSON.stringify(h.store.read().lessons),before);assert.equal(JSON.stringify(h.store.read().knowledge),knowledge);assert.equal(result.breakdown.reduce((sum,b)=>sum+b.total,0),6);assert.equal(h.store.practiceState().checkpoint,null);}
});
test('practice checkpoint resumes settings and exact question; replay saves a second session, never a course completion',async()=>{
 const {DEFAULT_PRACTICE,createPracticeDefinition}=await import('../src/practice/settings.js');const def=createPracticeDefinition({...DEFAULT_PRACTICE,count:3}),h=harness(def);await h.completeTask();h.click('next');const cp=h.c.snapshot();h.c.destroy();const restored=harness(def,h.mem);assert.equal(restored.c.snapshot().cursor,cp.cursor);assert.equal(restored.c.snapshot().seed,cp.seed);for(let i=0;i<2;i++){await restored.completeTask();restored.click('next');}assert.equal(restored.store.practiceState().sessions.length,1);restored.click('repeat');for(let i=0;i<3;i++){await restored.completeTask();restored.click('next');}assert.equal(restored.store.practiceState().sessions.length,2);assert.equal(restored.store.lesson('free-practice').progress,undefined);
});
