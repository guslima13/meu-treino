// Integration test of migration using actual 1.1.41 domain validators.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
 const ctx=await browser.newContext({serviceWorkers:'block'});
 try{
 const p=await ctx.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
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
   const before=JSON.stringify([...map]);const repository=await dbapi.open({name:'migration-test-'+name});
   const run=()=>api.migrate({repository,storage:source,validateWorkout,validateMetadata});
   try{await fn({run,repository,map});check(map.get('otherAppKey')==='preservar','outro app');if(name!=='divergence')check(JSON.stringify([...map])===before,'fonte modificada');passed.push(name);}finally{repository.close();}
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
  return passed;
 });
 assert.equal(results.length,11);console.log(JSON.stringify({engine,passed:results}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
