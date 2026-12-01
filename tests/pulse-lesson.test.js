import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/core/storage.js';
import { loadProgress,saveResult } from '../src/core/progress.js';
import { getLesson,rules } from '../src/core/catalog.js';
import { createPulseLesson } from '../src/lessons/feel-pulse/controller.js';
import { beatMilliseconds } from '../src/core/rhythm.js';
import { TOGETHER,CONTINUE } from '../src/lessons/feel-pulse/data.js';
function memory(){const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};}
function harness(mem=memory()){
 let now=1000,scheduled=null,panel=null,exited=false;const handlers={},events={},windowEvents={};
 const element={innerHTML:'',className:'',classList:{add(){},remove(){},toggle(){}},addEventListener(k,fn){handlers[k]=fn;},removeEventListener(k){delete handlers[k];},querySelector(){return null;},querySelectorAll(){return [];},focus(){},append(p){this.message=p.textContent;}};
 globalThis.performance={now:()=>now};globalThis.document={hidden:false,createElement:()=>({setAttribute(){}}),addEventListener(k,fn){events[k]=fn;},removeEventListener(k){delete events[k];}};globalThis.window={scrollTo(){},addEventListener(k,fn){windowEvents[k]=fn;},removeEventListener(k){delete windowEvents[k];}};
 const engine={stop(){scheduled?.resolve(false);},playPulse(config,frame,schedule){let resolve;const promise=new Promise(r=>resolve=r);const timeline={startPerformanceTime:1000,audibleTimes:config.offsets.map(x=>1000+x*1000),endPerformanceTime:1000+config.durationSeconds*1000};scheduled={config,frame,resolve,timeline};schedule(timeline);return promise;}};
 engine.playPattern=(config,frame)=>{let resolve;const promise=new Promise(r=>resolve=r);scheduled={config,frame,resolve};return promise;};
 const panels={isOpen:()=>Boolean(panel),open(value){panel=value;},close(){const p=panel;panel=null;p?.onClose?.();}},store=createStore(mem),lesson=getLesson('feel-pulse');const c=createPulseLesson({host:element,live:{},engine,store,lesson,panels,onExit(){exited=true;},onRule:id=>store.unlockRule(id)});c.start();
 return {c,mem,store,engine,element,panels,events,windowEvents,get exited(){return exited;},get scheduled(){return scheduled;},click(action,extra={}){handlers.click({target:{closest:()=>({dataset:{action,...extra},disabled:false})}});},touchCell(position){handlers.pointerdown({button:0,preventDefault(){},target:{closest:()=>null}});this.click('cell',{position:String(position)});},reference(checked){handlers.change({target:{id:'pattern-reference',checked}});},pointer(time){now=time;handlers.pointerdown({button:0,timeStamp:time,preventDefault(){},target:{closest:()=>({dataset:{action:'tap'}})}});},key(time,repeat=false,tagName='BUTTON'){now=time;events.keydown({key:' ',code:'Space',repeat,timeStamp:time,target:{tagName},preventDefault(){}});},async finish(completed=true){scheduled.resolve(completed);await new Promise(setImmediate);},async listen(action='listen',extra={}){this.click(action,extra);await this.finish();},async reproduce(offsets=null){this.click('pattern-repeat');const snap=c.snapshot(),beat=beatMilliseconds(snap.creativeBpm),start=1000+4*beat;for(const offset of offsets??snap.workshop.pattern.flatMap((on,i)=>on?[i*beat/2]:[])){scheduled.frame({now:start+offset,index:-1});this.pointer(start+offset);this.click('tap');}await this.finish();},async tapping({gaps,keyboard=true}={}){this.click('run');const {phase,index,session,creativeBpm}=c.snapshot(),settings=phase==='C'?TOGETHER:CONTINUE,bpm=phase==='C'?session.together[index]:phase==='D'?session.continuation[index]:creativeBpm,step=beatMilliseconds(bpm);let time=1000+settings.lead*step;for(let i=0;i<settings.targets;i++){if(i)time+=gaps?gaps[i-1]:step;scheduled.frame({now:time,index:phase==='D'?-1:settings.lead+i});if(keyboard&&i%2)this.key(time);else this.pointer(time);this.click('tap');}await this.finish();}};
}
async function toPractice(h){h.click('begin');for(let i=0;i<2;i++){await h.listen();h.click('next');}assert.equal(h.c.snapshot().phase,'bridge');h.click('practice');for(let i=0;i<2;i++){await h.listen('example',{example:'0'});await h.listen('example',{example:'1'});h.click('choose',{choice:String(h.c.snapshot().session.comparisons[i].answer)});h.click('next');}}
async function toContinuation(h){await toPractice(h);for(let i=0;i<2;i++){await h.tapping();h.click('next');}}
test('teaching is unscored; knowledge really persists without replacing the pitch rule',async()=>{const h=harness();h.store.unlockRule('pitch-height');h.click('begin');h.click('next');assert.equal(h.c.snapshot().index,0);for(let i=0;i<2;i++){await h.listen();h.click('next');}assert.equal(h.c.snapshot().phase,'bridge');assert.ok(h.store.read().knowledge['pitch-height']);assert.ok(createStore(h.mem).read().knowledge['musical-pulse']);assert.equal(loadProgress(h.store.adapter('feel-pulse')),null);assert.equal(rules['musical-pulse'].examples.length,3);});
test('comparison answers require hearing both examples and do not become extra scored tests',async()=>{const h=harness();h.click('begin');for(let i=0;i<2;i++){await h.listen();h.click('next');}h.click('practice');h.click('choose',{choice:'0'});assert.equal(h.c.snapshot().recognition[0],null);await h.listen('example',{example:'0'});h.click('choose',{choice:'0'});assert.equal(h.c.snapshot().recognition[0],null);await h.listen('example',{example:'1'});h.click('choose',{choice:'0'});assert.equal(h.c.snapshot().recognition[0].choice,0);assert.equal(loadProgress(h.store.adapter('feel-pulse')),null);});
test('pointerdown, space and the following click count each physical tap once',async()=>{const h=harness();await toPractice(h);await h.tapping();const r=h.c.snapshot().together[0].first;assert.equal(r.tapCount,8);assert.equal(r.good,true);});
test('held space, input fields, premature input and double pointer bounce are ignored',async()=>{const h=harness();await toPractice(h);h.click('run');const bpm=h.c.snapshot().session.together[0],step=beatMilliseconds(bpm),first=1000+4*step;h.pointer(1000);h.key(first,true);h.key(first,false,'INPUT');for(let i=0;i<8;i++){h.pointer(first+i*step);h.pointer(first+i*step+2);}await h.finish();assert.equal(h.c.snapshot().together[0].first.tapCount,8);});
test('losing focus invalidates current attempt; reload restarts it without inventing a result',async()=>{const h=harness();await toContinuation(h);h.click('run');h.pointer(1000+4*beatMilliseconds(h.c.snapshot().session.continuation[0]));h.windowEvents.blur();await new Promise(setImmediate);assert.equal(h.c.snapshot().continuation[0].first,null);assert.equal(h.c.snapshot().continuation[0].attempts.length,0);assert.equal(h.c.snapshot().pending,true);h.c.destroy();const next=harness(h.mem);assert.equal(next.c.snapshot().phase,'D');assert.equal(next.c.snapshot().index,0);assert.equal(next.c.snapshot().pending,true);assert.ok(next.element.message.includes('почни знову'));await next.tapping();assert.equal(next.c.snapshot().continuation[0].first.good,true);});
test('explicit stop and help cancel safely, help closes without losing the task',async()=>{const h=harness();await toPractice(h);h.click('run');h.c.stop();await new Promise(setImmediate);assert.equal(h.c.snapshot().together[0].first,null);h.click('help');assert.equal(h.panels.isOpen(),true);h.panels.close();assert.equal(h.c.snapshot().phase,'C');assert.equal(h.c.snapshot().index,0);assert.equal(h.c.snapshot().hints,1);});
test('completed audio with no tapping cannot count as a completed tapping exercise',async()=>{const h=harness();await toPractice(h);h.click('run');await h.finish();h.click('next');assert.equal(h.c.snapshot().phase,'C');assert.equal(h.c.snapshot().index,0);assert.equal(h.c.snapshot().together[0].first,null);assert.equal(h.c.snapshot().together[0].attempts.at(-1).kind,'insufficient');});
test('first independent continuation result remains honest after a better retry',async()=>{const h=harness();await toContinuation(h);const step=beatMilliseconds(h.c.snapshot().session.continuation[0]);await h.tapping({gaps:Array(5).fill(step*.7)});assert.equal(h.c.snapshot().continuation[0].first.good,false);await h.tapping();assert.equal(h.c.snapshot().continuation[0].attempts.at(-1).good,true);assert.equal(h.c.snapshot().continuation[0].first.good,false);assert.equal(h.c.snapshot().continuation[0].attempts.length,2);});
test('full A-E path completes, creativity is unscored, lessons remain independent and completion survives replay',async()=>{const h=harness();saveResult(h.store.adapter('pitch-direction'),{version:1,correct:5,total:6,completed:true,replays:0,hints:0,lastAttemptAt:new Date().toISOString()});await toContinuation(h);for(let i=0;i<3;i++){await h.tapping();h.click('next');}assert.equal(h.c.snapshot().phase,'E');h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce();h.click('finish');assert.equal(h.c.snapshot().phase,'summary');assert.ok(h.element.innerHTML.includes('3 із 3'));assert.equal((h.element.innerHTML.match(/class="summary-block"/g)||[]).length,4);assert.equal(h.store.lesson('feel-pulse').checkpoint,undefined);const progress=loadProgress(h.store.adapter('feel-pulse'));assert.equal(progress.completed,true);assert.equal(progress.lastAttempt.correct,3);assert.equal(progress.lastAttempt.total,3);assert.equal(progress.lastAttempt.rhythm.creative.kind,'pattern');assert.equal(loadProgress(h.store.adapter('pitch-direction')).lastAttempt.correct,5);h.click('repeat');assert.equal(loadProgress(h.store.adapter('feel-pulse')).completed,true);assert.equal(h.c.snapshot().phase,'intro');});
test('different tempos, pending state, chosen creative tempo and completed rounds restore exactly',async()=>{const h=harness();await toContinuation(h);await h.tapping();h.click('next');const before=h.c.snapshot();h.c.destroy();const again=harness(h.mem);assert.equal(again.c.snapshot().index,1);assert.deepEqual(again.c.snapshot().session,before.session);assert.equal(again.c.snapshot().continuation[0].first.good,true);const lesson=getLesson('feel-pulse');assert.equal(lesson.validateCheckpoint({...before,index:20},lesson),false);assert.equal(lesson.validateCheckpoint({...before,creativeBpm:800},lesson),false);});
test('long interface stalls cancel rather than grade the user unfairly',async()=>{const h=harness();await toPractice(h);h.click('run');h.scheduled.frame({now:2000,index:1,gap:900});await new Promise(setImmediate);assert.equal(h.c.snapshot().pending,true);assert.equal(h.c.snapshot().together[0].first,null);assert.equal(h.c.snapshot().together[0].attempts.length,0);});

