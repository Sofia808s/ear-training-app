// A single cancellable transition, keyed to the exact exercise/answer it belongs to.
export function createAdvanceGate({allowed,advance,setTimer=setTimeout,clearTimer=clearTimeout,now=()=>performance.now()}){
 let id=null,key=null,remaining=0,started=0,dead=false;
 function hold(){if(id!==null){clearTimer(id);remaining=Math.max(0,remaining-(now()-started));id=null;}}
 function clear(){hold();key=null;remaining=0;}
 function resume(){if(dead||id!==null||key===null||!allowed())return;started=now();const expected=key;id=setTimer(()=>{if(dead||key!==expected)return;id=null;remaining=0;if(!allowed())return;key=null;advance(expected);},remaining);}
 return {request(next,delay){if(dead)return;if(next!==key){clear();key=next;remaining=delay;}resume();},hold,resume,clear,pending:()=>key!==null,dispose(){clear();dead=true;}};
}
