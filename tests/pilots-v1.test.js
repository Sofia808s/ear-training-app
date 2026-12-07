import test from 'node:test';
import assert from 'node:assert/strict';
import {PACKAGES,PILOT_IDS,makeStory,generateItems,freshState,validState,assessTaps,tapScore,KEYS,submitFirst,clip} from '../src/pilots-v1/material.js';
import {guided,missions,labTasks} from '../src/pilots-v1/tasks.js';
import {validateScore} from '../src/core/score.js';
import {createProductionPilot} from '../src/pilots-v1/controller.js';
import {createStore} from '../src/core/storage.js';
import {getLesson} from '../src/core/catalog.js';
import {loadProgress,saveResult} from '../src/core/progress.js';
function node(){const children=new Map(),handlers={};return {innerHTML:'',value:'0',classList:{add(){},remove(){},toggle(){}},addEventListener(k,f){handlers[k]=f;},removeEventListener(k){delete handlers[k];},handlers,querySelector(k){if(!children.has(k))children.set(k,node());return children.get(k);},querySelectorAll(){return [];},focus(){},setAttribute(){}};}
const tick=()=>new Promise(setImmediate);
function harness(id='feel-pulse',state=freshState(id),{progress}={}){
 globalThis.matchMedia=()=>({matches:false});globalThis.document={activeElement:null,hidden:false,addEventListener(){},removeEventListener(){}};globalThis.window={addEventListener(){},removeEventListener(){}};
 const data=new Map(),store=createStore({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}),lesson=getLesson(id);if(state)store.checkpoint(id,state);if(progress)saveResult(store.adapter(id),progress);const host=node(),live={};let panel=null,clock=0;const timers=new Map();let n=0;
 const panels={isOpen:()=>!!panel,open(p){panel=p;},close(){const p=panel;panel=null;p?.onClose?.();}};
 const engine={scores:[],stop(){},async playScore(sc,frame,schedule){validateScore(sc);this.scores.push(structuredClone(sc));schedule?.({startPerformanceTime:0});sc.events.forEach((e,i)=>frame({elapsed:e.at+.01,active:[i],gap:16}));frame({elapsed:sc.duration,active:[],gap:16});return true;}};
 const transitionClock={now:()=>clock,setTimer(fn,delay){timers.set(++n,{fn,at:clock+delay});return n;},clearTimer(id){timers.delete(id);}};
 const c=createProductionPilot({host,live,store,lesson,engine,panels,transitionClock,onExit(){}});c.start();return {host,c,engine,store,panels,get panel(){return panel;},get html(){return host.innerHTML+host.querySelector('.pilot-body').innerHTML;},async boundary(){clock+=1250;for(const [i,t]of [...timers])if(t.at<=clock){timers.delete(i);t.fn();}await tick();},async action(action,extra={}){host.handlers.click({target:{closest:()=>({dataset:{prod:action,...extra},classList:{remove(){}}})}});await tick();}};
}
// Rendered DOM must never leak template text, missing values or raw objects (Repair v2 S04).
const LEAKS=['${','undefined','null','NaN','[object Object]'];
function assertClean(html,where){const text=html.replace(/<[^>]*>/g,' ');for(const leak of LEAKS)assert(!text.includes(leak),where+': visible "'+leak+'"');assert(!html.includes('data-prod="confirm"')||html.includes('production-slots'),where+': confirm outside melody input');assert(!/[Оо]ригінал/.test(text),where+': "оригінал" wording');}
// Solves one task the way a learner does: listen, then a single answer (or the demonstration steps).
async function solve(h,t,{wrong=false}={}){if(t.type==='demo'){for(let i=0;i<t.steps.length;i++)await h.action('demo-step');return;}await h.action('play');assertClean(h.html,'ready');if(t.type==='candidates'){const n=t.contours?t.contours.length:t.candidates.length,answer=wrong?String((Number(t.answer)+1)%n):t.answer;await h.action('choose',{value:answer});}else if(t.type==='input'){for(const note of t.notes.slice(1))await h.action('key',{value:String(wrong?KEYS[(KEYS.indexOf(note)+1)%8]:note)});await h.action('confirm');}else await h.action('answer',{value:wrong?t.options.find(o=>o.id!==t.answer).id:t.answer});assertClean(h.html,'feedback');}
test('v1 exact scene boundaries, cue references, MIDI and score units for all five packages',()=>{for(const id of PILOT_IDS){for(const kind of ['intro','outro']){const st=makeStory(id,kind);validateScore(st.score);assert.equal(st.parts[0].start,0);st.parts.forEach((p,i)=>{if(i)assert.equal(p.start,st.parts[i-1].end);for(const g of p.groups||[])for(const e of g.events)assert(e.at>=p.start-.00001&&e.at+e.duration<=p.end+.00001,`${id} ${kind} scene ${i} cue overruns its scene`);for(const c of p.audioCues||[]){assert(PACKAGES[id].clips[c.clipId]);const cl=PACKAGES[id].clips[c.clipId],end=Math.max(...cl.events.map(e=>e.start+e.duration))*60/cl.bpm;assert(p.start+c.offsetSec+end<=p.end+.00001);}});}for(const c of Object.values(PACKAGES[id].clips))for(const e of c.events){assert(Number.isInteger(e.midi)&&e.midi>=21&&e.midi<=108);assert(e.velocity>=1&&e.velocity<=127);}}});
test('pulse fixed clock fixtures: exact continuation passes, rushing and extra tap fail',()=>{const e=[3,3.75,4.5,5.25];assert(assessTaps(e,e,.75,{silent:true}).good);assert(!assessTaps([3,3.5,4,4.5],e,.75,{silent:true}).good);assert(!assessTaps([...e,5.3],e,.75,{silent:true}).good);assert.equal(assessTaps(e,e,.75).matched.length,4);assert.equal(tapScore({bpm:80,count:4,silent:true}).expected[0],3);});
test('all generated attempts persist exact seed/items and receive a different seed on restart',()=>{for(const id of PILOT_IDS){const s=freshState(id);assert(validState(s,id));assert.deepEqual(generateItems(id,s.seed),s.items);assert(validState(JSON.parse(JSON.stringify(s)),id));const next=freshState(id,false,s.seed);assert.notEqual(next.seed,s.seed);assert.notDeepEqual(next.items,s.items);const bad=structuredClone(s);bad.items[0].bad=true;assert(!validState(bad,id));}});
test('thirds contain six exact mode/size combinations and both notes stay in range',()=>{for(let seed=1;seed<200;seed++){const a=generateItems('thirds',seed);assert.equal(new Set(a.map(x=>x.mode+':'+x.size)).size,6);for(const x of a){assert.equal(Math.abs(x.notes[1]-x.notes[0]),x.size);validateScore(x.score);assert(Math.min(...x.notes)>=55&&Math.min(...x.notes)<=72&&Math.max(...x.notes)<=76);if(x.mode==='harmonic')assert.equal(x.score.events[0].at,x.score.events[1].at);}}});
test('inversion bass is independent of kind; close-position intervals match 4/3,3/5,5/4',()=>{const basses=[new Set(),new Set(),new Set()];for(let seed=1;seed<300;seed++){const a=generateItems('chord-inversions',seed);assert.equal(new Set(a.map(x=>x.mode+':'+x.kind)).size,6);for(const x of a){assert.deepEqual(x.notes.slice(1).map((n,i)=>n-x.notes[i]),[[4,3],[3,5],[5,4]][x.kind]);basses[x.kind].add(x.notes[0]);}}for(const b of basses)assert.equal(b.size,13);});
test('tonic uses two open and two non-tonic endings; A/B answer balance and context preserved',()=>{for(let seed=1;seed<80;seed++){const a=generateItems('tonic',seed);assert.equal(a.filter(x=>x.answer==='0').length,2);assert.deepEqual(a.map(x=>x.root).sort((a,b)=>a-b),[60,62,65,67]);for(const x of a){assert.equal(x.options[Number(x.answer)]%12,x.root%12);assert.deepEqual(x.candidates[0].events.slice(0,10),x.candidates[1].events.slice(0,10));assert.notEqual(x.notes.at(-1)%12,x.root%12);}}});
test('dictation seeds preserve anchor, range, lengths, diatonic steps and at most one third',()=>{for(let seed=1;seed<500;seed++){const a=generateItems('melodic-dictation',seed);assert.deepEqual(a.map(x=>x.notes.length),[4,5,5]);for(const x of a){assert(x.notes.every(n=>KEYS.includes(n)));const gaps=x.notes.slice(1).map((n,i)=>Math.abs(KEYS.indexOf(n)-KEYS.indexOf(x.notes[i])));assert(gaps.every(n=>n<=2));assert(gaps.filter(n=>n===2).length<=1);assert(gaps.some(Boolean));}}});
test('first result is immutable after incorrect→correct and assistance',()=>{const r=submitFirst(null,{correct:false,details:{answer:'wrong'}}),next=submitFirst(r,{correct:true});assert(!next.first.correct&&next.correct);assert(!submitFirst({assisted:true},{correct:true,assisted:true}).first.correct);});
test('pulse full passage: intro, six lab interactions, three guided, four independent, creative mission, outro, one summary',async()=>{const h=harness();await tick();await h.boundary();assert.equal(h.c.snapshot().phase,'lab');for(let i=0;i<6;i++){assert.equal(h.c.snapshot().index,i);if(i%2===0)await h.action('lab-action');else{await h.action('tap-start');await h.action('next');}}await h.boundary();assert.equal(h.c.snapshot().phase,'guided');for(let i=0;i<3;i++){await h.action('tap-start');assert.equal(h.c.snapshot().index,i);await h.action('next');}await h.boundary();assert.equal(h.c.snapshot().phase,'independent');await h.action('play');await h.action('choose',{value:'0'});assert(h.c.snapshot().records.independent[0].resolved);await h.action('next');for(let i=1;i<4;i++){await h.action('tap-start');await h.action('next');}await h.boundary();assert.equal(h.c.snapshot().phase,'mission');await h.action('cell',{value:'1'});assert(h.c.snapshot().patternChanged&&h.c.snapshot().patternHeard);const standardPlay=h.engine.playScore;h.engine.playScore=async(sc,frame,schedule)=>{schedule?.({startPerformanceTime:performance.now()-4000});frame({elapsed:4,active:[],gap:16});h.host.handlers.pointerdown({timeStamp:performance.now(),preventDefault(){},target:{closest:()=>({dataset:{prod:'tap'}})}});frame({elapsed:sc.duration,active:[],gap:16});return true;};await h.action('tap-start');assert(h.c.snapshot().missionTried);h.engine.playScore=standardPlay;await h.action('finish-rhythm');await h.boundary();await h.boundary();assert.equal(h.c.snapshot().phase,'summary');const p=loadProgress(h.store.adapter('feel-pulse'));assert(p.completed);assert.equal(p.lastAttempt.total,4);assert.equal(p.lastAttempt.mission.length,1);assert.equal(h.store.lesson('feel-pulse').checkpoint,undefined);h.c.destroy();});
test('failed playback and cancellation do not record taps or first score',async()=>{const s=freshState('feel-pulse');s.phase='independent';s.index=1;const h=harness('feel-pulse',s);h.engine.playScore=async()=>false;await h.action('tap-start');assert.equal(h.c.snapshot().records.independent.length,0);assert.equal(h.c.snapshot().heard.length,0);h.engine.playScore=async()=>{throw Error('Blocked');};await h.action('tap-start');assert.equal(h.c.snapshot().records.independent.length,0);assert(h.host.innerHTML.includes('Blocked'));h.c.destroy();});
test('each non-rhythm pilot completes its individual lab, guided, assessment and mission without mixing scores',async()=>{for(const id of PILOT_IDS.filter(id=>id!=='feel-pulse')){const h=harness(id);await tick();await h.boundary();for(let guard=0;h.c.snapshot().phase==='lab'&&guard<12;guard++){await h.action('lab-action');if(h.c.snapshot().transition)await h.boundary();}assert.equal(h.c.snapshot().phase,'guided',id);for(const phase of ['guided','independent','mission']){let guard=0;while(h.c.snapshot().phase===phase&&guard++<15){const state=h.c.snapshot(),list=phase==='guided'?guided(id):phase==='independent'?state.items:missions(id,state),t=phase==='independent'?null:list[state.index];let model=t;if(!model){const {independent}=await import('../src/pilots-v1/tasks.js');model=independent(id,state)[state.index];}await solve(h,model);assert(h.c.snapshot().records[phase][state.index]?.resolved,id+':'+phase+':'+state.index);await h.action('next');if(h.c.snapshot().transition)await h.boundary();}if(h.c.snapshot().transition)await h.boundary();}await tick();if(h.c.snapshot().transition)await h.boundary();assert.equal(h.c.snapshot().phase,'summary',id);const p=loadProgress(h.store.adapter(id));assert(p.completed,id);assert.equal(p.lastAttempt.total,h.c.snapshot().items.length);assert.equal(p.lastAttempt.correct,p.lastAttempt.total,id);h.c.destroy();}});
test('production help flags only first independent scoring and closes without changing the item',async()=>{const s=freshState('thirds',true),h=harness('thirds',s);await h.action('help');assert(h.panel);assert(h.c.snapshot().records.independent[0].assisted);h.panels.close();assert.deepEqual(h.c.snapshot().items,s.items);await h.action('play');await h.action('answer',{value:s.items[0].answer});assert(h.c.snapshot().records.independent[0].correct);assert(!h.c.snapshot().records.independent[0].first.correct);h.c.destroy();});
test('cancelled pulse run remains the same item and cannot create a first grade from stale completion',async()=>{const s=freshState('feel-pulse',true);s.index=1;const h=harness('feel-pulse',s);let done;h.engine.playScore=()=>new Promise(resolve=>done=resolve);await h.action('tap-start');await h.action('pause');done(true);await tick();assert.equal(h.c.snapshot().records.independent.length,0);assert.deepEqual(h.c.snapshot().items,s.items);assert.equal(h.c.snapshot().index,1);h.c.destroy();});
test('production checkpoints reject out-of-stage indexes and keep valid partially edited dictation',()=>{const s=freshState('melodic-dictation',true);s.input=[s.items[0].notes[0],64,null,null];s.slot=2;assert(validState(JSON.parse(JSON.stringify(s)),'melodic-dictation'));s.index=10;assert(!validState(s,'melodic-dictation'));});
test('story reviews return to exact independent item and cannot unlock an unreached coda',async()=>{const s=freshState('thirds',true);s.index=2;s.heard=['independent:0:original'];const h=harness('thirds',s);await h.action('pause');await h.action('review-story',{storyKind:'outro'});assert.equal(h.c.snapshot().phase,'independent');assert.equal(h.c.snapshot().index,2);h.panels.close();await h.action('pause');await h.action('review-story',{storyKind:'intro'});await tick();assert.equal(h.c.snapshot().phase,'independent');assert.equal(h.c.snapshot().index,2);assert.deepEqual(h.c.snapshot().items,s.items);assert.deepEqual(h.c.snapshot().records,s.records);h.c.destroy();});
test('production restart confirms and preserves permanent completion while generating a different set',async()=>{const {saveResult}=await import('../src/core/progress.js');const h=harness('feel-pulse',freshState('feel-pulse',true));saveResult(h.store.adapter('feel-pulse'),{version:1,completed:true,correct:3,total:4,hints:0,replays:0,lastAttemptAt:'2026-12-04T12:00:00Z'});const old=h.c.snapshot();await h.action('pause');await h.action('restart');assert.equal(h.panel.title,'Почати урок спочатку?');await h.action('restart-confirm');await tick();assert(loadProgress(h.store.adapter('feel-pulse')).completed);assert.equal(loadProgress(h.store.adapter('feel-pulse')).bestAttempt.correct,3);assert.notDeepEqual(h.c.snapshot().items,old.items);h.c.destroy();});
test('rapid keyboard entry retains every note while stale audition completions are ignored',async()=>{const s=freshState('melodic-dictation',true);s.heard=['independent:0:original'];const h=harness('melodic-dictation',s),pending=[];h.engine.playScore=(score,frame,schedule,opts)=>{assert.equal(opts.leadSeconds,.005);return new Promise(resolve=>pending.push(resolve));};const target=h.c.snapshot().items[0].notes;for(const n of target.slice(1))await h.action('key',{value:String(n)});assert.deepEqual(h.c.snapshot().input,target);await h.action('confirm');assert(h.c.snapshot().records.independent[0].first.correct);pending.forEach(f=>f(true));await tick();assert.deepEqual(h.c.snapshot().input,target);assert.equal(h.c.snapshot().replays,0);h.c.destroy();});
test('independent pulse indicator does not reveal regularity through onset animation',async()=>{const h=harness('feel-pulse',freshState('feel-pulse',true)),frames=[];h.engine.playScore=async(sc,frame)=>{frame({elapsed:.1,active:[0],gap:16});frames.push(h.host.querySelector('[data-production-graph]').innerHTML);frame({elapsed:.3,active:[],gap:16});frames.push(h.host.querySelector('[data-production-graph]').innerHTML);return true;};await h.action('play');assert.equal(frames[0],frames[1]);assert(frames[0].includes('listening-strip'));h.c.destroy();});
test('Bach reduction is Am/C, inversion mission bass motion is exactly 14 versus 2 semitones',()=>{assert.deepEqual(clip('chord-inversions','bach_m5_reduced').events.map(e=>e.notes[0]),[60,64,69]);const motion=[];for(const k of ['mission_A','mission_B']){const events=clip('chord-inversions',k).events,ats=[...new Set(events.map(e=>e.at))],bass=ats.map(at=>Math.min(...events.filter(e=>e.at===at).flatMap(e=>e.notes)));motion.push(bass.slice(1).reduce((sum,n,i)=>sum+Math.abs(n-bass[i]),0));}assert.deepEqual(motion,[14,2]);});
test('editing a playing rhythm cancels its old completion; reset requires a genuinely changed pattern',async()=>{const s=freshState('feel-pulse');s.phase='mission';s.pattern[1]=true;s.patternChanged=true;s.heard=['mission:demo'];const h=harness('feel-pulse',s);let finish;h.engine.playScore=()=>new Promise(resolve=>finish=resolve);await h.action('pattern-play');await h.action('cell',{value:'3'});finish(true);await tick();assert.equal(h.c.snapshot().patternHeard,false);assert.equal(h.c.snapshot().pattern[3],true);await h.action('reset-pattern');assert.equal(h.c.snapshot().patternChanged,false);assert.equal(h.c.snapshot().missionTried,false);h.c.destroy();});
test('legacy completion preserves global results but teaches the new pilot story once; verified v1 replay starts independent',async()=>{const legacy={version:1,completed:true,correct:4,total:6,hints:0,replays:0,lastAttemptAt:'2026-12-04T12:00:00Z'};const old=harness('thirds',null,{progress:legacy});await tick();assert.equal(old.c.snapshot().phase,'lab');assert.equal(loadProgress(old.store.adapter('thirds')).bestAttempt.correct,4);assert(JSON.parse(old.store.adapter('thirds').getItem('pilotV1')).introComplete);old.c.destroy();const next=harness('thirds',null,{progress:{...legacy,pilotVersion:5,introCompleted:true}});assert.equal(next.c.snapshot().phase,'independent');assert.equal(next.c.snapshot().index,0);next.c.destroy();});
test('dictation Undo restores the previous value of the latest edit and never the given anchor',async()=>{const s=freshState('melodic-dictation',true);s.heard=['independent:0:original'];const h=harness('melodic-dictation',s);for(const note of [62,64,65])await h.action('key',{value:String(note)});await h.action('slot',{value:'1'});await h.action('key',{value:'67'});await h.action('undo');assert.equal(h.c.snapshot().input[1],62);assert.equal(h.c.snapshot().input[3],65);await h.action('undo');assert.equal(h.c.snapshot().input[3],null);assert.equal(h.c.snapshot().input[0],s.items[0].notes[0]);const saved=h.c.snapshot();h.c.destroy();const restored=harness('melodic-dictation',JSON.parse(JSON.stringify(saved)));assert.deepEqual(restored.c.snapshot().inputHistory,saved.inputHistory);restored.c.destroy();});
test('every pulse attempt, lab included, starts with a full 4-beat count-in; a zero-tap creative run cannot finish',async()=>{const lab=harness('feel-pulse',Object.assign(freshState('feel-pulse'),{phase:'lab',index:1,story:{...freshState('feel-pulse').story,intro:{position:0,heard:[],done:true,timing:2}}}));await lab.action('tap-start');const played=lab.engine.scores.at(-1);assert.deepEqual(played.events.slice(0,4).map(e=>e.at),[0,.75,1.5,2.25]);assert.equal(played.events.length,8);lab.c.destroy();const mission=tapScore({bpm:80,pattern:[true,false,true,false,true,false,true,false]});assert.deepEqual(mission.expected,[3,3.75,4.5,5.25]);assert.equal(mission.score.events.length,8);const s=freshState('feel-pulse');s.phase='mission';s.pattern[1]=true;s.patternChanged=true;s.patternHeard=true;const h=harness('feel-pulse',s);await h.action('tap-start');assert(!h.c.snapshot().missionTried);await h.action('finish-rhythm');assert.equal(h.c.snapshot().phase,'mission');h.c.destroy();});
test('dictation drawing uses diatonic staff positions and the folk eighth notes; early story stays neutral',async()=>{const {art,storyVisual}=await import('../src/pilots-v1/scenes.js');const {staff,pitch}=await import('../src/lesson-art/notation.js');const notes=[60,64,67],sc={events:notes.map((n,i)=>({notes:[n],at:i,duration:.8}))};const svg=art('melodic-dictation',{events:sc.events,time:Infinity,scene:3});const st=staff({x:220,y:120,width:760,space:18,clef:'treble'});for(const [i,n] of notes.entries()){const name=['C4','E4','G4'][i];const m=new RegExp(`data-note="${i}" data-midi="${n}"><g class="note [^"]*" data-pitch="${name}">.*?cy="([\\d.]+)"`).exec(svg);assert(m,name);assert.equal(Number(m[1]),st.yOf(pitch(name)));}const folk=clip('melodic-dictation','folk_mission'),ns=folk.events.map(e=>e.notes[0]),f=art('melodic-dictation',{task:{type:'input',folk:true,notes:ns},events:folk.events,time:Infinity,phase:'mission',showAll:true});assert((f.match(/class="(beam|flag)"/g)||[]).length>=1);const st0=makeStory('melodic-dictation','intro'),draw=storyVisual('melodic-dictation','intro');const zero=draw(st0.parts[0],2,{sounding:true});assert(!zero.includes('data-pitch="E4"')&&!zero.includes('data-pitch="G4"'));const first=draw(st0.parts[1],10,{sounding:true}),changed={...st0.parts[1],groups:structuredClone(st0.parts[1].groups)};changed.groups.forEach(g=>g.events.forEach(e=>e.notes=[72]));assert.equal(first,draw(changed,10,{sounding:true}));});
test('all five v1 replays preserve completion and best result; one repeat award and no duplicate save XP',async()=>{const {independent}=await import('../src/pilots-v1/tasks.js');const {rewards}=await import('../src/personal/rewards.js');const catalog=await import('../src/core/catalog.js');for(const id of PILOT_IDS){const state=freshState(id,true),prior={version:1,completed:true,correct:state.items.length,total:state.items.length,hints:0,replays:0,lastAttemptAt:'2026-12-04T10:00:00Z',pilotVersion:5,introCompleted:true};const h=harness(id,state,{progress:prior});assert.equal(h.c.snapshot().phase,'independent');for(const phase of ['independent','mission']){let guard=0;while(h.c.snapshot().phase===phase&&guard++<15){const now=h.c.snapshot(),t=(phase==='independent'?independent(id,now):missions(id,now))[now.index];if(t.type==='rhythm'){await h.action('cell',{value:'1'});const regular=h.engine.playScore;h.engine.playScore=async(sc,frame,schedule)=>{schedule?.({startPerformanceTime:performance.now()-4000});h.host.handlers.pointerdown({timeStamp:performance.now(),preventDefault(){},target:{closest:()=>({dataset:{prod:'tap'}})}});frame({elapsed:sc.duration,active:[],gap:16});return true;};await h.action('tap-start');h.engine.playScore=regular;await h.action('finish-rhythm');}else if(t.type==='tap'){await h.action('tap-start');await h.action('next');}else{await solve(h,t);await h.action('next');}if(h.c.snapshot().transition)await h.boundary();}}await tick();if(h.c.snapshot().transition)await h.boundary();assert.equal(h.c.snapshot().phase,'summary',id);const progress=loadProgress(h.store.adapter(id));assert(progress.completed);assert.equal(progress.bestAttempt.correct,prior.correct);const xp=rewards(h.store.read(),catalog).xp;assert.equal(xp,50,id);await h.action('save-result');assert.equal(rewards(h.store.read(),catalog).xp,xp,id);h.c.destroy();}});