async function toWorkshop(h){await toContinuation(h);for(let i=0;i<3;i++){await h.tapping();h.click('next');}assert.equal(h.c.snapshot().phase,'E');}
test('workshop requires an actual edit and full listening; listening alone never completes it',async()=>{
 const h=harness();await toWorkshop(h);h.click('finish');assert.equal(h.c.snapshot().phase,'E');
 await h.listen('pattern-play');h.click('finish');assert.equal(h.c.snapshot().phase,'E');
 h.click('cell',{position:'1'});assert.equal(h.c.snapshot().workshop.pattern[1],true);h.click('finish');assert.equal(h.c.snapshot().phase,'E');
 await h.listen('pattern-play');await h.reproduce();h.click('finish');assert.equal(h.c.snapshot().phase,'summary');
 assert.equal(loadProgress(h.store.adapter('feel-pulse')).lastAttempt.correct,3);
});
test('pattern edit, reference toggle and reset invalidate old playback; reset requires a new edit',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');
 h.reference(false);assert.equal(h.c.snapshot().workshop.reference,false);assert.equal(h.c.snapshot().creative,null);
 h.click('pattern-play');assert.equal(h.scheduled.config.reference,false);await h.finish();
 h.click('cell',{position:'3'});assert.equal(h.c.snapshot().workshop.heardRevision,null);
 h.click('pattern-reset');assert.deepEqual(h.c.snapshot().workshop.pattern,[true,false,true,false,true,false,true,false]);assert.equal(h.c.snapshot().workshop.edited,false);assert.equal(h.c.snapshot().workshop.reference,true);
 await h.listen('pattern-play');h.click('finish');assert.equal(h.c.snapshot().phase,'E');
});
test('interrupted workshop restores exact edits and settings without awarding a completed listen',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'7'});h.reference(false);h.click('pattern-play');
 h.windowEvents.blur();await new Promise(setImmediate);assert.equal(h.c.snapshot().workshop.heardRevision,null);h.c.destroy();
 const again=harness(h.mem);assert.equal(again.c.snapshot().phase,'E');assert.equal(again.c.snapshot().workshop.pattern[7],true);assert.equal(again.c.snapshot().workshop.reference,false);
 again.click('finish');assert.equal(again.c.snapshot().phase,'E');await again.listen('pattern-play');await again.reproduce();again.click('finish');assert.equal(again.c.snapshot().phase,'summary');
});
test('completed workshop playback restores, but subsequent edits require another listen',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce();h.c.destroy();
 const again=harness(h.mem);assert.ok(again.element.innerHTML.includes('Завершити урок'));again.click('cell',{position:'2'});again.click('finish');assert.equal(again.c.snapshot().phase,'E');
});
test('all-rest pattern cannot play or finish, even with reference enabled',async()=>{
 const h=harness();await toWorkshop(h);for(const i of [0,2,4,6])h.click('cell',{position:String(i)});
 const scheduled=h.scheduled;h.click('pattern-play');assert.equal(h.scheduled,scheduled);h.click('finish');assert.equal(h.c.snapshot().phase,'E');
 assert.ok(h.element.innerHTML.includes('Увімкни хоча б одну клітинку'));
});
test('legacy creative checkpoint migrates safely without losing scored rounds or awarding the new workshop',async()=>{
 const h=harness();await toWorkshop(h);const old=h.c.snapshot();delete old.workshop;old.creative={good:true,kind:'steady',tapCount:8,message:'done'};h.store.checkpoint('feel-pulse',old);
 const again=harness(h.mem);assert.equal(again.c.snapshot().phase,'E');assert.equal(again.c.snapshot().continuation.filter(x=>x.first.good).length,3);assert.equal(again.c.snapshot().creative,null);assert.equal(again.c.snapshot().workshop.edited,false);
 const invalid=again.c.snapshot();invalid.workshop.pattern=[true];assert.equal(getLesson('feel-pulse').validateCheckpoint(invalid,getLesson('feel-pulse')),false);
});
test('failed pattern audio cannot unlock completion and editing is locked during playback',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});h.click('pattern-play');const before=h.c.snapshot().workshop.pattern;h.click('cell',{position:'3'});assert.deepEqual(h.c.snapshot().workshop.pattern,before);await h.finish(false);assert.equal(h.c.snapshot().workshop.heardRevision,null);
 h.engine.playPattern=async()=>{throw Error('blocked');};h.click('pattern-play');await new Promise(setImmediate);h.click('finish');assert.equal(h.c.snapshot().phase,'E');assert.ok(h.element.message.includes('blocked'));
});

