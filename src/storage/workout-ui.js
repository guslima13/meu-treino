/* Workout UI binding, audit-only activation. The startup cutover remains disabled
 * until all other mutation paths have been routed. Do not activate in production.
 */
(function(root){
 'use strict';
 let pendingActionTimer=null;
 let connected=null,inFlight=null,afterCommit=null,draftActive=false,draftQueued=null,draftCallback=null,resetTerminal=false,navigationActive=false,navigationQueued=null,navigationRevision=null,deferredAction=null;
 const allowed=new Set(['refreshWeeklyPlan','start','mark','markExercise','changeLoad','finish','dismissForgottenNotice','reopen','libraryAction','renameFicha','fichaMode','editCard','fichaStructure','undoAction','registerExercise','renameCatalogExercise','deleteCatalogExercise','clearCatalogMarker','catalogAttribute','editCatalogExercise','futureAction','requestBackupExport','restoreBackup','initializeBackupReminder','postponeBackupReminder','postponeStorageAlert','cleanupHistory','saveProfile','savePreference']);
 function publish(session,confirmedResult=null){
  // A workout mutation returns a freshly hydrated confirmed state only after
  // the durable transaction succeeds. Reuse that isolated result instead of
  // parsing and normalizing the same snapshot again. Other paths are unchanged.
  const next=confirmedResult??session.confirmed();
  const reopened=Object.entries(next.sessions||{}).some(([d,s])=>s?.status==='active'&&s.actionRecovery&&state.sessions?.[d]?.status==='finished');
  const currentChanged=state.trainingLibrary?.current?.id!==next.trainingLibrary?.current?.id;
  const archivedChanged=JSON.stringify((state.trainingLibrary?.archived||[]).map(t=>t.id))!==JSON.stringify((next.trainingLibrary?.archived||[]).map(t=>t.id));
  state=next;editingWorkout=!!state.editRollback;
  newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);
  if(reopened||currentChanged||archivedChanged)hideUndo();
  if(currentChanged||archivedChanged){
   day=days.includes(next.selectedDay)?next.selectedDay:days[0];
   exerciseCollapseOverrides.clear();
   if(currentChanged)resetWeeklyFichaSelection();
  }
  durableState=JSON.stringify(next);
  if(typeof futureRefreshMenu==='function')futureRefreshMenu();
  auditRenderNavigation();
  if(currentChanged||archivedChanged){
   if(currentChanged){
    setLibraryTab('current');
    document.getElementById('backupMenuConfirm').scrollTop=0;
    if(next.buildMode)closeBackupMenu();
   }else renderTrainingLibrary();
  }
  if(Object.values(state.sessions||{}).every(s=>!isWorkoutOpenStatus(s?.status)))document.getElementById('forgottenWorkoutConfirm').hidden=true;
 }
 function failed(session,error){
  const quota=error?.name==='QuotaExceededError';
  const message=quota?'Espaço insuficiente para salvar. Os últimos dados confirmados foram preservados. Recomendamos exportar um backup e liberar espaço no dispositivo sem apagar os dados do Meu Treino. Tente novamente ou descarte apenas a alteração pendente. Não feche o aplicativo.':'A alteração não foi confirmada. Tente novamente ou descarte apenas a alteração pendente. Não feche o aplicativo.';
  if(!session.pending()){afterCommit=null;showCatalogNotice(quota?'Espaço insuficiente':'Alteração não realizada',quota?'Não foi possível salvar por falta de espaço. Os dados salvos foram mantidos. Recomendamos exportar um backup e liberar espaço no dispositivo sem apagar os dados do Meu Treino.':'Não foi possível confirmar esta alteração. Os dados salvos foram mantidos.');return;}
  auditDialog('auditIndexedDBSaveFailure',quota?'Espaço insuficiente':'Falha ao salvar',message,[
   ['Exportar backup',()=>{auditExportPending();failed(session,error);},''],
   ['Tentar novamente',()=>settle(session,()=>session.retry()),'primary'],
   ['Descartar alterações',()=>ruleConfirm('Descartar alterações','Os últimos dados salvos serão mantidos.',()=>settle(session,()=>session.discard(),true),()=>failed(session,error)),'danger']
  ]);
 }
 function settle(session,operation,discard=false,reuseConfirmedResult=false){
  if(inFlight)return;
  let success=false;
  const task=(async()=>{
   let result;
   try{result=await operation();}
   catch(error){console.warn('Operação IndexedDB não confirmada:',error?.name||'Error',error?.message||'Falha desconhecida');failed(session,error);return;}
   success=true;
   const done=afterCommit;afterCommit=null;
   if(navigationActive){
    // Navigation changes only metadata. Keep the confirmed workout and its
    // temporary undo intact, including the revision of that undo.
    if(!discard)for(const entry of undoHistory)if(entry.revision===navigationRevision)entry.revision=session.revision;
   }else{
    if(!discard&&!draftActive)hideUndo();
    publish(session,reuseConfirmedResult&&!discard?result:null);
   }
   if(!discard&&done)done();
  })();
  inFlight=task;task.finally(()=>{
   if(inFlight===task)inFlight=null;
   if(draftActive&&!session.pending()){
    draftActive=false;
    if(discard||!success||session.blocked){draftQueued=null;const notify=draftCallback;draftCallback=null;notify?.(false);}
    else if(!draftQueued){const notify=draftCallback;draftCallback=null;notify?.(true);}
   }
   if(navigationActive&&!session.pending()){
    navigationActive=false;navigationRevision=null;
    if(!success||discard||session.blocked){navigationQueued=null;deferredAction=null;}
    const action=deferredAction;deferredAction=null;if(action&&!resetTerminal){route(...action);return;}
   }
   drainDraft();drainNavigation();
  });
 }
 function drainDraft(){
  if(!connected||inFlight||draftActive||connected.busy||connected.pending()||!draftQueued)return;
  if(connected.blocked){draftQueued=null;const notify=draftCallback;draftCallback=null;notify?.(false);return;}
  const {desired}=draftQueued;draftQueued=null;draftActive=true;afterCommit=null;
  settle(connected,()=>connected.protectFutureDraft(desired));
 }
 function protectDraft(desired,onResult){
  if(!connected)return false;
  draftCallback=onResult;draftQueued={desired:structuredClone(desired)};
  drainDraft();return true;
 }
 function saveNavigation(value){
  if(!connected)return false;
  if(resetTerminal||connected.blocked)return true;
  navigationQueued=structuredClone(value);drainNavigation();return true;
 }
 function drainNavigation(){
  if(!connected||resetTerminal||inFlight||draftQueued||draftActive||navigationActive||connected.busy||connected.pending()||connected.blocked||!navigationQueued)return;
  const value=navigationQueued;navigationQueued=null;
  const mode=state.buildMode?'build':state.editRollback?'edit':null;
  if(value.draftMode!==mode||value.draftId!==(state.trainingLibrary?.current?.id??null))return;
  let prior={};try{prior=JSON.parse(readSetting('smartWorkoutUiState_v1')||'{}');}catch(_){}
  const same=Object.keys(value).filter(k=>k!=='savedAt').every(k=>value[k]===prior[k]);
  if(same)return;
  navigationActive=true;navigationRevision=connected.revision;afterCommit=null;
  settle(connected,()=>connected.savePreference({key:'smartWorkoutUiState_v1',value:JSON.stringify(value)}));
 }
 function attachForAudit(session){
  if(connected||!session||session.busy||session.blocked||session.pending())throw Error('Sessão indisponível');
  connected=session;publish(session);updateImportedGreeting();auditApplyMenuPreference();auditInstallResetOption();
 }
 function notifyPendingAction(){
  // No stale command is replayed against a changed card. Explain that the click did not apply.
  if(!root.document)return;
  const toast=document.getElementById('pendingActionNotice');if(!toast)return;
  toast.textContent='Aguarde a gravação anterior e repita a ação.';toast.classList.add('show');
  clearTimeout(pendingActionTimer);pendingActionTimer=setTimeout(()=>{toast.classList.remove('show');toast.textContent='';},4000);
 }
 function route(method,args,onCommit=null,undoMessage=null){
  if(!connected)return false;
  if(!allowed.has(method))throw Error('Operação ainda não integrada');
  if(tabConflict)return true;
  if(!resetTerminal&&navigationActive&&inFlight&&!connected.blocked){if(!deferredAction)deferredAction=[method,args,onCommit,undoMessage];else notifyPendingAction();return true;}
  if(!resetTerminal&&!inFlight&&!connected.busy&&!connected.blocked&&!connected.pending()){const before=undoMessage?undoSnapshot(connected.confirmed()):null;afterCommit=()=>{if(onCommit)onCommit();if(before)showSavedUndo({before,after:undoSnapshot(connected.confirmed()),message:undoMessage,revision:connected.revision});};settle(connected,()=>connected[method](args),false,['start','mark','markExercise','changeLoad','finish','refreshWeeklyPlan'].includes(method));}
  else if(method!=='refreshWeeklyPlan'&&!(method==='finish'&&args?.automatic))notifyPendingAction();
  return true;
 }
 function emergencyPayload(draft){if(!connected||resetTerminal)throw Error('Sessão indisponível');return connected.emergencyPayload(draft);}
 async function emergencyEvidence(){if(!connected||resetTerminal)throw Error('Sessão indisponível');return connected.emergencyEvidence();}
 async function previewReset(){if(!connected||inFlight||draftQueued||navigationQueued||resetTerminal)throw Error('Sessão indisponível');return connected.previewReset();}
 function resetAll(options){
  if(!connected||inFlight||draftQueued||navigationQueued||connected.pending()||resetTerminal)return false;
  resetTerminal=true;const gate=document.getElementById('mtSessionGate');document.documentElement.classList.add('mt-session-pending');gate.hidden=false;gate.dataset.blocked='true';document.getElementById('mtSessionTitle').textContent='MEU TREINO';document.getElementById('mtSessionMessage').textContent='Redefinindo os dados do Meu Treino…';const retry=document.getElementById('mtSessionRetry');retry.hidden=true;
  const task=(async()=>{try{await connected.resetAll(options);document.getElementById('mtSessionMessage').textContent='Dados do Meu Treino apagados. Reabra o aplicativo para iniciar uma nova configuração.';}catch(error){console.warn('Redefinição não confirmada:',error?.code||error?.name||'Error',error?.message);document.getElementById('mtSessionMessage').textContent='Não foi possível confirmar a redefinição. Reabra o aplicativo para verificar o estado dos dados. Não limpe os dados do navegador.';}finally{retry.hidden=false;retry.disabled=false;retry.textContent='Reabrir aplicativo';retry.onclick=()=>location.reload();}})();inFlight=task;task.finally(()=>{if(inFlight===task)inFlight=null;});return true;
 }
 // The confirmed transaction, not the obsolete localStorage mirror, is
 // authoritative. Pending/failed work must block even without a visible dialog.
 function readyForUpdate(draft){
  if(!connected||resetTerminal||inFlight||draftActive||draftQueued||navigationActive||navigationQueued||deferredAction||connected.busy||connected.blocked||connected.pending())return false;
  try{
   if(!draft)return true;
   const saved=connected.confirmed();
   return !!saved.futureDraft&&eq(saved.futureDraft,draft)&&connected.rules.validateDraft(saved,draft)===true&&connected.rules.currentFutureTarget(saved,draft);
  }catch(_){return false;}
 }
 function readSetting(key){if(!connected)throw Error('Sessão indisponível');if(!['smartWorkoutProfileV1','smartWorkoutUiState_v1','smartWorkoutNewExercisePickerSignatures','meuTreinoHistoryReviewAtV1','meuTreinoLastExport','meuTreinoBackupFirstUse','meuTreinoBackupSnooze','meuTreinoStorageAlertAt','meuTreinoMenuDescriptionsExpanded'].includes(key))throw Error('Configuração indisponível');return connected.storage.readValue(key);}
 function previewBackup(raw){if(!connected||inFlight||connected.busy||connected.blocked||connected.pending())throw Error('Sessão indisponível');return {...connected.previewBackup(raw),raw,expectedRevision:connected.revision};}
 function reminderDue(){return !!connected&&connected.reminderDue({busy:!!inFlight||!!draftQueued});}
 async function storageAlert(){if(!connected)throw Error('Sessão indisponível');return connected.storageAlert({busy:!!inFlight||!!draftQueued});}
 function previewHistoryCleanup(){if(!connected||inFlight||draftQueued||navigationQueued)throw Error('Sessão indisponível');return connected.previewHistoryCleanup();}
 function storageDetails(){if(!connected||inFlight||draftQueued||navigationQueued)throw Error('Sessão indisponível');return connected.storageDetails();}
 root.MeuTreinoWorkoutUI=Object.freeze({attachForAudit,route,protectDraft,saveNavigation,readyForUpdate,readSetting,previewBackup,emergencyPayload,emergencyEvidence,previewReset,resetAll,reminderDue,storageAlert,previewHistoryCleanup,storageDetails,get active(){return !!connected;},get busy(){return resetTerminal||!!inFlight||!!draftQueued||!!navigationQueued;},get draftBusy(){return draftActive||!!draftQueued;}});
})(globalThis);
