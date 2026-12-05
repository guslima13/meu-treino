// Integration test of migration using actual 1.1.41 domain validators.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
 const p=await ctx.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
 for(const name of ['indexeddb','migration'])await p.addScriptTag({path:path.join(root,'src/storage',name+'.js')});
 const results=await p.evaluate(async()=>{
  const api=MeuTreinoMigration,dbapi=MeuTreinoIndexedDB,K='smartWorkoutData',R='smartWorkoutRecoveryV2',J='smartWorkoutImportJournalV2',P='smartWorkoutProfileV1',D='smartWorkoutFutureDraftV1';
  const validateWorkout=x=>{
   if(!isValidWorkoutData(x))return 'invalid';
   try{auditDeduplicate138(x);}catch{return 'conflict';}
   try{const y=normalizeState(x);return isValidWorkoutData(y)&&!auditIntegrity138(y).length?'valid':'conflict';}catch{return 'invalid';}
  };
  const validateMetadata=v=>{try{
   if(v[P]!=null)validateBackupProfile(JSON.parse(v[P]));
   validateBackupSettings(Object.fromEntries(backupSettingKeys().map(k=>[k,v[k]??null])));
   if(v[D]!=null){const overlay=JSON.parse(v[D]);if(!overlay||typeof overlay.generation!=='string'||!Object.hasOwn(overlay,'draft'))return false;
    if(v[K]!=null){const x=normalizeState(JSON.parse(v[K]));if(overlay.generation===x.auditDraftGeneration138&&!auditDraftValid138(x,overlay.draft))return false;}
   }return true;
  }catch{return false;}};
  const original=structuredClone(state);original.auditDraftGeneration138='migration-test-generation';
  const raw=JSON.stringify(original),profile=JSON.stringify({profileName:'Teste',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'});
  const fresh={...original,appSchema:999};const newer=JSON.stringify(fresh);
  const check=(x,label)=>{if(!x)throw Error(label);};const passed=[];
  const expect=async(fn,code)=>{try{await fn();}catch(e){check(e.code===code,'Esperado '+code+' obtido '+e.code+' '+e.message);return;}throw Error('Sem bloqueio: '+code);};
  async function scenario(name,entries,fn){
   const map=new Map(Object.entries({...entries,otherAppKey:'preservar'})),source={getItem:k=>map.has(k)?map.get(k):null};
   source.removeItem=k=>map.delete(k);
   const before=JSON.stringify([...map]);const repository=await dbapi.open({name:'migration-test-'+name});
   const run=()=>api.migrate({repository,storage:source,validateWorkout,validateMetadata});
   try{await fn({run,repository,map,source});check(map.get('otherAppKey')==='preservar','outro app');if(name!=='divergence'&&!name.startsWith('reset-'))check(JSON.stringify([...map])===before,'fonte modificada');passed.push(name);}finally{repository.close();}
  }
  await scenario('valid',{[K]:raw,[P]:profile,smartWorkoutUiState_v1:'{}'},async({run,repository})=>{
   const x=await run();check(x.created&&x.snapshot.values[K]===raw&&x.snapshot.values[P]===profile,'cópia');await repository.commit(1,{meuTreinoLastExport:'2026-12-04T12:00:00Z'});const y=await run();check(!y.created&&y.snapshot.revision===2,'idempotência');
  });
  await scenario('empty',{},async({run})=>{const x=await run();check(x.events.includes('empty')&&x.snapshot.values[K]===null,'sem dados');});
  await scenario('journal',{[K]:newer,[J]:JSON.stringify({[K]:raw,[P]:profile})},async({run})=>{const x=await run();check(x.events.includes('interrupted-import')&&x.snapshot.values[K]===raw&&x.snapshot.values[J]===null,'restauração diário');});
  await scenario('journal-invalid',{[K]:raw,[J]:'{invalid'},async({run,repository})=>{await expect(run,'JOURNAL_INVALID');check(await repository.read()===null,'base intacta');});
  await scenario('journal-other',{[K]:raw,[J]:JSON.stringify({[K]:raw,otherAppKey:'x'})},async({run})=>{await expect(run,'JOURNAL_INVALID');});
  await scenario('recovery',{[K]:'{invalid',[R]:raw},async({run})=>{const x=await run();check(x.events.includes('recovered')&&x.snapshot.values[K]===raw&&x.snapshot.values.meuTreinoRecoveryOriginal==='{invalid','recuperação original');});
  await scenario('corrupt',{[K]:'{invalid'},async({run,repository})=>{await expect(run,'NO_VALID_RECOVERY');check(await repository.read()===null,'sem escrita');});
  await scenario('newer',{[K]:newer,[R]:raw},async({run})=>{await expect(run,'NEWER_SCHEMA');});
  await scenario('metadata',{[K]:raw,[P]:'{}'},async({run})=>{await expect(run,'METADATA_INVALID');});
  await scenario('draft',{[K]:raw,[D]:JSON.stringify({generation:original.auditDraftGeneration138,draft:null})},async({run})=>{const x=await run();check(x.snapshot.values[D]!=null,'rascunho preservado');});
  await scenario('divergence',{[K]:raw},async({run,map})=>{await run();map.set(K,'modificado');await expect(run,'LEGACY_DIVERGED');});
  const originalKey='meuTreinoRecoveryOriginal',draftEvidence='meuTreinoRecoveryDraftOriginalV1';
  await scenario('existing-recovery',{[K]:raw},async({run,repository})=>{
   await run();const damaged=await repository.commit(1,{[K]:'{corrupt',[R]:raw,[P]:profile});
   const x=await run();check(x.events.includes('recovered-indexeddb')&&x.snapshot.revision===damaged.revision+1,'recuperação da base existente');
   check(x.snapshot.values[K]===raw&&x.snapshot.values[R]===raw&&x.snapshot.values[originalKey]==='{corrupt'&&x.snapshot.values[P]===profile,'cópia e metadados preservados');
   const y=await run();check(y.snapshot.revision===x.snapshot.revision&&!y.events.length,'recuperação idempotente');
  });
  await scenario('existing-draft-recovery',{[K]:raw},async({run,repository})=>{
   await run();const sidecar=JSON.stringify({generation:'lost-generation',draft:{ficha:original.trainingLibrary.current.id,exerciseId:null,day:'Segunda',id:null,text:'Rascunho não confirmado'}});
   await repository.commit(1,{[K]:'{corrupt',[R]:raw,[D]:sidecar});
   const x=await run();check(x.events.includes('draft-preserved-for-rescue')&&x.snapshot.values[D]==null&&x.snapshot.values[draftEvidence]===sidecar,'rascunho divergente preservado como evidência');
   const evidence=await api.emergencyEvidence({repository,storage:{getItem:k=>k===K?raw:null}});
   check(evidence.format==='meu-treino-emergency-evidence-v1'&&evidence.indexedDB.values[draftEvidence]===sidecar&&!Object.hasOwn(evidence,'workouts'),'evidência distinta de backup');
  });
  await scenario('existing-compatible-draft',{[K]:raw},async({run,repository})=>{
   await run();const sidecar=JSON.stringify({generation:original.auditDraftGeneration138,draft:{ficha:original.trainingLibrary.current.id,exerciseId:null,day:'Segunda',id:null,text:'Rascunho recuperável'}});
   await repository.commit(1,{[K]:'{corrupt',[R]:raw,[D]:sidecar});
   const x=await run();check(x.snapshot.values[D]===sidecar&&!x.events.includes('draft-preserved-for-rescue'),'rascunho compatível mantido');
  });
  await scenario('existing-unrecoverable',{[K]:raw},async({run,repository,map})=>{
   await run();const damaged=await repository.commit(1,{[K]:'{corrupt',[R]:'{bad'});
   await expect(run,'EXISTING_INVALID');const x=await repository.read();check(x.revision===damaged.revision&&x.values[K]==='{corrupt','nenhuma substituição automática');
   const evidence=await api.emergencyEvidence({repository,storage:{getItem:k=>map.get(k)??null}});
   check(evidence.indexedDB.values[K]==='{corrupt'&&evidence.legacy[K]===raw&&!Object.hasOwn(evidence.legacy,'otherAppKey'),'exportação de dados brutos sem outros apps');
  });
  await scenario('existing-newer',{[K]:raw},async({run,repository})=>{
   await run();await repository.commit(1,{[K]:newer,[R]:raw});await expect(run,'NEWER_SCHEMA');check((await repository.read()).values[K]===newer,'versão nova intacta');
  });
  await scenario('existing-multiple-originals',{[K]:raw},async({run,repository})=>{
   await run();await repository.commit(1,{[K]:'{corrupt',[R]:raw,[originalKey]:'{previous'});
   await expect(run,'MULTIPLE_ORIGINALS');check((await repository.read()).values[originalKey]==='{previous','evidência anterior não sobrescrita');
  });
  await scenario('existing-recovery-abort',{[K]:raw},async({run,repository})=>{
   await run();const damaged=await repository.commit(1,{[K]:'{corrupt',[R]:raw});
   const put=IDBObjectStore.prototype.put;let rejected=false;
   IDBObjectStore.prototype.put=function(...args){const request=put.apply(this,args);this.transaction.abort();return request;};
   try{await run();}catch(_){rejected=true;}finally{IDBObjectStore.prototype.put=put;}
   const unchanged=await repository.read();check(rejected&&unchanged.revision===damaged.revision&&unchanged.values[K]==='{corrupt'&&unchanged.values[originalKey]==null,'falha atômica');
   const recovered=await run();check(recovered.snapshot.values[K]===raw,'nova tentativa');
  });
  const resetKey='meuTreinoResetPendingV1',fingerprintKey='meuTreinoMigrationSourceFingerprintV1';
  const resetOptions=async(repository,source)=>{const p=await api.resetPreview({repository,storage:source});return {repository,storage:source,expectedRevision:p.revision,expectedLegacyFingerprint:p.legacyFingerprint,confirmed:true,confirmationText:'APAGAR TUDO'};};
  await scenario('reset-complete',{[K]:raw,[P]:profile,[R]:raw},async({run,repository,map,source})=>{
   await run();await repository.commit(1,{[D]:JSON.stringify({generation:original.auditDraftGeneration138,draft:null}),[originalKey]:'corrupted original',[draftEvidence]:'draft evidence',smartWorkoutUndoHistory:'undo',meuTreinoLastExport:'2026-12-04T12:00:00Z'});
   const options=await resetOptions(repository,source),prior=await repository.read();
   await expect(()=>api.reset({...options,confirmed:false}),'RESET_CONFIRMATION_REQUIRED');
   await expect(()=>api.reset({...options,confirmationText:'APAGAR'}),'RESET_CONFIRMATION_REQUIRED');
   await expect(()=>api.reset({...options,expectedRevision:options.expectedRevision-1}),'RESET_PREVIEW_STALE');
   check((await repository.read()).revision===prior.revision&&map.get(K)===raw,'Sem exclusão antes da confirmação');
   const done=await api.reset(options);check(done.events.includes('reset-completed')&&Object.keys(done.snapshot.values).length===1&&done.snapshot.values[fingerprintKey],'Somente marcador de migração');
   check(map.size===1&&map.get('otherAppKey')==='preservar','Remove exclusivamente dados do app');
   const reopened=await run();check(!reopened.created&&reopened.snapshot.values[K]==null&&reopened.snapshot.values[R]==null,'Sem ressurgimento de dados');
  });
  await scenario('reset-corrupt-legacy',{[K]:'{corrupt',[R]:'{bad'},async({run,repository,map,source})=>{
   await expect(run,'NO_VALID_RECOVERY');
   const done=await api.reset(await resetOptions(repository,source));check(done.snapshot.values[K]==null&&map.size===1,'Redefinição explícita de base legada irrecuperável');
   check((await run()).snapshot.values[K]==null,'Não migra dados apagados');
  });
  await scenario('reset-corrupt-indexeddb',{[K]:raw},async({run,repository,map,source})=>{
   await run();await repository.commit(1,{[K]:'{bad',[R]:'{bad',[originalKey]:'evidence'});
   await expect(run,'EXISTING_INVALID');
   await api.reset(await resetOptions(repository,source));check(map.size===1&&Object.keys((await repository.read()).values).length===1,'Redefinição de base IndexedDB irrecuperável');
  });
  await scenario('reset-abort-before-intent',{[K]:raw,[P]:profile},async({run,repository,map,source})=>{
   await run();const prior=await repository.read(),opts=await resetOptions(repository,source),put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){const req=put.apply(this,args);this.transaction.abort();return req;};
   let rejected=false;try{await api.reset(opts);}catch(_){rejected=true;}finally{IDBObjectStore.prototype.put=put;}
   check(rejected&&(await repository.read()).revision===prior.revision&&map.get(K)===raw&&map.get(P)===profile,'Falha inicial preserva ambas as bases');
  });
  await scenario('reset-resume',{[K]:raw,[R]:raw,[P]:profile},async({run,repository,map,source})=>{
   await run();const options=await resetOptions(repository,source),remove=source.removeItem;
   source.removeItem=k=>{if(k===R)throw Error('Falha simulada');return remove(k);};
   let rejected=false;try{await api.reset(options);}catch(_){rejected=true;}finally{source.removeItem=remove;}
   const pending=await repository.read();check(rejected&&Object.keys(pending.values).length===1&&pending.values[resetKey]&&!map.has(K)&&map.has(R),'Intenção durável sem dados pessoais no IndexedDB');
   const done=await run();check(done.events.includes('reset-completed')&&map.size===1&&done.snapshot.values[K]==null,'Retomada conclui exclusão');
  });
  await scenario('reset-new-legacy',{[K]:raw,[R]:raw,[P]:profile},async({run,repository,map,source})=>{
   await run();const options=await resetOptions(repository,source),remove=source.removeItem;
   source.removeItem=()=>{throw Error('Falha simulada');};
   try{await api.reset(options);}catch(_){}finally{source.removeItem=remove;}
   map.set(K,'dados novos');await expect(run,'RESET_LEGACY_CHANGED');
   check(map.get(K)==='dados novos'&&map.get(R)===raw&&map.get(P)===profile&&(await repository.read()).values[resetKey],'Não apaga dados modificados após autorização');
  });
  return passed;
 });
 assert.equal(results.length,24);console.log(JSON.stringify({engine,passed:results}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
