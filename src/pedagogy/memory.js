const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function mentorMemory(read,write){
 const initial=()=>({concepts:{},pairs:{},events:[]});
 function branch(data){if(data.mentor!==undefined&&!object(data.mentor))throw Error('Некоректна пам’ять наставника.');const v=data.mentor??=initial();for(const key of ['concepts','pairs']){if(v[key]!==undefined&&!object(v[key]))throw Error('Некоректна пам’ять наставника.');v[key]??={};}if(v.events!==undefined&&!Array.isArray(v.events))throw Error('Некоректні спостереження.');v.events??=[];return v;}
 return {
  mentorState(){const v=read().mentor;return {concepts:object(v?.concepts)?Object.fromEntries(Object.entries(v.concepts).filter(([,c])=>c&&typeof c.introducedAt==='string'&&Number.isFinite(Date.parse(c.introducedAt)))):{},pairs:object(v?.pairs)?v.pairs:{},events:Array.isArray(v?.events)?v.events:[]};},
  learnConcept(id){if(typeof id!=='string')return false;return write(data=>{branch(data).concepts[id]={introducedAt:new Date().toISOString()};});},
  observeLearning(event){if(!event||typeof event.id!=='string'||typeof event.kind!=='string'||typeof event.expected!=='string'||typeof event.actual!=='string'||typeof event.correct!=='boolean')return false;return write(data=>{const v=branch(data);if(v.events.some(e=>e.id===event.id))return;v.events.push({...event,at:new Date().toISOString()});if(v.events.length>1000)v.events.shift();if(!event.correct){const key=[event.kind,event.expected,event.actual].join('|'),old=v.pairs[key];v.pairs[key]={count:(Number.isInteger(old?.count)?old.count:0)+1,kind:event.kind,expected:event.expected,actual:event.actual};}});}
 };
}
