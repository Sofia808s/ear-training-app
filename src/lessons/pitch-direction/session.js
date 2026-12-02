import {validPresentation} from '../../lesson-art/copy.js';

'use strict';
function valid(v,lesson){
 if(!validPresentation(v?.presentation))return false;
 if(!v||v.version!==1||v.lessonId!==lesson.id||!['intro','A','bridge','C','D','E'].includes(v.phase)||!Number.isInteger(v.index)||v.index<0)return false;
 const limit={intro:1,A:3,bridge:1,C:6,D:3,E:1}[v.phase];if(v.index>=limit)return false;
 const s=v.session,notes=a=>Array.isArray(a)&&a.every(n=>Number.isInteger(n)&&n>=60&&n<=72),dirs=a=>Array.isArray(a)&&a.length===3&&a.every(d=>['up','down','same'].includes(d));
 if(!s||!Array.isArray(s.demos)||s.demos.length!==3||!Array.isArray(s.assessment)||s.assessment.length!==6||!notes(s.motif)||s.motif.length!==4||!notes(s.creationReferences)||s.creationReferences.length!==3||!dirs(s.creation))return false;
 if(![...s.demos,...s.assessment].every(t=>notes(t.pair)&&t.pair.length===2&&['up','down','same'].includes(t.answer)))return false;
 if(!['missionChoices','answers','missionStates','extraExamples','creationPassed','heard','responses','helpOpened','listeningExamples'].every(k=>Array.isArray(v[k])))return false;
 if(!Number.isInteger(v.missionHelpSlot)||v.missionHelpSlot<0||v.missionHelpSlot>2||!(v.selected===null||(Number.isInteger(v.selected)&&v.selected>=60&&v.selected<=72)))return false;
 if(['intro','A','bridge'].includes(v.phase)&&v.answers.length!==0)return false;
 if(v.phase==='C'&&(v.answers.length<v.index||v.answers.length>v.index+1))return false;
 if(['D','E'].includes(v.phase)&&v.answers.length!==6)return false;
 if(v.phase==='E'&&v.creationDone!==3)return false;
 if(!v.listeningExamples.every(e=>Array.isArray(e)&&e.length===2)||!v.heard.every(id=>typeof id==='string'))return false;
 return v.missionChoices.length===3&&v.missionStates.length===3&&v.answers.length<=6&&v.responses.every(e=>Array.isArray(e)&&e.length===2)&&v.listening&&['started','completed','interrupted','replays'].every(k=>Number.isInteger(v.listening[k])&&v.listening[k]>=0)&&Number.isInteger(v.creationDone)&&v.creationDone>=0&&v.creationDone<=3&&Number.isInteger(v.hints)&&v.hints>=0;
}
export { valid };
