
function resizeRuleChecks(d,i,n){const data=currentWeekData(),k=d+'_'+i;if(Array.isArray(data[k]))data[k]=Array.from({length:n},(_,j)=>data[k][j]===true);}
function ruleLinkedNotice(sig){const d=days.find(d=>(state.workouts[d]||[]).some(e=>exerciseVariationSignature(e)===sig));if(!d)return false;if((state.workouts[d]||[]).length===1){showCatalogNotice('Excluir exercício','Este exercício é o único do treino de '+weekdayFull(d)+'. Substitua-o por outro exercício antes de excluí-lo do cadastro.');return true;}showCatalogNotice('Excluir exercício','Este exercício está vinculado ao treino atual. Retire-o da ficha antes de excluí-lo do cadastro.');const el=document.getElementById('catalogNoticeMessage');el.textContent='Este exercício está vinculado ao treino atual de ';const b=document.createElement('strong');b.style.color='#d7ff00';b.textContent=weekdayFull(d);el.append(b,document.createTextNode('. Retire-o da ficha antes de excluí-lo do cadastro.'));return true;}
// Dialog keyboard behavior: focus stays inside, starts on the safer first action, and returns on close.
function auditDialogFocus138(overlay,panel,heading,previous){
 if(!heading.id)heading.id=overlay.id+'-heading';
 panel.setAttribute('aria-labelledby',heading.id);
 const focusable=()=>[...panel.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length);
 overlay.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const list=focusable();if(!list.length){e.preventDefault();return;}
  const i=list.indexOf(document.activeElement);
  if(i<0||(e.shiftKey&&i===0)||(!e.shiftKey&&i===list.length-1)){
   e.preventDefault();list[e.shiftKey?list.length-1:0].focus({preventScroll:true});
  }
 });
 focusable()[0]?.focus({preventScroll:true});
 return ()=>{if(previous?.isConnected&&previous.getClientRects().length)previous.focus({preventScroll:true});};
}
function ruleConfirm(title,message,action,back=()=>{},labels=['Voltar','Confirmar'],kind=null){const previous=document.activeElement;let restore=()=>{};document.getElementById('ruleConfirmation')?.remove();const overlay=document.createElement('div');overlay.id='ruleConfirmation';overlay.className='confirm-backdrop';if(['Descartar alterações','Excluir ajuste','Excluir ajustes realizados','Apagar históricos antigos','Cancelar treino','Cancelar edição','Cancelar construção','Alterações não salvas'].includes(title))overlay.classList.add('dialog-destructive');if(['Cancelar treino','Cancelar edição','Cancelar construção','Alterações não salvas','Descartar alterações','Conferir dados do perfil','Alterar tipo de registro'].includes(title))overlay.classList.add('dialog-warning');if(kind){overlay.dataset.settingsWeight='true';overlay.classList.toggle('dialog-destructive',kind==='danger');overlay.classList.toggle('dialog-warning',kind==='warning');}overlay.style.zIndex='99999';const panel=document.createElement('section');panel.className='confirm-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=message;const row=document.createElement('div');row.className='confirm-actions';for(const [label,fn] of [[labels[0],back],[labels[1],action]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn'+(label===labels[1]?' primary':'');b.onclick=()=>{overlay.remove();restore();fn();};row.append(b);}panel.append(h,p,row);overlay.append(panel);document.body.append(overlay);restore=auditDialogFocus138(overlay,panel,h,previous);}
