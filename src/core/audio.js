import { validateScore, synthNote, scheduleScore } from './score.js';
import { frequency } from './music.js';
import { outputClock, performanceAt } from './audio-timing.js';
import { RHYTHM } from './rhythm.js';
import { patternSequence } from './rhythm-pattern.js';
import { audioStatus, playbackLog } from './playback-status.js';

// The known linear envelope also provides a precise fallback for browsers without
// cancelAndHoldAtTime. Its value is evaluated BEFORE replacing automation.
function envelopeValue(config,start,time){
 const elapsed=time-start;
 if(elapsed<=0||elapsed>=config.toneSeconds)return 0;
 if(elapsed<config.attackSeconds)return config.toneGain*elapsed/config.attackSeconds;
 const releaseStart=config.toneSeconds-config.releaseSeconds;
 if(elapsed<=releaseStart)return config.toneGain;
 return config.toneGain*(config.toneSeconds-elapsed)/config.releaseSeconds;
}
function linearRampValue(ramp,time,fallback=1){if(!ramp)return fallback;const t=Math.max(0,Math.min(1,(time-ramp.start)/(ramp.end-ramp.start)));return ramp.from+(ramp.to-ramp.from)*t;}
function nodeGainAt(node,time){return node.releaseRamp?linearRampValue(node.releaseRamp,time,0):envelopeValue(node.envelope,node.start,time);}
class LessonAudio{
 constructor(config){this.config=config;this.context=null;this.nodes=new Set();this.version=0;this.frame=0;this.resolve=null;this.busy=false;}
 setVolume(value){if(!Number.isFinite(value)||(value!==0&&value<.05)||value>.8)throw Error('Invalid volume');this.config={...this.config,volume:value};if(this.output){const g=this.output.gain,now=this.context.currentTime;if(g.setTargetAtTime)g.setTargetAtTime(value,now,.03);else g.setValueAtTime(value,now);}}
 async prepare(){if(!this.context||this.context.state==='closed'){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Цей браузер не підтримує звук уроку.');this.context=new C({latencyHint:'interactive'});this.liveBus=null;this.liveOutput=null;this.output=this.context.createGain();this.output.gain.value=this.config.volume;this.output.connect(this.context.destination);const owned=this.context;owned.addEventListener?.('statechange',()=>{if(owned===this.context&&owned.state!=='running')this.stop();});}if(['suspended','interrupted'].includes(this.context.state))await this.context.resume();if(this.context.state!=='running')throw Error('Звук призупинено. Натисни «Послухати» ще раз.');return this.context;}
 stop(){
  if(playbackLog.enabled)playbackLog.record({kind:'stopped',token:this.version,visualT:performance.now()});
  this.version++;cancelAnimationFrame(this.frame);audioStatus.emit('idle');const ctx=this.context;
  if(ctx)for(const node of this.nodes){
   const now=ctx.currentTime,gain=node.gain.gain;this.stopUntil=Math.max(this.stopUntil||0,now+this.config.stopTailSeconds);
   try{
    if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now);
    else{const held=nodeGainAt(node,now);gain.cancelScheduledValues(now);gain.setValueAtTime(held,now);}
    gain.linearRampToValueAtTime(0,now+this.config.stopTailSeconds);
   }finally{try{node.osc.stop(now+this.config.stopTailSeconds);}catch{}}
  }
  if(this.liveBus){this.liveBus.retired=true;if(!this.liveBus.voices)this.liveBus.output.disconnect();this.liveBus=null;this.liveOutput=null;}this.nodes.clear();this.liveVoices?.clear();this.busy=false;if(this.resolve){this.resolve(false);this.resolve=null;}
 }
 async playPulse({offsets,durationSeconds},onFrame=()=>{},onSchedule=()=>{}){
  if(!Array.isArray(offsets)||!offsets.length||offsets.some((x,i)=>!Number.isFinite(x)||x<0||(i&&x<=offsets[i-1]))||!Number.isFinite(durationSeconds)||durationSeconds<offsets.at(-1)+RHYTHM.clickSeconds)throw Error('Некоректний звуковий приклад.');
  this.stop();const version=this.version,ctx=await this.prepare();if(version!==this.version)return false;
  const start=ctx.currentTime+RHYTHM.startLeadSeconds,clock=outputClock(ctx),audibleTimes=offsets.map(x=>performanceAt(clock,start+x)),end=performanceAt(clock,start+durationSeconds);
  const envelope={toneSeconds:RHYTHM.clickSeconds,attackSeconds:.004,releaseSeconds:.06,toneGain:.36};
  for(const offset of offsets){const t=start+offset,g=ctx.createGain(),osc=ctx.createOscillator();osc.type='sine';osc.frequency.setValueAtTime(900,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(envelope.toneGain,t+envelope.attackSeconds);g.gain.setValueAtTime(envelope.toneGain,t+envelope.toneSeconds-envelope.releaseSeconds);g.gain.linearRampToValueAtTime(0,t+envelope.toneSeconds);osc.connect(g);g.connect(this.output);const node={osc,gain:g,start:t,envelope};this.nodes.add(node);osc.onended=()=>{this.nodes.delete(node);osc.disconnect();g.disconnect();};osc.start(t);osc.stop(t+envelope.toneSeconds+.01);}
  this.busy=true;onSchedule({startPerformanceTime:performanceAt(clock,start),audibleTimes,endPerformanceTime:end,clockSource:clock.source});
  return new Promise(resolve=>{this.resolve=resolve;let previousFrame=performance.now();const tick=()=>{if(version!==this.version)return;if(ctx.state!=='running'){this.stop();return;}const now=performance.now();let index=-1;for(let i=0;i<audibleTimes.length;i++)if(now>=audibleTimes[i]&&now<audibleTimes[i]+RHYTHM.visualSeconds*1000)index=i;const gap=now-previousFrame;previousFrame=now;onFrame({now,index,gap});if(version!==this.version)return;if(now>=end){this.busy=false;this.resolve=null;onFrame({now,index:-1});resolve(true);return;}this.frame=requestAnimationFrame(tick);};tick();});
 }
 async playPattern({patterns,bpm,reference=true},onFrame=()=>{}){
  const sequence=patternSequence(patterns,bpm,reference);
  this.stop();const version=this.version,ctx=await this.prepare();if(version!==this.version)return false;
  const start=ctx.currentTime+RHYTHM.startLeadSeconds,clock=outputClock(ctx),startTime=performanceAt(clock,start),endTime=performanceAt(clock,start+sequence.durationSeconds);
  for(const event of sequence.events){
   const t=start+event.offset,g=ctx.createGain(),osc=ctx.createOscillator();
   const envelope=event.voice==='pulse'?{toneSeconds:.055,attackSeconds:.004,releaseSeconds:.04,toneGain:.18}:{toneSeconds:.12,attackSeconds:.006,releaseSeconds:.09,toneGain:.32};
   osc.type=event.voice==='pulse'?'sine':'triangle';osc.frequency.setValueAtTime(event.voice==='pulse'?900:330,t);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(envelope.toneGain,t+envelope.attackSeconds);g.gain.setValueAtTime(envelope.toneGain,t+envelope.toneSeconds-envelope.releaseSeconds);g.gain.linearRampToValueAtTime(0,t+envelope.toneSeconds);
   osc.connect(g);g.connect(this.output);const node={osc,gain:g,start:t,envelope};this.nodes.add(node);osc.onended=()=>{this.nodes.delete(node);osc.disconnect();g.disconnect();};osc.start(t);osc.stop(t+envelope.toneSeconds+.01);
  }
  this.busy=true;
  return new Promise(resolve=>{this.resolve=resolve;const tick=()=>{
   if(version!==this.version)return;if(ctx.state!=='running'){this.stop();return;}
   const now=performance.now(),elapsed=(now-startTime)/1000,index=elapsed<0||now>=endTime?-1:Math.min(sequence.positions-1,Math.floor(elapsed/sequence.stepSeconds));
   const sound=sequence.events.some(event=>elapsed>=event.offset&&elapsed<event.offset+.11);
   onFrame({now,index,sound});if(version!==this.version)return;
   if(now>=endTime){this.busy=false;this.resolve=null;resolve(true);return;}this.frame=requestAnimationFrame(tick);
  };tick();});
 }
 async prepareInstrument(context,requests){const provider=this.instrumentProvider;return provider?.prepare?provider.prepare(context,requests):provider||synthNote;}
 async preload(midis,{velocities=[.72]}={}){const ctx=await this.prepare();return this.prepareInstrument(ctx,midis.flatMap(midi=>velocities.map(velocity=>({midi,velocity}))));}
 updateLiveMix(context){if(!this.liveOutput||context!==this.context)return;const bound=[...this.nodes].filter(n=>n.live).reduce((sum,n)=>sum+(n.maxAmplitude??n.envelope.toneGain),0),target=Math.min(1,1/Math.max(1,bound)),p=this.liveOutput.gain,now=context.currentTime,held=linearRampValue(this.liveRamp,now,this.liveMix??1);if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);else{p.cancelScheduledValues(now);p.setValueAtTime(held,now);}p.linearRampToValueAtTime(target,now+.003);this.liveRamp={start:now,end:now+.003,from:held,to:target};this.liveMix=target;}
 setInstrument(provider){if(provider!==null&&typeof provider!=='function')throw Error('Некоректний інструмент.');this.stop();this.instrumentProvider=provider;}
 async noteOn(midi,voiceId=String(midi),{velocity=.85,duration=30,onEnded=()=>{}}={}){
  if(!Number.isFinite(velocity)||velocity<0||velocity>1)throw Error('Некоректна динаміка.');
  if(!Number.isInteger(midi)||midi<21||midi>108)throw Error('Некоректна нота.');
  if(this.busy)this.stop();this.liveVoices??=new Map();if(this.liveVoices.has(voiceId)||this.liveVoices.size>=16)return false;
  const version=this.version,reservation={pending:true};this.liveVoices.set(voiceId,reservation);
  try{const ctx=await this.prepare();if(version!==this.version||this.liveVoices.get(voiceId)!==reservation)return false;
   const provider=await this.prepareInstrument(ctx,[{midi,velocity}]);if(version!==this.version||this.liveVoices.get(voiceId)!==reservation||ctx.state!=='running')return false;if(!this.liveOutput){this.liveOutput=ctx.createGain();this.liveOutput.gain.value=1;this.liveOutput.connect(this.output);this.liveMix=1;this.liveRamp=null;this.liveBus={output:this.liveOutput,voices:0,retired:false};}const node=provider({context:ctx,output:this.liveOutput,midi,start:Math.max(ctx.currentTime+.005,(this.stopUntil||0)+.003),duration:Math.max(.1,Math.min(30,duration)),peak:.25*Math.max(0,Math.min(1,velocity)),velocity});node.live=true;node.liveBus=this.liveBus;node.liveBus.voices++;
   this.nodes.add(node);this.updateLiveMix(ctx);this.liveVoices.set(voiceId,node);node.osc.onended=()=>{this.nodes.delete(node);if(this.liveVoices.get(voiceId)===node)this.liveVoices.delete(voiceId);node.osc.disconnect();node.gain.disconnect();node.liveBus.voices--;if(node.liveBus.retired&&!node.liveBus.voices)node.liveBus.output.disconnect();this.updateLiveMix(ctx);onEnded();};return true;
  }catch(error){if(this.liveVoices.get(voiceId)===reservation)this.liveVoices.delete(voiceId);throw error;}
 }
 noteOff(voiceId){const node=this.liveVoices?.get(voiceId);this.liveVoices?.delete(voiceId);if(!node||node.pending)return;const now=this.context.currentTime,gain=node.gain.gain;
  const held=nodeGainAt(node,now);if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now);else{gain.cancelScheduledValues(now);gain.setValueAtTime(held,now);}gain.linearRampToValueAtTime(0,now+.09);node.releaseRamp={start:now,end:now+.09,from:held,to:0};try{node.osc.stop(now+.1);}catch{}
 }

