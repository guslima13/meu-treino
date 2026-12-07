/* Migration planner for the audit branch. No production startup hook yet.
 * Must run under the existing exclusive application Web Lock. The caller
 * supplies domain validation from the current app (including schema checks).
 * Neither the planner nor the repository mutates the legacy source.
 */
(function(root){
 'use strict';
 const DATA='smartWorkoutData',RECOVERY='smartWorkoutRecoveryV2',ORIGINAL='meuTreinoRecoveryOriginal',JOURNAL='smartWorkoutImportJournalV2',DRAFT='smartWorkoutFutureDraftV1';
 const SETTINGS=['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1'];
 const FINGERPRINT='meuTreinoMigrationSourceFingerprintV1',RESET='meuTreinoResetPendingV1';
 const PROFILE='smartWorkoutProfileV1',DRAFT_ORIGINAL='meuTreinoRecoveryDraftOriginalV1';
 const KEYS=Object.freeze([DATA,RECOVERY,ORIGINAL,JOURNAL,DRAFT,PROFILE,...SETTINGS,'smartWorkoutUndoHistory','meuTreinoLastWriteAt','meuTreinoLastExport','meuTreinoBackupSnooze','meuTreinoBackupFirstUse','meuTreinoStorageAlertAt','meuTreinoMenuDescriptionsExpanded','meuTreinoStoragePersistenceRequestedV1']);
 // Separate from the immutable legacy fingerprint and all personal data.
 const GUARD='meuTreinoMigrationGuardV1';
 const guardPresent=storage=>storage.getItem(GUARD)!==null;
 function armGuard(storage){if(!guardPresent(storage)){storage.setItem(GUARD,'1');if(storage.getItem(GUARD)!=='1')throw new MigrationError('MIGRATION_GUARD_UNAVAILABLE');}}
 async function requestPersistence(storage,manager){
  try{if(storage.getItem(GUARD)!=='1'||typeof manager?.persisted!=='function'||typeof manager?.persist!=='function')return;
   const persisted=await manager.persisted();if(storage.getItem(GUARD)!=='1')return;
   storage.setItem(GUARD,'persistence-requested');if(storage.getItem(GUARD)!=='persistence-requested')return;
   if(!persisted)await manager.persist();
  }catch(_){/* Optional protection: denial/unavailability must never stop a valid session. */}
 }
 const journalKeys=new Set([DATA,PROFILE,...SETTINGS,'meuTreinoMenuDescriptionsExpanded']);
 class MigrationError extends Error{constructor(code){super(code);this.name='MigrationError';this.code=code;}}
 function capture(storage){return Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]));}
 function equal(a,b){return KEYS.every(k=>(a[k]??null)===(b[k]??null));}
 async function fingerprint(source){
  const bytes=new TextEncoder().encode(JSON.stringify(KEYS.map(k=>source[k]??null)));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function classify(raw,validateWorkout){
  if(raw===null||raw===undefined)return 'missing';
  try{const parsed=JSON.parse(raw);if(Number(parsed?.appSchema||0)>114)return 'newer';return validateWorkout(parsed);}catch(e){return 'invalid';}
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
 // Reset is the sole explicitly authorized exception to preserving legacy data.
 // Cross-store erasure is not atomic: commit a durable deletion intent first.
 // Only hashes are retained, so interrupted erasure can resume without
 // deleting new or changed legacy data that appeared after confirmation.
 async function valueHash(value){
  const bytes=new TextEncoder().encode(JSON.stringify(value??null));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 async function resetPreview({repository,storage}){
  const current=await repository.read(),source=capture(storage);
  return {revision:current?.revision??null,legacyFingerprint:await fingerprint(source)};
 }
 // Read-only eligibility check for the blocked startup screen. A valid
 // recovery, incompatible schema, conflicting history, unknown envelope,
 // unfinished import/reset or diverged legacy source must never offer erasure.
 async function corruptionResetPreview({repository,storage,validateWorkout}){
  if(typeof validateWorkout!=='function')throw new MigrationError('RESET_NOT_AVAILABLE');
  const current=await repository.read(),source=capture(storage),v=current?.values??source;
  const denied=()=>{throw new MigrationError('RESET_NOT_AVAILABLE');};
  if(v[JOURNAL]!=null||source[JOURNAL]!=null||v[RESET]!=null)denied();
  const hash=await fingerprint(source);
  if(current&&v[FINGERPRINT]!==hash)denied();
  const statuses=[DATA,RECOVERY,ORIGINAL].map(k=>classify(v[k],validateWorkout));
  if(statuses.some(s=>!['invalid','missing'].includes(s))||!statuses.slice(0,2).includes('invalid'))denied();
  if(current&&[DATA,RECOVERY,ORIGINAL].some(k=>['newer','conflict'].includes(classify(source[k],validateWorkout))))denied();
  if(!equal(source,capture(storage)))denied();
  const reread=await repository.read();
  if((reread?.revision??null)!==(current?.revision??null))denied();
  return {revision:current?.revision??null,legacyFingerprint:hash};
 }
 async function finishReset(repository,storage,current){
  let intent;
  try{intent=JSON.parse(current.values[RESET]);}catch(_){throw new MigrationError('RESET_INTENT_INVALID');}
  if(!intent||intent.version!==1||!intent.hashes||Object.keys(intent.hashes).length!==KEYS.length||KEYS.some(k=>typeof intent.hashes[k]!=='string'||!/^[a-f0-9]{64}$/.test(intent.hashes[k]))||Object.keys(current.values).some(k=>k!==RESET))throw new MigrationError('RESET_INTENT_INVALID');
  const source=capture(storage);
  // Validate all remaining entries before deleting any of them.
  for(const k of KEYS)if(source[k]!=null&&await valueHash(source[k])!==intent.hashes[k])throw new MigrationError('RESET_LEGACY_CHANGED');
  if(!equal(source,capture(storage)))throw new MigrationError('RESET_LEGACY_CHANGED');
  for(const k of KEYS)if(source[k]!=null){
   if(storage.getItem(k)!==source[k])throw new MigrationError('RESET_LEGACY_CHANGED');
   storage.removeItem(k);
   if(storage.getItem(k)!==null)throw new MigrationError('RESET_LEGACY_INCOMPLETE');
  }
  for(const k of ['meuTreinoLocalSettingsV1','meuTreinoLastPageLocalV1','meuTreinoRestTimerLocalV1','meuTreinoRestTimerRuntimeV1']){storage.removeItem(k);if(storage.getItem(k)!==null)throw new MigrationError('RESET_LOCAL_PREFERENCES_INCOMPLETE');}
  const empty=capture(storage);
  if(KEYS.some(k=>empty[k]!==null))throw new MigrationError('RESET_LEGACY_INCOMPLETE');
  const hash=await fingerprint(empty);
  if(!equal(empty,capture(storage)))throw new MigrationError('RESET_LEGACY_CHANGED');
  const done=await repository.commit(current.revision,{[RESET]:null,[FINGERPRINT]:hash});
  const reread=await repository.read();
  if(!reread||reread.revision!==done.revision||Object.keys(reread.values).length!==1||reread.values[FINGERPRINT]!==hash||!equal(empty,capture(storage)))throw new MigrationError('RESET_VERIFY_FAILED');
  if(guardPresent(storage)){storage.removeItem(GUARD);if(guardPresent(storage))throw new MigrationError('RESET_GUARD_INCOMPLETE');}
  return {created:false,snapshot:reread,events:['reset-completed']};
 }
 async function reset({repository,storage,expectedRevision,expectedLegacyFingerprint,confirmed=false,confirmationText=''}){
  if(confirmed!==true||confirmationText!=='APAGAR TUDO')throw new MigrationError('RESET_CONFIRMATION_REQUIRED');
  const current=await repository.read(),source=capture(storage);
  if(current?.values[RESET]!=null)throw new MigrationError('RESET_ALREADY_PENDING');
  if((current?.revision??null)!==expectedRevision||await fingerprint(source)!==expectedLegacyFingerprint)throw new MigrationError('RESET_PREVIEW_STALE');
  const hashes=Object.fromEntries(await Promise.all(KEYS.map(async k=>[k,await valueHash(source[k])])));
  if(!equal(source,capture(storage)))throw new MigrationError('RESET_PREVIEW_STALE');
  const marker=JSON.stringify({version:1,hashes});
  let committed;
  if(current===null){
   const created=await repository.migrate({[RESET]:marker});
   if(!created.created)throw new MigrationError('RESET_PREVIEW_STALE');
   committed=created.snapshot;
  }else{
   const patch=Object.fromEntries(Object.keys(current.values).map(k=>[k,null]));patch[RESET]=marker;
   committed=await repository.commit(current.revision,patch);
  }
  return finishReset(repository,storage,committed);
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
  try{legacy=capture(storage);if(guardPresent(storage))legacy[GUARD]=storage.getItem(GUARD);}catch(e){legacyError=String(e?.message||e);}
  return {format:'meu-treino-emergency-evidence-v1',exportedAt:new Date().toISOString(),indexedDB,legacy,pending,readError,legacyError};
 }
 async function migrate({repository,storage,validateWorkout,validateMetadata}){
  const current=await repository.read();
  if(current!==null){
   if(current.values[RESET]!=null)return finishReset(repository,storage,current);
   // Do not consult or restore localStorage over an already migrated snapshot.
   // Existing DB corruption or unsupported schema must be handled by the caller.
   // Until a cutover policy exists, detect legacy changes instead of silently ignoring them.
   if(current.values[FINGERPRINT]!==await fingerprint(capture(storage)))throw new MigrationError('LEGACY_DIVERGED');
   const status=classify(current.values[DATA],validateWorkout);
   if(status!=='valid'&&!(status==='missing'&&current.values[RECOVERY]==null&&current.values[ORIGINAL]==null&&current.values[DRAFT]==null&&current.values[DRAFT_ORIGINAL]==null))return recoverExisting(repository,current,validateWorkout,validateMetadata);
   if(current.values[JOURNAL]!=null||validateMetadata(current.values)!==true)throw new MigrationError('EXISTING_INVALID');
   return {created:false,snapshot:current,events:[]};
  }
  if(guardPresent(storage))throw new MigrationError('MIGRATED_SNAPSHOT_MISSING');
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
 // Recovery of a missing authoritative snapshot is explicit, never from stale legacy data.
 async function restoreMissing({repository,storage,values,expectedLegacyFingerprint,validateWorkout,validateMetadata,confirmed=false}){
  if(confirmed!==true||!guardPresent(storage)||await repository.readRaw()!==null)throw new MigrationError('MISSING_RESTORE_NOT_AVAILABLE');
  const source=capture(storage),hash=await fingerprint(source);
  if(hash!==expectedLegacyFingerprint)throw new MigrationError('SOURCE_CHANGED');
  if(!values||Object.keys(values).some(k=>![DATA,RECOVERY,PROFILE,...SETTINGS,'meuTreinoMenuDescriptionsExpanded'].includes(k))||classify(values[DATA],validateWorkout)!=='valid'||values[RECOVERY]!==values[DATA]||validateMetadata(values)!==true)throw new MigrationError('METADATA_INVALID');
  if(!equal(source,capture(storage))||!guardPresent(storage))throw new MigrationError('SOURCE_CHANGED');
  const prepared={...values,[FINGERPRINT]:hash};
  const created=await repository.migrate(prepared);
  if(!created.created)throw new MigrationError('CONCURRENT_MIGRATION');
  const saved=await repository.read();
  if(!saved||saved.revision!==created.snapshot.revision||!equal(saved.values,prepared)||saved.values[FINGERPRINT]!==hash||!equal(source,capture(storage)))throw new MigrationError('VERIFY_FAILED');
  return saved;
 }
 root.MeuTreinoMigration=Object.freeze({migrate,plan,emergencyEvidence,resetPreview,corruptionResetPreview,reset,restoreMissing,armGuard,guardPresent,requestPersistence,guardKey:GUARD,keys:KEYS,MigrationError});
})(globalThis);
