import test from 'node:test';
import assert from 'node:assert/strict';
import {harness,afterDemos} from './helpers/course-harness.js';
import {getLesson,lessons} from '../src/core/catalog.js';
import {buildLesson,newRecord} from '../src/learning/session.js';
import {validateScore} from '../src/core/score.js';
import {PILOT_IDS,pilotScenes,validExperience,durationMotif} from '../src/experience/pilots.js';
import {sceneMarkup,applySceneFrame,clearScene,SCENE_TYPES} from '../src/experience/scenes.js';
import {experienceView} from '../src/experience/scene-view.js';
import {seasonalEvent} from '../src/experience/season.js';
import {t,displayNote,formatDate,formatNumber} from '../src/i18n/index.js';
import {parseRoute,routeHash} from '../src/core/routing.js';
import {createStore,KEY} from '../src/core/storage.js';
import {validPracticeSettings,createPracticeDefinition,DEFAULT_PRACTICE} from '../src/practice/settings.js';
import {makeBackup,parseBackup} from '../src/personal/backup.js';
import {taskView} from '../src/learning/view.js';
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};};
test('only three approved pilot lessons receive the new scene director; all 60 remain available',()=>{
 assert.equal(lessons.length,60);assert.deepEqual(PILOT_IDS,['sound-duration','thirds','tonic']);for(const id of PILOT_IDS){const h=harness(getLesson(id));assert.equal(h.c.snapshot().experience.phase,'scenes');h.c.destroy();}const h=harness(getLesson('sixths-sevenths'));assert.equal(h.c.snapshot().experience,undefined);h.c.destroy();
});
test('every pilot score has correct timings, no unintended same-voice overlaps and translatable copy',()=>{
 for(const id of PILOT_IDS)for(const scene of pilotScenes(id)){validateScore(scene.score);assert.ok(scene.text&&scene.extended&&scene.cue&&scene.label);for(let i=1;i<scene.score.events.length;i++)assert.ok(scene.score.events[i].at>=scene.score.events[i-1].at+scene.score.events[i-1].duration);}
});
test('duration teaching controls pitch while contrasting actual duration; motif uses four editable notes',()=>{
 const scene=pilotScenes('sound-duration')[0],events=scene.score.events;assert.deepEqual(events.map(e=>e.notes),[[60],[60]]);assert.ok(events[1].duration>events[0].duration);const a=durationMotif([.25,.25,.25,.95]),b=durationMotif([.95,.25,.25,.25]);assert.notDeepEqual(a,b);assert.equal(a.events.length,4);assert.ok(a.events.every(e=>e.notes[0]===60));
});
test('thirds use a shared lower pitch and exact minor/major upper notes in controlled sequence',()=>{
 const [both,minor,major]=pilotScenes('thirds');assert.deepEqual(both.score.events.map(e=>e.notes[0]),[60,63,60,64]);assert.deepEqual(minor.score.events.map(e=>e.notes[0]),[60,63]);assert.deepEqual(major.score.events.map(e=>e.notes[0]),[60,64]);
});
test('tonic establishes harmonic context before open and resolved phrases, never absolute pitch alone',()=>{
 const [context,open,closed]=pilotScenes('tonic');assert.deepEqual(context.score.events[0].notes,[60,64,67]);assert.deepEqual(context.score.events[1].notes,[55,59,62]);assert.deepEqual(context.score.events.at(-1).notes,[60]);assert.deepEqual(open.score.events.at(-1).notes,[62]);assert.deepEqual(closed.score.events.at(-1).notes,[60]);assert.deepEqual(open.score.events.slice(-4,-1).map(e=>e.notes),closed.score.events.slice(-4,-1).map(e=>e.notes));
});
test('pilot explanation is unscored, requires actual playback, and has one explicit practice transition',async()=>{
 for(const id of PILOT_IDS){const l=getLesson(id),h=harness(l);h.click('begin');h.click('next');assert.equal(h.c.snapshot().experience.index,0);for(let i=0;i<3;i++){await h.listen();h.click('next');assert.equal(l.validateCheckpoint(h.c.snapshot(),l),true);}assert.equal(h.c.snapshot().experience.phase,'bridge');assert.ok(h.host.innerHTML.includes(t('ui.bridge')));assert.equal(h.c.snapshot().cursor,0);assert.ok(h.c.snapshot().records.every(r=>r.first===null));h.click('experience-practice');assert.equal(h.task.phase,'practice');assert.ok(h.store.read().knowledge[l.ruleIds[0]]);assert.equal(h.store.lesson(id).progress,undefined);h.c.destroy();}
});
test('skip explanation reaches explicit bridge without fake completed demonstrations or concepts',()=>{
 const h=harness(getLesson('thirds'));h.click('begin');h.click('experience-skip');assert.equal(h.c.snapshot().experience.phase,'bridge');assert.equal(Object.keys(h.store.mentorState().concepts).length,0);h.click('experience-practice');assert.equal(h.task.phase,'practice');assert.ok(h.c.snapshot().records.filter(r=>r.skipped).every(r=>!r.heard&&r.first===null));h.c.destroy();
});
test('interrupted or failed pilot audio cannot unlock next or reveal an assessment answer',async()=>{
 const h=harness(getLesson('thirds'));h.click('begin');h.engine.playScore=async()=>false;await h.listen();assert.equal(h.c.snapshot().experience.heard,false);h.click('next');assert.equal(h.c.snapshot().experience.index,0);h.engine.playScore=async()=>{throw Error('sound failed');};await h.listen();assert.ok(h.host.innerHTML.includes('sound failed'));assert.equal(h.c.snapshot().experience.heard,false);h.c.destroy();
});
test('old and new checkpoints preserve cursor, seed, prior results and optional scene state',async()=>{
 const l=getLesson('thirds'),h=harness(l);h.click('begin');await h.listen();h.click('next');const cp=h.c.snapshot();h.c.destroy();const restored=harness(l,h.mem);assert.deepEqual(restored.c.snapshot().experience,cp.experience);restored.c.destroy();delete cp.experience;assert.equal(l.validateCheckpoint(cp,l),true);h.store.checkpoint(l.id,cp);const old=harness(l,h.mem);assert.equal(old.c.snapshot().experience,undefined);assert.equal(old.c.snapshot().seed,cp.seed);old.c.destroy();assert.equal(validExperience({...cp.experience,index:999},l),false);
});
test('four-note duration editing must actually change and play, survives reload, and remains unscored',async()=>{
 const l=getLesson('sound-duration'),h=harness(l);await afterDemos(h);let guard=0;while(h.task.kind!=='creative'&&guard++<30){await h.completeTask();h.click('next');}assert.equal(h.task.tool,'duration');h.click('created-play');await h.settle();assert.equal(h.c.snapshot().records[h.c.snapshot().cursor].resolved,false);h.click('duration',{slot:'2'});h.click('created-play');await h.settle();const cp=h.c.snapshot(),r=cp.records[cp.cursor];assert.equal(r.input.length,4);assert.equal(r.resolved,true);assert.equal(r.first,null);assert.equal(l.validateCheckpoint(cp,l),true);h.c.destroy();const restored=harness(l,h.mem);assert.deepEqual(restored.c.snapshot().records[cp.cursor].input,r.input);restored.click('next');const result=restored.store.lesson(l.id).progress.lastAttempt;assert.equal(result.total,6);assert.equal(result.applicationCompleted,true);restored.c.destroy();
});
test('SVG events follow actual score indexes, reset on interruption, and encode real duration and pitch',()=>{
 const score=pilotScenes('thirds')[0].score,els=score.events.map((_,i)=>({dataset:{sceneEvent:String(i)},active:false,style:{setProperty(){}},classList:{toggle(name,v){els[i].active=v;},remove(){els[i].active=false;}}})),head={setAttribute(){},style:{}};const host={querySelectorAll:selector=>selector==='[data-scene-event]'?els:selector==='[data-scene-traveller]'?[]:[head]};applySceneFrame(host,score,{active:[2],elapsed:score.events[2].at});assert.deepEqual(els.map(e=>e.active),[false,false,true,false]);clearScene(host);assert.ok(els.every(e=>!e.active));assert.equal(head.style.opacity,'0');for(const type of SCENE_TYPES){const html=sceneMarkup(score,type);assert.equal((html.match(/data-scene-event=/g)||[]).length,4);assert.ok(!html.includes('До4'));}
});
test('independent answers keep a neutral graphic with identical markup regardless of hidden answer',()=>{
 const tasks=buildLesson(getLesson('thirds'),9).filter(t=>t.phase==='check'),a=tasks.find(t=>t.answer==='m3'),b=tasks.find(t=>t.answer==='M3'),r={...newRecord(),heard:true};assert.equal(taskView({task:a,record:r,busy:false}),taskView({task:b,record:r,busy:false}));assert.ok(!taskView({task:a,record:r,busy:false}).includes('data-scene-event'));
});
test('simple and musical language can be selected regardless of experience without losing task state',()=>{
 const mem=memory(),store=createStore(mem);assert.equal(store.setExplanationStyle('extended'),true);assert.equal(createStore(mem).read().preferences.explanationStyle,'extended');assert.equal(store.setExplanationStyle('invalid'),false);const h=harness(getLesson('tonic'),mem);assert.equal(h.c.snapshot().experience.style,'extended');h.click('begin');const seed=h.c.snapshot().seed;h.click('experience-style',{style:'simple'});assert.equal(h.c.snapshot().seed,seed);assert.equal(h.c.snapshot().experience.style,'simple');assert.equal(h.store.read().preferences.explanationStyle,'simple');h.c.destroy();
});
test('mentor has one promoted action and hides alternatives; no mistake analysis before an answer',async()=>{
 const h=harness(getLesson('seconds'));await afterDemos(h);h.click('help');assert.ok(h.panel.body.includes('mentor-primary'));assert.ok(h.panel.body.includes('<details class="mentor-alternatives">'));assert.ok(!h.panel.body.includes('data-mentor-action="mistakes"'));assert.ok(!h.panel.body.includes('До4'));h.panels.close();await h.listen();h.click('answer',{answer:h.task.options.find(o=>o.id!==h.task.answer).id});h.click('help');assert.ok(h.panel.body.includes('data-mentor-action="mistakes"'));assert.ok(h.panel.body.includes('data-mentor-action="contrast"'));h.c.destroy();
});
test('new route aliases preserve old deep links and expose five functional spaces',()=>{
 for(const route of ['home','course','lesson/thirds','practice','lab','knowledge','play','events','world/stories','profile']){const [name,id]=route.split('/');assert.deepEqual(parseRoute('#'+route),{name,id});assert.equal(routeHash(name,id),'#'+route);}assert.equal(displayNote(60,null,{octave:true}),'до першої октави');assert.equal(displayNote(63,'Мі♭4'),'мі♭');assert.equal(displayNote(60),'до');assert.ok(formatDate('2026-12-01',{year:'numeric'}).includes('2026'));assert.ok(formatNumber(60).includes('60'));
});
test('season uses real fixed dates, three distinct mechanisms and no fake completion or deadline',()=>{
 const now=new Date('2026-12-10T12:00:00Z'),empty={};assert.equal(seasonalEvent(empty,new Date('2026-11-30T12:00:00Z')).active,false);assert.equal(seasonalEvent(empty,new Date('2027-03-01T12:00:00Z')).active,false);const season=seasonalEvent(empty,now);assert.equal(season.active,true);assert.equal(season.done,0);assert.equal(season.settings.category,'intervals');assert.equal(validPracticeSettings(season.settings),true);const cp=createPracticeDefinition(season.settings);assert.equal(cp.mode,'practice');assert.equal(validPracticeSettings({...season.settings,eventId:'__proto__'}),false);
});
test('seasonal progress resumes safely, advances only on saved completed sessions, and roundtrips in backup',()=>{
 const mem=memory(),store=createStore(mem),now=new Date('2026-12-10T12:00:00Z');for(let i=0;i<3;i++){const e=seasonalEvent(store.read(),now);assert.equal(e.index,i);assert.equal(store.practiceCheckpoint({settings:e.settings,snapshot:{}}),true);assert.equal(seasonalEvent(createStore(mem).read(),now).resumable,true);assert.ok(parseBackup(JSON.stringify(makeBackup(store.read()))).data.practice.eventCheckpoints[e.settings.eventId]);const at=`2026-12-0${i+1}T12:00:00.000Z`,r={version:1,id:'winter-'+i,competency:'free-practice',correct:0,total:6,passed:false,completed:true,lastAttemptAt:at,replays:0,hints:0,settings:e.settings,breakdown:[{label:'Practice',correct:0,total:6}]};assert.equal(store.recordPracticeSession(r),true);}
 const e=seasonalEvent(store.read(),now);assert.equal(e.completed,true);assert.equal(e.done,3);assert.equal(store.read().lessons&&Object.keys(store.read().lessons).length,0);assert.equal(seasonalEvent(parseBackup(JSON.stringify(makeBackup(store.read()))).data,now).done,3);
});
test('new explanation markup has one primary music action and no unexplained example switches',()=>{
 for(const id of PILOT_IDS){const html=experienceView(id,{version:1,index:0,phase:'scenes',heard:false,style:'simple'},false);assert.equal((html.match(/data-action="listen"/g)||[]).length,1);assert.ok(!html.includes('teaching-example'));assert.ok(!html.includes('До4'));}
});