// ---- Stage 04.7, block A ----

test('wrong answers, help, retry and summary render clean text in every non-rhythm pilot', async () => {
  const {independent} = await import('../src/pilots-v1/tasks.js');
  for (const id of PILOT_IDS.filter(id => id !== 'feel-pulse')) {
    const h = harness(id, freshState(id, true));
    for (let guard = 0; h.c.snapshot().phase === 'independent' && guard < 10; guard++) {
      const now = h.c.snapshot(), t = independent(id, now)[now.index];
      await h.action('help');
      assertClean(h.panel.body, id + ' help');
      h.panels.close();
      await solve(h, t, {wrong: true});
      assert.equal(h.c.snapshot().records.independent[now.index].first.correct, false, id);
      assert(h.html.includes('data-prod="correct"'), id + ': retry offered after a wrong answer');
      await h.action('next');
      if (h.c.snapshot().transition) await h.boundary();
    }
    const state = h.c.snapshot();
    for (const t of missions(id, state)) {
      await solve(h, t, {wrong: true});
      await h.action('next');
      if (h.c.snapshot().transition) await h.boundary();
    }
    await tick();
    if (h.c.snapshot().transition) await h.boundary();
    if (h.c.snapshot().phase === 'outro') { await h.boundary(); }
    assertClean(h.html, id + ' after mission');
    h.c.destroy();
  }
});

