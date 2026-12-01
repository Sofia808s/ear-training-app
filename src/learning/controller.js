import { buildLesson,newRecord,initialInput,phaseIndex } from './session.js';
import { taskView,button,escapeText } from './view.js';
import { melodyScore } from '../core/score.js';
import { rhythmScore } from './generators.js';
import { comparePatternTaps } from '../core/rhythm-pattern.js';
import { pulseOffsets,beatMilliseconds,eventTime,acceptTap } from '../core/rhythm.js';
import { loadProgress,saveResult } from '../core/progress.js';

export function createCourseLesson({host,live,engine,store,lesson,panels,onExit,onRule,onState}){
 let state,tasks,dead=false,busy=false,performing=false,ticket=0,timeline=null,taps=[],notice='',summaryResult=null;
 const task=()=>tasks[state.cursor],record=()=>state.records[state.cursor];
 const seed=()=>globalThis.crypto?.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296);
 function reset(){const value=seed();tasks=buildLesson(lesson,value);state={version:1,schema:'shared-course-1',specRevision:lesson.spec.revision||1,lessonId:lesson.id,seed:value,cursor:0,started:false,records:tasks.map(t=>({...newRecord(),input:initialInput(t)})),hints:0,replays:0,pending:false};summaryResult=null;notice='';}
 function snapshot(){return JSON.parse(JSON.stringify({...state,phase:state.started?task().phase:'intro',index:state.started?phaseIndex(tasks,state.cursor):0,pending:busy||state.pending,updatedAt:new Date().toISOString()}));}
 function save(){if(summaryResult)return;store.checkpoint(lesson.id,snapshot());if(!dead)onState?.();}
 function intro(){return `<div class="intro"><span class="eyebrow">РІВЕНЬ ${lesson.level} · УРОК ${lesson.number}</span><h1>${escapeText(lesson.title)}</h1><p>${escapeText(lesson.goal)}</p><div class="actions">${button('begin','Почати слухати')}</div></div>`;}
 function render(focus=false){if(dead)return;
  host.classList.add('shared-lesson');host.classList.toggle('task-enter',focus);
  if(summaryResult){host.innerHTML=summary();if(focus)host.focus({preventScroll:true});return;}
  const t=task(),s=record(),done=t.kind==='demo'?s.heard:s.resolved;
  host.innerHTML=state.started?`<div class="shared-progress"><span>${escapeText(lesson.title)}</span><progress value="${state.cursor}" max="${tasks.length}" aria-label="Прогрес уроку"></progress><span>${state.cursor+1} / ${tasks.length}</span></div>${taskView({task:t,record:s,busy,performing})}${done&&!busy?`<div class="actions continuation-actions">${button('next',state.cursor===tasks.length-1?'До підсумку':'Далі →')}</div>`:''}<div class="lesson-tools">${button('help','? Потрібна допомога?',{style:s.failures>=2?'secondary help-emphasis':'secondary'})}</div>`:intro();
  if(notice){const node=document.createElement('p');node.className='error';node.setAttribute('role','status');node.textContent=notice;host.append(node);}
  save();if(focus){host.focus({preventScroll:true});window.scrollTo(0,0);}
 }
 function stop(redraw=true){ticket++;engine.stop();timeline=null;performing=false;if(busy){busy=false;state.pending=true;notice='Прослуховування перервано. Можна почати цю дію знову.';if(redraw)render();}}
 async function play(score,{example=null,created=false,audition=false}={}){
  if(busy&&!audition)return;const current=++ticket,index=state.cursor,t=task(),s=record();notice='';
  if(!audition){busy=true;state.pending=true;live.textContent='';render();}
  try{const ok=await engine.playScore(score,frame=>{if(current!==ticket||dead)return;if(s.resolved||t.kind==='demo'){host.querySelectorAll('[data-event]').forEach(el=>el.classList.toggle('active',frame.active.includes(Number(el.dataset.event))));host.querySelectorAll('[data-demo-midi]').forEach(el=>el.classList.toggle('sounding',frame.active.some(index=>score.events[index].notes.includes(Number(el.dataset.demoMidi)))));}});
   if(current!==ticket||dead||index!==state.cursor)return;if(audition)return;busy=false;state.pending=!ok;
   if(ok){if(created){s.createdHeard=JSON.stringify(s.input);s.resolved=s.edited;}else if(example!==null){if(s.examples.includes(example))state.replays++;else s.examples.push(example);s.heard=s.examples.length===2;}else{if(s.heard)state.replays++;s.heard=true;}live.textContent='Прослуховування завершено.';}else notice='Звучання перервано. Послухай ще раз.';
   render();host.querySelector('[data-action="listen"],[data-action="created-play"]')?.focus({preventScroll:true});
  }catch(error){if(current!==ticket||dead)return;busy=false;state.pending=true;notice=error.message+' Спробуй ще раз.';render();}
 }
 function submit(correct){if(busy||!record().heard||record().resolved)return;const s=record();s.lastCorrect=correct;if(s.first===null)s.first=Boolean(correct&&!s.assisted);if(correct){s.resolved=true;}else{if(++s.failures>=3){s.failures=3;s.resolved=true;s.revealed=true;}}render();}
 function reveal(){const s=record();if(!s.heard||s.resolved||['creative','demo'].includes(task().kind))return;s.assisted=true;s.lastCorrect=false;if(s.first===null)s.first=false;s.resolved=true;s.revealed=true;panels.close();render();}
 function help(){stop();state.hints++;save();const t=task();panels.open({kind:'help',title:'Допомога до завдання',body:`<p>${escapeText(t.help)}</p>${record().heard&&!record().resolved&&!['creative','demo'].includes(t.kind)?button('reveal','Показати відповідь і продовжити',{style:'quiet'}):''}`,onClick:e=>{if(e.target.closest('[data-action="reveal"]'))reveal();},onClose:()=>{if(!dead){render();host.querySelector('[data-action="help"]')?.focus({preventScroll:true});}}});}
 async function perform(){if(busy||!record().heard||task().kind!=='rhythm')return;
  const current=++ticket,t=task(),s=record(),beat=beatMilliseconds(t.bpm),step=beat/2;busy=true;performing=true;state.pending=true;taps=[];timeline=null;notice='';render();
  try{const ok=await engine.playPulse({offsets:pulseOffsets(t.bpm,4),durationSeconds:8.1*beat/1000},frame=>{
   if(current!==ticket||dead)return;if(frame.gap>Math.max(350,beat*.6)){stop();return;}if(!timeline)return;
   const ready=frame.now>=timeline.open&&frame.now<=timeline.close,pad=host.querySelector('.tap-pad'),label=host.querySelector('#performance-state');
   if(pad){const disabled=pad.disabled;pad.disabled=!ready;if(disabled&&ready)pad.focus({preventScroll:true});}if(label)label.textContent=ready?'Тепер твій ритм':frame.index>=0?`Відлік: ${frame.index+1} із 4`:'Готуйся…';
  },scheduled=>{const start=scheduled.startPerformanceTime+4*beat;timeline={start,step,open:start-.42*step,close:start+8*step};});
   if(current!==ticket||dead)return;busy=false;performing=false;state.pending=!ok;
   if(ok&&timeline&&taps.length){const r=comparePatternTaps(taps,t.pattern,timeline.start,step),correct=r.matched>=Math.max(1,r.expected-1)&&r.extra.length<=1;s.lastCorrect=correct;s.attempts.push({offsets:r.offsets});if(s.attempts.length>100)s.attempts.shift();if(s.first===null)s.first=correct&&!s.assisted;s.resolved=true;live.textContent='Порівняй ритм зі своїми натисканнями.';}
   else notice='Спробуй натиснути після відліку. Незавершена спроба не оцінюється.';
   timeline=null;render();
  }catch(error){if(current!==ticket||dead)return;busy=false;performing=false;timeline=null;state.pending=true;notice=error.message;render();}
 }
 function tap(e){if(!busy||!performing||!timeline||panels.isOpen())return;const time=eventTime(e.timeStamp,performance.now());if(time<timeline.open||time>timeline.close||!acceptTap(taps,time,timeline.step))return;taps.push(time);const pad=host.querySelector('.tap-pad');pad?.classList.remove('tapped');if(pad){void pad.offsetWidth;pad.classList.add('tapped');}const count=host.querySelector('#tap-count');if(count)count.textContent=String(taps.length);}
 function edited(){record().edited=true;record().createdHeard=null;if(task().kind==='creative')record().resolved=false;notice='';}
 function createdScore(){const t=task(),s=record();return t.tool==='rhythm'?rhythmScore(s.input):t.tool==='duration'?melodyScore([t.anchor],{duration:s.input[0]}):melodyScore(s.input);}
 function next(){if(busy)return;const t=task(),s=record();if(!(t.kind==='demo'?s.heard:s.resolved))return;engine.stop();ticket++;notice='';live.textContent='';if(t.phase==='demo'&&tasks[state.cursor+1]?.phase!=='demo')onRule(lesson.ruleIds[0]);
  if(state.cursor===tasks.length-1){finish();return;}state.cursor++;render(true);
 }
 function finish(){const checks=tasks.flatMap((t,i)=>t.independent?[state.records[i]]:[]),correct=checks.filter(s=>s.first===true).length,total=checks.length;
  summaryResult={version:1,competency:lesson.id,correct,total,completed:true,assessmentMode:total?'first-independent':'creative',passed:total?correct>=Math.ceil(total*.75):false,replays:state.replays,hints:state.hints,lastAttemptAt:new Date().toISOString(),evidence:tasks.map((t,i)=>({kind:t.kind,independent:t.independent,first:state.records[i].first,assisted:state.records[i].assisted,completed:state.records[i].resolved||state.records[i].heard})),applicationCompleted:tasks.some((t,i)=>t.phase==='apply'&&state.records[i].resolved)};
  const saved=saveResult(store.adapter(lesson.id),summaryResult);if(saved.ok)store.clearCheckpoint(lesson.id);else notice=saved.error;onState?.();render(true);
 }
 function summary(){const r=summaryResult,levelDone=lesson.levelLessonIds?.every(id=>loadProgress(store.adapter(id))?.completed);return `<div class="summary shared-completion"><span class="eyebrow">УРОК ЗАВЕРШЕНО</span><h1>${levelDone?'Рівень пройдено — попереду нові звуки.':'Твій слух має новий досвід.'}</h1><p>${escapeText(lesson.goal)}</p>${r.total?`<section class="summary-block"><h2>Самостійні завдання</h2><strong>${r.correct} із ${r.total}</strong><p>Правильні відповіді з першої самостійної спроби. Повтори та відкриті відповіді не підвищують цей результат.</p></section>`:'<section class="summary-block"><h2>Творче дослідження</h2><strong>Виконано</strong><p>Власні малюнки створено й прослухано. Ця діяльність без балів.</p></section>'}${r.applicationCompleted&&r.total?'<section class="summary-block"><h2>Застосування</h2><strong>Виконано</strong></section>':''}<p>${r.total&&r.correct<r.total*.75?'Можна повернутися до прикладів і повторити урок у зручному темпі.':'Спробуй помічати ці зв’язки у знайомій музиці.'}</p>${notice?`<p class="error" role="alert">${escapeText(notice)}</p>`:''}<div class="actions">${button('home','На головну')}${button('repeat','Повторити урок',{style:'quiet'})}</div></div>`;}
 function click(e){const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.action,t=task(),s=record();
  if(a==='begin'){live.textContent='';state.started=true;render(true);}if(a==='listen')play(t.score);if(a==='example')play(t.examples[Number(b.dataset.example)],{example:Number(b.dataset.example)});if(a==='help')help();if(a==='answer')submit(b.dataset.answer===t.answer);if(a==='perform')perform();if(a==='next')next();if(a==='home')onExit();if(a==='repeat'){stop(false);reset();render(true);}
  if(a==='audition'&&!busy&&t.kind==='demo'&&t.keys?.includes(Number(b.dataset.demoMidi)))play(melodyScore([Number(b.dataset.demoMidi)],{duration:.3}),{audition:true});
  if(a==='key'&&!busy&&(!s.resolved||t.kind==='creative')&&(s.heard||t.kind==='creative')){const midi=Number(b.dataset.midi),limit=t.kind==='creative'?8:t.target.length;if(t.keys.includes(midi)&&s.input.length<limit){s.input.push(midi);edited();render();host.querySelector(`[data-midi="${midi}"]`)?.focus({preventScroll:true});play(melodyScore([midi],{duration:.23}),{audition:true});}}
  if((a==='undo'||a==='clear')&&!busy&&(!s.resolved||t.kind==='creative')){if(a==='clear')s.input=[];else s.input.pop();edited();render();}
  if(a==='cell'&&!busy&&(!s.resolved||t.kind==='creative')){const slot=Number(b.dataset.slot);if(Number.isInteger(slot)&&slot>=0&&slot<8&&(t.kind!=='complete-rhythm'||slot>=6)){s.input[slot]=!s.input[slot];edited();render();host.querySelector(`[data-slot="${slot}"]`)?.focus({preventScroll:true});}}
  if(a==='duration'&&!busy){s.input=[Number(b.dataset.duration)];edited();render();}
  if(a==='created-play'&&!busy)play(createdScore(),{created:true});
  if(a==='check')submit(t.kind==='complete-rhythm'?JSON.stringify(s.input)===JSON.stringify(t.pattern):JSON.stringify(s.input)===JSON.stringify(t.target));
 }
 function pointer(e){if(e.button===0&&e.target.closest('[data-action="tap"]')){e.preventDefault();tap(e);}}
 function key(e){if((e.code==='Space'||e.key===' ')&&performing&&!panels.isOpen()&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();if(!e.repeat)tap(e);}if(e.key==='Escape'&&busy){e.preventDefault();stop();}}
 function hidden(){if(document.hidden)stop();}function blur(){stop();}
 host.addEventListener('click',click);host.addEventListener('pointerdown',pointer);document.addEventListener('keydown',key);document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',blur);window.addEventListener('pagehide',blur);
 return {start({fresh=false}={}){reset();const cp=store.lesson(lesson.id).checkpoint;if(!fresh&&cp){if(lesson.validateCheckpoint(cp,lesson)){state=JSON.parse(JSON.stringify(cp));tasks=buildLesson(lesson,state.seed);if(state.pending)notice='Поточне звучання почни знову. Виконані завдання збережено.';}else notice='Цю спробу не вдалося відновити. Попередні результати залишилися.';}render(true);},snapshot,stop(){stop();},destroy(){dead=true;stop(false);save();host.removeEventListener('click',click);host.removeEventListener('pointerdown',pointer);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',blur);window.removeEventListener('pagehide',blur);}};
}
