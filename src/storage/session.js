/* Integration boundary for the real domain rules, in audit only.
 * The application Web Lock must already be held. There is deliberately
 * no automatic legacy/IndexedDB dual-write or partial production cutover.
 */
(function(root){
 'use strict';
 const DATA='smartWorkoutData',DRAFT='smartWorkoutFutureDraftV1';
 class Session{
  constructor(storage,rules,legacyStorage){this.storage=storage;this.rules=rules;this.legacyStorage=legacyStorage;this.resetClosed=false;}
  get busy(){return this.storage.busy;}
  get blocked(){return this.storage.blocked;}
  get revision(){return this.storage.revision;}
  pending(){return this.storage.pendingSnapshot();}
  confirmed(){
   if(this.resetClosed)throw Error('Sessão encerrada; reabra o aplicativo após a redefinição');
   const raw=this.storage.readValue(DATA),draftRaw=this.storage.readValue(DRAFT);
   const state=raw==null?this.rules.fresh():this.rules.normalize(JSON.parse(raw));
   if(draftRaw!=null){
    const overlay=JSON.parse(draftRaw);
    if(overlay.generation===state.auditDraftGeneration138){
     if(!this.rules.validateDraft(state,overlay.draft))throw Error('Rascunho inconsistente');
     if(overlay.draft===null)delete state.futureDraft;else state.futureDraft=structuredClone(overlay.draft);
    }
   }
   return state;
  }
  async mutate(selectedDay,apply,catalogSource=null){
   this.storage.guard();
   if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const candidate=this.confirmed(),now=this.rules.now();
   const previous=catalogSource?structuredClone(candidate):null;
   const changed=apply(candidate);
   if(changed===false)return this.confirmed();
   if(previous&&this.rules.syncCatalogDraft)this.rules.syncCatalogDraft(candidate,previous,catalogSource);
   this.rules.prepare(candidate,selectedDay??candidate.selectedDay);
   await this.storage.commitWorkout(candidate,{clock:now});
   return this.confirmed();
  }
  async refreshWeeklyPlan(){
   this.storage.guard();if(this.rules.clockUnsafe()||!this.rules.recordWeeklyPlan)return this.confirmed();
   const x=this.confirmed();if(!this.rules.recordWeeklyPlan(x))return x;
   await this.storage.commitWorkout(x,{clock:this.rules.now()});return this.confirmed();
  }
  async start({targetDay,selectedDay=targetDay}){
   return this.mutate(selectedDay,x=>this.rules.start(x,targetDay));
  }
  async mark({targetDay,index,set,done,selectedDay=targetDay}){
   return this.mutate(selectedDay,x=>{this.rules.mark(x,targetDay,index,set,done);});
  }
  async markExercise({targetDay,index,selectedDay=targetDay}){
   return this.mutate(selectedDay,x=>{this.rules.markExercise(x,targetDay,index);});
  }
  async changeLoad({targetDay,index,set,value,selectedDay=targetDay}){
   return this.mutate(selectedDay,x=>{
    const s=x.sessions?.[targetDay];
    if(!s||!this.rules.isOpen(s.status)||x.buildMode||x.editRollback)throw Error('Treino indisponível');
    const cutoff=this.rules.workoutDeadline?this.rules.workoutDeadline(s):new Date(new Date(s.startedAt).setHours(23,59,0,0));
    if(!Number.isFinite(+cutoff)||this.rules.now()>=+cutoff)throw Error('Treino indisponível');
    return this.rules.changeLoad(x,targetDay,index,set,value);
   });
  }
  async registerExercise({exercise,selectedDay}){
   if(!exercise||typeof exercise!=='object')throw Error('Exercício inválido');
   return this.mutate(selectedDay,x=>{this.rules.registerExercise(x,exercise);},'ordinary');
  }
  async clearCatalogMarker({signature,selectedDay}){
   if(typeof signature!=='string')throw Error('Marcador inválido');
   return this.mutate(selectedDay,x=>{const markers=x.newExercisePickerSignatures||[];if(!markers.includes(signature))return false;x.newExercisePickerSignatures=markers.filter(s=>s!==signature);});
  }
  async libraryAction({action,id=null,confirmed=false,selectedDay}){
   if(confirmed!==true)throw Error('Confirmação da ficha obrigatória');
   this.storage.guard();
   if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const prior=this.confirmed(),now=this.rules.now();
   const candidate=this.rules.libraryAction(prior,{action,id},selectedDay??prior.selectedDay);
   this.rules.libraryCommit(prior,candidate);
   this.rules.prepare(candidate,candidate.selectedDay);
   await this.storage.commitWorkout(candidate,{clock:now,clearUndo:true});
   return this.confirmed();
  }
  async renameFicha({id,name,selectedDay}){
   this.storage.guard();if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const prior=this.confirmed(),candidate=structuredClone(prior),now=this.rules.now();
   this.rules.renameFicha(candidate,id,name);this.rules.libraryCommit(prior,candidate);this.rules.prepare(candidate,selectedDay??candidate.selectedDay);
   await this.storage.commitWorkout(candidate,{clock:now,clearUndo:true});return this.confirmed();
  }
  async editCard({targetDay,exercise,adding=false,index=null,destination=targetDay,confirmed=false,selectedDay=targetDay}){
   if(confirmed!==true||!exercise||typeof exercise!=='object')throw Error('Confirmação de edição obrigatória');
   return this.mutate(selectedDay,x=>{if(!x.buildMode&&!x.editRollback){if(adding||destination!==targetDay||!this.rules.fichaLoads)throw Error('Apenas séries e cargas podem ser alteradas');return this.rules.fichaLoads(x,targetDay,index,exercise);}this.rules.fichaCard(x,targetDay,exercise,{adding,index});if(!adding&&destination!==targetDay){if(destination==='-')this.rules.deleteCard(x,targetDay,index);else this.rules.moveCard(x,targetDay,index,destination);}});
  }
  async undoAction({entry,selectedDay}){
   this.storage.guard();if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const prior=this.confirmed();
   if(!entry||entry.revision!==this.revision||!this.rules.undoAllowed(entry.message)||entry.stateKey!==this.rules.undoKey(prior)||!this.rules.undoEquivalent(entry.after,this.rules.undoSnapshot(prior))||Object.values(prior.sessions||{}).some(s=>this.rules.isOpen(s?.status)||this.rules.protectedSession(s)))throw Error('Alteração não disponível para desfazer');
   const candidate=this.rules.inverseAction(prior,entry);if(!candidate)throw Error('Não foi possível desfazer');
   this.rules.prepare(candidate,selectedDay??candidate.selectedDay);
   await this.storage.commitWorkout(candidate,{clock:this.rules.now(),clearUndo:true});return this.confirmed();
  }
  async fichaStructure({action,targetDay,index,exerciseId,sourceDay,sourceIndex,toIndex,confirmed=false,selectedDay=targetDay}){
   if(confirmed!==true)throw Error('Confirmação obrigatória');
   return this.mutate(selectedDay,x=>{
    if(action==='replace')return this.rules.replaceCard(x,targetDay,index,exerciseId);
    if(action==='swap')return this.rules.swapCards(x,targetDay,index,sourceDay,sourceIndex);
    if(action==='delete')return this.rules.deleteCard(x,targetDay,index);
    if(action==='move')return this.rules.moveCard(x,sourceDay,index,targetDay);
    if(action==='reorder')return this.rules.reorderCards(x,targetDay,index,toIndex);
    throw Error('Operação estrutural inválida');
   });
  }
  async deleteCatalogExercise({signature,confirmed=false,selectedDay}){
   if(confirmed!==true||typeof signature!=='string')throw Error('Confirmação de exclusão obrigatória');
   return this.mutate(selectedDay,x=>this.rules.deleteCatalogExercise(x,signature),'ordinary');
  }
  async editCatalogExercise({id,exercise,confirmed=false,selectedDay}){
   if(confirmed!==true||!exercise||typeof exercise!=='object')throw Error('Confirmação obrigatória');
   return this.mutate(selectedDay,x=>this.rules.editCatalogExercise(x,id,exercise),'direct-exercise');
  }
  async catalogAttribute({action,category,value,newValue,unit=null,preposition=null,replacements={},confirmed=false,selectedDay}){
   if(confirmed!==true)throw Error('Confirmação obrigatória');
   return this.mutate(selectedDay,x=>{
    if(action==='add')return this.rules.addAttribute(x,category,value,unit,preposition);
    if(action==='edit')return this.rules.editAttribute(x,category,value,newValue,unit);
    if(action==='delete')return this.rules.deleteAttribute(x,category,value,replacements);
    throw Error('Operação inválida');
   },'ordinary');
  }
  async renameCatalogExercise({signature,newName,variation=null,confirmed=false,selectedDay}){
   if(confirmed!==true)throw Error('Confirmação obrigatória');
   return this.mutate(selectedDay,x=>this.rules.renameExercise(x,signature,newName,variation),'ordinary');
  }
  async futureAction(operation){
   this.storage.guard();
   const candidate=this.confirmed();
   this.rules.futureAction(candidate,operation);
   // Unlike a ficha save, legacy futureCommit does not prune or change
   // weekly progress or selected day. Preserve the exact domain behavior.
   const now=this.rules.now();
   await this.storage.commitWorkout(candidate,{clock:this.rules.clockUnsafe()?null:now});
   return this.confirmed();
  }
  async protectFutureDraft(desired){
   this.storage.guard();
   const candidate=this.confirmed();
   if(this.rules.validateDraft(candidate,desired)!==true)throw Error('Rascunho inconsistente');
   if(desired!==null&&!this.rules.currentFutureTarget(candidate,desired))throw Error('Ficha indisponível');
   const raw=this.storage.readValue(DATA);
   // First protection on an old/empty base creates a durable generation.
   if(raw==null||!JSON.parse(raw).auditDraftGeneration138){
    if(desired===null)delete candidate.futureDraft;else candidate.futureDraft=structuredClone(desired);
    await this.storage.commitWorkout(candidate);
   }else await this.storage.commitDraft(desired);
   return this.confirmed();
  }
  async saveProfile(profile){
   this.storage.guard();
   const serialized=JSON.stringify(profile),values=this.storage.snapshot().values;
   if(!profile||this.rules.validateMetadata({...values,smartWorkoutProfileV1:serialized})!==true)throw Error('Perfil inválido');
   if(values.smartWorkoutProfileV1===serialized)return;
   await this.storage.begin({smartWorkoutProfileV1:serialized},'profile');
  }
  async savePreference({key,value}){
   this.storage.guard();
   if(!['smartWorkoutUiState_v1','meuTreinoMenuDescriptionsExpanded'].includes(key)||typeof value!=='string')throw Error('Preferência inválida');
   if(key==='meuTreinoMenuDescriptionsExpanded'&&!['0','1'].includes(value))throw Error('Preferência inválida');
   const values=this.storage.snapshot().values;
   if(this.rules.validateMetadata({...values,[key]:value})!==true)throw Error('Preferência inválida');
   if(values[key]===value)return;
   await this.storage.begin({[key]:value},'preference');
  }
  reminderDue({busy=false}={}){
   return this.rules.backupReminderDue(Object.fromEntries(['meuTreinoLastExport','meuTreinoBackupFirstUse','meuTreinoBackupSnooze'].map(k=>[k,this.storage.readValue(k)])),this.rules.now(),busy||this.busy||this.blocked||!!this.pending());
  }
  async initializeBackupReminder(){
   this.storage.guard();
   if(Number(this.storage.readValue('meuTreinoBackupFirstUse'))>0)return this.reminderDue();
   await this.storage.begin({meuTreinoBackupFirstUse:String(this.rules.now())},'backup-first-use');
   return this.reminderDue();
  }
  async postponeBackupReminder(){
   this.storage.guard();
   await this.storage.begin({meuTreinoBackupSnooze:String(this.rules.now()+7*86400000)},'backup-snooze');
  }
  async requestBackupExport(requestDownload){
   this.storage.guard();
   // The callback must request the download and report synchronous failure.
   // No claim is made that the browser actually saved the file.
   if(typeof requestDownload!=='function')throw Error('Exportação indisponível');
   const payload=this.backupPayload(),revision=this.revision;
   const requested=requestDownload(JSON.stringify(payload,null,2));
   if(requested!==true)return false;
   if(this.revision!==revision)throw Error('Base alterada durante exportação');
   await this.storage.begin({meuTreinoLastExport:payload.backupExportedAt,meuTreinoBackupSnooze:null},'backup-requested');
   return true;
  }
  async storageAlert({estimate=null,busy=false}={}){
   if(estimate===null){try{estimate=await navigator.storage.estimate();}catch(_){estimate={};}}
   return this.rules.storageAlertPolicy(estimate,{meuTreinoStorageAlertAt:this.storage.readValue('meuTreinoStorageAlertAt'),meuTreinoStorageAlertLevelV1:this.storage.readValue('meuTreinoStorageAlertLevelV1')},this.rules.now(),busy||this.busy||this.blocked||!!this.pending());
  }
  async postponeStorageAlert(estimate){
   this.storage.guard();
   const policy=await this.storageAlert({estimate});
   if(!policy.known||policy.level==='normal')return false;
   await this.storage.begin({meuTreinoStorageAlertAt:String(this.rules.now()+policy.snoozeDays*86400000),meuTreinoStorageAlertLevelV1:policy.level},'storage-snooze');
   return true;
  }
  storageDetails(){
   this.storage.guard();return this.storage.snapshot().values;
  }
  previewHistoryCleanup(){
   this.storage.guard();
   const x=this.confirmed();
   if(x.buildMode||x.editRollback||Object.values(x.sessions||{}).some(s=>this.rules.isOpen(s?.status)||this.rules.protectedSession(s)))throw Error('Conclua o treino ou a edição antes da limpeza');
   const {candidate,...preview}=this.rules.historyCleanupPlan(x,new Date(this.rules.now()));
   return {...preview,revision:this.revision};
  }
  async cleanupHistory({expectedRevision,expectedCutoff,confirmed=false,estimate=null,manual=false}){
   if(confirmed!==true||expectedRevision!==this.revision)throw Error('Confirme a limpeza novamente');
   const alert=manual?null:await this.storageAlert({estimate});
   if(!manual&&(!alert.known||alert.level==='normal'))throw Error('Limpeza não indicada pela capacidade');
   this.storage.guard();
   if(expectedRevision!==this.revision)throw Error('Prévia desatualizada');
   const x=this.confirmed();
   if(x.buildMode||x.editRollback||Object.values(x.sessions||{}).some(s=>this.rules.isOpen(s?.status)||this.rules.protectedSession(s)))throw Error('Conclua o treino ou a edição antes da limpeza');
   if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const plan=this.rules.historyCleanupPlan(x,new Date(this.rules.now()));
   if(plan.cutoff!==expectedCutoff)throw Error('Prévia desatualizada');
   if(!plan.count)return x;
   // Explicit cleanup atomically updates both valid copies, without erasing
   // independent corruption evidence or the legacy source during audit.
   await this.storage.commitWorkout(plan.candidate,{clock:this.rules.now(),clearUndo:true,compactRecovery:true,storageAlertAt:alert?this.rules.now()+alert.snoozeDays*86400000:null,storageAlertLevel:alert?.level??null});
   return this.confirmed();
  }
  async previewReset(){
   this.storage.guard();
   const x=this.confirmed();
   if(x.buildMode||x.editRollback||Object.values(x.sessions||{}).some(s=>this.rules.isOpen(s?.status)||this.rules.protectedSession(s)))throw Error('Conclua o treino ou a edição antes de redefinir');
   const preview=await root.MeuTreinoMigration.resetPreview({repository:this.storage.repository,storage:this.legacyStorage});
   if(preview.revision!==this.revision)throw Error('Base alterada; reabra o aplicativo');
   return preview;
  }
  async resetAll({expectedRevision,expectedLegacyFingerprint,confirmed=false,confirmationText=''}){
   if(confirmed!==true||confirmationText!=='APAGAR TUDO')throw Error('Confirmação reforçada obrigatória');
   const preview=await this.previewReset();
   if(preview.revision!==expectedRevision||preview.legacyFingerprint!==expectedLegacyFingerprint)throw Error('Confirme a redefinição novamente');
   this.storage.guard();
   // Do not allow stale in-memory data to be written after a partial or
   // successful reset. Reopening resolves any persisted deletion intent.
   this.storage.busy=true;
   try{
    return await root.MeuTreinoMigration.reset({repository:this.storage.repository,storage:this.legacyStorage,expectedRevision,expectedLegacyFingerprint,confirmed,confirmationText});
   }finally{
    this.resetClosed=true;this.storage.blocked=true;this.storage.busy=false;this.storage.repository.close();
   }
  }
  emergencyPayload(editorDraft=undefined){
   const saved=this.storage.snapshot().values,pending=this.pending(),values={...saved,...(pending?.patch||{})};
   const x=values[DATA]==null?this.rules.fresh():this.rules.normalize(JSON.parse(values[DATA]));
   if(values[DRAFT]!=null){const overlay=JSON.parse(values[DRAFT]);if(overlay.generation===x.auditDraftGeneration138){if(overlay.draft===null)delete x.futureDraft;else x.futureDraft=overlay.draft;}}
   if(editorDraft!==undefined){if(!this.rules.validateDraft(x,editorDraft))throw Error('Rascunho inconsistente');if(editorDraft===null)delete x.futureDraft;else x.futureDraft=structuredClone(editorDraft);}
   if(x.futureDraft!=null&&!this.rules.validateDraft(x,x.futureDraft))throw Error('Rascunho inconsistente');
   const settings=Object.fromEntries(['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1','meuTreinoMenuDescriptionsExpanded'].map(k=>[k,values[k]??null]));
   settings.smartWorkoutNewExercisePickerSignatures=JSON.stringify(x.newExercisePickerSignatures||[]);
   const payload=this.rules.backupPayload(x,JSON.parse(values.smartWorkoutProfileV1??'null'),settings,new Date(this.rules.now()));
   if(x.futureDraft!=null)payload.futureDraft=structuredClone(x.futureDraft);
   return payload;
  }
  async emergencyEvidence(){return root.MeuTreinoMigration.emergencyEvidence({repository:this.storage.repository,storage:this.legacyStorage,pending:this.pending()});}
  backupPayload(){
   const snapshot=this.storage.snapshot(),x=this.confirmed();
   const profile=JSON.parse(snapshot.values.smartWorkoutProfileV1??'null');
   const settings=Object.fromEntries(['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1','meuTreinoMenuDescriptionsExpanded'].map(k=>[k,snapshot.values[k]??null]));
   settings.smartWorkoutNewExercisePickerSignatures=JSON.stringify(x.newExercisePickerSignatures||JSON.parse(settings.smartWorkoutNewExercisePickerSignatures||'[]'));
   return this.rules.backupPayload(x,profile,settings,new Date(this.rules.now()));
  }
  previewBackup(raw){
   const x=this.confirmed(),markers=x.newExercisePickerSignatures||JSON.parse(this.storage.readValue('smartWorkoutNewExercisePickerSignatures')||'[]');
   return this.rules.backupImport(raw,markers);
  }
  async restoreBackup({raw,choices={},expectedRevision,confirmed=false}){
   if(confirmed!==true||expectedRevision!==this.revision)throw Error('Confirme a substituição dos dados novamente');
   this.storage.guard();
   const local=this.confirmed();
   if(local.buildMode||local.editRollback||Object.values(local.sessions||{}).some(s=>this.rules.isOpen(s?.status)||this.rules.protectedSession(s)))throw Error('Conclua o treino ou a edição antes de importar');
   // Validate again at confirmation; no editable preview is trusted.
   const preview=this.previewBackup(raw);
   const existing=JSON.parse(this.storage.readValue('smartWorkoutProfileV1')??'null');
   if(choices.profile===true&&preview.hasProfile&&existing?.weightHistoryV1?.length&&!preview.profile?.weightHistoryV1&&choices.weightHistoryLoss!==true)throw Error('Confirme a substituição do histórico de peso');
   const {imported,metadata}=this.rules.backupRestore(preview,local,choices);
   if(this.rules.validateMetadata({...this.storage.snapshot().values,...metadata,smartWorkoutData:JSON.stringify(imported),smartWorkoutFutureDraftV1:null})!==true)throw Error('Configuração inválida');
   await this.storage.commitRestore(imported,metadata);
   return this.confirmed();
  }
  async fichaMode({action,confirmed=false,confirmedLoss=false,selectedDay}){
   if(confirmed!==true)throw Error('Confirmação da operação obrigatória');
   this.storage.guard();
   if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const prior=this.confirmed(),now=this.rules.now();
   let candidate=structuredClone(prior);
   switch(action){
    case 'begin-edit': this.rules.beginEdit(candidate,selectedDay??prior.selectedDay);candidate.selectedDay=selectedDay??prior.selectedDay;break;
    case 'finish-edit': this.rules.finishEdit(candidate,confirmedLoss===true);break;
    case 'cancel-edit': candidate=this.rules.cancelEdit(candidate);break;
    case 'exit-edit': candidate=this.rules.exitEdit(candidate);break;
    case 'finish-build': candidate=this.rules.finishBuild(candidate);this.rules.libraryCommit(prior,candidate);break;
    case 'cancel-build': candidate=this.rules.cancelBuild(candidate);this.rules.libraryCommit(prior,candidate,true);break;
    default: throw Error('Operação de ficha inválida');
   }
   this.rules.prepare(candidate,candidate.selectedDay);
   await this.storage.commitWorkout(candidate,{clock:now,clearUndo:action!=='begin-edit'});
   return this.confirmed();
  }
  async reopen({targetDay,kind,expectedFinishedAt,confirmed=false,selectedDay=targetDay}){
   if(confirmed!==true||typeof expectedFinishedAt!=='string')throw Error('Confirmação de reabertura obrigatória');
   return this.mutate(selectedDay,x=>this.rules.reopen(x,targetDay,kind,expectedFinishedAt));
  }
  async dismissForgottenNotice({targetDay,expectedStartedAt,selectedDay=targetDay}){
   return this.mutate(selectedDay,x=>{
    const s=x.sessions?.[targetDay];if(!s||!this.rules.isOpen(s.status)||s.startedAt!==expectedStartedAt)throw Error('Treino indisponível');
    const start=new Date(s.startedAt),notice=this.rules.workoutDeadline?this.rules.workoutDeadline(s,23,30):new Date(new Date(start).setHours(23,30,0,0)),cutoff=this.rules.workoutDeadline?this.rules.workoutDeadline(s):new Date(new Date(start).setHours(23,59,0,0));
    const now=this.rules.now();if(!Number.isFinite(+start)||now<+notice||now>=+cutoff)throw Error('Aviso fora do período');
    if(s.forgottenNoticeDismissedFor===s.startedAt)return false;
    s.forgottenNoticeDismissedFor=s.startedAt;
   });
  }
  async finish({targetDay,automatic=false,finishedAt=null,confirmedCancellation=false,selectedDay=targetDay}){
   this.storage.guard();
   const candidate=this.confirmed();
   const session=candidate.sessions?.[targetDay];
   if(!session||!this.rules.isOpen(session.status)||candidate.buildMode||candidate.editRollback)throw Error('Treino não está disponível para finalização');
   if(this.rules.clockUnsafe())throw Error('Relógio inconsistente');
   const cutoff=this.rules.workoutDeadline?this.rules.workoutDeadline(session):new Date(new Date(session.startedAt).setHours(23,59,0,0));
   if(!Number.isFinite(+cutoff))throw Error('Data de início inválida');
   const now=this.rules.now();
   if(now>=+cutoff){automatic=true;finishedAt=cutoff.toISOString();}
   const marks=candidate.weeklyChecks?.[session.week]||{};
   const hasMarks=(candidate.workouts[targetDay]||[]).some((e,i)=>(marks[targetDay+'_'+i]||[]).slice(0,Number(e.sets)||1).some(v=>v===true));
   if(!hasMarks){
    if(!automatic&&confirmedCancellation!==true)throw Error('Confirmação de cancelamento obrigatória');
    this.rules.cancel(candidate,targetDay,{automatic});
   }else this.rules.finish(candidate,targetDay,{automatic},finishedAt);
   this.rules.prepare(candidate,selectedDay);
   await this.storage.commitWorkout(candidate,{clock:now});
   return this.confirmed();
  }
  async retry(){await this.storage.retry();return this.confirmed();}
  async discard(){await this.storage.discard();return this.confirmed();}
  close(){if(this.busy)throw Error('Gravação pendente');this.storage.repository.close();}
 }
 async function open({repository,legacyStorage,rules}){
  const migrated=await root.MeuTreinoMigration.migrate({repository,storage:legacyStorage,validateWorkout:rules.classifyWorkout,validateMetadata:rules.validateMetadata});
  const adapter=new root.MeuTreinoWorkoutStorage.WorkoutStorage({repository,snapshot:migrated.snapshot,validateWorkout:rules.validateWorkout,validateDraft:rules.validateDraft,newGeneration:rules.newGeneration,validateWorkoutReadOnly:rules.validateWorkoutReadOnly===true});
  const session=new Session(adapter,rules,legacyStorage);
  session.confirmed(); // Fail closed if the committed data cannot be hydrated.
  return {session,created:migrated.created,events:migrated.events};
 }
 root.MeuTreinoStorageSession=Object.freeze({open,emergencyEvidence:options=>root.MeuTreinoMigration.emergencyEvidence(options),resetPreview:options=>root.MeuTreinoMigration.resetPreview(options),reset:options=>root.MeuTreinoMigration.reset(options)});
})(globalThis);