test('pilot practice counter starts at one after skipped original demonstrations',async()=>{const {pilotProgress}=await import('../src/experience/pilots.js');for(const id of PILOT_IDS){const tasks=buildLesson(getLesson(id),7),start=tasks.findIndex(t=>t.phase!=='demo');assert.deepEqual(pilotProgress(tasks,start),{step:1,total:tasks.length-start,value:0});}});
test('game checkpoints are separate from free practice and seasonal events and survive export',()=>{const store=createStore(memory()),regular={settings:DEFAULT_PRACTICE,snapshot:{}},game={settings:{...DEFAULT_PRACTICE,count:6,eventType:'game',eventId:'game:echo'},snapshot:{}};assert.equal(validPracticeSettings(game.settings),true);store.practiceCheckpoint(regular);store.practiceCheckpoint(game);assert.deepEqual(store.practiceState().checkpoint,regular);assert.deepEqual(store.practiceState().eventCheckpoints['game:echo'],game);const data=parseBackup(JSON.stringify(makeBackup(store.read()))).data;assert.deepEqual(data.practice.checkpoint,regular);assert.deepEqual(data.practice.eventCheckpoints['game:echo'],game);assert.equal(validPracticeSettings({...game.settings,eventId:'game:__proto__'}),false);});
test('known pilot can start directly in practice and repeat keeps the chosen explanation style',()=>{const h=harness(getLesson('thirds'));h.store.unlockRule('thirds-rule');h.store.unlockRule(getLesson('thirds').ruleIds[0]);h.store.setExplanationStyle('extended');h.click('skip-theory');assert.equal(h.c.snapshot().experience.phase,'practice');assert.equal(h.task.phase,'practice');h.click('repeat');assert.equal(h.c.snapshot().experience.style,'extended');h.c.destroy();});
test('heard scenes promote only the next step and keep replay secondary',()=>{for(const id of PILOT_IDS){const html=experienceView(id,{index:0,heard:true,phase:'scenes',style:'simple'},false);assert.equal((html.match(/class="primary"/g)||[]).length,1);assert.match(html,/class="secondary" data-action="listen"/);}});
test('prepared scene types retain their actual musical relationships',()=>{const chord={events:[{at:0,duration:1,notes:[60,64,67]},{at:1.5,duration:1,notes:[64,67,72]}],duration:3};validateScore(chord);assert.match(sceneMarkup(chord,'inversion'),/inversion-link/);assert.match(sceneMarkup(chord,'voices'),/voice-0/);assert.match(sceneMarkup(chord,'voices'),/voice-1/);assert.match(sceneMarkup({...chord,pulseStep:.5},'syncopation'),/pulse-guide/);assert.match(sceneMarkup(chord,'chord'),/scene-note/);});
test('new mentor comparison cue is specific to thirds and note names use the Ukrainian octave tradition',async()=>{const {localResponse}=await import('../src/pedagogy/mentor.js');const task=buildLesson(getLesson('thirds'),3).find(t=>t.independent),response=localResponse({task,record:newRecord(),history:{}},'listen');assert.match(response.text[0],/мала терція/);assert.match(response.text[0],/велика/);const {semitoneCount}=await import('../src/i18n/index.js');assert.equal(semitoneCount(1),'1 півтон');assert.equal(semitoneCount(3),'3 півтони');assert.equal(semitoneCount(5),'5 півтонів');assert.equal(displayNote(60,null,{octave:true}),'до першої октави');});
test('legacy one-tone creative checkpoints keep their actual audible and visible material',()=>{const task=buildLesson(getLesson('sound-duration'),11).find(t=>t.kind==='creative'),record={...newRecord(),input:[.95],edited:true};const html=taskView({task,record,busy:false});assert.equal((html.match(/data-scene-event=/g)||[]).length,1);assert.match(html,/Твій створений звук/);assert.ok(!html.includes('Зміни хоча б один із чотирьох'));});
