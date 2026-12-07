import {createProductionPilot} from '../pilots-v1/controller.js';
import {PILOT_IDS,isProductionCheckpoint} from '../pilots-v1/material.js';
import '../pilots-v1/pilots.css';
import {createPilotLesson} from '../pitch-pilot/controller.js';
import {createV4Pilot,V4_IDS,isV4Checkpoint} from '../pilots-v4/index.js';
import '../pitch-pilot/pilot.css';
import '../pitch-pilot/learning-ux.css';
import {createStagedLesson} from '../stage03/controller.js';
import {isRepresentative,themeVars} from '../stage03/themes.js';
import { useLayoutEffect, useRef } from 'react';

// React owns the shell. The verified controller owns only this musical canvas.
export default function LessonHost({ lesson, services, panels, onExit, onRule, onState, live, onStart }) {
  const host=useRef(null);
  const checkpoint=services.store.lesson(lesson.id).checkpoint;
  // V4 runtime (blocks C–E): new attempts and v7 checkpoints; a v5/v6 attempt is offered to continue in the old runtime.
  const v4=useRef(V4_IDS.includes(lesson.id)&&(!checkpoint||isV4Checkpoint(checkpoint)||isProductionCheckpoint(checkpoint)||!PILOT_IDS.includes(lesson.id))).current;
  const production=useRef(!v4&&PILOT_IDS.includes(lesson.id)&&(!checkpoint||isProductionCheckpoint(checkpoint))).current||v4;
  const pilot=useRef(lesson.id==='pitch-direction'&&(!checkpoint||checkpoint.version===4)).current;
  useLayoutEffect(()=>{
    const checkpoint=services.store.lesson(lesson.id).checkpoint;
    // Preserve a previously interrupted Stage03 lesson; new starts use the approved pilot.
    const legacyPitch=lesson.id==='pitch-direction'&&checkpoint&&checkpoint.version!==4;
    const create=v4?createV4Pilot:production?createProductionPilot:pilot?createPilotLesson:isRepresentative(lesson.id)?createStagedLesson:lesson.create;
    const controller=create({host:host.current,live:live.current,engine:services.audio,store:services.store,lesson,panels,onExit,onRule,onState,onNext:onStart});
    services.controller=controller;
    if(pilot||production)document.documentElement.setAttribute('data-pilot-lesson','');
    controller.start();
    return ()=>{if(pilot||production)document.documentElement.removeAttribute('data-pilot-lesson');controller.destroy();panels.close();if(services.controller===controller)services.controller=null;};
  },[lesson,services,panels,onExit,onRule,onState,live,onStart]);
  return <main ref={host} id="main" className={`lesson-screen ${pilot||production?'pilot-screen':isRepresentative(lesson.id)?'pitch-art':''}`} style={isRepresentative(lesson.id)?themeVars(lesson.level):undefined} tabIndex={-1} />;
}