test('touch-style pointerdown followed by click changes one cell once',async()=>{
 const h=harness();await toWorkshop(h);h.touchCell(1);assert.equal(h.c.snapshot().workshop.pattern[1],true);assert.equal(h.c.snapshot().workshop.revision,1);
 h.touchCell(1);assert.equal(h.c.snapshot().workshop.pattern[1],false);assert.equal(h.c.snapshot().workshop.revision,2);
});

test('listening to an edited pattern alone no longer allows finishing',async()=>{
 const h=harness();await toWorkshop(h);h.click('pattern-repeat');assert.equal(h.c.snapshot().pending,false);h.click('cell',{position:'1'});await h.listen('pattern-play');h.click('finish');assert.equal(h.c.snapshot().phase,'E');assert.equal(h.c.snapshot().workshop.reproduction,null);assert.ok(h.element.innerHTML.includes('Повторити самому'));
});
test('reproduction has four audible count-in beats and records only the silent performance window',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');h.click('pattern-repeat');
 const beat=beatMilliseconds(h.c.snapshot().creativeBpm),start=1000+4*beat;
 assert.equal(h.scheduled.config.offsets.length,4);assert.ok(h.scheduled.config.offsets.at(-1)<4*beat/1000);
 h.pointer(1000);h.key(start,true);h.key(start,false,'INPUT');
 for(const i of [0,1,2,4,6]){h.key(start+i*beat/2);h.click('tap');h.pointer(start+i*beat/2+1);}
 await h.finish();const r=h.c.snapshot().workshop.reproduction;assert.equal(r.tapCount,5);assert.ok(r.offsets.every((x,i)=>Math.abs(x-[0,beat/2,beat,2*beat,3*beat][i])<1e-8));assert.ok(h.element.innerHTML.includes('Твої удари'));
});
test('an inaccurate but genuine reproduction completes E without changing the main score',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce([1200]);
 h.click('finish');assert.equal(h.c.snapshot().phase,'summary');const result=loadProgress(h.store.adapter('feel-pulse')).lastAttempt;assert.equal(result.correct,3);assert.equal(result.total,3);assert.equal(result.rhythm.creative.reproduction.tapCount,1);assert.equal(result.rhythm.creative.good,undefined);
});
test('no tapping is not a reproduction; aborted playback or blur never invents an attempt',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce([]);h.click('finish');assert.equal(h.c.snapshot().phase,'E');assert.equal(h.c.snapshot().workshop.reproduction,null);
 h.click('pattern-repeat');h.windowEvents.blur();await new Promise(setImmediate);assert.equal(h.c.snapshot().workshop.reproduction,null);h.click('finish');assert.equal(h.c.snapshot().phase,'E');
 h.click('pattern-repeat');await h.finish(false);assert.equal(h.c.snapshot().workshop.reproduction,null);
});
test('editing a reproduced pattern requires listening and a new attempt, and reset clears both',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce();h.click('cell',{position:'3'});assert.equal(h.c.snapshot().workshop.reproduction,null);assert.equal(h.c.snapshot().workshop.heardRevision,null);
 await h.listen('pattern-play');h.click('finish');assert.equal(h.c.snapshot().phase,'E');await h.reproduce();h.click('pattern-reset');assert.equal(h.c.snapshot().workshop.reproduction,null);assert.equal(h.c.snapshot().workshop.edited,false);
});
test('reproduction state and comparison survive reload; an active attempt resumes safely',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');await h.reproduce();const before=h.c.snapshot().workshop.reproduction;h.c.destroy();const again=harness(h.mem);assert.deepEqual(again.c.snapshot().workshop.reproduction,before);assert.ok(again.element.innerHTML.includes('Твої удари'));assert.ok(again.element.innerHTML.includes('Завершити урок'));
 again.click('cell',{position:'5'});await again.listen('pattern-play');again.click('pattern-repeat');again.c.destroy();const resumed=harness(h.mem);assert.equal(resumed.c.snapshot().phase,'E');assert.equal(resumed.c.snapshot().pending,true);assert.equal(resumed.c.snapshot().workshop.reproduction,null);resumed.click('finish');assert.equal(resumed.c.snapshot().phase,'E');
});
test('failed count-in and long frame stalls do not complete reproduction',async()=>{
 const h=harness();await toWorkshop(h);h.click('cell',{position:'1'});await h.listen('pattern-play');h.click('pattern-repeat');h.scheduled.frame({now:5000,index:-1,gap:1000});await new Promise(setImmediate);assert.equal(h.c.snapshot().workshop.reproduction,null);
 h.engine.playPulse=async()=>{throw Error('no audio');};h.click('pattern-repeat');await new Promise(setImmediate);assert.equal(h.c.snapshot().workshop.reproduction,null);assert.ok(h.element.message.includes('no audio'));
});
