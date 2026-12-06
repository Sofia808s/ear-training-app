const unit=n=>Math.min(1,Math.max(0,n));
const ease=n=>1-(1-unit(n))**3;
const relation=(a,b)=>b>a?'Вище':b<a?'Нижче':'Та сама висота';
export function storyScene(part,time,{motion=true,sounding=false}={}){
 const local=time-part.start,enter=motion?ease(local/.5):1;
 if(part.conceal)return `<div class="story-listening-mark" role="img" aria-label="Слухаємо цілісний музичний фрагмент"><span class="listening-thread" style="--listening-progress:${unit((time-1)/10)}"></span><span>Просто послухай.</span></div>`;
 return part.groups.map((g,group)=>{
  const notes=g.notes,events=g.events,first=events[0]?.at??part.start,last=events.at(-1),complete=!events.length||time>=last.at+last.duration;
  const quietStep=complete&&last?Math.floor((time-last.at-last.duration)/1.7):-1;
  const focus=complete&&['closeup','descent'].includes(part.layout)?(quietStep===0?[0,1]:part.layout==='closeup'?[1,2,3]:[1,2,3,4]):[];
  const activeGroup=sounding&&events.some(e=>time>=e.at&&time<e.at+e.duration),revealed=!events.length||time>=(events[1]?.at??first),width=1000;
  const min=Math.min(...notes),max=Math.max(...notes),center=(min+max)/2,scale=notes.length===2?20:15;
  const positions=notes.map((n,i)=>({x:85+i*830/Math.max(1,notes.length-1),y:205-(n-center)*scale}));
  let paths='',dots='',labels='';
  positions.forEach((p,i)=>{const event=events[i],age=event?time-event.at:99,seen=age>=0;if(!seen)return;const amount=motion?ease(age/.32):1,y=205+(p.y-205)*amount,active=sounding&&event&&age>=0&&age<event.duration;
   if(i&&(!events.length||time>=events[i-1].at)){const prev=positions[i-1],draw=motion?ease((age-.06)/.46):1,end={x:prev.x+(p.x-prev.x)*draw,y:prev.y+(p.y-prev.y)*draw};paths+=`<path class="story-trail" d="M${prev.x} ${prev.y} Q${(prev.x+end.x)/2} ${prev.y} ${end.x} ${end.y}"/>`;
    if(notes.length>2&&notes.length<=5&&age>=.32){const text=relation(notes[i-1],notes[i]);labels+=`<text class="story-link-word ${active?'concept-on':''}" x="${(prev.x+p.x)/2}" y="${Math.min(prev.y,p.y)-35}" text-anchor="middle" opacity="${motion?ease((age-.32)/.35):1}">${text}</text>`;}
   }
   dots+=`<g class="story-pitch-point ${active?'is-sounding':''} ${focus.includes(i)?'concept-focus':''}" opacity="${amount}"><circle class="story-note-ring" cx="${p.x}" cy="${y}" r="${active?27:20}"/><circle cx="${p.x}" cy="${y}" r="${active?14:12}"/>${notes.length===2?`<text x="${p.x}" y="${y+53}" text-anchor="middle" class="story-note-label">${i===0?'Перший':'Другий'}</text>`:''}</g>`;
  });
  const concept=focus.length?(quietStep===0?'Спочатку — повторення':part.layout==='closeup'?'Потім — підйом':'Потім — спуск'):g.concept||part.concept||'',headline=concept&&revealed?`<div class="story-concept ${activeGroup?'concept-on':''}">${concept}</div>`:'';
  return `<section class="story-diagram ${activeGroup?'diagram-sounding':''} ${complete?'diagram-complete':''}" style="--scene-enter:${enter};--group:${group}">${headline}<svg viewBox="0 0 ${width} 400" role="img" aria-label="${revealed&&concept?concept:'Послідовність музичних звуків'}"><path class="story-register" d="M45 120H955 M45 205H955 M45 290H955"/>${paths}${dots}${labels}</svg></section>`;
 }).join('');
}
export function storyText(part,time){const highlighted=part.groups.some(g=>g.events[1]&&time>=g.events[1].at)||part.layout==='model'||part.layout==='reflection';return part.text.replace(/(вищий|нижчий|однакова висота|повторення|напрям|траєкторію)/gi,w=>`<span class="story-keyword ${highlighted?'keyword-on':''}">${w}</span>`);}
