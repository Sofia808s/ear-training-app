
'use strict';
function progress(stages,phase,title,count){const current=stages.findIndex(s=>s.id===phase);return `<div class="stepbar"><span>${title}</span><div class="steps" aria-label="Частина ${current+1} з ${stages.length}">${stages.map((s,i)=>`<span class="${i<current?'done':i===current?'current':''}"></span>`).join('')}</div><span class="step-count">${count}</span></div>`;}
function answers({labels,answer,reveal,response,enabled}){return ['up','same','down'].map((d,i)=>{const right=reveal&&d===answer,wrong=response&&!response.correct&&d===response.choice;return `<button class="answer ${right?'correct':wrong?'incorrect':''}" data-answer="${d}" ${enabled&&!wrong?'':'disabled'}><span>${i+1}${right?' · ✓':wrong?' · ✕':''}</span>${labels[d]}</button>`;}).join('');}
export { progress, answers };
