// Isolated synthetic storage tests. No user data, no published origin.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..'),GUARD='meuTreinoMigrationGuardV1';
const official='59a68ce9fb734351185f6ff1c467ee1f34d3500b';
let oldHtml=null;
const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://localhost').pathname;if(n==='/fixture.html')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Isolated fixture</title>');const p=path.resolve(root,'.'+(n==='/'?'/index.html':n));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();let data;try{data=n==='/'&&oldHtml?oldHtml:fs.readFileSync(p);}catch{return res.writeHead(404).end();}res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream','Cache-Control':'no-store'});res.end(data);});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await require('playwright')[engine].launch();
 const url='http://127.0.0.1:'+server.address().port+'/';
 const source=p=>p.evaluate(key=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!==key).sort().map(k=>[k,localStorage.getItem(k)])),GUARD);
 const marker=p=>p.evaluate(key=>localStorage.getItem(key),GUARD);
 const snap=p=>p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.read();}finally{repo.close();}});
 const waitGate=p=>p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout:20000});
 const ready=async p=>{await waitGate(p);assert.ok(await p.locator('#mtSessionGate').isHidden(),await p.locator('#mtSessionMessage').textContent());await p.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);};
 const profile=name=>({profileName:name,profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'});
 async function setup(mode){const c=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',acceptDownloads:true});const p=await c.newPage();await p.clock.setFixedTime(new Date('2026-12-05T15:00:00Z'));await p.addInitScript(mode=>{window.calls={check:0,request:0};const manager=navigator.storage;Object.defineProperty(navigator,'storage',{configurable:true,value:manager});if(mode==='unsupported'){Object.defineProperty(manager,'persist',{configurable:true,value:undefined});return;}Object.defineProperty(manager,'persisted',{configurable:true,value:async()=>{window.calls.check++;if(mode==='query-error')throw Error('Mock');return mode==='already';}});Object.defineProperty(manager,'persist',{configurable:true,value:async()=>{window.calls.request++;if(mode==='request-error')throw Error('Mock');return mode==='granted';}});},mode);await p.goto(url+'fixture.html');await p.evaluate(v=>{localStorage.setItem('smartWorkoutProfileV1',JSON.stringify(v));localStorage.setItem('otherAppKey','preservar');},profile('Perfil legado'));return {c,p};}
 const checks=[];
 // Record the exact persistence scenario and browser state on timeout.
 const waitPersistence=async(p,mode,phase)=>{try{if(mode==='query-error')await p.waitForFunction(()=>window.calls.check===1,null,{timeout:30000});else await p.waitForFunction(key=>localStorage.getItem(key)==='persistence-requested',GUARD,{timeout:30000});}catch(error){console.error(JSON.stringify({engine,mode,phase,diagnostic:await p.evaluate(key=>({calls:window.calls,guard:localStorage.getItem(key),persistedType:typeof navigator.storage?.persisted,persistType:typeof navigator.storage?.persist,ready:document.getElementById('mtSessionGate')?.hidden}),GUARD)}));throw error;}};
 for(const mode of ['granted','denied','already','unsupported','request-error','query-error']){
  const {c,p}=await setup(mode);try{const before=await source(p);await p.goto(url);await ready(p);
   if(mode!=='unsupported')await waitPersistence(p,mode,'initial');
   const expected=mode==='unsupported'?{check:0,request:0}:mode==='already'||mode==='query-error'?{check:1,request:0}:{check:1,request:1};
   assert.deepEqual(await p.evaluate(()=>window.calls),expected,mode);assert.deepEqual(await source(p),before);
   const initial=await snap(p);assert.equal(await marker(p),mode==='query-error'||mode==='unsupported'?'1':'persistence-requested',mode+' initial guard');
   await p.reload();await ready(p);assert.deepEqual(await snap(p),initial);assert.deepEqual(await source(p),before);
   if(mode==='query-error')await waitPersistence(p,mode,'reopen');
   assert.deepEqual(await p.evaluate(()=>window.calls),mode==='query-error'?{check:1,request:0}:{check:0,request:0},mode+' reopen');checks.push(mode);console.log(JSON.stringify({engine,persistenceMode:mode,passed:true}));
  }finally{await c.close();}
 }
 const {c,p}=await setup('denied');try{
  const before=await source(p);
  oldHtml=execFileSync('git',['show',official+':index.html'],{cwd:root,maxBuffer:4*1024*1024});
  await p.goto(url);await ready(p);assert.equal(await marker(p),null);
  await p.evaluate(v=>new Promise(resolve=>MeuTreinoWorkoutUI.route('saveProfile',v,()=>resolve(true))),profile('Perfil atualizado'));await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const officialSnap=await snap(p);assert.equal(JSON.parse(officialSnap.values.smartWorkoutProfileV1).profileName,'Perfil atualizado');
  oldHtml=null;await p.reload();await ready(p);await p.waitForFunction(key=>localStorage.getItem(key)==='persistence-requested',GUARD);
  // The only approved write during adoption in this fixture is the initial
  // weight record; all remaining data and metadata must be byte-identical.
  const expectedUpgrade=structuredClone(officialSnap);
  const previousProfile=JSON.parse(officialSnap.values.smartWorkoutProfileV1);
  assert.deepEqual(previousProfile,profile('Perfil atualizado'));
  expectedUpgrade.values.smartWorkoutProfileV1=JSON.stringify({...previousProfile,weightHistoryV1:[{date:'2026-12-05',w:70}]});
  expectedUpgrade.revision++;
  assert.deepEqual(await snap(p),expectedUpgrade,'Upgrade must only initialize the approved weight history');assert.deepEqual(await source(p),before);
  await p.reload();await ready(p);assert.deepEqual(await snap(p),expectedUpgrade,'Repeated startup must not duplicate the record or change the revision');assert.deepEqual(await source(p),before);checks.push('official-adoption');
  const backup=await p.evaluate(()=>new Promise(resolve=>{MeuTreinoWorkoutUI.route('requestBackupExport',raw=>{resolve(raw);return false;});}));await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  assert.deepEqual(JSON.parse(backup).backupProfile,JSON.parse(expectedUpgrade.values.smartWorkoutProfileV1));
  // Explicit fault injection in a disposable context; never executed on real app data.
  await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{await new Promise((resolve,reject)=>{const tx=repo.db.transaction('snapshots','readwrite');tx.objectStore('snapshots').delete('current');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});}finally{repo.close();}});
  await p.reload();await waitGate(p);assert.equal(await p.locator('#mtSessionGate').isVisible(),true);assert.match(await p.locator('#mtSessionMessage').textContent(),/base atual.*não foi encontrada/);assert.equal(await snap(p),null);assert.deepEqual(await source(p),before);assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),false);assert.equal(await p.locator('#mtSessionReset').count(),0);
  await p.locator('#mtSessionRescue').waitFor({state:'visible'});await p.locator('#mtMissingBackup').waitFor({state:'visible'});
  const dl=p.waitForEvent('download');await p.locator('#mtSessionRescue').click();const file=await dl;assert.match(file.suggestedFilename(),/evidencias-emergenciais/);const evidence=JSON.parse(fs.readFileSync(await file.path(),'utf8'));assert.equal(evidence.indexedDB,null);assert.equal(evidence.legacy[GUARD],'persistence-requested');assert.equal(Object.hasOwn(evidence.legacy,'otherAppKey'),false);
  const choose=buffer=>p.locator('#mtMissingBackup').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(buffer)});
  await choose('{invalid');await p.getByText('Backup inválido ou incompatível. Nenhum dado foi alterado.').waitFor();assert.equal(await p.locator('#mtMissingRestoreConfirm').isDisabled(),true);assert.equal(await snap(p),null);
  const newer=JSON.parse(backup);newer.appSchema=999;await choose(JSON.stringify(newer));await p.getByText('Backup inválido ou incompatível. Nenhum dado foi alterado.').waitFor();assert.equal(await p.locator('#mtMissingRestoreConfirm').isDisabled(),true);
  await choose(backup);await p.locator('#mtMissingRestoreConfirm').waitFor({state:'visible'});await p.waitForFunction(()=>!document.getElementById('mtMissingRestoreConfirm').disabled);assert.equal(await snap(p),null,'Preview is read-only');await p.locator('#mtMissingChoice-profile').check();await p.locator('#mtMissingRestoreConfirm').click();await p.getByText('Backup restaurado. Reabra o aplicativo para verificar os dados.').waitFor();
  const restored=await snap(p);assert.deepEqual(JSON.parse(restored.values.smartWorkoutProfileV1),JSON.parse(expectedUpgrade.values.smartWorkoutProfileV1));assert.equal(restored.values.smartWorkoutData,restored.values.smartWorkoutRecoveryV2);assert.deepEqual(await source(p),before);
  await p.locator('#mtSessionRetry').click();await ready(p);assert.deepEqual(JSON.parse((await snap(p)).values.smartWorkoutProfileV1),JSON.parse(expectedUpgrade.values.smartWorkoutProfileV1));assert.deepEqual(await source(p),before);checks.push('missing-block','emergency-evidence','invalid-backup','newer-backup','confirmed-restore','legacy-preserved');
  // Existing explicit reset path must erase the technical marker as well.
  const preview=await p.evaluate(()=>MeuTreinoWorkoutUI.previewReset());assert.ok(await marker(p));
  await p.evaluate(preview=>MeuTreinoWorkoutUI.resetAll({expectedRevision:preview.revision,expectedLegacyFingerprint:preview.legacyFingerprint,confirmed:true,confirmationText:'APAGAR TUDO'}),preview);
  await p.getByText('Dados do Meu Treino apagados. Reabra o aplicativo para iniciar uma nova configuração.').waitFor();
  assert.equal(await marker(p),null);assert.deepEqual(await source(p),{otherAppKey:'preservar'});await p.locator('#mtSessionRetry').click();await ready(p);assert.ok(await marker(p));assert.equal((await snap(p)).values.smartWorkoutProfileV1??null,null);checks.push('authorized-reset');
 }finally{oldHtml=null;await c.close();}
 const report={engine,checks,allPassed:true};fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','storage-guard-'+engine+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
