/* Real application rule bindings. Loaded by the generated application.
 * Call only after the classic application scripts have initialized.
 * No DOM or storage writes are performed by the factory.
 */
(function(root){
 'use strict';
 const DATA='smartWorkoutData',PROFILE='smartWorkoutProfileV1',DRAFT='smartWorkoutFutureDraftV1';
 function create(){
  return {
   classifyWorkout(x){
    if(!isValidWorkoutData(x))return 'invalid';
    try{auditDeduplicate138(x);}catch(_){return 'conflict';}
    try{const y=normalizeState(x);return isValidWorkoutData(y)&&!auditIntegrity138(y).length?'valid':'conflict';}catch(_){return 'invalid';}
   },
   validateMetadata(v){
    try{
     if(v[PROFILE]!=null)validateBackupProfile(JSON.parse(v[PROFILE]));
     validateBackupSettings(Object.fromEntries(backupSettingKeys().map(k=>[k,v[k]??null])));
     if(v[DRAFT]!=null){
      const o=JSON.parse(v[DRAFT]);
      if(!o||typeof o.generation!=='string'||!Object.hasOwn(o,'draft'))return false;
      if(v[DATA]!=null){const x=normalizeState(JSON.parse(v[DATA]));if(o.generation===x.auditDraftGeneration138&&!auditDraftValid138(x,o.draft))return false;}
     }
     return true;
    }catch(_){return false;}
   },
   // Shape and integrity validators inspect the candidate without modifying it.
   // Keep all checks; avoid cloning the already isolated candidate for each check.
   validateWorkoutReadOnly:true,
   validateWorkout:x=>isValidWorkoutData(x)&&!auditIntegrity138(x).length,
   validateDraft:(x,d)=>auditDraftValid138(x,d),newGeneration:()=>newExerciseId('draft-base'),
   fresh:()=>freshWorkoutState(),normalize:x=>normalizeState(x),isOpen:isWorkoutOpenStatus,
   start:prepareStartedWorkout,mark:prepareSetMark,markExercise:prepareExerciseMarks,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,
   cancel:prepareCancelledWorkout,reopen:prepareReopenedWorkout,
   syncCatalogDraft:(x,previous,source)=>{if(!x.editRollback&&!x.buildRollback)return;syncCommittedConsultations120(x,previous,source);const conflict=registrationChangeConflict(effectiveCatalog120(previous),effectiveCatalog120(x));if(conflict)throw Error('Variação incompatível: '+conflict);},
   registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,renameFicha:prepareRenameFicha,
   undoKey:undoStateKey,undoAllowed:isUndoMessageAllowed,undoSnapshot,undoEquivalent,inverseAction:applyInverseAction,
   beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,exitEdit:prepareExitUnchangedEditing,
   finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,fichaLoads:prepareFichaLoads151,
   replaceCard:prepareFichaReplace,swapCards:prepareFichaSwap,deleteCard:prepareFichaDelete,moveCard:prepareFichaMove,reorderCards:prepareFichaReorder,
   editCatalogExercise:prepareCatalogExerciseEdit,deleteCatalogExercise:prepareCatalogDelete,addAttribute:prepareCatalogAttributeAdd,editAttribute:prepareCatalogAttributeEdit,
   deleteAttribute:prepareCatalogAttributeDelete,renameExercise:prepareCatalogExerciseRename,
   futureAction:prepareFutureAction,currentFutureTarget:(x,t)=>futureCurrent(x)?.meta.id===t.ficha&&futureTargetValid(x,t),
   backupPayload:prepareBackupPayload,backupImport:prepareBackupImport,backupRestore:prepareBackupRestore,
   backupReminderDue,storageAlertPolicy,historyCleanupPlan,
   workoutDeadline,recordWeeklyPlan:x=>{const changed=recordWeeklyPlan(x);return recordPerformanceDay114(x)||changed;},protectedSession:s=>actionDeadline(s)>Date.now(),prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
 }
 root.MeuTreinoAppRules=Object.freeze({create});
})(globalThis);
