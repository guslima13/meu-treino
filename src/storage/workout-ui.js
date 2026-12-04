/* Workout UI binding, audit-only activation. The startup cutover remains disabled
 * until all other mutation paths have been routed. Do not activate in production.
 */
(function(root){
 'use strict';
 let connected=null,inFlight=null,afterCommit=null,draftActive=false,draftQueued=null,draftCallback=null,resetTerminal=false;
 const allowed=new Set(['start','mark','markExercise','changeLoad','finish','reopen','libraryAction','renameFicha','fichaMode','editCard','fichaStructure','undoAction','registerExercise','renameCatalogExercise','deleteCatalogExercise','clearCatalogMarker','catalogAttribute','editCatalogExercise','futureAction','requestBackupExport','restoreBackup','initializeBackupReminder','postponeBackupReminder','postponeStorageAlert','cleanupHistory','saveProfile','savePreference']);
 function publish(session){
  const next=session.confirmed();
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
 function failed(session){
  if(!session.pending()){afterCommit=null;showCatalogNotice('Alteração não realizada','Não foi possível confirmar esta alteração. Os dados salvos foram mantidos.');return;}
  auditDialog('auditIndexedDBSaveFailure','Falha ao salvar','A alteração não foi confirmada. Tente novamente ou descarte apenas a alteração pendente. Não feche o aplicativo.',[
   ['Exportar backup',()=>{auditExportPending();failed(session);},''],
   ['Tentar novamente',()=>settle(session,()=>session.retry()),'primary'],
   ['Descartar alterações',()=>ruleConfirm('Descartar alterações','Os últimos dados salvos serão mantidos.',()=>settle(session,()=>session.discard(),true),()=>failed(session)),'danger']
  ]);
 }
 function settle(session,operation,discard=false){
  if(inFlight)return;
  let success=false;
  const task=(async()=>{
   try{await operation();}
   catch(error){console.warn('Operação IndexedDB não confirmada:',error?.name||'Error',error?.message||'Falha desconhecida');failed(session);return;}
   success=true;
   const done=afterCommit;afterCommit=null;
   if(!discard&&!draftActive)hideUndo();
   publish(session);
   if(!discard&&done)done();
  })();
  inFlight=task;task.finally(()=>{
   if(inFlight===task)inFlight=null;
   if(draftActive&&!session.pending()){
    draftActive=false;
    if(discard||!success||session.blocked){draftQueued=null;const notify=draftCallback;draftCallback=null;notify?.(false);}
    else if(!draftQueued){const notify=draftCallback;draftCallback=null;notify?.(true);}
   }
   drainDraft();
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
 function attachForAudit(session){
  if(connected||!session||session.busy||session.blocked||session.pending())throw Error('Sessão indisponível');
  connected=session;publish(session);updateImportedGreeting();auditApplyMenuPreference();auditInstallResetOption();
 }
 function route(method,args,onCommit=null,undoMessage=null){
  if(!connected)return false;
  if(!allowed.has(method))throw Error('Operação ainda não integrada');
  if(!resetTerminal&&!inFlight&&!connected.busy&&!connected.blocked&&!connected.pending()){const before=undoMessage?undoSnapshot(connected.confirmed()):null;afterCommit=()=>{if(onCommit)onCommit();if(before)showSavedUndo({before,after:undoSnapshot(connected.confirmed()),message:undoMessage,revision:connected.revision});};settle(connected,()=>connected[method](args));}
  return true;
 }
 function emergencyPayload(draft){if(!connected||resetTerminal)throw Error('Sessão indisponível');return connected.emergencyPayload(draft);}
 async function emergencyEvidence(){if(!connected||resetTerminal)throw Error('Sessão indisponível');return connected.emergencyEvidence();}
 async function previewReset(){if(!connected||inFlight||draftQueued||resetTerminal)throw Error('Sessão indisponível');return connected.previewReset();}
 function resetAll(options){
  if(!connected||inFlight||draftQueued||connected.pending()||resetTerminal)return false;
  resetTerminal=true;const gate=document.getElementById('mtSessionGate');document.documentElement.classList.add('mt-session-pending');gate.hidden=false;gate.dataset.blocked='true';document.getElementById('mtSessionTitle').textContent='MEU TREINO';document.getElementById('mtSessionMessage').textContent='Redefinindo os dados do Meu Treino…';const retry=document.getElementById('mtSessionRetry');retry.hidden=true;
  const task=(async()=>{try{await connected.resetAll(options);document.getElementById('mtSessionMessage').textContent='Dados do Meu Treino apagados. Reabra o aplicativo para iniciar uma nova configuração.';}catch(error){console.warn('Redefinição não confirmada:',error?.code||error?.name||'Error',error?.message);document.getElementById('mtSessionMessage').textContent='Não foi possível confirmar a redefinição. Reabra o aplicativo para verificar o estado dos dados. Não limpe os dados do navegador.';}finally{retry.hidden=false;retry.disabled=false;retry.textContent='Reabrir aplicativo';retry.onclick=()=>location.reload();}})();inFlight=task;task.finally(()=>{if(inFlight===task)inFlight=null;});return true;
 }
 function readSetting(key){if(!connected)throw Error('Sessão indisponível');if(!['smartWorkoutProfileV1','smartWorkoutUiState_v1','smartWorkoutNewExercisePickerSignatures','meuTreinoHistoryReviewAtV1','meuTreinoLastExport','meuTreinoBackupFirstUse','meuTreinoBackupSnooze','meuTreinoStorageAlertAt','meuTreinoMenuDescriptionsExpanded'].includes(key))throw Error('Configuração indisponível');return connected.storage.snapshot().values[key]??null;}
 function previewBackup(raw){if(!connected||inFlight||connected.busy||connected.blocked||connected.pending())throw Error('Sessão indisponível');return {...connected.previewBackup(raw),raw,expectedRevision:connected.revision};}
 function reminderDue(){return !!connected&&connected.reminderDue({busy:!!inFlight||!!draftQueued});}
 async function storageAlert(){if(!connected)throw Error('Sessão indisponível');return connected.storageAlert({busy:!!inFlight||!!draftQueued});}
 function previewHistoryCleanup(){if(!connected||inFlight||draftQueued)throw Error('Sessão indisponível');return connected.previewHistoryCleanup();}
 root.MeuTreinoWorkoutUI=Object.freeze({attachForAudit,route,protectDraft,readSetting,previewBackup,emergencyPayload,emergencyEvidence,previewReset,resetAll,reminderDue,storageAlert,previewHistoryCleanup,get active(){return !!connected;},get busy(){return resetTerminal||!!inFlight||!!draftQueued;},get draftBusy(){return draftActive||!!draftQueued;}});
})(globalThis);
