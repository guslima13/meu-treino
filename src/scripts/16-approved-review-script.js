
// Importação: simula a regra existente em uma cópia, sem modificar o backup ou os dados locais.
function futureImportComparison(imported,local,useBackup){
 const candidate=structuredClone(imported);futureImportNotes(candidate,local,useBackup);
 const current=local.futureAdjustments||[],result=candidate.futureAdjustments||[];
 const oldPlans=futurePlans(local),newPlans=futurePlans(candidate);
 const compatible=(a,b)=>a.id===b.id&&a.ficha===b.ficha&&a.exerciseId===b.exerciseId&&a.day===b.day&&a.text===b.text&&a.done===b.done&&futureSamePlan(oldPlans.find(p=>p.meta.id===a.ficha),newPlans.find(p=>p.meta.id===b.ficha));
 return {localCount:current.length,backupCount:(imported.futureAdjustments||[]).length,loss:current.filter(a=>!result.some(b=>compatible(a,b))).length,resultCount:result.length};
}
function refreshFutureImportPreview(){
 if(!pendingImportedBackup)return;
 const use=document.getElementById('auditRestoreFuture').checked;
 const c=futureImportComparison(pendingImportedBackup.imported,state,use);
 const el=document.getElementById('futureImportPreview');
 el.innerHTML=`<div><span>Ajustes atuais</span><strong>${c.localCount}</strong></div><div><span>Ajustes no backup</span><strong>${c.backupCount}</strong></div><div><span>Ajustes após importar</span><strong>${c.resultCount}</strong></div><p>${use?'As anotações do backup substituirão as atuais.':'Serão preservadas apenas as anotações com vínculos compatíveis.'}</p>${c.loss?`<p class="import-loss">${c.loss} ajuste(s) atual(is) não serão mantidos exatamente como estão. Exporte um backup atual antes de continuar.</p>`:''}`;
}
document.getElementById('auditRestoreFuture').addEventListener('change',refreshFutureImportPreview);
// Navegação temporária; não armazena rolagem entre reinicializações.
(function(){
 const pages=['settingsPage','myProfilePage','backupMenuConfirm','summaryPage','weeklyEvolutionPage','performancePage114','infoCatalogModal','futurePage','dataBackupMenu','storageDetails'];
 const visible=id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&getComputedStyle(e).display!=='none';};
 let saved=null;
 document.addEventListener('click',e=>{if(e.target.closest('#headerMenu .header-menu-item')&&!pages.some(visible)){saved={y:window.scrollY,day,library:state.trainingLibrary?.current?.id,mode:state.buildMode?'build':editingWorkout?'edit':'normal'};}},true);
 const observer=new MutationObserver(()=>{
  if(!saved||pages.some(visible))return;
  const v=saved;saved=null;
  if(v.day!==day||v.library!==state.trainingLibrary?.current?.id||v.mode!==(state.buildMode?'build':editingWorkout?'edit':'normal'))return;
  requestAnimationFrame(()=>{if(!pages.some(visible)&&v.day===day)window.scrollTo(0,Math.min(v.y,Math.max(0,document.documentElement.scrollHeight-window.innerHeight)));});
 });
 pages.forEach(id=>{const el=document.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden']});});
})();
// Voltar: reutiliza as ações de cancelamento existentes, nunca ações de confirmação.
(function(){
 const safeVisible=e=>e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
 const byId=id=>document.getElementById(id);
 const keyboardField=()=>document.activeElement?.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=submit])');
 const overlays=()=>[...document.querySelectorAll('.confirm-backdrop:not([hidden]),.replace-modal-backdrop,#modal.open,.summary-page:not([hidden]),.catalog-page:not([hidden])')].filter(safeVisible).sort((a,b)=>(Number(getComputedStyle(b).zIndex)||0)-(Number(getComputedStyle(a).zIndex)||0)||((a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)?1:-1));
 function action(){
  if(keyboardField()&&window.visualViewport&&window.innerHeight-visualViewport.height>100){document.activeElement.blur();return true;}
  const menu=byId('headerMenu');if(safeVisible(menu)){closeHeaderMenu();return true;}
  const picker=[...document.querySelectorAll('.styled-select-menu[data-portal="true"]')].find(safeVisible);if(picker){closeStyledSelectMenu(picker);return true;}
  const top=overlays()[0];if(top){
   const id=top.id;
   if(id==='exerciseReplaceModal'){closeReplaceModal();return true;}
   if(id==='futureEditor'){futureCloseEditor();return true;}
   if(id==='modal'){auditDiscardForm('exerciseForm',closeModal);return true;}
   if(id==='settingsPage'){leaveSettings();return true;}
   if(id==='myProfilePage'){auditDiscardForm('myProfileForm',closeMyProfile);return true;}
   if(id==='futurePage'){closeFuturePage();return true;}
   if(id==='ruleConfirmation'){top.querySelector('.confirm-actions button')?.click();return true;}
   // Apenas botões de retorno/cancelamento, sem jamais acionar confirmação.
   const cancel=[...top.querySelectorAll('button')].find(b=>safeVisible(b)&&!b.disabled&&/^(voltar|cancelar|fechar|continuar editando|agora não|depois|ok)$/i.test(b.textContent.trim()));
   if(cancel)cancel.click();return true;
  }
  if(editingWorkout){cancelWorkoutEditing();return true;}
  if(state.buildMode){requestCancelBuild();return true;}
  return false;
 }
 // Uma entrada extra somente enquanto uma tela/modal/modo exige tratamento.
 const needsGuard=()=>safeVisible(byId('headerMenu'))||overlays().length>0||editingWorkout||state.buildMode;
 const key='meuTreinoBackGuard';let armed=!!history.state?.[key],releasing=false;
 function arm(){if(armed||releasing||!needsGuard())return;try{history.pushState({...history.state,[key]:true},'');armed=true;}catch(_){}}
 function sync(){if(needsGuard()){arm();return;}if(armed&&!releasing){armed=false;releasing=true;history.back();}}
 window.addEventListener('popstate',()=>{if(releasing){releasing=false;arm();return;}if(!armed)return;armed=false;action();arm();});
 const mo=new MutationObserver(sync);mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
 document.addEventListener('click',()=>queueMicrotask(sync));sync();
})();
// Ajuste pelo visualViewport: acompanha a geometria, sem rolar a página de fundo.
(function(){
 let previous=null,raf=0,settle=0,lastHeight=0;
 const selector='textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=submit]):not([type=hidden]):not([type=range]):not([readonly]):not([disabled])';
 const visible=el=>!!el&&!el.hidden&&el.getClientRects().length>0;
 const activeTarget=field=>field?.matches(selector)?field.closest('.confirm-backdrop,#modal,.summary-page,.catalog-page'):null;
 function clear(){clearTimeout(settle);if(previous)previous.classList.remove('keyboard-review-target');document.body.classList.remove('keyboard-review-open');previous=null;}
 function reveal(field,target){
  if(document.activeElement!==field||!visible(target)||previous!==target)return;
  const vp=window.visualViewport;if(!vp)return;
  // Ajustar somente um contêiner interno; scrollIntoView pode mover a página e o viewport.
  for(let box=field.parentElement;box&&target.contains(box);box=box.parentElement){
   if(/auto|scroll/.test(getComputedStyle(box).overflowY)&&box.scrollHeight>box.clientHeight+2){
    const r=field.getBoundingClientRect(),b=box.getBoundingClientRect();
    const top=Math.max(b.top,vp.offsetTop)+8,bottom=Math.min(b.bottom,vp.offsetTop+vp.height)-8;
    if(bottom>top){const delta=r.bottom>bottom?r.bottom-bottom:r.top<top?r.top-top:0;if(delta)box.scrollTop+=delta;}
    break;
   }
   if(box===target)break;
  }
 }
 function fit(){
  raf=0;const vp=window.visualViewport;if(!vp||vp.scale>=1.15){clear();return;}
  const field=document.activeElement,focus=activeTarget(field);
  // Ajustes futuros já têm um mecanismo próprio: não aplicar dois redimensionamentos.
  if(focus?.id==='futureEditor'){clear();return;}
  const target=visible(focus)?focus:visible(previous)?previous:null;
  if(!previous&&!focus)lastHeight=window.innerHeight;
  if(!lastHeight)lastHeight=window.innerHeight;
  const gap=Math.max(window.innerHeight,lastHeight)-vp.height;
  const opened=!!target&&gap>(previous?45:90);
  if(!opened){clear();if(gap<45)lastHeight=window.innerHeight;return;}
  if(previous&&previous!==target)previous.classList.remove('keyboard-review-target');
  // Atualizar primeiro as dimensões e só depois ativar as regras de layout.
  for(const [k,v] of Object.entries({top:vp.offsetTop,left:vp.offsetLeft,width:vp.width,height:vp.height})){
   const name='--review-vp-'+k,value=v+'px';if(document.body.style.getPropertyValue(name)!==value)document.body.style.setProperty(name,value);
  }
  previous=target;target.classList.add('keyboard-review-target');document.body.classList.add('keyboard-review-open');
  // Aguardar a animação do teclado estabilizar antes de corrigir a rolagem interna.
  clearTimeout(settle);if(focus===target)settle=setTimeout(()=>reveal(field,target),140);
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(fit);}
 function onFocus(){if(!previous&&window.visualViewport&&window.innerHeight-window.visualViewport.height<45)lastHeight=window.innerHeight;schedule();}
 window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);window.addEventListener('resize',schedule);window.addEventListener('orientationchange',()=>{clear();lastHeight=0;schedule();});document.addEventListener('focusin',onFocus);document.addEventListener('focusout',schedule);
})();
// Atualização: a instalação fica aguardando; somente o usuário autoriza a ativação.
if('serviceWorker' in navigator)(()=>{
 let registration=null,checking=false,offered=null,snoozed=false,requested=false,dismissOffer=null;
 const notice=document.createElement('div');notice.id='reviewUpdateNotice';notice.hidden=true;notice.setAttribute('role','status');notice.textContent='Nova versão disponível. Conclua a atividade atual para atualizar.';document.body.append(notice);
 function protectedDraft(){if(globalThis.MeuTreinoWorkoutUI?.active)return MeuTreinoWorkoutUI.readyForUpdate(state.futureDraft);if(!state.futureDraft)return true;try{const raw=localStorage.getItem('smartWorkoutData');return raw===observedWorkoutRaw&&!!raw&&localStorage.getItem(draftStorageKey138)===observedDraftRaw138&&eq(auditApplyDraft138(JSON.parse(raw),draftOverlay138).futureDraft,state.futureDraft)&&futureTargetValid(state,state.futureDraft);}catch(_){return false;}}
 const busy=()=>auditBusy(document.getElementById('safeUpdateDialog'))||!!pendingImportedBackup||!!window.meuTreinoReadingBackup||!!storageRollbackPending||!!futureEditor||!protectedDraft()||!!document.querySelector('#headerMenu:not([hidden]),.replace-modal-backdrop');
 function validWaiting(){const worker=registration?.waiting;return worker?.state==='installed'?worker:null;}
 function clearOffer(){dismissOffer?.();dismissOffer=null;offered=null;}
 function inspect(){
  const waiting=validWaiting();if(!waiting||!navigator.serviceWorker.controller){notice.hidden=true;if(!requested)clearOffer();return;}
  if(requested)return;
  if(offered&&offered!==waiting)clearOffer();
  if(snoozed){notice.hidden=true;return;}
  if(busy()){notice.hidden=false;return;}notice.hidden=true;
  if(offered===waiting||document.getElementById('safeUpdateDialog'))return;
  offered=waiting;
  waiting.addEventListener('statechange',inspect);
  dismissOffer=auditDialog('safeUpdateDialog','Atualização disponível','Uma nova versão do aplicativo está disponível. A atualização não altera os dados salvos.',[['Depois',()=>{snoozed=true;clearOffer();},''],['Atualizar',()=>{if(busy()){clearOffer();return;}const latest=validWaiting();if(latest!==waiting||!navigator.serviceWorker.controller){clearOffer();check();return;}requested=true;try{latest.postMessage({type:'MEU_TREINO_ACTIVATE'});}catch(_){requested=false;clearOffer();}},'primary']]);
 }
 async function check(){if(checking||!navigator.onLine)return;checking=true;try{if(!registration){const existing=await navigator.serviceWorker.getRegistration();const scope=new URL('./',location.href).href,legacyUrl=new URL('./sw.js',location.href).href;const legacy=existing?.scope===scope&&[existing.active,existing.waiting,existing.installing].some(w=>w?.scriptURL===legacyUrl);registration=await navigator.serviceWorker.register(legacy?'./sw.js':'./service-worker.js',{updateViaCache:'none'});registration.addEventListener('updatefound',()=>{registration.installing?.addEventListener('statechange',inspect);});}await registration.update();inspect();}catch(e){inspect();console.warn('Não foi possível verificar a atualização:',e);}finally{checking=false;}}
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requested){requested=false;if(!busy())location.reload();else{notice.textContent='Atualização instalada. Reabra o aplicativo após concluir a atividade.';notice.hidden=false;}}});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='MEU_TREINO_ACTIVATION_DENIED'){requested=false;offered=null;snoozed=true;showCatalogNotice('Atualização adiada','Existe outra aba aberta. Feche as outras abas do aplicativo antes de atualizar.');}});
 window.addEventListener('online',check);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});setInterval(check,300000);setInterval(inspect,1500);check();
})();
