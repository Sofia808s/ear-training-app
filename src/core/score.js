export function validateScore(score){
 if(!score||!Array.isArray(score.events)||!score.events.length||score.events.length>256||!Number.isFinite(score.duration)||score.duration<=0||score.duration>120)throw Error('Некоректна музична послідовність.');
 for(const e of score.events)if(!Number.isFinite(e.at)||e.at<0||!Number.isFinite(e.duration)||e.duration<.04||e.at+e.duration>score.duration+.00001||!Array.isArray(e.notes)||!e.notes.length||e.notes.length>8||!e.notes.every(n=>Number.isInteger(n)&&n>=21&&n<=108)||!Number.isFinite(e.gain??1)||(e.gain??1)<0||(e.gain??1)>1||e.velocity!==undefined&&(!Number.isFinite(e.velocity)||e.velocity<0||e.velocity>1)||e.offset!==undefined&&(!Number.isFinite(e.offset)||e.offset<0))throw Error('Некоректна звукова подія.');
 return score;
}
export function melodyScore(notes,{duration=.48,spacing=.7}={}){return validateScore({events:notes.map((n,i)=>({at:i*spacing,duration,notes:[n]})),duration:(notes.length-1)*spacing+duration+.15});}
export function chordScore(notes){return validateScore({events:[{at:0,duration:1.15,notes}],duration:1.4});}
// Provider contract: a preloaded instrument synchronously returns source/gain and its linear envelope.
// A future licensed AudioBuffer instrument can implement it without changing tasks or transport.
export function synthNote({context,output,midi,start,duration,peak,click=false}){
 const gain=context.createGain(),osc=context.createOscillator(),envelope={toneSeconds:duration,attackSeconds:Math.min(.025,duration*.15),releaseSeconds:Math.min(.09,duration*.4),toneGain:peak};
 osc.type=click?'sine':'triangle';osc.frequency.setValueAtTime(click?900:440*2**((midi-69)/12),start);
 gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(peak,start+envelope.attackSeconds);gain.gain.setValueAtTime(peak,start+duration-envelope.releaseSeconds);gain.gain.linearRampToValueAtTime(0,start+duration);osc.connect(gain);gain.connect(output);osc.start(start);osc.stop(start+duration+.01);
 return {osc,gain,start,envelope};
}

// Shared by the live engine and real OfflineAudioContext verification.
export function scorePolyphony(score){return Math.max(1,...score.events.map(e=>score.events.filter(x=>x.at<=e.at&&x.at+x.duration>e.at).reduce((sum,x)=>sum+x.notes.length,0)));}
export function scheduleScore(context,output,score,{provider=synthNote,start=0,cycle=0,onVoice=()=>{}}={}){
 const polyphony=scorePolyphony(score),nodes=[];
 for(const event of score.events)for(const midi of event.notes){const node=provider({context,output,midi,start:start+cycle*score.duration+event.at,duration:event.duration,peak:.65/polyphony*(event.gain??1),velocity:event.velocity??Math.sqrt(event.gain??1)*.72,offset:event.offset||0,click:event.kind==='click'});nodes.push(node);onVoice(node);}return nodes;
}
