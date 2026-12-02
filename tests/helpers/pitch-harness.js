import * as Storage from '../../src/core/storage.js';
import * as Catalog from '../../src/core/catalog.js';
import {createPitchLesson} from '../../src/lessons/pitch-direction/controller.js';
function memory(){const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),map};}
export function harness({mem=memory(),engine}={}){
 const handlers={},element={dataset:{},classList:{remove(){},add(){},toggle(){}},addEventListener(k,fn){handlers[k]=fn;},removeEventListener(k){delete handlers[k];},querySelector(){return null;},querySelectorAll(){return [];},focus(){},append(){},setAttribute(){}};
 const document={activeElement:element,body:element,addEventListener(){},removeEventListener(){},createElement:()=>({...element}),getElementById:()=>null};const store=Storage.createStore(mem);let panel=null,exits=0;
 const panels={open(o){panel=o;},close(){const p=panel;panel=null;p?.onClose?.();},kind:()=>panel?.kind,isOpen:()=>Boolean(panel),update(body){if(panel)panel.body=body;}};
 const audio=engine||{stop(){},async play(notes,position,start){start();notes.forEach((_,i)=>position(i));position(-1);return true;}};
 globalThis.document=document;globalThis.window={scrollTo(){},addEventListener(){},removeEventListener(){}};
 const lesson=Catalog.lessons[0];const c=createPitchLesson({host:element,live:{},engine:audio,store,lesson,panels,onExit(){exits++;},onRule:id=>store.unlockRule(id)});c.start();
 return {c,store,mem,element,audio,panels,get panel(){return panel;},get exits(){return exits;},click(dataset){(panel?.onClick||handlers.click)({target:{closest:()=>({dataset,disabled:false})}});},change(slot,value){(panel?.onChange||handlers.change)({target:{id:typeof slot==='string'?slot:`transition-${slot}`,dataset:typeof slot==='string'?{}:{transition:String(slot)},value}});},async play(){this.click({action:'play'});await new Promise(setImmediate);}};
}
