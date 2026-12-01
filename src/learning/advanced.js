import { SCALES,sequenceScore } from '../core/music-material.js';
import { validateScore,melodyScore } from '../core/score.js';
export const ADVANCED_KINDS=['motif','variation','advanced-rhythm','rhythmic-dictation','melodic-dictation','combined-dictation','two-voices','phrase-creative'];
const pick=(array,r)=>array[Math.floor(r()*array.length)];
export function advancedRhythm(element,r,{beats=4,bpm=84,reference=false}={}){
 const subdivision=element==='triplets'?3:element==='dotted'||element==='syncopation'?4:2,pattern=Array(beats*subdivision).fill(false),durations={};
 for(let beat=0;beat<beats;beat++){
  if(element==='triplets'){for(const position of (beat===0||r()<.65?[0,1,2]:[0]))pattern[beat*3+position]=true;}
  else if(element==='dotted'){const pair=beat===0||r()<.72;pattern[beat*4]=true;durations[beat*4]=pair?.75:1;if(pair){pattern[beat*4+3]=true;durations[beat*4+3]=.25;}}
  else if(element==='syncopation'){const offbeat=pick([2,3],r),slots=beat%2===0?[0,offbeat]:[offbeat];for(const pos of slots){pattern[beat*4+pos]=true;durations[beat*4+pos]=beat%2===0&&pos===offbeat?.7:.2;}}
  else {pattern[beat*2]=r()<.8;if(r()<.55)pattern[beat*2+1]=true;}
 }
 if(!pattern.some(Boolean))pattern[0]=true;
 // Small variations in location, not arbitrary timing jitter, keep the musical grid meaningful.
 if(element==='dotted'&&beats>4&&r()<.5){pattern[beats*4-1]=false;durations[beats*4-4]=1;}
 const beatSeconds=60/bpm,events=pattern.flatMap((on,slot)=>on?[{at:slot/subdivision*beatSeconds,duration:Math.min((beats-slot/subdivision)*beatSeconds,(durations[slot]||.2)*beatSeconds*.9),notes:[67],gain:element==='syncopation'&&slot%4!==0?1:.8,slot}]:[]);
 if(reference)for(let beat=0;beat<beats;beat++)events.push({at:beat*beatSeconds,duration:.06,notes:[48],kind:'click',gain:.28,pulse:true,beat});
 return {pattern,subdivision,beats,bpm,score:validateScore({events:events.sort((a,b)=>a.at-b.at),duration:beats*beatSeconds+.14}),durations};
}
export function makeAdvancedTask(config,r){
 const root=pick([57,59,60,62,64],r),scale=(SCALES[config.scale]||SCALES.major).steps.map(n=>root+n),base={options:[],answer:null,material:config.kind,config,prompt:'Послухай і відтвори.',help:'Спочатку утримай опору й пульс, потім відновлюй невеликі частини зразка.',explanation:'Порівняй порядок звуків та місця початку ударів.'};
 if(config.kind==='advanced-rhythm'||config.kind==='rhythmic-dictation'){
  const element=config.element||pick(config.elements||['eighths','syncopation','dotted','triplets'],r),material=advancedRhythm(element,r,{beats:config.beats||4,bpm:config.bpm||84,reference:true});
  return {...base,...material,kind:config.kind==='rhythmic-dictation'?'rhythm-write':'rhythm',prompt:config.kind==='rhythmic-dictation'?'Запиши почуті удари й паузи.':'Послухай і повтори ритмічний малюнок.',help:`Почуй рівні долі орієнтира. Одна доля поділена на ${material.subdivision} рівні частини. ${element==='triplets'?'У тріолі три рівні частини займають одну долю.':element==='dotted'?'Довгий і короткий проміжки співвідносяться як 3:1.':element==='syncopation'?'Виразний звук може починатися між долями й тривати через наступну долю.':'Порожня позиція не починає нового удару.'}`,explanation:element==='triplets'?'Кожна трійка рівних позицій займає одну долю.':element==='dotted'?'Довгий проміжок має три частини, короткий — одну.':'Пульс залишається рівним, а початки звуків розташовуються відносно нього.',element};
 }
 if(config.kind==='phrase-creative')return {...base,kind:'creative',tool:'phrase',keys:scale,anchor:root,notation:true,maxNotes:16,targetBeats:config.beats||4,score:sequenceScore([{midi:scale[0],beats:1},{midi:scale[2],beats:1},{midi:scale[1],beats:1},{midi:scale[0],beats:1}]),prompt:`Створи фразу на ${config.beats||4} долі.`,help:'Обери тривалість для нової ноти. Створи принаймні три звуки, заповни заданий час і послухай цілу фразу.',explanation:'Повторення, паузи в русі й повернення опори допомагають організувати фразу.'};
 if(config.kind==='two-voices'){
  const length=config.length||4,upper=[0,...Array.from({length:length-1},()=>pick([1,2,3,4],r))].map(i=>scale[i]),lower=[0,...Array.from({length:length-1},()=>pick([0,1,3,4],r))].map(i=>scale[i]-12),focus=config.voice||pick(['upper','lower'],r),target=focus==='upper'?upper:lower;
  const events=upper.flatMap((n,i)=>[{at:i*.7,duration:.55,notes:[n],gain:.85},{at:i*.7,duration:.6,notes:[lower[i]],gain:.75}]);
  return {...base,kind:'keyboard',keys:focus==='upper'?scale:scale.map(n=>n-12),anchor:target[0],target,fullSequence:target,score:validateScore({events,duration:(length-1)*.7+.8}),soloScore:melodyScore(target),voice:focus,prompt:`Відтвори ${focus==='upper'?'верхній':'нижній'} голос.`,help:`Зосередься на ${focus==='upper'?'вищому':'нижчому'} регістрі. Не намагайся запам’ятати обидві лінії одночасно. Окреме прослуховування голосу доступне як добровільна допомога.`,explanation:`Потрібно відтворити тільки ${focus==='upper'?'верхню':'нижню'} незалежну лінію.`};
 }
 const length=config.length||(config.kind==='motif'?6:config.kind==='variation'?3:5),degrees=[0,...Array.from({length:length-2},()=>pick([0,1,2,3,4,5,6],r)),0],notes=degrees.map(n=>scale[n]);
 if(config.kind==='variation'){
  const original=[0,pick([1,2],r),pick([2,3],r)],shift=pick([1,2],r),changed=original.map(i=>scale[i+shift]),first=melodyScore(original.map(i=>scale[i]));
  const second=melodyScore(changed),events=[...first.events,...second.events.map(e=>({...e,at:e.at+first.duration+.5}))];
  return {...base,kind:'keyboard',keys:scale,anchor:root,target:changed,fullSequence:changed,score:validateScore({events,duration:first.duration+.5+second.duration}),prompt:'Повтори змінений мотив, який звучить другим.',explanation:'Мотив зберіг напрям, але його звуки перемістилися по гамі.'};
 }
 if(config.kind==='combined-dictation'){
  const durations=pick([[1,.5,.5,1,1],[.5,.5,1,1,1],[1,1,.5,.5,1]],r),target=notes.slice(0,5);
  return {...base,kind:'notation',notation:true,keys:scale,anchor:root,target,targetDurations:durations,fullSequence:target,score:validateScore(sequenceScore(target.map((midi,i)=>({midi,beats:durations[i]})))),prompt:'Віднови звуки й тривалості фрази.',help:'Одна доля — один крок пульсу. Половина долі займає вдвічі менше часу. Обирай тривалість перед додаванням кожного звука; її можна змінити після введення.',explanation:'Порівняй і висоти, і тривалості — разом вони утворюють почуту фразу.'};
 }
 const target=config.kind==='motif'?notes.slice(Math.floor(notes.length/2)):notes;
 return {...base,kind:'keyboard',keys:scale,anchor:root,target,fullSequence:notes,score:melodyScore(notes,{duration:.4,spacing:.6}),prompt:config.kind==='motif'?'Доповни другу половину музичної фрази.':'Запиши мелодію на слух клавішами.',prefix:config.kind==='motif'?notes.slice(0,Math.floor(notes.length/2)):null,explanation:config.kind==='motif'?'Короткий мотив входить до більшої фрази; тут потрібно відтворити її другу половину.':'Утримуй зв’язки між звуками, а не назви абсолютних висот.'};
}
