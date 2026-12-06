import {clip,concat,line,tonalPhrase,inversionNotes,shuffle,rng,PACKAGES} from './material.js';
const labels={thirds:[['3','Мала терція'],['4','Велика терція']],'chord-inversions':[['0','Основний вид'],['1','Перше обернення'],['2','Друге обернення']]};
const task=(title,score,answer,options,extra={})=>({type:'choice',title,score,answer,options,...extra});
const options=entries=>entries.map(([id,label])=>({id,label}));
export function guided(id){
 if(id==='feel-pulse')return [{type:'tap',title:'Відстукай 8 рівних долей разом зі звуком.',bpm:80,count:8,visual:true},{type:'tap',title:'Тримай пульс на слух — без світлової опори.',bpm:72,count:8,visual:false},{type:'tap',title:'Продовж 4 долі у тиші.',bpm:80,count:4,silent:true,visual:false}];
 if(id==='thirds')return [[62,65],[67,71],[65,68]].map((ns,i)=>task('Яка відстань між двома звуками?',line(ns),String(ns[1]-ns[0]),options(labels[id]),{support:i===0?'graphic':i===1?'named':'optional',references:[{label:'Мала терція',score:line([60,63]),notes:[60,63]},{label:'Велика терція',score:line([60,64]),notes:[60,64]}],notes:ns}));
 if(id==='tonic')return [60,62,65].map((root,i)=>{const ns=[0,4,7,5,2].map(n=>root+n);return task(i===1?'Уяви повернення. Який звук є тонікою?':'Який звук повертає до тональної опори?',tonalPhrase(root,ns),'0',[],{type:'candidates',root,notes:ns,silence:i===1?2:0,candidates:[root,root+4].map(n=>tonalPhrase(root,[...ns,n])),support:['comparison','imagine','find'][i]});});
 if(id==='chord-inversions'){
  const all=[0,1,2].map(i=>inversionNotes(60,i)),refs=all.map((n,i)=>({label:labels[id][i][1],score:line(n,{simultaneous:true,duration:2}),notes:n}));
  return [
   task('Послухай терцію та чисту кварту.',clip(id,'inversion_quarta_compare'),'heard',[{id:'heard',label:'Чую різницю'}],{reveal:true,part:1,intervalCompare:true,notes:[60,64,60,65]}),
   ...all.map((ns,i)=>task('Де чиста кварта між сусідніми звуками?',line(ns,{spacing:.75,duration:.65}),['none','top','bottom'][i],options([['none','Немає'],['top','Вгорі'],['bottom','Внизу']]),{reveal:true,part:1,notes:ns})),
   task('Порівняй: кварта переходить згори вниз.',concat([line(all[1],{spacing:.75,duration:.65}),line(all[2],{spacing:.75,duration:.65})]),'heard',[{id:'heard',label:'Порівняно'}],{part:2,reveal:true,notes:all[1],accent:true}),
   ...all.map(ns=>task('Почуй ті самі звуки разом.',concat([line(ns,{spacing:.75,duration:.65}),line(ns,{simultaneous:true,duration:2})]),'heard',[{id:'heard',label:'Чую обидва звучання'}],{part:3,reveal:true,notes:ns})),
   task('Яке розташування чуєш?',line([62,65,70],{simultaneous:true,duration:2}),'1',options(labels[id]),{part:4,references:refs,notes:[62,65,70]})
  ].map(t=>t.accent?{...t,score:{...t.score,events:t.score.events.map(e=>({...e,velocity:e.notes.some(n=>n===67||n===72)?85/127:68/127}))}}:t);
 }
 if(id==='melodic-dictation')return [task('Який контур відповідає фразі?',line([60,62,64,62]),'0',[],{type:'candidates',candidates:[line([60,62,64,62]),line([60,62,60,62])],notes:[60,62,64,62],contours:[[60,62,64,62],[60,62,60,62]]}),task('Який звук пропущено?',line([60,62,64,65]),'0',[],{type:'candidates',notes:[60,62,64,65],missingNote:2,candidates:[line([60,62,64,65]),line([60,62,65,65])]}),{type:'input',title:'Віднови три звуки після заданого Ре4.',notes:[62,64,65,64],score:line([62,64,65,64]),answer:[64,65,64]}];
}
export function independent(id,s){return s.items.map((item,i)=>{
 if(id==='feel-pulse'){if(item.kind==='choice')return {type:'candidates',title:'Яка послідовність рівномірна?',candidates:item.order.map(k=>clip(id,k)),answer:String(item.order.indexOf('steady')),skipOriginal:true};return {...item,type:'tap',title:item.phrase?'Відстукай 8 долей усередині музичної фрази.':'Почуй відлік і продовж пульс у тиші.',visual:false};}
 if(id==='thirds'||id==='chord-inversions')return {...item,type:'choice',title:id==='thirds'?'Яку терцію чуєш?':'Яке розташування тризвуку чуєш?',options:options(labels[id])};
 if(id==='tonic')return {...item,type:'candidates',title:'Який звук є тонікою?'};
 return {...item,type:'input',title:'Послухай і віднови мелодію. Перший звук уже заданий.'};
 });}
