import { loadProgress } from './progress.js';

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const timestamp = value => validDate(value) ? Date.parse(value) : 0;

// The catalogue remains the source of availability and course order. No separate progress is written here.
export function availableLessons(lessons, levels) {
 const seen = new Set(), knownLevels=Array.isArray(levels)?levels:[];
 return (Array.isArray(lessons) ? lessons : []).filter(lesson => {
  if (!object(lesson) || typeof lesson.id !== 'string' || !lesson.id || seen.has(lesson.id) || typeof lesson.title !== 'string' || !lesson.title.trim()) return false;
  if (lesson.active === false || lesson.available === false || lesson.archived || lesson.status && !['active', 'available', 'published'].includes(lesson.status)) return false;
  if (!Number.isInteger(lesson.number) || lesson.number < 1 || !knownLevels.some(level => object(level) && level.number === lesson.level && typeof level.title === 'string') || typeof lesson.create !== 'function' || typeof lesson.validateCheckpoint !== 'function') return false;
  seen.add(lesson.id);return true;
 }).sort((a,b) => a.level-b.level || a.number-b.number);
}

export function safeCheckpoint(lesson, value) {
 try {return value && lesson.validateCheckpoint(value,lesson) ? value : null;} catch {return null;}
}
export function checkpointLabel(lesson, cp) {
 const stage=lesson.stages?.find(stage=>stage.id===cp.phase);
 return stage ? `${stage.title} · ${cp.index+1} із ${stage.count}` : cp.phase==='bridge' ? 'Готово до практики' : 'Початок уроку';
}

export function selectHomeState({lessons,levels,rules={},data={}}) {
 const catalogue=availableLessons(lessons,levels),records=object(data?.lessons)?data.lessons:{};
 const entries=catalogue.map(lesson=>{
  const record=object(records[lesson.id])?records[lesson.id]:{};
  const progress=loadProgress({getItem:key=>record[key]===undefined?null:JSON.stringify(record[key])});
  const cp=safeCheckpoint(lesson,record.checkpoint);
  return {lesson,progress,checkpoint:cp,activity:timestamp(cp?.updatedAt)||timestamp(progress?.lastAttempt.lastAttemptAt)};
 });
 const completed=entries.filter(entry=>entry.progress?.completed).length,total=entries.length;
 const known=Object.entries(object(data?.knowledge)?data.knowledge:{}).filter(([id,value])=>Object.hasOwn(rules,id)&&object(value)&&validDate(value.unlockedAt)).length;
 const pending=entries.filter(entry=>entry.checkpoint).sort((a,b)=>b.activity-a.activity);
 const current=pending[0]||entries.find(entry=>!entry.progress?.completed)||entries.at(-1)||null;
 const kind=!total?'empty':pending.length?'resume':completed===total?'complete':completed?'next':'new';
 return {kind,current,level:current?levels.find(level=>level.number===current.lesson.level):null,completed,total,percent:total?Math.round(completed/total*100):0,known,
  action:kind==='resume'?{label:'Продовжити урок',name:'lesson',id:current.lesson.id}:kind==='new'?{label:'Почати навчання',name:'lesson',id:current.lesson.id}:kind==='next'?{label:'Наступний урок',name:'lesson',id:current.lesson.id}:{label:'Переглянути навчання',name:'course'}};
}
