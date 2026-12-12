import {createTimelineTransport} from '../audio/transport.js';
import {storyPartAt,makePilotStory,STORY_DURATIONS} from './material.js';
import {storyScene,storyText} from './story-scene.js';
import {patchHTML} from '../core/dom-patch.js';
import {liveScene} from '../core/live-scene.js';
const clamp=n=>Math.max(0,Math.min(1,n));
// V15: the story clock shows where the story is and exactly how much is left («0:12 / 0:40 · ще 28 с»).
const mmss=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
export function storyClock(elapsed,duration){
 const left=Math.max(0,Math.ceil(duration-elapsed-.05));
 return `${mmss(Math.max(0,elapsed))} / ${mmss(Math.ceil(duration))}${left>0?` · ще ${left} с`:''}`;
}
export function trajectory(notes,{events=[],time=Infinity,reveal=true,neutral=false,motion=true,soundEnabled=true,focusPair=null,compact=false}={}){
 const xs=notes.map((_,i)=>70+i*660/Math.max(1,notes.length-1)),ys=notes.map(n=>190-(n-62)*(compact?9:12));
 const visibility=notes.map((_,i)=>reveal?(events.length?clamp((time-events[i].at)/.12):1):0);
 const points=notes.map((_,i)=>({x:xs[i],y:neutral?175:ys[i],visible:visibility[i]>0}));
 let lines='',circles='';
 points.forEach((p,i)=>{const event=events[i],active=soundEnabled&&event&&time>=event.at&&time<event.at+event.duration,progress=motion&&event?clamp((time-event.at)/.42):1,y=175+(p.y-175)*progress;
  if(i&&p.visible&&points[i-1].visible){const prev=points[i-1],draw=motion&&event?clamp((time-event.at-.15)/.5):1;lines+=`<path d="M${prev.x},${prev.y} L${prev.x+(p.x-prev.x)*draw},${prev.y+(p.y-prev.y)*draw}" class="pilot-line"/>`;}
  if(p.visible||neutral)circles+=`<g data-tone-index="${i}" class="pilot-dot ${active?'is-sounding':''} ${focusPair?.includes(i)?'pair-member':''}"><circle cx="${p.x}" cy="${y}" r="${active?19:14}"/><text x="${p.x}" y="${compact?302:315}">${i+1}</text></g>`;
 });
 return `<svg viewBox="${compact?'0 80 800 240':'0 0 800 350'}" role="img" aria-label="${neutral?'Звуки для слухового порівняння':points.some(p=>p.visible)?'Траєкторія висоти звуків':'Звуки ще не прослухано'}"><defs><pattern id="pilot-grid" width="40" height="35" patternUnits="userSpaceOnUse"><path d="M40 0H0V35" fill="none" stroke="currentColor" stroke-opacity=".07"/></pattern></defs><rect width="800" height="290" fill="url(#pilot-grid)"/>${lines}${circles}</svg>`;
}
export function neutralAudio(active=false){return `<svg viewBox="250 75 300 220" role="img" aria-label="${active?'Звучить музичний приклад':'Музичний приклад'}"><circle cx="400" cy="175" r="${active?70:62}" fill="#8a76bc" opacity=".18"/><path d="M380 165h10l16-13v46l-16-13h-10zM418 160q22 15 0 30" fill="none" stroke="#76529e" stroke-width="5" stroke-linejoin="round"/></svg>`;}
// A common story view. Every visual is a pure projection of the transport's absolute audio time.
export function mountStory({root,engine,kind,saved,onSave,onDone,onError=()=>{},autoplay=false,canAdvance=()=>true,review=false,onResume=()=>{},definition=null,renderScene=storyScene,renderText=storyText,name=null}){
 const story=definition||makePilotStory(kind),motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement?.hasAttribute('data-reduced-motion');
 // Retiming cannot reuse old coverage indexes; only the interrupted story restarts, not the lesson.
 const compatible=saved?.timing===2,snapshot=compatible?saved:{position:0,heard:[],done:Boolean(saved?.done)};
 let transport,part=null,dead=false,lastSave=-1,preparing=false,started=false,fallback=false,doneSent=false,ready=false,watchdog=null,lastTitle=null,lastDetail=null,attempt=0;
 root.innerHTML=`<section class="pilot-story" aria-label="${name||(kind==='intro'?'Невидима траєкторія звуку':'Музика зблизька')}"><div class="pilot-story-stage"><div class="pilot-editorial" hidden><img alt=""/><div class="pilot-live" data-story-live></div></div><div class="pilot-story-content"><span class="pilot-eyebrow">${name||(kind==='intro'?'Невидима траєкторія звуку':'Музика зблизька')}</span><h1 data-story-text></h1><p data-story-detail></p><div data-story-graph class="pilot-story-graph"></div></div></div><div class="pilot-story-controls"><button class="quiet" data-story="toggle" aria-label="Пауза історії">Ⅱ</button><label><span class="sr">Позиція в історії</span><input data-story="seek" type="range" min="0" max="${story.score.duration}" step=".1" value="${snapshot.position||0}" aria-label="Позиція в історії"/></label><span data-time aria-hidden="true"></span></div><p data-story-status role="status"></p>${review?'<button class="quiet story-return" data-story="return">До завдання →</button>':''}</section>`;
 const graph=root.querySelector('[data-story-graph]'),status=root.querySelector('[data-story-status]'),toggle=root.querySelector('[data-story="toggle"]');
 function frame(f){if(dead)return;if(transport?.snapshot().playing){started=true;preparing=false;clearTimeout(watchdog);}const p=storyPartAt(story,f.elapsed);part=p;
  const title=renderText(p,f.elapsed),detail=p.detail||'';if(title!==lastTitle){root.querySelector('[data-story-text]').innerHTML=title;lastTitle=title;}if(detail!==lastDetail){root.querySelector('[data-story-detail]').textContent=detail;lastDetail=detail;}
  const stage=root.querySelector('.pilot-story-stage');stage.setAttribute('data-composition',p.layout);stage.style?.setProperty('--scene-age',String(Math.min(1,(f.elapsed-p.start)/.6)));
  const image=root.querySelector('.pilot-editorial');image.hidden=!p.image;image.classList.toggle('is-live',Boolean(p.live));if(p.live)patchHTML(image.querySelector('[data-story-live]'),liveScene(p.live,{events:story.score.events.filter(e=>e.at>=p.start&&e.at<p.end),time:f.elapsed}));else if(p.image)image.querySelector('img').src=`/art/pitch-pilot/${p.image}.webp`;
  stage.classList.toggle('has-editorial',Boolean(p.image));patchHTML(graph,renderScene(p,f.elapsed,{motion,sounding:Boolean(f.active?.length)}));
  const slider=root.querySelector('[data-story="seek"]');if(document.activeElement!==slider)slider.value=String(f.elapsed);const timeText=storyClock(f.elapsed,story.score.duration);if(root.querySelector('[data-time]').textContent!==timeText){root.querySelector('[data-time]').textContent=timeText;slider.setAttribute('aria-valuetext',`${Math.floor(f.elapsed)} із ${Math.ceil(story.score.duration)} секунд`);}update(transport?.snapshot(),false);
 }
 function tryDone(){if(dead||doneSent||!ready||!canAdvance())return;doneSent=true;queueMicrotask(()=>{if(!dead&&canAdvance())onDone();else doneSent=false;});}
 function update(s,persist=true){if(!s||dead)return;ready=s.position>=story.score.duration&&s.heard.length===story.score.events.length;
  toggle.hidden=ready||s.position>=story.score.duration;toggle.textContent=fallback?'▶ Увімкнути звук':s.playing?'Ⅱ':'▶';toggle.setAttribute('aria-label',fallback?'Увімкнути звук':s.playing?'Пауза історії':'Продовжити історію');
  status.textContent=fallback?(s.error||'Натисни, щоб увімкнути звук.'):s.error||preparing?'Готуємо фортепіано…':'';if(s.error&&!fallback)status.textContent=s.error;if(s.position>=story.score.duration&&!ready)status.textContent='Щоб продовжити, послухай історію повністю. Поверни повзунок до непрослуханої частини.';
  if(persist||Math.abs(s.position-lastSave)>=1){lastSave=s.position;onSave?.({...s,done:Boolean(snapshot.done||ready),timing:2});}if(s.error)onError(s.error);tryDone();
 }
 async function play(){if(dead)return;const ticket=++attempt;onResume();fallback=false;preparing=true;started=false;watchdog=setTimeout(()=>{if(dead||ticket!==attempt||started||engine.context?.state==='running')return;transport.pause();fallback=true;preparing=false;update(transport.snapshot());},1800);
  const result=await transport.play();if(dead||ticket!==attempt)return result;clearTimeout(watchdog);preparing=false;if(!result&&!started&&!transport.snapshot().complete&&engine.context?.state!=='running'){fallback=true;}update(transport.snapshot());return result;
 }
 transport=createTimelineTransport(engine,story.score,{position:Math.min(snapshot.position||0,story.score.duration),heard:snapshot.heard||[],onState:update,onFrame:frame});frame({elapsed:transport.snapshot().position,active:[]});
 function click(e){const a=e.target.closest('[data-story]')?.dataset.story;if(a==='toggle'){if(transport.snapshot().playing){attempt++;clearTimeout(watchdog);preparing=false;transport.pause();}else play();}if(a==='return')onDone();}
 function input(e){if(e.target.dataset.story==='seek'){doneSent=false;transport.seek(Number(e.target.value));}}
 root.addEventListener('click',click);root.addEventListener('input',input);
 if(autoplay)queueMicrotask(()=>{if(!dead&&!ready)play();else tryDone();});
 return {pause(){attempt++;clearTimeout(watchdog);preparing=false;transport.pause();},resume(){if(ready)tryDone();else play();},replay(){clearTimeout(watchdog);ready=false;doneSent=false;transport.seek(0);return play();},checkAdvance:tryDone,snapshot:()=>transport.snapshot(),dispose(){attempt++;clearTimeout(watchdog);dead=true;transport.dispose();root.removeEventListener('click',click);root.removeEventListener('input',input);}};
}