test('summary uses real template values (next lesson button, no raw ${UI.*})', async () => {
  const h = harness('thirds', freshState('thirds', true));
  const {independent} = await import('../src/pilots-v1/tasks.js');
  for (let guard = 0; ['independent', 'mission'].includes(h.c.snapshot().phase) && guard < 20; guard++) {
    const now = h.c.snapshot();
    const list = now.phase === 'independent' ? independent('thirds', now) : missions('thirds', now);
    await solve(h, list[now.index]);
    await h.action('next');
    if (h.c.snapshot().transition) await h.boundary();
  }
  for (let guard = 0; h.c.snapshot().transition && guard < 4; guard++) await h.boundary();
  assert.equal(h.c.snapshot().phase, 'summary');
  assert(h.html.includes('Наступний урок →'));
  assertClean(h.html, 'summary');
  h.c.destroy();
});

test('candidate tasks: one automatic preview, choices locked until it ends, one tap fixes the answer', async () => {
  const s = freshState('tonic', true);
  const h = harness('tonic', s);
  assert(h.html.includes('data-prod="choose"'));
  assert(/data-prod="choose" data-value="0" disabled/.test(h.html), 'choices disabled before listening');
  await h.action('choose', {value: s.items[0].answer});
  assert.equal(h.c.snapshot().records.independent.length, 0, 'a locked choice records nothing');
  await h.action('play');
  // Context + phrase, then the two candidate pitches as separate sounds.
  const played = h.engine.scores.at(-1), item = s.items[0];
  assert.deepEqual(played.events.slice(-2).map(e => e.notes[0]), item.options);
  await h.action('choose', {value: item.answer});
  const record = h.c.snapshot().records.independent[0];
  assert(record.resolved && record.first.correct);
  assert(!h.html.includes('data-prod="confirm"'));
  assert(h.html.includes('Послухати фразу з тонікою'));
  h.c.destroy();
});

