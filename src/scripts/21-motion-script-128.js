
/* Web Animations: somente a apresentação, sem timers de persistência ou callbacks
   de negócio. Fecha janelas imediatamente para preservar o bloqueio do fundo. */
function motionAllowed128(){return document.body.classList.contains('motion-ready-128')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof Element.prototype.animate==='function'}
(function(){
 const ready=e=>{if(e.isTrusted)document.body.classList.add('motion-ready-128')};
 document.addEventListener('pointerdown',ready,{capture:true,passive:true});
 document.addEventListener('keydown',ready,true);
})();
const motionRunning128=new WeakMap();
function motionPlay128(el,frames,duration){
 if(!el||!motionAllowed128()||!el.isConnected||!el.getClientRects().length)return;
 try{motionRunning128.get(el)?.cancel();const a=el.animate(frames,{duration,easing:'cubic-bezier(.2,.7,.2,1)'});motionRunning128.set(el,a);return a}catch(_){}
}
function motionCapture128(){
 if(!motionAllowed128()||document.querySelector('.exercise-drag-source'))return null;
 const cards=[...document.querySelectorAll('#exerciseList .exercise')];
 if(cards.length>40)return null;
 return cards.map(el=>{motionRunning128.get(el)?.cancel();return {el,top:el.getBoundingClientRect().top,collapsed:el.classList.contains('is-collapsed')}});
}
function motionCards128(before){
 if(!before||!motionAllowed128())return;
 for(const item of before){
  const el=item.el;if(!el.isConnected)continue;
  const rect=el.getBoundingClientRect(),dy=item.top-rect.top;
  // Mantém layout final, sem alterar alturas fixas nem alças de arrastar.
  if(Math.abs(dy)>1&&Math.abs(dy)<900)motionPlay128(el,[{translate:'0 '+dy+'px'},{translate:'0 0px'}],200);
  if(item.collapsed&&!el.classList.contains('is-collapsed'))motionPlay128(el.querySelector('.exercise-sets-area'),[{opacity:.72},{opacity:1}],200);
 }
}
function motionCheck128(el){motionPlay128(el,[{scale:.82},{scale:1.08,offset:.65},{scale:1}],180)}
function motionProgressCapture128(){
 if(!motionAllowed128())return null;
 return ['progressBar','weeklyProgressBar'].map(id=>{const e=document.getElementById(id);return {id,width:e?.getBoundingClientRect().width||0}});
}
function motionProgress128(before){
 if(!before||!motionAllowed128())return;
 for(const p of before){const el=document.getElementById(p.id);if(!el)continue;motionRunning128.get(el)?.cancel();const width=el.getBoundingClientRect().width;if(Math.abs(width-p.width)>1)motionPlay128(el,[{width:p.width+'px'},{width:width+'px'}],250)}
}
// Ações rápidas e arrastar têm prioridade sobre efeitos decorativos em andamento.
document.addEventListener('pointerdown',()=>{for(const el of document.querySelectorAll('#exerciseList .exercise,#exerciseList .exercise-sets-area'))motionRunning128.get(el)?.cancel()},{capture:true,passive:true});
