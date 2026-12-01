// Times are milliseconds on the performance clock unless explicitly named seconds.
export const RHYTHM = Object.freeze({minBpm:60,maxBpm:112,clickSeconds:.075,visualSeconds:.11,startLeadSeconds:.18,minimumTaps:3,tempoTolerance:.18,stabilityTolerance:.18,phaseTolerance:.36,matchWindow:.48});
export function beatMilliseconds(bpm){if(!Number.isFinite(bpm)||bpm<RHYTHM.minBpm||bpm>RHYTHM.maxBpm)throw Error('Недопустимий темп');return 60000/bpm;}
export function pulseOffsets(bpm,beats=6){if(!Number.isInteger(beats)||beats<2||beats>32)throw Error('Недопустима кількість ударів');const step=beatMilliseconds(bpm)/1000;return Array.from({length:beats},(_,i)=>i*step);}
function shuffle(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function generatePulseComparison(rng=Math.random){const bpm=[72,80,88,96][Math.floor(rng()*4)],equal=pulseOffsets(bpm),step=60/bpm;
 // Same count, first/last onset and mean tempo: neither duration nor timbre identifies the answer.
 const changes=shuffle([.36,-.32,.30,-.38,.04],rng),unequal=[0];for(const change of changes)unequal.push(unequal.at(-1)+step*(1+change));
 const answer=rng()<.5?0:1;return {bpm,answer,examples:answer===0?[equal,unequal]:[unequal,equal]};}
export function createPulseSession(rng=Math.random){return {demos:[72,104],comparisons:[generatePulseComparison(rng),generatePulseComparison(rng)],together:shuffle([72,96],rng),continuation:shuffle([72,84,96],rng)};}
export function eventTime(timestamp,now){return Number.isFinite(timestamp)&&timestamp>=0&&timestamp<=now+2&&now-timestamp<60000?timestamp:now;}
export function acceptTap(taps,time,beat){return Number.isFinite(time)&&(!taps.length||time-taps.at(-1)>=Math.min(140,beat*.18));}
function mean(a){return a.reduce((s,x)=>s+x,0)/a.length;}
function median(a){a=[...a].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;}
export function analyzeTaps(taps,targets,interval){
 if(!Number.isFinite(interval)||interval<=0||!targets.length)throw Error('Недопустимий еталон');
 const clean=[];for(const time of [...taps].filter(Number.isFinite).sort((a,b)=>a-b))if(acceptTap(clean,time,interval))clean.push(time);
 const bias=clean.length?median(clean.map(time=>time-targets[0]-Math.round((time-targets[0])/interval)*interval)):0;
 const matched=new Map();for(const raw of clean){const time=raw-bias,k=Math.round((time-targets[0])/interval);if(k<0||k>=targets.length)continue;const error=time-targets[k];if(Math.abs(error)>interval*RHYTHM.matchWindow)continue;if(!matched.has(k)||Math.abs(error)<Math.abs(matched.get(k)))matched.set(k,error);}
 const gaps=clean.slice(1).map((t,i)=>t-clean[i]);
 // A skipped beat is not mistaken for a slower tempo. Missing taps are reported separately.
 const normalized=gaps.map(gap=>{const steps=Math.max(1,Math.round(gap/interval));return steps<=3&&Math.abs(gap/steps-interval)<=interval*.22?gap/steps:gap;});
 const average=normalized.length?mean(normalized):null,cv=average?Math.sqrt(mean(normalized.map(x=>(x-average)**2)))/average:null;
 const missing=targets.length-matched.size,extra=clean.length-matched.size,phase=matched.size?Math.abs(bias)/interval:null;
 let slope=0,r2=0;if(normalized.length>=3){const xs=normalized.map((_,i)=>i),mx=mean(xs),my=mean(normalized),xx=xs.reduce((s,x)=>s+(x-mx)**2,0),xy=xs.reduce((s,x,i)=>s+(x-mx)*(normalized[i]-my),0),yy=normalized.reduce((s,y)=>s+(y-my)**2,0);slope=xy/xx;r2=yy?xy*xy/(xx*yy):0;}
 const drift=normalized.length>1?slope*(normalized.length-1)/interval:0;
 let kind='steady';if(clean.length<RHYTHM.minimumTaps)kind='insufficient';else if(r2>=.45&&drift<-.12)kind='accelerating';else if(r2>=.45&&drift>.12)kind='slowing';else if(average<interval*(1-RHYTHM.tempoTolerance))kind='fast';else if(average>interval*(1+RHYTHM.tempoTolerance))kind='slow';else if(cv>RHYTHM.stabilityTolerance)kind='uneven';else if((phase===null||phase>RHYTHM.phaseTolerance)&&clean.length>=targets.length-1)kind='phase';else if(missing>=2||extra>=2)kind='missed';
 const messages={steady:'Ти добре тримаєш рівномірний пульс.',insufficient:'Спробуй відстукати щонайменше три удари, щоб ми могли порівняти проміжки.',missed:'Кілька ударів пропущено або додано. Спробуй відстукувати кожен удар пульсу.',accelerating:'Удари поступово прискорюються. Спробуй не поспішати.',slowing:'Удари поступово сповільнюються. Спробуй утримувати початковий темп.',fast:'Спробуй трохи сповільнитися: твій пульс швидший за зразок.',slow:'Спробуй трохи прискоритися: твій пульс повільніший за зразок.',uneven:'Спробуй зберігати однакові проміжки між ударами.',phase:'Проміжки вже рівні. Спробуй почати саме на наступному ударі почутого пульсу.'};
 return {kind,good:kind==='steady'||kind==='phase',message:messages[kind],tapCount:clean.length,matched:matched.size,expected:targets.length,missing,extra,meanInterval:average,variation:cv,phaseRatio:phase,constantOffset:bias,drift,r2};
}
