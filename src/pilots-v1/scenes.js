import {UI} from './copy.js';
import {PACKAGES,KEYS,KEY_NAMES} from './material.js';
import {trajectory} from '../pitch-pilot/story-player.js';
import {listeningStrip} from './flow.js';
import {PRACTICE_ART,STORY_SCENES} from './art/index.js';
import {staff,trebleClef,note,pitch} from '../lesson-art/notation.js';
const neutralAudio=active=>listeningStrip({active});
const staffY=(n,row=0)=>265-KEYS.indexOf(n)*9+row*155;
const clamp=n=>Math.max(0,Math.min(1,n));
const noteName=n=>['До','До♯','Ре','Мі♭','Мі','Фа','Фа♯','Соль','Ля♭','Ля','Сі♭','Сі'][n%12]+(Math.floor(n/12)-1);
function group(svg,id,attributes){return svg.replace(new RegExp('(<(?:g|path|circle|rect) id="'+id+'")([^>]*)(>)'),(_,a,b,c)=>a+b+' '+attributes+c);}
function remove(svg,id){return group(svg,id,'opacity="0"');}
export function art(id,options={}){
 if(options.conceal)return neutralAudio(options.sounding);
 if(PRACTICE_ART[id])return PRACTICE_ART[id](options);
 return legacyArt(id,options);
}
function legacyArt(id,{events=[],time=Infinity,sounding=false,conceal=false,scene=0,outro=false,showAll=false,notes=null,motion=true,fromNotes=null,quarterSupport=false,bpm=80}={}){
 if(id==='thirds'&&outro&&events.length>2)return trajectory(events.map(e=>e.notes[0]),{events,time,reveal:true,compact:true,soundEnabled:sounding,motion});
 let svg=PACKAGES[id].svg,visible=events.filter(e=>showAll||e.at<=time),active=events.filter(e=>sounding&&time>=e.at&&time<e.at+e.duration),last=visible.at(-1),age=last?time-last.at:100;
 svg=svg.replace('<svg ','<svg role="img" aria-label="Музична взаємодія" ');
 const pulse=Math.max(0,1-age/.35),flash=(on)=>`style="filter:${on?'brightness(1.18) drop-shadow(0 0 8px #aa8dc4)':'none'}"`;
 if(id==='feel-pulse'){
  const hits=visible.filter(e=>e.notes[0]>=72),hit=hits.length-1,lastHit=hits.at(-1),elapsed=lastHit?time-lastHit.at:100;
  const angle=motion&&lastHit?(hit%2?1:-1)*18*(1-clamp(elapsed/.65)):0;
  svg=svg.replace(/id="pendulum" transform="[^"]*"/,`id="pendulum" transform="rotate(${angle} 260 404)"`);
  for(let i=0;i<4;i++)svg=group(svg,'beat'+i,`opacity="${hit>=i?1:.14}" ${flash(hit%4===i&&elapsed<.18&&sounding)}`);
  if(!outro&&scene<4)svg=remove(svg,'rhythmBlocks');
  else svg=group(svg,'rhythmBlocks',`opacity="${visible.some(e=>e.notes[0]<72)?1:.15}" ${flash(active.some(e=>e.notes[0]<72))}`);
  if(!outro&&scene===0)svg=remove(svg,'beatRail');
  if((!outro&&scene>=2&&scene<=5)||(outro&&scene>=2&&scene<=4)){
   const lo=events[0]?.at||0,end=Math.max(1,...events.map(e=>e.at+e.duration-lo));
   const marks=visible.map(e=>{const x=480+330*(e.at-lo)/end,y=e.notes[0]>=72?220:325;return `<rect x="${x}" y="${y}" width="${Math.max(5,330*e.duration/end)}" height="18" rx="6" fill="${e.notes[0]>=72?'#79aba8':'#8950db'}" opacity="${active.includes(e)?1:.6}"/>`;}).join('');
   svg=remove(svg,'rhythmBlocks');svg=remove(svg,'beatRail');svg=svg.replace('</svg>',`<path d="M470 240H830M470 350H830" stroke="#d9cddb"/>${marks}</svg>`);
  }
  if(outro&&scene===2)svg=svg.replace('id="beat3"','id="beat3" opacity="0"');
 }
 if(id==='thirds'){
  const ns=notes||events.slice(0,2).map(e=>e.notes[0]),distance=Math.abs((ns[1]??64)-(ns[0]??60)),fromDistance=fromNotes?Math.abs(fromNotes[1]-fromNotes[0]):scene===1?4:distance,travel=motion?clamp((time-(events[0]?.at||0))/.6):1,visualDistance=fromDistance+(distance-fromDistance)*travel;
  svg=group(svg,'lowerNote',`opacity="${showAll||visible.length?1:0}" ${flash(active.some(e=>e===events[0]))}`);
  svg=group(svg,'upperNote',`transform="translate(0 ${Math.max(0,4-visualDistance)*75})" opacity="${showAll||fromNotes||scene===1||visible.length>1?1:0}" ${flash(active.some(e=>e===events[1]))}`);
  svg=svg.replace('d="M170 390L610 95"',`d="M170 390L610 ${95+Math.max(0,4-distance)*75}"`);
  svg=group(svg,'intervalTrace',`opacity="${showAll||visible.length>1?1:0}" style="stroke-dasharray:550;stroke-dashoffset:${(1-clamp(age/.45))*550}"`);
  if(scene<3&&!showAll)svg=remove(svg,'keyboard');
 }
 if(id==='tonic'){
  const root=(notes?.[0]??60)%12,n=last?.notes[0],home=n!==undefined&&n%12===root;
  svg=group(svg,'tonic',`opacity="${visible.length?1:.25}" ${flash(home&&sounding&&active.length)}`);
  const satellites=['satellite0','satellite1','satellite2','satellite3','satellite4','satellite5'];
  satellites.forEach((key,i)=>{svg=group(svg,key,`opacity="${visible.length?1:.15}" ${flash(!home&&n%6===i&&active.length)}`);});
  svg=group(svg,'returnPath',`opacity="${home?1:0}" style="stroke-dasharray:260;stroke-dashoffset:${260*(1-clamp(age/.6))}"`);
 }
 if(id==='chord-inversions'){
  const ns=notes||[...new Set(events.slice(0,3).flatMap(e=>e.notes))],ordered=[...ns].sort((a,b)=>a-b),pcs=ns.map(n=>n%12);const root=pcs.find(r=>pcs.includes((r+4)%12)&&pcs.includes((r+7)%12))??pcs.find(r=>pcs.includes((r+3)%12)&&pcs.includes((r+7)%12))??0,third=pcs.includes((root+4)%12)?4:3,roles=[root,(root+third)%12,(root+7)%12];
  // Colors belong to chord roles, while their vertical placement follows the actual inversion.
  for(let role=0;role<3;role++){
   let note=ns.find(n=>n%12===roles[role])??60+role*4,position=ordered.indexOf(note);if(position<0)position=role;
   const at=showAll?0:events.find(e=>e.notes.includes(note))?.at??Infinity;const previous=fromNotes?.find(n=>n%12===roles[role]),oldPosition=previous===undefined?position:[...fromNotes].sort((a,b)=>a-b).indexOf(previous),travel=motion?clamp((time-(events[0]?.at||0))/.65):1,y=350-(oldPosition+(position-oldPosition)*travel)*115;
   svg=svg.replace(new RegExp(`id="block${role}" transform="[^"]*"`),`id="block${role}" transform="translate(${310+(1-clamp((time-at)/.45))*80} ${y})"`);
   svg=group(svg,'block'+role,`opacity="${showAll||fromNotes||time>=at?1:0}" ${flash(active.some(e=>e.notes.includes(note)))}`);
  }
  if(quarterSupport&&ordered.length===3){const q=ordered.slice(1).findIndex((n,i)=>n-ordered[i]===5),heardAt=q<0?Infinity:Math.max(...ordered.slice(q,q+2).map(n=>events.find(e=>e.notes.includes(n))?.at??0));if(q>=0&&(showAll||time>=heardAt+.1)){const y1=407.5-q*115,y2=y1-115;svg=svg.replace('</svg>',`<path d="M650 ${y1}h20V${y2}h-20" fill="none" stroke="#9b718c" stroke-width="4"/><text x="690" y="${(y1+y2)/2+7}" font-size="24" fill="#6f4e67">Кварта</text></svg>`);}}
  if(![2,5].includes(scene))svg=remove(svg,'moveArrow');
 }
 if(id==='melodic-dictation'){
  for(let i=0;i<5;i++)svg=remove(svg,'note'+i);
  if(!outro&&scene<2&&!notes){svg=remove(svg,'noteInk');}
  else{const shown=(notes||visible.flatMap(e=>e.notes)).slice(0,16),ink=shown.map((n,i)=>`<g data-note="${i}" transform="translate(${135+(i%5)*60} ${staffY(n,Math.floor(i/5))})" ${flash(active.some(e=>e.notes.includes(n)))}><ellipse rx="10" ry="7" fill="#8d73bb"/>${n===60?'<path d="M-17 0h34" stroke="#8d73bb" stroke-width="2"/>':''}<path d="M9 0v-32" stroke="#8d73bb" stroke-width="3"/>${events[i]?.duration<=.5*60/bpm+.001?'<path d="M9 -32q16 9 0 20" fill="none" stroke="#8d73bb" stroke-width="3"/>':''}${outro||scene===5||scene===3&&i===0?`<text y="30" text-anchor="middle" font-size="16" fill="#4d405d">${noteName(n)}</text>`:''}</g>`).join('');svg=svg.replace('</svg>',ink+'</svg>');}
  if(motion&&last&&(outro||scene>=2)){const i=Math.max(0,visible.length-1),n=last.notes[0];svg=svg.replace(/id="pencil" transform="[^"]*"/,`id="pencil" transform="translate(${135+(i%5)*60-40} ${staffY(n,Math.floor(i/5))-105}) rotate(-20) scale(.7)"`);}
 }
 return svg;
}
/** Choice-card thumbnail: the variant written on a small staff, joined by a pencil line (no dots). */
export function contourSketch(notes){
  const st=staff({x:14,y:34,width:196,space:12,clef:'treble'}),xs=notes.map((_,i)=>62+i*130/Math.max(1,notes.length-1));
  const heads=notes.map((n,i)=>note(st,pitch(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][n%12]+(Math.floor(n/12)-1)),xs[i],{kind:'quarter',stem:'none'})).join('');
  const line=notes.map((n,i)=>`${xs[i]},${st.yOf(pitch(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][n%12]+(Math.floor(n/12)-1)))}`).join(' ');
  return `<svg class="lesson-svg contour-thumb" viewBox="0 0 220 120" role="img" aria-label="Варіант на нотному стані"><rect x="2" y="2" width="216" height="116" rx="10" fill="#fffaf3" stroke="#d8cbe4"/><g class="ink">${st.lines()}${trebleClef(st,st.x+2)}${heads}</g><polyline points="${line}" fill="none" stroke="#7d6a55" stroke-width="2.4" opacity=".6" stroke-linejoin="round"/></svg>`;
}
function notebookBase(){let svg=PACKAGES['melodic-dictation'].svg;svg=remove(svg,'noteInk');return remove(svg,'pencil');}
function dictationScene(p,time,{motion,sounding}){
 const id='melodic-dictation',events=p.groups.flatMap(g=>g.events),heard=events.filter(e=>e.at<=time),active=e=>sounding&&time>=e.at&&time<e.at+e.duration;
 if(p.index===0)return neutralAudio(sounding);
 if(p.index===1){let svg=notebookBase(),marks=Array.from({length:5},(_,i)=>{const on=events[i]&&events[i].at<=time;return `<g><path d="M${125+i*60} 300h35" stroke="${events[i]&&active(events[i])?'#79aba8':'#8d73bb'}" stroke-width="${on?5:2}" opacity="${on?1:.3}"/><text x="${142+i*60}" y="333" text-anchor="middle" fill="#685577" font-size="20">${i+1}</text></g>`;}).join('');return svg.replace('viewBox="0 0 920 600"','viewBox="50 70 410 400" preserveAspectRatio="xMidYMid slice"').replace('</svg>',marks+'</svg>');}
 if(p.index===4){const notes=PACKAGES[id].clips.demo.events.map(e=>e.midi),refs=notes.map((_,i)=>[i<3?p.groups[0].events[i]:null,i>=2?p.groups[1].events[i-2]:null].filter(Boolean)),seen=refs.map(a=>a.some(e=>e.at<=time));let svg=notebookBase(),ink='';notes.forEach((n,i)=>{if(!seen[i])return;const x=135+i*60,y=staffY(n),lit=refs[i].some(active);if(i&&seen[i-1])ink+=`<path d="M${x-60} ${staffY(notes[i-1])}L${x} ${y}" stroke="#79aba8" stroke-width="3" fill="none"/>`;ink+=`<circle cx="${x}" cy="${y}" r="${lit?13:9}" fill="${lit?'#5d9290':'#8d73bb'}"/>`;});ink+='<path d="M135 305v10h120v-10M255 340v10h120v-10" fill="none" stroke="#b99ac6" stroke-width="3"/>';return svg.replace('viewBox="0 0 920 600"','viewBox="50 70 410 400" preserveAspectRatio="xMidYMid slice"').replace('</svg>',ink+'</svg>');}
 if(p.index===6)return `<div class="dictation-compare">${p.groups.map((g,i)=>`<section><span>${i?UI.original:UI.recordDemo}</span>${trajectory(g.events.map(e=>e.notes[0]),{events:g.events,time,reveal:true,compact:true,soundEnabled:sounding,motion})}</section>`).join('')}</div>`;
 let svg=art(id,{events:p.groups.filter(g=>g.events[0]?.at<=time).at(-1)?.events||p.groups[0]?.events||[],time,sounding,scene:p.index,motion});
 if(p.index===2||p.index===3)svg=svg.replace('viewBox="0 0 920 600"','viewBox="50 70 410 400" preserveAspectRatio="xMidYMid slice"');
 if(p.index===5){const shown=events.filter(e=>e.at<=time),keys=KEYS.map((n,i)=>`<g><rect x="${115+i*87}" y="495" width="82" height="85" rx="5" fill="${events.some(e=>e.notes.includes(n)&&active(e))?'#b9dcd5':'#fffdfa'}" stroke="#c8bad4"/><text x="${156+i*87}" y="561" text-anchor="middle" font-size="18" fill="#655170">${KEY_NAMES[i]}</text></g>`).join(''),slots=Array.from({length:5},(_,i)=>`<text x="${135+i*60}" y="330" text-anchor="middle" font-size="19" fill="#705786">${shown[i]?KEY_NAMES[KEYS.indexOf(shown[i].notes[0])]:'—'}</text>`).join('');svg=svg.replace('</svg>',`${keys}${slots}</svg>`);}
 return p.index===5?`<div class="notebook-demonstration">${svg}<span class="demo-caption">${UI.inputDemo}</span></div>`:svg;
}
export function storyVisual(id,kind){if(STORY_SCENES[id])return (p,time,options={})=>`<div class="production-art lesson-story composition-${id}" data-scene="${p.index}">${STORY_SCENES[id](p,time,options)}</div>`;return (p,time,{motion=true,sounding=false}={})=>{
 if(id==='melodic-dictation'&&kind==='intro')return `<div class="production-art composition-melodic-dictation scene-${p.index}">${dictationScene(p,time,{motion,sounding})}</div>`;
 const conceal=kind==='outro'&&(/Без графічних|Нейтральне слухання|Без візуальних|без підказок|прибрати.*опори|Обидві доріжки зникають/i.test(p.visual));
 const group=p.groups.filter(g=>g.events[0]?.at<=time).at(-1)||p.groups[0];
 let events=group?.events||[],notes=null;
 if(id==='chord-inversions'&&group?.clipId==='inversion_quarta_compare')return trajectory(events.map(e=>e.notes[0]),{events,time,reveal:true,compact:true,soundEnabled:sounding,motion});
 if(id==='chord-inversions'&&group?.clipId==='arps'){const at=Math.max(0,Math.min(2,Math.floor((events.filter(e=>e.at<=time).length-1)/3)));events=events.slice(at*3,at*3+3);}
 if(id==='chord-inversions'&&group?.clipId==='bach_m1_5'&&!conceal){const bar=Math.max(0,Math.min(4,Math.floor((time-events[0].at)/2.5)));if(bar!==0&&bar!==4)return neutralAudio(sounding);events=events.slice(bar*16,bar*16+16);notes=bar===0?[60,64,67]:[60,64,69];}

 return `<div class="production-art composition-${id} scene-${p.index}" data-scene="${p.index}">${art(id,{events,notes,bpm:PACKAGES[id].clips[group?.clipId]?.bpm||80,time,sounding,conceal,motion,quarterSupport:id==='chord-inversions'&&kind==='intro',scene:p.index,outro:kind==='outro'})}</div>`;
};}
