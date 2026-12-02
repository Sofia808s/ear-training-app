// Native dialogs isolate pointer interaction; keep keyboard focus inside as well.
export function focusWrap(items,active,backwards){
 if(!items.length)return null;
 const first=items[0],last=items.at(-1);
 if(!items.includes(active))return backwards?last:first;
 if(backwards&&active===first)return last;
 if(!backwards&&active===last)return first;
 return null;
}
export function trapDialogFocus(event){
 if(event.key!=='Tab')return;
 const items=[...event.currentTarget.querySelectorAll('button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')].filter(node=>{
  if(node.hidden||!node.getClientRects().length)return false;
  for(let parent=node.parentElement;parent&&parent!==event.currentTarget;parent=parent.parentElement){
   if(parent.tagName==='DETAILS'&&!parent.open&&!(node.tagName==='SUMMARY'&&node.parentElement===parent))return false;
  }
  return true;
 });
 const target=focusWrap(items,document.activeElement,event.shiftKey);
 if(target){event.preventDefault();target.focus({preventScroll:true});}
}