 // ---- V6.1 music transport bridge (src/music/transport.js) ------------------------------
 // The music transport is not a second engine: it plays through this context, this output,
 // this instrument and this voice registry, so stop() silences it like any other playback.

 /** Stops whatever plays, prepares the shared context and returns a playback ticket. */
 async claimChannel(){
  this.stop();
  const version=this.version;
  const context=await this.prepare();
  if(version!==this.version)return null;
  this.busy=true;
  return {context,version};
 }

 /** True while the ticket from claimChannel() is still the current playback. */
 ownsChannel(version){return version===this.version;}

 /** Registers a voice created by the transport so stop() fades and releases it. */
 adoptVoice(node){
  this.nodes.add(node);
  node.osc.onended=()=>{this.nodes.delete(node);node.osc.disconnect();node.gain.disconnect();};
 }

 playLoop(score,onFrame=()=>{}){return this.playScore({...score,loop:true},onFrame);}
 async playScore(score,onFrame=()=>{},onSchedule=()=>{},{leadSeconds=RHYTHM.startLeadSeconds}={}){
  if(!Number.isFinite(leadSeconds)||leadSeconds<.005||leadSeconds>1)throw Error('Некоректна затримка запуску.');
  validateScore(score);this.stop();const version=this.version;audioStatus.emit('preparing');let ctx,provider;
  try{ctx=await this.prepare();if(version!==this.version)return false;provider=await this.prepareInstrument(ctx,score.events.flatMap(e=>e.notes.map(midi=>({midi,velocity:e.velocity??Math.sqrt(e.gain??1)*.72,click:e.kind==='click'}))));}
  catch(error){if(version===this.version)audioStatus.emit('idle');throw error;}
  if(version!==this.version)return false;
  const start=Math.max(ctx.currentTime+leadSeconds,(this.stopUntil||0)+.003),clock=outputClock(ctx),startTime=performanceAt(clock,start),end=performanceAt(clock,start+score.duration);
  const scheduleCycle=cycle=>scheduleScore(ctx,this.output,score,{provider,start,cycle,onVoice:node=>{this.nodes.add(node);node.osc.onended=()=>{this.nodes.delete(node);node.osc.disconnect();node.gain.disconnect();};}});
  let scheduled=score.loop?3:1;try{for(let i=0;i<scheduled;i++)scheduleCycle(i);}catch(error){this.stop();throw error;}
  this.busy=true;audioStatus.emit('playing');onSchedule({startPerformanceTime:startTime,endPerformanceTime:end});
  if(playbackLog.enabled&&!score.loop)score.events.forEach((e,i)=>playbackLog.record({kind:'scheduled',token:version,eventId:i,scheduledT:startTime+e.at*1000}));
  let frames=0;const shown=new Set();
  return new Promise(resolve=>{this.resolve=resolve;let previous=performance.now();const tick=()=>{
   if(version!==this.version)return;if(ctx.state!=='running'){this.stop();return;}
   const now=performance.now(),totalElapsed=(now-startTime)/1000,gap=now-previous;previous=now;
   if(score.loop&&gap>1000){this.stop();return;}
   if(score.loop){const need=Math.floor(Math.max(0,totalElapsed)/score.duration)+3;try{while(scheduled<need)scheduleCycle(scheduled++);}catch{this.stop();return;}}
   const elapsed=score.loop&&totalElapsed>=0?totalElapsed%score.duration:totalElapsed,active=score.events.flatMap((e,i)=>elapsed>=e.at&&elapsed<e.at+e.duration?[i]:[]);
   frames++;if(playbackLog.enabled&&!score.loop)for(const i of active)if(!shown.has(i)){shown.add(i);playbackLog.record({kind:'shown',token:version,eventId:i,visualT:now,frame:frames});}
   onFrame({now,active,index:active[0]??-1,gap,elapsed,cycle:Math.max(0,Math.floor(totalElapsed/score.duration))});if(version!==this.version)return;
   if(!score.loop&&now>=end){this.resolve=null;this.busy=false;audioStatus.emit('idle');onFrame({now,active:[],index:-1,gap:0,elapsed:score.duration});resolve(true);return;}this.frame=requestAnimationFrame(tick);
  };tick();});
 }
 async play(midis,onPosition=()=>{},onStarted=()=>{},{leadSeconds}={}){
  if(this.instrumentProvider){const c=this.config,spacing=c.toneSeconds+c.gapSeconds,score={events:midis.map((midi,i)=>({at:i*spacing,duration:c.toneSeconds,notes:[midi],velocity:.72})),duration:(midis.length-1)*spacing+c.toneSeconds};let began=false,previous=-2;return this.playScore(score,frame=>{if(frame.elapsed>=0&&!began){began=true;onStarted();}if(frame.index!==previous){onPosition(frame.index);previous=frame.index;}},undefined,{leadSeconds:leadSeconds??c.startLeadSeconds});}
  this.stop();const version=this.version;const ctx=await this.prepare();if(version!==this.version)return false;

  this.busy=true;const c={...this.config},start=ctx.currentTime+c.startLeadSeconds,spacing=c.toneSeconds+c.gapSeconds;
  midis.forEach((midi,i)=>{
   const t=start+i*spacing,g=ctx.createGain(),osc=ctx.createOscillator();
   const real=new Float32Array([0,1,.12,.035]),imag=new Float32Array(4);
   osc.setPeriodicWave(ctx.createPeriodicWave(real,imag));osc.frequency.setValueAtTime(frequency(midi),t);
   g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(c.toneGain,t+c.attackSeconds);g.gain.setValueAtTime(c.toneGain,t+c.toneSeconds-c.releaseSeconds);g.gain.linearRampToValueAtTime(0,t+c.toneSeconds);
   osc.connect(g);g.connect(this.output);const node={osc,gain:g,start:t,envelope:c};this.nodes.add(node);
   osc.onended=()=>{this.nodes.delete(node);osc.disconnect();g.disconnect();};osc.start(t);osc.stop(t+c.toneSeconds+c.stopPaddingSeconds);
  });
  const end=start+(midis.length-1)*spacing+c.toneSeconds;
  return new Promise(resolve=>{
   this.resolve=resolve;let previous=-2,started=false;
   const tick=()=>{
    if(version!==this.version)return;const elapsed=ctx.currentTime-start;
    if(elapsed>=0&&!started){started=true;onStarted();}
    let index=elapsed<0?-1:Math.floor(elapsed/spacing);if(index>=midis.length||elapsed-index*spacing>=c.toneSeconds)index=-1;
    if(index!==previous){onPosition(index);previous=index;}
    if(ctx.currentTime>=end){this.busy=false;this.resolve=null;onPosition(-1);resolve(true);return;}
    this.frame=requestAnimationFrame(tick);
   };tick();
  });
 }
}
export { LessonAudio, envelopeValue, linearRampValue };
