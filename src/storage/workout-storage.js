/* Async workout persistence adapter. Audit branch only, not yet wired to UI.
 * A confirmed snapshot is the only source of truth. The caller holds Web Locks.
 * Every operation is awaited; concurrent requests fail instead of overwriting.
 */
(function(root){
 'use strict';
 const DATA='smartWorkoutData',RECOVERY='smartWorkoutRecoveryV2',DRAFT='smartWorkoutFutureDraftV1',CLOCK='meuTreinoLastWriteAt';
 class Pending extends Error{constructor(){super('Aguarde a confirmação da gravação anterior.');this.name='StoragePendingError';}}
 class Unresolved extends Error{constructor(){super('Confirme ou descarte a alteração pendente antes de continuar.');this.name='StorageUnresolvedError';}}
 const clone=x=>structuredClone(x);
 // Real repository envelopes contain exactly four fields and immutable
 // string/null values. Copy both object layers; preserve generic defensive
 // cloning for anything outside the known shape. No validator is bypassed.
 function copyEnvelope(x){
  const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
  const keys=plain(x)?Reflect.ownKeys(x):[];
  if(keys.length!==4||!['format','revision','migrated','values'].every(k=>keys.includes(k))||x.format!==1||x.migrated!==true||!Number.isSafeInteger(x.revision)||!plain(x.values))return clone(x);
  for(const k of Reflect.ownKeys(x.values)){const d=Object.getOwnPropertyDescriptor(x.values,k);if(typeof k!=='string'||!d.enumerable||!Object.hasOwn(d,'value')||!(d.value===null||typeof d.value==='string'))return clone(x);}
  for(const k of keys){const d=Object.getOwnPropertyDescriptor(x,k);if(!d.enumerable||!Object.hasOwn(d,'value'))return clone(x);}
  return {...x,values:{...x.values}};
 }
 const value=(x,k)=>x.values[k]??null;
 const equalPatch=(x,patch)=>Object.entries(patch).every(([k,v])=>value(x,k)===v);
 class WorkoutStorage{
  constructor({repository,snapshot,validateWorkout,validateDraft,newGeneration,validateWorkoutReadOnly=false}){
   if(!snapshot||!Number.isSafeInteger(snapshot.revision)||typeof validateWorkout!=='function'||typeof validateDraft!=='function'||typeof newGeneration!=='function')throw TypeError('Adaptador não inicializado');
   this.repository=repository;this.confirmed=copyEnvelope(snapshot);this.validateWorkout=validateWorkout;this.validateWorkoutReadOnly=validateWorkoutReadOnly===true;this.validateDraft=validateDraft;this.newGeneration=newGeneration;
   this.busy=false;this.pending=null;this.blocked=false;
  }
  get revision(){return this.confirmed.revision;}
  snapshot(){return copyEnvelope(this.confirmed);}
  readValue(key){const v=value(this.confirmed,key);if(v!==null&&typeof v!=='string')throw Error('Valor não textual');return v;}
  pendingSnapshot(){return this.pending?clone(this.pending):null;}
  guard(){
   if(this.busy)throw new Pending();
   if(this.blocked||this.pending)throw new Unresolved();
  }
  // Only the audited real application rules opt into read-only validation.
  // Generic/injected validators retain the defensive copy by default.
  checkWorkout(candidate){if(this.validateWorkout(this.validateWorkoutReadOnly?candidate:clone(candidate))!==true)throw Error('Dados de treino inconsistentes');}
  async commitWorkout(candidate,{clock=null,clearUndo=false,compactRecovery=false,storageAlertAt=null,storageAlertLevel=null}={}){
   this.guard();
   const next=clone(candidate);this.checkWorkout(next);
   const previous=value(this.confirmed,DATA);
   // JSON.parse already creates an isolated copy of the previous committed
   // state. The validator cannot mutate the immutable serialized recovery.
   if(previous!==null&&this.validateWorkout(JSON.parse(previous))!==true)throw Error('Dados de treino inconsistentes');
   const generation=this.newGeneration();
   if(typeof generation!=='string'||!generation||generation===next.auditDraftGeneration138)throw Error('Geração de rascunho inválida');
   next.auditDraftGeneration138=generation;
   // Match the legacy full-save semantics: a candidate may include a valid
   // protected draft. Clearing the sidecar must not erase that draft.
   if(next.futureDraft!=null&&this.validateDraft(clone(next),clone(next.futureDraft))!==true)throw Error('Rascunho inconsistente');
   this.checkWorkout(next);
   const patch={[DATA]:JSON.stringify(next),[DRAFT]:null};
   if(compactRecovery===true)patch[RECOVERY]=patch[DATA];
   else if(previous!==null)patch[RECOVERY]=previous;
   if(clearUndo===true)patch.smartWorkoutUndoHistory=null;
   if(storageAlertAt!==null){if(!Number.isFinite(storageAlertAt)||storageAlertAt<0||!compactRecovery||!['attention','critical'].includes(storageAlertLevel))throw Error('Adiamento inválido');patch.meuTreinoStorageAlertAt=String(storageAlertAt);patch.meuTreinoStorageAlertLevelV1=storageAlertLevel;}else if(storageAlertLevel!==null)throw Error('Adiamento inválido');
   if(clock!==null){
    const last=Number(value(this.confirmed,CLOCK)||0);
    if(!Number.isFinite(clock)||clock<last)throw Error('Relógio inconsistente');
    patch[CLOCK]=String(clock);
   }
   return this.begin(patch,'workout');
  }
  async commitRestore(candidate,metadata={}){
   this.guard();
   const next=clone(candidate);
   if(next.futureDraft!=null&&this.validateDraft(clone(next),clone(next.futureDraft))!==true)throw Error('Rascunho inconsistente');
   const generation=this.newGeneration();
   if(typeof generation!=='string'||!generation||generation===next.auditDraftGeneration138)throw Error('Geração inválida');
   next.auditDraftGeneration138=generation;this.checkWorkout(next);
   const allowed=new Set(['smartWorkoutProfileV1','smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1','meuTreinoMenuDescriptionsExpanded']);
   for(const [k,v] of Object.entries(metadata))if(!allowed.has(k)||!(v===null||typeof v==='string'))throw Error('Configuração inválida');
   const patch={...metadata,[DATA]:JSON.stringify(next),[DRAFT]:null,smartWorkoutUndoHistory:null,smartWorkoutImportJournalV2:null};
   const previous=value(this.confirmed,DATA);
   if(previous!==null){this.checkWorkout(JSON.parse(previous));patch[RECOVERY]=previous;}
   return this.begin(patch,'restore');
  }
  async commitDraft(desired){
   this.guard();
   const raw=value(this.confirmed,DATA);
   if(raw===null)throw Error('Salve a base antes de proteger o rascunho.');
   const base=JSON.parse(raw),generation=base.auditDraftGeneration138;
   this.checkWorkout(base);
   if(typeof generation!=='string'||!generation||this.validateDraft(clone(base),clone(desired))!==true)throw Error('Rascunho inconsistente');
   const patch={[DRAFT]:JSON.stringify({generation,draft:desired})};
   return this.begin(patch,'draft');
  }
  async begin(patch,kind){
   this.guard();
   this.pending={expected:this.revision,patch:clone(patch),kind};
   return this.attempt();
  }
  async attempt(){
   if(this.busy)throw new Pending();
   if(this.blocked||!this.pending)throw new Unresolved();
   const operation=this.pending;this.busy=true;
   try{
    const saved=await this.repository.commit(operation.expected,operation.patch);
    if(saved.revision!==operation.expected+1||!equalPatch(saved,operation.patch)){
     this.blocked=true;throw Error('Confirmação de gravação inconsistente');
    }
    this.confirmed=copyEnvelope(saved);this.pending=null;return this.snapshot();
   }catch(e){
    // On failure keep the candidate and the last known committed snapshot.
    // A conflicting revision must never be retried over a newer state.
    if(e?.name==='StorageConflictError')this.blocked=true;
    throw e;
   }finally{this.busy=false;}
  }
  async retry(){
   if(this.busy)throw new Pending();
   if(this.blocked||!this.pending)throw new Unresolved();
   const operation=this.pending;this.busy=true;
   try{
    const actual=await this.repository.read();
    if(!actual||actual.revision!==operation.expected||!equalPatch(actual,this.confirmed.values)){
     // No assumption that an identical newer write belongs to this operation.
     this.blocked=true;throw new Unresolved();
    }
   }finally{this.busy=false;}
   return this.attempt();
  }
  async discard(){
   if(this.busy)throw new Pending();
   if(!this.pending||this.blocked)throw new Unresolved();
   this.busy=true;
   try{
    const actual=await this.repository.read();
    if(!actual||actual.revision!==this.revision||!equalPatch(actual,this.confirmed.values)){
     this.blocked=true;throw new Unresolved();
    }
    this.pending=null;return this.snapshot();
   }finally{this.busy=false;}
  }
 }
 root.MeuTreinoWorkoutStorage=Object.freeze({WorkoutStorage,Pending,Unresolved});
})(globalThis);
