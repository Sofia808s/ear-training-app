import { useLayoutEffect, useRef } from 'react';

// React owns the shell. The verified controller owns only this musical canvas.
export default function LessonHost({ lesson, services, panels, onExit, onRule, onState, live }) {
  const host=useRef(null);
  useLayoutEffect(()=>{
    const controller=lesson.create({host:host.current,live:live.current,engine:services.audio,store:services.store,lesson,panels,onExit,onRule,onState});
    services.controller=controller;
    controller.start();
    return ()=>{controller.destroy();panels.close();if(services.controller===controller)services.controller=null;};
  },[lesson,services,panels,onExit,onRule,onState,live]);
  return <main ref={host} id="main" className={`lesson-screen ${lesson.id==='pitch-direction'?'pitch-art':''}`} tabIndex={-1} />;
}
