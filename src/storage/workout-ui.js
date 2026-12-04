/* Workout UI binding, audit-only activation. The startup cutover remains disabled
 * until all other mutation paths have been routed. Do not activate in production.
 */
(function(root){
 'use strict';
 let connected=null,inFlight=null,afterCommit=null;
 const allowed=new Set(['start','mark','markExercise','changeLoad','finish','reopen','libraryAction','renameFicha','fichaMode','editCard','fichaStructure','undoAction','registerExercise','renameCatalogExercise','deleteCatalogExercise','clearCatalogMarker','catalogAttribute','editCatalogExercise']);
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
   ['Tentar novamente',()=>settle(session,()=>session.retry()),'primary'],
   ['Descartar alterações',()=>ruleConfirm('Descartar alterações','Os últimos dados salvos serão mantidos.',()=>settle(session,()=>session.discard(),true),()=>failed(session)),'danger']
  ]);
 }
 function settle(session,operation,discard=false){
  if(inFlight)return;
  const task=(async()=>{
   try{await operation();}
   catch(_){failed(session);return;}
   const done=afterCommit;afterCommit=null;
   if(!discard)hideUndo();
   publish(session);
   if(!discard&&done)done();
  })();
  inFlight=task;task.finally(()=>{if(inFlight===task)inFlight=null;});
 }
 function attachForAudit(session){
  if(connected||!session||session.busy||session.blocked||session.pending())throw Error('Sessão indisponível');
  connected=session;publish(session);
 }
 function route(method,args,onCommit=null,undoMessage=null){
  if(!connected)return false;
  if(!allowed.has(method))throw Error('Operação ainda não integrada');
  if(!inFlight&&!connected.busy&&!connected.blocked&&!connected.pending()){const before=undoMessage?undoSnapshot(connected.confirmed()):null;afterCommit=()=>{if(onCommit)onCommit();if(before)showSavedUndo({before,after:undoSnapshot(connected.confirmed()),message:undoMessage,revision:connected.revision});};settle(connected,()=>connected[method](args));}
  return true;
 }
 root.MeuTreinoWorkoutUI=Object.freeze({attachForAudit,route,get active(){return !!connected;},get busy(){return !!inFlight;}});
})(globalThis);
