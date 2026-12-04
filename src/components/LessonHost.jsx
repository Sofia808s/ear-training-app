import {createStagedLesson} from '../stage03/controller.js';
import {isRepresentative,themeVars} from '../stage03/themes.js';
import { useLayoutEffect, useRef } from 'react';

// React owns the shell. The verified controller owns only this musical canvas.
export default function LessonHost({ lesson, services, panels, onExit, onRule, onState, live, onStart }) {
  const host=useRef(null);
  useLayoutEffect(()=>{
    const create=isRepresentative(lesson.id)?createStagedLesson:lesson.create;
    const controller=create({host:host.current,live:live.current,engine:services.audio,store:services.store,lesson,panels,onExit,onRule,onState,onNext:onStart});
    services.controller=controller;
    controller.start();
    return ()=>{controller.destroy();panels.close();if(services.controller===controller)services.controller=null;};
  },[lesson,services,panels,onExit,onRule,onState,live,onStart]);
  return <main ref={host} id="main" className={`lesson-screen ${isRepresentative(lesson.id)?'pitch-art':''}`} style={isRepresentative(lesson.id)?themeVars(lesson.level):undefined} tabIndex={-1} />;
}
