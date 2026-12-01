import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRACTICE,validPracticeSettings,difficultyPreset,practiceConfigs,createPracticeDefinition } from '../src/practice/settings.js';
import { buildLesson } from '../src/learning/session.js';
import { makeTask,rng } from '../src/learning/generators.js';
import { defaultRhythm,studioRhythmScore,validRhythmDraft,defaultMelody,melodyDraftScore,presetChord,customChordScore,pianoLayout,KEY_MAP } from '../src/lab/model.js';
import { noteName } from '../src/core/music-material.js';
import { createStore,KEY } from '../src/core/storage.js';
import { saveResult,loadProgress } from '../src/core/progress.js';
import { LessonAudio } from '../src/core/audio.js';
import { CONFIG } from '../src/core/music.js';
import { parseRoute,routeHash } from '../src/core/routing.js';
function memory(){const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map};}
test('practice settings really filter intervals, chord playback, scale directions, rhythm elements and memory length',()=>{
 const settings={...DEFAULT_PRACTICE,intervals:['m2'],direction:'descending'},task=buildLesson(createPracticeDefinition(settings),4)[0];assert.equal(task.answer,'m2');assert.equal(task.score.events[1].notes[0]-task.score.events[0].notes[0],-1);
 const harmonic=makeTask({...practiceConfigs({...settings,direction:'harmonic'})[0]},rng(2));assert.equal(harmonic.score.events[0].notes.length,2);
 const chords=practiceConfigs({...DEFAULT_PRACTICE,chords:['minor7'],playback:'arpeggio'})[1],c=makeTask(chords,rng(2));assert.equal(c.answer,'minor7');assert.equal(c.score.events.length,4);
 const scales=practiceConfigs({...DEFAULT_PRACTICE,scales:['dorian'],direction:'descending'})[2],s=makeTask(scales,rng(2));assert.equal(s.answer,'dorian');assert.ok(s.score.events[0].notes[0]>s.score.events.at(-1).notes[0]);
 const rhythms=buildLesson(createPracticeDefinition({...DEFAULT_PRACTICE,category:'rhythm',rhythms:['triplets']}),3);assert.ok(rhythms.every(t=>t.element==='triplets'&&t.subdivision===3));
 const beginner=buildLesson(createPracticeDefinition({...DEFAULT_PRACTICE,category:'memory'}),3)[0],advanced=buildLesson(createPracticeDefinition({...difficultyPreset(DEFAULT_PRACTICE,'advanced'),category:'memory'}),3)[0];assert.equal(beginner.target.length,3);assert.equal(advanced.target.length,7);
});
test('invalid settings cannot launch, unrelated empty pools do not block another category, mixed order varies',()=>{
 assert.equal(validPracticeSettings({...DEFAULT_PRACTICE,intervals:[]}),false);assert.equal(validPracticeSettings({...DEFAULT_PRACTICE,category:'pitch',intervals:[]}),true);assert.equal(validPracticeSettings({...DEFAULT_PRACTICE,count:0}),false);assert.throws(()=>createPracticeDefinition({...DEFAULT_PRACTICE,chords:['unknown']}));
 const settings={...DEFAULT_PRACTICE,category:'mixed',count:12},a=buildLesson(createPracticeDefinition(settings),1),b=buildLesson(createPracticeDefinition(settings),2);assert.equal(a.length,12);assert.equal(new Set(a.map(t=>t.config.category)).size,6);assert.notDeepEqual(a.map(t=>t.config.category),b.map(t=>t.config.category));
 const answers=new Set();for(let seed=0;seed<50;seed++)answers.add(buildLesson(createPracticeDefinition({...DEFAULT_PRACTICE,count:3}),seed)[0].answer);assert.ok(answers.size>1);
});
test('studio rhythm supports 4–16 beats, thirds and quarters, exact loop duration and optional pulse',()=>{
 for(const beats of [4,8,12,16])for(const subdivision of [2,3,4]){const v={...defaultRhythm(),beats,subdivision,pattern:Array.from({length:beats*subdivision},(_,i)=>i%subdivision===0)};assert.equal(validRhythmDraft(v),true);const score=studioRhythmScore(v);assert.equal(score.duration,beats*60/84);assert.equal(score.events.filter(e=>e.pulse).length,beats);assert.equal(studioRhythmScore({...v,reference:false}).events.some(e=>e.pulse),false);}
 assert.throws(()=>studioRhythmScore({...defaultRhythm(),reference:false,pattern:Array(16).fill(false)}));
});
test('melody edits change exact pitch/duration/tempo; inversions and custom voicings have correct notes',()=>{
 const v={...defaultMelody(),notes:[{midi:60,beats:1},{midi:64,beats:.5},{midi:67,beats:1.5}]},a=melodyDraftScore(v),b=melodyDraftScore({...v,bpm:112});assert.ok(b.duration<a.duration);assert.equal(a.events[1].notes[0],64);assert.ok(Math.abs(a.events[2].at-1.5*60/84)<1e-10);
 assert.deepEqual(presetChord(60,'major',0),[60,64,67]);assert.deepEqual(presetChord(60,'major',1),[64,67,72]);assert.deepEqual(presetChord(60,'dominant7',3),[70,72,76,79]);assert.equal(customChordScore([60,65,69]).events[0].notes.length,3);assert.equal(customChordScore([60,65,69],true).events.length,3);assert.throws(()=>customChordScore([]));
 const keys=pianoLayout(60,1);assert.equal(keys.length,13);assert.equal(keys.filter(k=>k.sharp).length,5);assert.equal(KEY_MAP.k,12);assert.equal(noteName(60),'До4');
});
test('workspace storage is additive: saved music, drafts and practice never alter existing lesson progress or knowledge',()=>{
 const mem=memory(),s=createStore(mem);saveResult(s.adapter('pitch-direction'),{version:1,correct:5,total:6,completed:true,replays:0,hints:0,lastAttemptAt:new Date().toISOString()});s.unlockRule('pitch-height');const before=JSON.stringify(s.read().lessons),knowledge=JSON.stringify(s.read().knowledge),melody={...defaultMelody(),id:'one',notes:[{midi:60,beats:1}],updatedAt:new Date().toISOString()};assert.equal(s.saveMelody(melody),true);s.saveLabDraft('rhythm',defaultRhythm());s.savePracticeSettings(DEFAULT_PRACTICE);
 s.recordPracticeSession({id:'practice1',lastAttemptAt:new Date().toISOString(),total:3,correct:2,settings:DEFAULT_PRACTICE,breakdown:[{label:'Терції',total:3,correct:2}]});const restored=createStore(mem);assert.equal(restored.labState().melodies.length,1);assert.equal(restored.practiceState().sessions.length,1);assert.equal(JSON.stringify(restored.read().lessons),before);assert.equal(JSON.stringify(restored.read().knowledge),knowledge);assert.equal(loadProgress(restored.adapter('pitch-direction')).completed,true);
 s.saveMelody({...melody,name:'Оновлено'});assert.equal(s.labState().melodies.length,1);assert.equal(s.labState().melodies[0].name,'Оновлено');
});
test('corrupt workspace branches and quota failures preserve raw existing data',()=>{const mem=memory();mem.setItem(KEY,JSON.stringify({version:1,lessons:{},knowledge:{},preferences:{},practice:'broken'}));const before=mem.getItem(KEY),s=createStore(mem);assert.equal(s.practiceCheckpoint({}),false);assert.equal(mem.getItem(KEY),before);assert.equal(s.practiceState().invalid,true);const denied=createStore({getItem:()=>null,setItem:()=>{throw Error('quota');}});assert.equal(denied.saveLabDraft('rhythm',defaultRhythm()),false);assert.ok(denied.error());});
function audioHarness(){let now=1000,id=0;const frames=new Map(),nodes=[];class Param{events=[];setValueAtTime(v,t){this.events.push([v,t]);}linearRampToValueAtTime(v,t){this.events.push([v,t]);}cancelScheduledValues(){}}class Context{state='running';currentTime=1;baseLatency=0;outputLatency=0;destination={};createGain(){return {gain:new Param(),connect(){},disconnect(){}};}createOscillator(){const n={frequency:new Param(),connect(){},disconnect(){},start(t){this.startTime=t;},stop(t){this.stopTime=t;}};nodes.push(n);return n;}}
 globalThis.AudioContext=Context;globalThis.performance={now:()=>now};globalThis.requestAnimationFrame=cb=>{frames.set(++id,cb);return id;};globalThis.cancelAnimationFrame=key=>frames.delete(key);const audio=new LessonAudio(CONFIG);return {audio,nodes,advance(time){now=time;if(audio.context)audio.context.currentTime=time/1000;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(cb=>cb());for(const n of nodes)if(!n.ended&&n.stopTime<=time/1000){n.ended=true;n.onended?.();}}};
}
test('live instrument supports simultaneous notes and releasing one preserves the others',async()=>{const h=audioHarness();await h.audio.noteOn(60,'a');await h.audio.noteOn(64,'d');assert.equal(h.audio.liveVoices.size,2);assert.equal(h.nodes[0].startTime,h.nodes[1].startTime);h.audio.noteOff('a');assert.equal(h.audio.liveVoices.has('d'),true);assert.equal(h.audio.liveVoices.has('a'),false);h.audio.stop();assert.equal(h.audio.liveVoices.size,0);});
test('release while AudioContext is still preparing cancels the pending voice, avoiding stuck notes',async()=>{const h=audioHarness();const ctx=await h.audio.prepare();let resume;h.audio.prepare=()=>new Promise(resolve=>resume=()=>resolve(ctx));const pending=h.audio.noteOn(60,'pointer:1');h.audio.noteOff('pointer:1');resume();assert.equal(await pending,false);assert.equal(h.nodes.length,0);});
test('loop playback schedules exact contiguous cycle boundaries on the audio clock and stops safely',async()=>{const h=audioHarness(),score={events:[{at:0,duration:.1,notes:[60]}],duration:1};const pending=h.audio.playLoop(score);await new Promise(setImmediate);assert.equal(h.nodes.length,3);for(let time=1500;time<=5500;time+=500)h.advance(time);assert.ok(h.nodes.length>=7);assert.ok(h.nodes.every((n,i)=>Math.abs(n.startTime-(1.18+i))<1e-10));assert.equal(h.audio.busy,true);h.audio.stop();assert.equal(await pending,false);});
test('new sections use the existing route parser and no profile placeholder is registered',()=>{assert.deepEqual(parseRoute('#practice'),{name:'practice',id:undefined});assert.deepEqual(parseRoute('#lab'),{name:'lab',id:undefined});assert.equal(routeHash('lab'),'#lab');assert.equal(parseRoute('#profile').name,'home');});
test('advanced rhythm samples vary across seeds while preserving dotted ratios, triplet division and true syncopation',async()=>{
 const {advancedRhythm,makeAdvancedTask}=await import('../src/learning/advanced.js');
 for(const element of ['dotted','syncopation','triplets']){
  const patterns=new Set();
  for(let seed=0;seed<100;seed++){
   const value=advancedRhythm(element,rng(seed),{bpm:84,reference:true}),notes=value.score.events.filter(e=>!e.pulse);patterns.add(JSON.stringify(value.pattern));
   assert.equal(value.score.events.filter(e=>e.pulse).length,4);
   if(element==='dotted')assert.ok(Math.abs(notes[0].duration/notes[1].duration-3)<1e-8);
   if(element==='triplets')assert.equal(value.subdivision,3);
   if(element==='syncopation')assert.ok(notes.some(e=>e.slot%4!==0&&e.at+e.duration>(Math.floor(e.slot/4)+1)*60/84));
  }
  assert.ok(patterns.size>=4,element+' repeated a fixed rhythm');
 }
 const minor=makeAdvancedTask({kind:'phrase-creative',scale:'minor',beats:8},rng(7));assert.ok(minor.score.events.every(e=>e.notes.every(n=>minor.keys.includes(n))));
});