test('tonic mission completes a phrase slot and differs from the independent screen', async () => {
  const s = freshState('tonic', true);
  Object.assign(s, {phase: 'mission', index: 0});
  const h = harness('tonic', s), t = missions('tonic', s)[0];
  assert(h.html.includes('phrase-slots'));
  assert(h.html.includes('slot-gap'));
  assert(h.html.includes('Закінчення A'));
  assert(!h.html.includes('Перший звук'));
  await h.action('play');
  await h.action('choose', {value: t.answer});
  assert(h.html.includes('slot-filled'));
  // The chosen ending is played back after the tap.
  assert.deepEqual(h.engine.scores.at(-1).events.map(e => e.notes), t.candidates[Number(t.answer)].events.map(e => e.notes));
  h.c.destroy();
});

test('help is concrete for the phase, offers one voluntary example and never plays on close', async () => {
  const s = freshState('chord-inversions', true);
  const h = harness('chord-inversions', s);
  await h.action('help');
  assert(h.panel.body.includes('кварта вгорі'));
  assert(h.panel.body.includes('data-prod="help-example"'));
  const before = h.engine.scores.length;
  h.panels.close();
  await tick();
  assert.equal(h.engine.scores.length, before, 'closing help starts no sound');
  assert(h.c.snapshot().records.independent[0].assisted);
  h.c.destroy();
});

