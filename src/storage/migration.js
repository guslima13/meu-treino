/* Migration planner for the audit branch. No production startup hook yet.
 * Must run under the existing exclusive application Web Lock. The caller
 * supplies domain validation from the current app (including schema checks).
 * Neither the planner nor the repository mutates the legacy source.
 */
(function(root){
 'use strict';
 const DATA='smartWorkoutData',RECOVERY='smartWorkoutRecoveryV2',ORIGINAL='meuTreinoRecoveryOriginal',JOURNAL='smartWorkoutImportJournalV2',DRAFT='smartWorkoutFutureDraftV1';
 const SETTINGS=['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1'];
 const FINGERPRINT='meuTreinoMigrationSourceFingerprintV1';
 const PROFILE='smartWorkoutProfileV1',DRAFT_ORIGINAL='meuTreinoRecoveryDraftOriginalV1';
 const KEYS=Object.freeze([DATA,RECOVERY,ORIGINAL,JOURNAL,DRAFT,PROFILE,...SETTINGS,'smartWorkoutUndoHistory','meuTreinoLastWriteAt','meuTreinoLastExport','meuTreinoBackupSnooze','meuTreinoBackupFirstUse','meuTreinoStorageAlertAt','meuTreinoMenuDescriptionsExpanded','meuTreinoStoragePersistenceRequestedV1']);
 const journalKeys=new Set([DATA,PROFILE,...SETTINGS]);
 class MigrationError extends Error{constructor(code){super(code);this.name='MigrationError';this.code=code;}}
 function capture(storage){return Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]));}
 function equal(a,b){return KEYS.every(k=>(a[k]??null)===(b[k]??null));}
 async function fingerprint(source){
  const bytes=new TextEncoder().encode(JSON.stringify(KEYS.map(k=>source[k]??null)));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function classify(raw,validateWorkout){
  if(raw===null||raw===undefined)return 'missing';
  try{const parsed=JSON.parse(raw);if(Number(parsed?.appSchema||0)>112)return 'newer';return validateWorkout(parsed);}catch(e){return 'invalid';}
 }
 function plan(source,{validateWorkout,validateMetadata}){
  if(typeof validateWorkout!=='function'||typeof validateMetadata!=='function')throw TypeError('Validadores obrigatórios');
  const values={...source},events=[];
  if(values[JOURNAL]!==null){
   let journal;
   try{journal=JSON.parse(values[JOURNAL]);}catch(e){throw new MigrationError('JOURNAL_INVALID');}
   if(!journal||typeof journal!=='object'||Array.isArray(journal)||!Object.hasOwn(journal,DATA)||Object.entries(journal).some(([k,v])=>!journalKeys.has(k)||(v!==null&&typeof v!=='string')))throw new MigrationError('JOURNAL_INVALID');
   Object.assign(values,journal);values[JOURNAL]=null;events.push('interrupted-import');
  }
  const primary=classify(values[DATA],validateWorkout);
  if(primary==='newer')throw new MigrationError('NEWER_SCHEMA');
  if(primary==='conflict')throw new MigrationError('HISTORY_CONFLICT');
  if(primary!=='valid'){
   const recovery=classify(values[RECOVERY],validateWorkout);
   if(primary==='missing'&&recovery==='missing'&&values[ORIGINAL]===null&&values[DRAFT]===null){
    events.push('empty');
   }else{
    if(recovery!=='valid')throw new MigrationError(recovery==='newer'?'NEWER_SCHEMA':'NO_VALID_RECOVERY');
    if(values[DATA]!==null&&values[ORIGINAL]!==null&&values[ORIGINAL]!==values[DATA])throw new MigrationError('MULTIPLE_ORIGINALS');
    if(values[DATA]!==null)values[ORIGINAL]=values[DATA];
    values[DATA]=values[RECOVERY];events.push('recovered');
   }
  }
  // Validate profile, preferences and draft; never silently erase a bad value.
  if(validateMetadata(values)!==true)throw new MigrationError('METADATA_INVALID');
  return {values,events};
 }
 // Recovery never substitutes a backup for a newer schema or a conflicting history.
 async function recoverExisting(repository,current,validateWorkout,validateMetadata){
  const v=current.values,primary=classify(v[DATA],validateWorkout),recovery=classify(v[RECOVERY],validateWorkout);
  if(primary==='newer')throw new MigrationError('NEWER_SCHEMA');
  if(primary==='conflict')throw new MigrationError('HISTORY_CONFLICT');
  if(recovery!=='valid')throw new MigrationError(recovery==='newer'?'NEWER_SCHEMA':'EXISTING_INVALID');
  if(v[JOURNAL]!=null)throw new MigrationError('EXISTING_INVALID');
  if(v[DATA]!=null&&v[ORIGINAL]!=null&&v[ORIGINAL]!==v[DATA])throw new MigrationError('MULTIPLE_ORIGINALS');
  const patch={[DATA]:v[RECOVERY]},events=['recovered-indexeddb'];
  if(v[DATA]!=null)patch[ORIGINAL]=v[DATA];
  // A sidecar tied to the lost generation cannot safely be applied to
  // another snapshot. Keep its exact raw bytes for emergency rescue.
  if(v[DRAFT]!=null){
   let compatible=false;
   try{const overlay=JSON.parse(v[DRAFT]),base=JSON.parse(v[RECOVERY]);compatible=!!overlay&&typeof base.auditDraftGeneration138==='string'&&overlay.generation===base.auditDraftGeneration138&&validateMetadata({...v,[DATA]:v[RECOVERY]})===true;}catch(_){}
   if(!compatible){
    if(v[DRAFT_ORIGINAL]!=null&&v[DRAFT_ORIGINAL]!==v[DRAFT])throw new MigrationError('MULTIPLE_ORIGINAL_DRAFTS');
    patch[DRAFT_ORIGINAL]=v[DRAFT];patch[DRAFT]=null;events.push('draft-preserved-for-rescue');
   }
  }
  if(validateMetadata({...v,...patch})!==true)throw new MigrationError('METADATA_INVALID');
  const saved=await repository.commit(current.revision,patch);
  const reread=await repository.read();
  if(!reread||reread.revision!==saved.revision||Object.entries(patch).some(([k,val])=>(reread.values[k]??null)!==val))throw new MigrationError('VERIFY_FAILED');
  return {created:false,snapshot:reread,events};
 }
 // This is evidence, NOT an importable backup. It remains read-only and
 // never copies storage belonging to unrelated applications.
 async function emergencyEvidence({repository,storage,pending=null}){
  let indexedDB=null,readError=null,legacy=null,legacyError=null;
  try{indexedDB=await repository.readRaw();}catch(e){readError=String(e?.message||e);}
  try{legacy=capture(storage);}catch(e){legacyError=String(e?.message||e);}
  return {format:'meu-treino-emergency-evidence-v1',exportedAt:new Date().toISOString(),indexedDB,legacy,pending,readError,legacyError};
 }
 async function migrate({repository,storage,validateWorkout,validateMetadata}){
  const current=await repository.read();
  if(current!==null){
   // Do not consult or restore localStorage over an already migrated snapshot.
   // Existing DB corruption or unsupported schema must be handled by the caller.
   // Until a cutover policy exists, detect legacy changes instead of silently ignoring them.
   if(current.values[FINGERPRINT]!==await fingerprint(capture(storage)))throw new MigrationError('LEGACY_DIVERGED');
   const status=classify(current.values[DATA],validateWorkout);
   if(status!=='valid'&&!(status==='missing'&&current.values[RECOVERY]==null&&current.values[ORIGINAL]==null&&current.values[DRAFT]==null&&current.values[DRAFT_ORIGINAL]==null))return recoverExisting(repository,current,validateWorkout,validateMetadata);
   if(current.values[JOURNAL]!=null||validateMetadata(current.values)!==true)throw new MigrationError('EXISTING_INVALID');
   return {created:false,snapshot:current,events:[]};
  }
  const before=capture(storage),prepared=plan(before,{validateWorkout,validateMetadata});
  prepared.values[FINGERPRINT]=await fingerprint(before);
  if(!equal(before,capture(storage)))throw new MigrationError('SOURCE_CHANGED');
  const result=await repository.migrate(prepared.values);
  if(!result.created)throw new MigrationError('CONCURRENT_MIGRATION');
  const confirmed=await repository.read();
  if(!confirmed||confirmed.revision!==result.snapshot.revision||!equal(confirmed.values,prepared.values)||confirmed.values[FINGERPRINT]!==prepared.values[FINGERPRINT])throw new MigrationError('VERIFY_FAILED');
  if(!equal(before,capture(storage)))throw new MigrationError('SOURCE_CHANGED_AFTER_COMMIT');
  return {created:true,snapshot:confirmed,events:prepared.events};
 }
 root.MeuTreinoMigration=Object.freeze({migrate,plan,emergencyEvidence,keys:KEYS,MigrationError});
})(globalThis);
