import {t} from '../i18n/index.js';
import {labelChord} from './spelling.js';
import { melodyScore,chordScore,validateScore } from '../core/score.js';
import { atlas,chordData } from './atlas.js';
import { focusConcept } from './plans.js';
import { makeTask,rng } from '../learning/generators.js';
export const MENTOR_ACTIONS=[['simpler','Поясни простіше'],['listen','Як почути різницю?'],['association','Дай слухову асоціацію'],['structure','Покажи будову'],['contrast','Порівняй приклади'],['mistakes','Допоможи зрозуміти мої помилки']];
export const confusionMatrix=[
 {kind:'interval',pair:['m3','M3'],hint:'Можливо, складно втримати невелику різницю між терціями. Порівняй їх від одного звука: один верхній звук на сусідній клавіші до іншого.',strategy:'common-root'},
 {kind:'interval',pair:['m2','M2'],hint:'Спробуй відрізнити один найменший крок від двох таких кроків. Вузькість сама по собі ще не називає відповідь.',strategy:'common-root'},
 {kind:'interval',pair:['P4','P5'],hint:'Можливо, обидва стрибки поки відчуваються просто широкими. Уяви проміжний третій звук і порівняй зовнішню рамку.',strategy:'common-root'},
 {kind:'interval',pair:['m6','M6'],hint:'Спробуй подумки дійти до верхньої октави та відчути, скільки відстані залишилося до неї.',strategy:'octave-frame'},
 {kind:'interval',pair:['m7','M7'],hint:'Утримай верхню октаву: до неї може залишатися один або два найменші кроки.',strategy:'octave-frame'},
 {kind:'chord',pair:['major','minor'],hint:'Можливо, середній звук поки губиться в цілому акорді. Порівняй терції від одного основного тону, потім слухай усі ноти разом.',strategy:'third-arpeggio'},
 {kind:'chord',pair:['major7','dominant7'],hint:'Нижній тризвук однаковий. Спробуй утримати верхню ноту відносно октави основного тону.',strategy:'upper-tone'},
 {kind:'chord',pair:['major','diminished'],hint:'Перевір не лише середній звук, а й рамку між нижнім і верхнім. Послухай акорд по нотах.',strategy:'arpeggio'},
 {kind:'mode',pair:['major','minor'],hint:'Відклади асоціацію з настроєм. Порівняй третю сходинку, а потім шосту й сьому від тієї самої тоніки.',strategy:'tonal-context'},
 {kind:'stability',pair:['stable','unstable'],hint:'Можливо, опора ще не втрималася. Спочатку поверни її подумки й лише потім уяви можливе продовження останнього звука.',strategy:'resolution'},
 {kind:'duration',pair:['long','short'],hint:'Зверни увагу саме на завершення другого звука. Пауза після нього не є частиною тривалості.',strategy:'offset'},
 {kind:'degree',pair:['1','5'],hint:'Перший і п’ятий можуть обидва звучати стійко. Перевір, який збігається зі збереженою тонікою, а який залишається над нею.',strategy:'tonal-context'}
];
function lastAnswer(record){return record.answers?.at(-1)?.value??null;}
function inputObservation(task,record){
 if(!record.answers?.length||record.lastCorrect===true)return '';
 try{const value=JSON.parse(lastAnswer(record)),notes=Array.isArray(value)?value:value.notes;
  if(task.target&&Array.isArray(notes)){const at=task.target.findIndex((n,i)=>notes[i]!==n);if(at>=0)return `Перевір висоту звука ${at+1}: у цій позиції введена послідовність відрізняється від зразка. Подумки повтори сусідні звуки. `;
   if(task.targetDurations&&Array.isArray(value.durations)){const at=task.targetDurations.findIndex((n,i)=>Math.abs(n-value.durations[i])>.00001);if(at>=0)return `Висоти збігаються; порівняй тривалість звука ${at+1} з пульсом. `;}}
  if(['rhythm-write','complete-rhythm'].includes(task.kind)&&Array.isArray(value)){const at=task.pattern.findIndex((on,i)=>on!==value[i]),sub=task.subdivision||2;if(at>=0)return `Поверни увагу до долі ${Math.floor(at/sub)+1}, позиції ${at%sub+1}. Перевір, чи починається там новий удар. `;}
 }catch{/* Older checkpoints may have no structured answer history. */}
 return '';
}
const listeningStrategies={
 pitch:'Подумки повтори перший звук, потім порівняй із ним другий. Гучність тут не визначає висоту.',
 duration:'Слухай завершення кожного звука. Не додавай до його тривалості паузу перед наступним.',
 contour:'Простеж кожний сусідній звук, а не лише початок і кінець мелодії.',
 step:'Порівняй дуже близький рух із ширшим стрибком. Спробуй уявити проміжну сходинку.',
 interval:'Збережи перший звук подумки. Порівнюй величину стрибка від спільної опори, окремо від його напрямку.',
 texture:'Зверни увагу на моменти початку: звуки вступають разом чи один після одного?',
 mode:'Утримай тоніку. Порівняй характерні ступені від неї; швидкість і настрій не дають надійної відповіді.',
 chord:'Послухай нижній, середній і верхній звуки окремо. Перевір терцію та зовнішню рамку співзвуччя.',
 inversion:'Знайди найнижчий звук. Потім перевір, яку роль він має у тризвуку: основний тон, терція чи квінта.',
 bass:'Спрямуй увагу вниз: верхні звуки можуть залишатися на місці, коли бас рухається.',
 progression:'Утримай початкову гармонічну опору й порівняй із нею останній акорд.',
 cadence:'Подумки уяви можливе завершення фрази, а потім перевір, чи останній звук повернувся до опори.',
 stability:'Спочатку віднови тоніку в уяві. Перевір можливе продовження звука в цьому контексті.',
 degree:'Залиш тоніку в уяві й пройди звуками гами до почутого ступеня. Не рахуй усі хроматичні клавіші.',
 meter:'Утримуй усі долі й рахуй від одного головного акценту до наступного.',
 memory:'Подумки повтори першу мелодію, потім порівнюй із другою по одній короткій групі.',
 distance:'Збережи нижній звук обох пар і порівняй, як далеко від нього відходить верхній.',
 'arpeggio-match':'Утримай середню ноту акорду й перевір, чи вона збереглася, коли звуки пішли послідовно.',
 echo:'Розділи мелодію на дві короткі групи. Перед кожною клавішею уяви наступний звук.',
 'complete-melody':'Утримай передостанній звук і уяви перехід до закінчення; не вгадуй лише за назвою клавіші.',
 rhythm:'Збережи рівний пульс. Повтори місця початку ударів, не заповнюючи паузи зайвими натисканнями.',
 'complete-rhythm':'Перші позиції вже задані. Утримай пульс і віднови лише відсутнє закінчення.',
 'rhythmic-dictation':'Почуй рівні долі, потім відзнач місця нових ударів. Порожня клітинка не починає нового звука.',
 'advanced-rhythm':'Утримай долі орієнтира окремо від малюнка. Перед відстукуванням подумки промов його поділ.',
 motif:'Почуте має початок і продовження. Збережи першу групу й віднови саме другу половину.',
 variation:'Перша група — початковий мотив. Утримай його рух і відтвори змінений мотив, який звучить другим.',
 'two-voices':'Утримай увагу в заданому регістрі й простеж лише одну лінію, не перемикаючись на кожний помітний звук.',
 'melodic-dictation':'Почуй цілий жест, потім відновлюй по два-три сусідні звуки від опорної клавіші.',
 'combined-dictation':'Перевір висоти й тривалості окремо. Уяви фразу та звір місця початку кожного звука.'
};
export function errorStrategy(task,record,history={}){
 const actual=lastAnswer(record),kind=task.config?.kind||task.material;
 const pair=confusionMatrix.find(p=>p.kind===kind&&p.pair.includes(task.answer)&&p.pair.includes(actual)&&actual!==task.answer);
 const count=Object.values(history.pairs||{}).filter(p=>p?.kind===kind&&[p.expected,p.actual].includes(task.answer)&&[p.expected,p.actual].includes(actual)).reduce((n,p)=>n+(Number.isInteger(p.count)?p.count:0),0);
 const fallback=listeningStrategies[kind]||focusConcept(task).cues[0];
 const chosen=task.options?.find(o=>o.id===actual)?.label;const replay=record.replays>=2?' Після повторів зроби коротку паузу й уяви почуте перед новим слуханням.':'';
 return {actual,pair,count,text:(chosen&&!record.lastCorrect?'Твій вибір: '+chosen+'. ':'')+inputObservation(task,record)+(count>=2?'Ця пара вже траплялася серед помилок. ':'')+(pair?.hint||fallback)+replay+(record.supportActions?.includes('contrast')?' Якщо порівняння ще не допомогло, можна розібрати зразок крок за кроком.':'')+(record.failures>=2?' Можна перейти до контрастних прикладів або керованої демонстрації.':''),stage:Math.min(5,record.revealed?5:record.failures>=2?3:record.failures?2:1)};
}
function contrast(task,record){
 const config=task.config,options=task.options||[],first=options.findIndex(o=>o.id===task.answer),other=options.findIndex(o=>o.id===lastAnswer(record)&&o.id!==task.answer)>=0?options.findIndex(o=>o.id===lastAnswer(record)):options.findIndex(o=>o.id!==task.answer);
 if(config&&first>=0&&other>=0){const root=task.score.events[0].notes[0],shared={...config,rootPool:[root],direction:config.kind==='interval'?'ascending':config.direction};if(config.kind==='chord'){return [first,other].map(index=>{const id=options[index].id,notes=chordData[id][1].map(n=>root+n),a=chordScore(notes),b=melodyScore(notes),at=a.duration+.3;return {label:options[index].label+' — разом і по нотах',score:labelChord(validateScore({events:[...a.events,...b.events.map(e=>({...e,at:e.at+at}))],duration:at+b.duration}),root,chordData[id][1])};});}const a=makeTask(shared,rng(739),first),b=makeTask(shared,rng(739),other);return [{label:options[first].label,score:a.score},{label:options[other].label,score:b.score}];}
 return focusConcept(task).demonstrations;
}
export function localResponse({task,record,history},action,conceptId=null){
 const c=focusConcept(task),error=errorStrategy(task,record,history),specific=focusConcept(task,{specific:true});
 const base={action,title:c.title,text:[],examples:[],assisted:false};
 if(action==='simpler')return {...base,text:[c.definition,c.structure[0]]};
 if(action==='listen'){const pool=task.config?.kind==='interval'?task.config.pool:[],key=pool?.length===2&&pool.includes('m3')&&pool.includes('M3')?'thirdsCue':pool?.length===2&&pool.includes('m6')&&pool.includes('M6')?'sixthsCue':pool?.length===2&&pool.includes('m7')&&pool.includes('M7')?'seventhsCue':null;return {...base,text:[...new Set([record.failures?error.text:key?t('mentor.'+key):c.cues[0],task.help,c.limits])]};}
 if(action==='association'){const prefix={interval:'interval',chord:'chord',mode:'mode',degree:'degree'}[task.config?.kind],pairImages=error.pair&&prefix?error.pair.pair.map(id=>atlas[`${prefix}:${id}`]).filter(Boolean).map(concept=>`${concept.title}: ${concept.associations[0]}`):[];return {...base,text:[...(pairImages.length?pairImages:c.associations),c.limits]};}
 if(action==='structure'){
  const prefix={interval:'interval',chord:'chord',mode:'mode',degree:'degree'}[task.config?.kind],concepts=prefix?(task.options||[]).map(o=>atlas[`${prefix}:${o.id}`]).filter(Boolean):[];
  const selected=concepts.find(item=>item.id===conceptId)||concepts[0]||c;
  return {...base,title:selected.title,text:[...selected.structure,selected.limits],examples:selected.demonstrations,assisted:true,selectedConcept:selected.id,conceptOptions:concepts.map(item=>({id:item.id,title:item.title}))};
 }
 if(action==='contrast')return {...base,text:[t('mentor.contrastCue'),...c.comparisons],examples:contrast(task,record),assisted:true};
 if(action==='mistakes')return {...base,text:record.answers?.some(a=>!a.correct)||record.attempts?.length?[error.text,...c.mistakes]:['Ще немає відповіді для аналізу в цьому завданні.',c.cues[0]],examples:[]};
 if(action==='guided')return {...base,title:specific.title,text:[task.explanation,...specific.structure],examples:[{label:'Почутий зразок із поясненням',score:task.score},...specific.demonstrations.slice(0,2)],assisted:true,reveals:true};
 return {...base,text:[c.cues[0]]};
}
// Future server provider must implement respond(context, action). No endpoint/key/chat is configured.
export function createMentorProvider({serverProvider=null}={}){return {kind:serverProvider?'server':'local',respond:serverProvider?.respond?.bind(serverProvider)||localResponse};}