test('inversion items follow the Repair v2 timing: 0.9 s notes, 0.2 s gaps, 1.6 s block chord, velocity 76', () => {
  for (let seed = 1; seed < 40; seed++) {
    for (const x of generateItems('chord-inversions', seed)) {
      const ev = x.score.events;
      assert(ev.every(e => Math.abs(e.velocity - 76 / 127) < 1e-9));
      if (x.mode === 'broken') {
        assert.deepEqual(ev.map(e => +e.at.toFixed(6)), [0, 1.1, 2.2]);
        assert(ev.every(e => Math.abs(e.duration - .9) < 1e-9));
      } else {
        assert(ev.every(e => e.at === 0 && Math.abs(e.duration - 1.6) < 1e-9));
      }
    }
  }
});

test('attempts saved before Stage 04.7 (version 5) resume unchanged with their original items', () => {
  for (const id of PILOT_IDS) {
    const legacy = freshState(id, true);
    legacy.version = 5;
    legacy.items = generateItems(id, legacy.seed, 5);
    legacy.inputHistory = [1];
    assert(validState(JSON.parse(JSON.stringify(legacy)), id), id);
    const h = harness(id, legacy);
    assert.equal(h.c.snapshot().version, 5);
    assert.deepEqual(h.c.snapshot().items, legacy.items);
    assert.equal(h.c.snapshot().phase, 'independent');
    h.c.destroy();
  }
  assert.equal(freshState('thirds').version, 6);
});

test('creative pulse mission has no pulse checkbox and asks for at least one sound', async () => {
  const s = freshState('feel-pulse');
  Object.assign(s, {phase: 'mission', index: 0, pattern: Array(8).fill(false), heard: ['mission:demo']});
  const h = harness('feel-pulse', s);
  assert(!h.html.includes('pulse-toggle'));
  assert(!h.html.includes('Пульс-орієнтир'));
  assert(h.html.includes('Додай хоча б один звук.'));
  h.c.destroy();
});

test('lesson routing keeps both v5 and v6 pilot checkpoints in the production pilot', async () => {
  const {isProductionCheckpoint} = await import('../src/pilots-v1/material.js');
  assert(isProductionCheckpoint({version: 5}));
  assert(isProductionCheckpoint(freshState('thirds')));
  assert(!isProductionCheckpoint({version: 4}));
  const {readFileSync} = await import('node:fs');
  const host = readFileSync(new URL('../src/components/LessonHost.jsx', import.meta.url), 'utf8');
  assert(host.includes('isProductionCheckpoint(checkpoint)'));
});