export function missions(id,s){const r=rng(s.seed+91);
 if(id==='feel-pulse')return [{type:'rhythm',title:'Створи малюнок — відчуй рівні долі.',bpm:80}];
 if(id==='thirds')return [[60,62,64,67,65],[65,67,69,73,72]].map((ns,i)=>{const candidates=shuffle(i?[72,73]:[67,68],r);return {type:'candidates',title:'Віднови пропущений четвертий звук.',score:line(ns),answer:String(candidates.indexOf(ns[3])),candidates:candidates.map(n=>line(ns.map((x,j)=>j===3?n:x))),notes:ns,missing:3};});
 if(id==='tonic')return [60,65].map(root=>{const ns=[0,4,7,5,11].map(n=>n+root),ends=shuffle([12,16,19],r);return {type:'candidates',title:'Який звук є тонікою?',score:tonalPhrase(root,ns),root,answer:String(ends.indexOf(12)),candidates:ends.map(n=>tonalPhrase(root,[...ns,root+n]))};});
 if(id==='chord-inversions'){const order=shuffle(['mission_A','mission_B'],r);return [{type:'candidates',title:'У якому варіанті бас рухається плавніше?',skipOriginal:true,candidates:order.map(k=>clip(id,k)),answer:String(order.indexOf('mission_B')),bass:order.map(k=>k==='mission_A'?[60,65,67,60]:[60,60,59,60])}];}
 const sc=clip(id,'folk_mission'),ns=sc.events.map(e=>e.notes[0]);return [{type:'input',title:'Віднови три звуки колискової після заданого Мі4.',score:sc,notes:ns,answer:ns.slice(1),folk:true}];
}
export function labTasks(id){
 if(id==='feel-pulse')return [
 {title:'Послухай чотири рівні удари.',action:'Послухати',score:clip(id,'steady')},
 {title:'Відстукай чотири удари разом.',action:'Відстукати',type:'tap',bpm:80,count:4,visual:true},
 {title:'Зроби пульс швидшим.',action:'Швидше',score:{...clip(id,'steady'),events:clip(id,'steady').events.map(e=>({...e,at:e.at*80/96})),duration:3},bpm:96},
 {title:'Відчуй нову швидкість — відстукай разом.',action:'Відстукати',type:'tap',bpm:96,count:4,visual:true},
 {title:'А тепер — повільніше.',action:'Повільніше',score:{...clip(id,'steady'),events:clip(id,'steady').events.map(e=>({...e,at:e.at*80/64})),duration:4.2},bpm:64},
 {title:'Відстукай чотири повільні долі.',action:'Відстукати',type:'tap',bpm:64,count:4,visual:true}];
 if(id==='thirds')return [
 {title:'До–Мі. Зміни лише верхній звук.',action:'Опустити звук',score:line([60,64]),nextScore:line([60,63]),notes:[60,64]},
 {title:'До–Мі♭: відстань стала меншою.',action:'Повернути звук',score:line([60,63]),nextScore:line([60,64]),notes:[60,63]},
 {title:'Відстань зберігається в іншому місці.',action:'Перенести звуки',score:line([60,64]),nextScore:line([65,69]),notes:[60,64]},
 {title:'Фа–Ля. Послухай звуки разом.',action:'Поєднати звуки',score:line([65,69]),nextScore:line([65,69],{simultaneous:true,duration:2}),notes:[65,69]},
 {title:'Ті самі звуки — одночасно.',action:'Завершити',score:line([65,69],{simultaneous:true,duration:2}),notes:[65,69]}];
 if(id==='tonic')return [{title:'Почуй фразу, якій бракує завершення.',action:'Завершити фразу',score:clip(id,'context_open'),nextScore:clip(id,'context_complete')},{title:'Повернення до опори.',action:'Змінити тональність',score:clip(id,'context_complete'),nextScore:clip(id,'context_transposed')},{title:'Новий контекст — новий музичний дім.',action:'Завершити',score:clip(id,'context_transposed')}];
 if(id==='chord-inversions')return [{title:'Перенеси нижнє До на октаву вгору.',action:'Перенести До',score:concat([clip(id,'root'),clip(id,'inversion_root_broken')]),nextScore:clip(id,'inversion_first_broken'),notes:[60,64,67]},{title:'Кварта тепер угорі. Перенеси нижнє Мі.',action:'Перенести Мі',score:clip(id,'inversion_first_broken'),nextScore:clip(id,'inversion_second_broken'),notes:[64,67,72]},{title:'Кварта тепер унизу.',action:'Завершити',score:clip(id,'inversion_second_broken'),notes:[67,72,76]}];
 return [{title:'Послухай фразу цілком.',action:'Відкрити контур',score:clip(id,'demo'),notes:null},{title:'Поміть рух між звуками.',action:'Показати початкову ноту',score:clip(id,'demo'),notes:[60,64,67,64,62]},{title:'Перший звук — До4. Натисни Мі4 для другого.',action:'Мі4',score:clip(id,'anchor'),key:64},{title:'Кожна нота займає своє місце.',action:'Послухати запис',score:clip(id,'demo'),notes:[60,64,67,64,62]},{title:'Тепер ти можеш відновити фразу самостійно.',action:'Завершити',score:clip(id,'demo'),notes:[60,64,67,64,62]}];
}
