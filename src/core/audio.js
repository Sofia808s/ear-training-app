import { frequency } from './music.js';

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
class LessonAudio{
 constructor(config){this.config=config;this.context=null;this.nodes=new Set();this.version=0;this.frame=0;this.resolve=null;this.busy=false;}
 async prepare(){if(!this.context||this.context.state==='closed'){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Цей браузер не підтримує звук уроку.');this.context=new C();this.output=this.context.createGain();this.output.gain.value=this.config.volume;this.output.connect(this.context.destination);}if(this.context.state==='suspended')await this.context.resume();if(this.context.state!=='running')throw Error('Звук призупинено. Натисни «Послухати» ще раз.');return this.context;}
 stop(){
  this.version++;cancelAnimationFrame(this.frame);const ctx=this.context;
  if(ctx)for(const node of this.nodes){
   const now=ctx.currentTime,gain=node.gain.gain;
   try{
    if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(now);
    else{const held=envelopeValue(node.envelope,node.start,now);gain.cancelScheduledValues(now);gain.setValueAtTime(held,now);}
    gain.linearRampToValueAtTime(0,now+this.config.stopTailSeconds);
   }finally{try{node.osc.stop(now+this.config.stopTailSeconds);}catch{}}
  }
  this.nodes.clear();this.busy=false;if(this.resolve){this.resolve(false);this.resolve=null;}
 }
 async play(midis,onPosition=()=>{},onStarted=()=>{}){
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
export { LessonAudio, envelopeValue };
