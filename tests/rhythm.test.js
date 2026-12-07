import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { patternSequence, INITIAL_PATTERN, SECOND_PATTERN } from '../src/core/rhythm-pattern.js';
import { RHYTHM,beatMilliseconds,pulseOffsets,generatePulseComparison,createPulseSession,analyzeTaps,eventTime,acceptTap } from '../src/core/rhythm.js';
import { outputClock,performanceAt } from '../src/core/audio-timing.js';
import { CONFIG,frequency } from '../src/core/music.js';
import { playAudioExample } from '../src/core/audio-examples.js';
import {audioStatus,playbackLog} from '../src/core/playback-status.js';
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const targets=Array.from({length:6},(_,i)=>1000+i*750);
function fromGaps(gaps,start=1000){const values=[start];for(const gap of gaps)values.push(values.at(-1)+gap);return values;}
test('5000 comparison tasks: equal/unequal gaps, equal duration/count, varied positions and tempos',()=>{const signatures=new Set(),positions=new Set();for(let i=0;i<5000;i++){const t=generatePulseComparison(rng(i)),a=t.examples[t.answer],b=t.examples[1-t.answer],step=60/t.bpm;assert.equal(a.length,6);assert.equal(b.length,6);assert.ok(Math.abs(a.at(-1)-b.at(-1))<1e-10);assert.ok(a.slice(1).every((x,j)=>Math.abs(x-a[j]-step)<1e-10));assert.ok(b.slice(1).filter((x,j)=>Math.abs(x-b[j]-step)>step*.25).length>=4);assert.ok(b.slice(1).every((x,j)=>x>b[j]));signatures.add(JSON.stringify(t));positions.add(t.answer);}assert.equal(positions.size,2);assert.ok(signatures.size>100);});
test('tempo and onset conversions respect range and are deterministic',()=>{assert.equal(beatMilliseconds(60),1000);assert.equal(beatMilliseconds(100),600);assert.deepEqual(pulseOffsets(100,4),[0,.6,1.2,1.7999999999999998]);assert.throws(()=>beatMilliseconds(0));assert.throws(()=>pulseOffsets(84,1));assert.deepEqual(createPulseSession(rng(2)),createPulseSession(rng(2)));assert.equal(new Set(createPulseSession(rng(2)).continuation).size,3);});
test('steady tapping tolerates constant reaction delay and small human jitter',()=>{for(const delay of [0,75,140]){const r=analyzeTaps(targets.map((t,i)=>t+delay+[0,12,-9,8,-8,0][i]),targets,750);assert.equal(r.good,true);assert.equal(r.missing,0);assert.ok(r.variation<.05);}});
test('first missed onset is not the only basis of the result',()=>{const r=analyzeTaps(targets.slice(1).map(x=>x+80),targets,750);assert.equal(r.good,true);assert.equal(r.missing,1);assert.equal(r.tapCount,5);});
test('progressively shorter and longer intervals produce measured trend feedback',()=>{assert.equal(analyzeTaps(fromGaps([760,710,660,610,560]),targets,750).kind,'accelerating');assert.equal(analyzeTaps(fromGaps([730,780,830,880,930]),targets,750).kind,'slowing');});
test('consistently wrong tempos are distinguished from acceleration',()=>{assert.equal(analyzeTaps(fromGaps([550,550,550,550,550]),targets,750).kind,'fast');assert.equal(analyzeTaps(fromGaps([950,950,950,950,950]),targets,750).kind,'slow');});
test('skipped taps do not masquerade as a slower tempo',()=>{const r=analyzeTaps([1000,2500,4000],targets,750);assert.equal(r.kind,'missed');assert.equal(r.missing,3);assert.equal(r.meanInterval,750);assert.equal(r.good,false);});
test('uneven tapping, no taps and phase shift have distinct honest outcomes',()=>{assert.equal(analyzeTaps(fromGaps([450,1010,480,1000,810]),targets,750).kind,'uneven');assert.equal(analyzeTaps([],targets,750).kind,'insufficient');assert.equal(analyzeTaps(targets.map(t=>t+750*.43),targets,750).kind,'phase');});
test('event timestamps use performance time and deduplicate hardware bounce',()=>{assert.equal(eventTime(999,1000),999);assert.equal(eventTime(1794000000000,1000),1000);assert.equal(eventTime(-1,1000),1000);assert.equal(acceptTap([1000],1050,750),false);assert.equal(acceptTap([1000],1750,750),true);const r=analyzeTaps(targets.flatMap(t=>[t,t+2]),targets,750);assert.equal(r.tapCount,6);assert.equal(r.good,true);});
test('output timestamp projection accounts for audible output and has a latency fallback',()=>{const c={currentTime:2,getOutputTimestamp:()=>({contextTime:1.97,performanceTime:990}),baseLatency:.01,outputLatency:.02};const clock=outputClock(c,1000);assert.equal(clock.source,'output-timestamp');assert.ok(Math.abs(performanceAt(clock,2.97)-1990)<1e-8);c.getOutputTimestamp=()=>({contextTime:0,performanceTime:0});const fallback=outputClock(c,1000);assert.equal(fallback.source,'latency-estimate');assert.equal(performanceAt(fallback,3),2030);});
function audioHarness(){let now=1000,next=0;const frames=new Map(),oscillators=[];class Param{setValueAtTime(){}linearRampToValueAtTime(){}cancelScheduledValues(){}}class Context{state='running';currentTime=1;baseLatency=.01;outputLatency=.02;destination={};createGain(){return {gain:new Param(),connect(){},disconnect(){}};}createOscillator(){const node={frequency:new Param(),connect(){},disconnect(){},start(t){this.startTime=t;},stop(t){this.stopTime=t;}};oscillators.push(node);return node;}}
 const scope={audioStatus,playbackLog,frequency,RHYTHM,patternSequence,outputClock:context=>outputClock(context,now),performanceAt,AudioContext:Context,performance:{now:()=>now},requestAnimationFrame:cb=>{frames.set(++next,cb);return next;},cancelAnimationFrame:id=>frames.delete(id),Float32Array};vm.createContext(scope);const code=fs.readFileSync(new URL('../src/core/audio.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,'').replace(/export \{[^}]+\};/,'globalThis.LessonAudio=LessonAudio;');vm.runInContext(code,scope);const engine=new scope.LessonAudio(CONFIG);return {engine,oscillators,advance(time){now=time;engine.context.currentTime=time/1000;const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb());}};}
test('pulse audio schedules exact onsets, short envelopes and output-aligned visual beats',async()=>{const h=audioHarness(),positions=[];let timeline;const p=h.engine.playPulse({offsets:[0,.75,1.5,2.25],durationSeconds:3},f=>positions.push(f.index),t=>timeline=t);await new Promise(setImmediate);assert.ok(h.oscillators.every((x,i)=>Math.abs(x.startTime-[1.18,1.93,2.68,3.43][i])<1e-10));assert.ok(h.oscillators.every(x=>Math.abs(x.stopTime-x.startTime-.085)<1e-10));h.advance(1200);assert.equal(positions.at(-1),-1);h.advance(1220);assert.equal(positions.at(-1),0);h.advance(timeline.endPerformanceTime+1);assert.equal(await p,true);assert.equal(positions.at(-1),-1);});
test('silent continuation schedules only the four heard beats and cancellation never completes it',async()=>{const h=audioHarness();let timeline;const p=h.engine.playPulse({offsets:pulseOffsets(80,4),durationSeconds:7.2},()=>{},t=>timeline=t);await new Promise(setImmediate);assert.equal(h.oscillators.length,4);h.advance(timeline.startPerformanceTime+4*750);assert.equal(h.engine.busy,true);assert.equal(h.oscillators.length,4);h.engine.stop();assert.equal(await p,false);});
test('suspended audio and failed preparation cannot produce a completed rhythm attempt',async()=>{const h=audioHarness();const p=h.engine.playPulse({offsets:[0,.75],durationSeconds:1});await new Promise(setImmediate);h.engine.context.state='suspended';h.advance(1400);assert.equal(await p,false);const failed=audioHarness();failed.engine.prepare=async()=>{throw Error('blocked');};let scheduled=false;await assert.rejects(failed.engine.playPulse({offsets:[0,.75],durationSeconds:1},()=>{},()=>scheduled=true));assert.equal(scheduled,false);});
test('knowledge examples dispatch to the one shared note/pulse engine',async()=>{const calls=[],audio={play:async n=>calls.push(['notes',n]),playPulse:async c=>calls.push(['pulse',c])};await playAudioExample(audio,{notes:[60,67]},()=>{});await playAudioExample(audio,{type:'pulse',bpm:72,beats:6},()=>{});assert.equal(calls[0][0],'notes');assert.equal(calls[1][0],'pulse');assert.equal(calls[1][1].offsets.length,6);});
test('a constant device/reaction offset does not turn steady intervals into a failed attempt',()=>{const r=analyzeTaps(targets.map(t=>t+750*.43),targets,750);assert.equal(r.kind,'phase');assert.equal(r.good,true);assert.equal(r.missing,0);assert.equal(r.matched,6);});
test('queued monotonic input events keep their original timestamp instead of interface delivery time',()=>{assert.equal(eventTime(2000,4100),2000);});

test('eight positions use half-beat offsets, pulse stays on four main beats',()=>{
 const all=Array(8).fill(true),s=patternSequence([all],100,true);
 assert.equal(s.positions,8);assert.equal(s.durationSeconds,2.4);
 assert.deepEqual(s.events.filter(x=>x.voice==='rhythm').map(x=>x.offset),[0,.3,.6,.8999999999999999,1.2,1.5,1.7999999999999998,2.1]);
 assert.deepEqual(s.events.filter(x=>x.voice==='pulse').map(x=>x.offset),[0,.6,1.2,1.7999999999999998]);
 assert.equal(patternSequence([all],100,false).events.length,8);
 assert.throws(()=>patternSequence([[true]],84));
});
test('knowledge comparison contains different rhythms under one unchanged pulse',()=>{
 const s=patternSequence([INITIAL_PATTERN,SECOND_PATTERN],84,true),beat=60/84;
 assert.equal(s.positions,16);assert.equal(s.durationSeconds,8*beat);
 assert.deepEqual(s.events.filter(x=>x.voice==='pulse').map(x=>x.offset),Array.from({length:8},(_,i)=>i*beat));
 assert.notDeepEqual(INITIAL_PATTERN,SECOND_PATTERN);
});
test('pattern audio schedules all eight positions exactly, mixes optional pulse and clears visuals',async()=>{
 const h=audioHarness(),frames=[];const p=h.engine.playPattern({patterns:[Array(8).fill(true)],bpm:100,reference:true},f=>frames.push(f.index));await new Promise(setImmediate);
 assert.equal(h.oscillators.length,12);for(let i=0;i<8;i++){h.advance(1211+i*300);assert.equal(frames.at(-1),i);}
 assert.equal(h.oscillators.filter(o=>Math.abs(o.startTime-1.18)<1e-10).length,2);
 h.advance(3611);assert.equal(await p,true);assert.equal(frames.at(-1),-1);
 const noPulse=audioHarness();const next=noPulse.engine.playPattern({patterns:[Array(8).fill(true)],bpm:100,reference:false});await new Promise(setImmediate);assert.equal(noPulse.oscillators.length,8);noPulse.engine.stop();assert.equal(await next,false);
});
test('pattern examples use the same shared audio instance',async()=>{
 let config,position;const audio={playPattern:async(c,cb)=>{config=c;cb({index:8,sound:true});return true;}};
 await playAudioExample(audio,{type:'pattern-comparison',patterns:[INITIAL_PATTERN,SECOND_PATTERN],bpm:84,reference:true},i=>position=i);
 assert.equal(config.bpm,84);assert.equal(config.patterns.length,2);assert.equal(position,8);
});

test('pattern comparison respects rests and nonuniform gaps, with a forgiving bounded tolerance',async()=>{
 const {comparePatternTaps}=await import('../src/core/rhythm-pattern.js'),pattern=[true,false,false,true,true,false,false,true],step=350,start=1000;
 const r=comparePatternTaps([1100,1950,2500,3350],pattern,start,step);
 assert.equal(r.matched,4);assert.equal(r.missing,0);assert.equal(r.extra.length,0);assert.ok(r.tolerance<step/2);
 assert.deepEqual(r.cells.map(c=>c.matched),pattern);
});
test('pattern comparison reports extra and missed sounds without double matching or mutation',async()=>{
 const {comparePatternTaps}=await import('../src/core/rhythm-pattern.js'),pattern=[true,false,true,false,false,false,false,true],input=[1000,1010,1350,3450],copy=[...input];
 const r=comparePatternTaps(input,pattern,1000,350);assert.equal(r.matched,2);assert.equal(r.missing,1);assert.equal(r.extra.length,2);assert.deepEqual(input,copy);assert.equal(r.cells[1].extra,1);
 assert.equal(comparePatternTaps([],pattern,1000,350).tapCount,0);
});
test('workshop migration accepts old saved edits but new completion requires a same-revision attempt',async()=>{
 const {createWorkshop,validWorkshop,workshopReady,workshopFinished}=await import('../src/core/rhythm-pattern.js'),w=createWorkshop();delete w.reproduction;w.edited=true;w.heardRevision=0;
 assert.equal(validWorkshop(w),true);assert.equal(workshopReady(w),true);assert.equal(workshopFinished(w),false);
 w.reproduction={revision:0,tapCount:1,offsets:[100]};assert.equal(workshopFinished(w),true);
 w.reproduction.revision=1;assert.equal(validWorkshop(w),false);w.reproduction={revision:0,tapCount:1,offsets:[NaN]};assert.equal(validWorkshop(w),false);
});
