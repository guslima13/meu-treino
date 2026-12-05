
(function(){
 const root=document.documentElement;
 const modalSelector='.confirm-backdrop:not([hidden]),.replace-modal-backdrop:not([hidden]),#modal.modal.open,#storageDetails:not([hidden])';
 const portalSelector='.styled-select-menu[data-portal="true"]';
 const visible=el=>!!el&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
 function topModal(){
  return [...document.querySelectorAll(modalSelector)].filter(visible).sort((a,b)=>(Number(getComputedStyle(b).zIndex)||0)-(Number(getComputedStyle(a).zIndex)||0)||((a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)?1:-1))[0]||null;
 }
 let lastTop=null;const positions=new WeakMap();
 function capturePosition(modal){return [modal,...modal.querySelectorAll('.confirm-dialog,.dialog,.replace-modal-body')].map(el=>[el,el.scrollTop,el.scrollLeft]);}
 function sync(){const top=topModal();root.classList.toggle('modal-background-locked',!!top);if(top===lastTop)return;const old=lastTop;lastTop=top;if(old&&visible(old)&&top){positions.set(old,capturePosition(old));const field=document.activeElement;if(old.contains(field)&&!top.contains(field)&&field.matches('input,textarea,select,[contenteditable]'))field.blur();}if(top&&positions.has(top)){const saved=positions.get(top);positions.delete(top);requestAnimationFrame(()=>{if(topModal()===top)for(const [el,y,x] of saved)if(el.isConnected){el.scrollTop=y;el.scrollLeft=x;}});}if(old&&!visible(old))positions.delete(old);}
 function allowed(target,modal){
  if(!(target instanceof Element))return false;
  if(modal.contains(target))return true;
  const portal=target.closest(portalSelector);
  return !!portal&&modal.contains(portal._styledSelectRoot);
 }
 function stop(event){if(event.cancelable)event.preventDefault();event.stopImmediatePropagation();}
 function guard(event){const modal=topModal();if(modal&&(!allowed(event.target,modal)||(event.type==='click'&&event.target===modal&&modal.matches('.confirm-backdrop,.replace-modal-backdrop'))))stop(event);}
 function canMove(el,axis,delta){
  if(!delta)return false;
  const style=getComputedStyle(el);
  const y=axis==='y',overflow=y?style.overflowY:style.overflowX;
  if(!/auto|scroll|overlay/.test(overflow))return false;
  const max=y?el.scrollHeight-el.clientHeight:el.scrollWidth-el.clientWidth;
  const pos=y?el.scrollTop:el.scrollLeft;
  return max>1&&(delta>0?pos<max-1:pos>1);
 }
 function canScroll(target,modal,dx,dy){
  const axis=Math.abs(dy)>=Math.abs(dx)?'y':'x',delta=axis==='y'?dy:dx;
  if(!delta)return true;
  for(let el=target instanceof Element?target:null;el&&allowed(el,modal);el=el.parentElement){
   if(canMove(el,axis,delta))return true;
   if(el===modal||el.matches(portalSelector))break;
  }
  return false;
 }
 let touch=null;
 window.addEventListener('touchstart',event=>{
  const modal=topModal();
  if(!modal){touch=null;return;}
  if(!allowed(event.target,modal)){touch=null;stop(event);return;}
  const t=event.touches[0];touch=t&&event.touches.length===1?{id:t.identifier,x:t.clientX,y:t.clientY,modal}:null;
 },{capture:true,passive:false});
 window.addEventListener('touchmove',event=>{
  const modal=topModal();if(!modal)return;
  if(!allowed(event.target,modal)){stop(event);return;}
  if(!touch||touch.modal!==modal||event.touches.length!==1)return;
  const t=[...event.touches].find(t=>t.identifier===touch.id);if(!t)return;
  const dx=touch.x-t.clientX,dy=touch.y-t.clientY;
  touch.x=t.clientX;touch.y=t.clientY;
  if(event.target.closest('input[type="range"]'))return;
  if(!canScroll(event.target,modal,dx,dy)&&event.cancelable)event.preventDefault();
 },{capture:true,passive:false});
 for(const name of ['touchend','touchcancel'])window.addEventListener(name,()=>{touch=null;},{capture:true,passive:true});
 window.addEventListener('wheel',event=>{
  const modal=topModal();if(!modal)return;
  if(!allowed(event.target,modal)){stop(event);return;}
  if(!canScroll(event.target,modal,event.deltaX,event.deltaY)&&event.cancelable)event.preventDefault();
 },{capture:true,passive:false});
 for(const name of ['pointerdown','pointermove','pointerup','click','dblclick','contextmenu'])window.addEventListener(name,guard,{capture:true,passive:false});
 window.addEventListener('keydown',event=>{
  const modal=topModal();if(!modal)return;
  if(!allowed(event.target,modal)&&!['Escape','BrowserBack','GoBack'].includes(event.key)){
   stop(event);
   if(event.key==='Tab'){
    const items=[...modal.querySelectorAll('button:not([disabled]),input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(visible);
    const next=event.shiftKey?items[items.length-1]:items[0];next?.focus({preventScroll:true});
   }
  }
 },{capture:true});
 const observer=new MutationObserver(sync);
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','style']});
 sync();
})();
