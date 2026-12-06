// Regression of the historical 1.1.44 storage diagnostics against the approved candidate. All fault injections are disposable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/fixture.html')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Disposable audit fixture</title>');const p=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();let data;try{data=fs.readFileSync(p);}catch{return res.writeHead(404).end();}res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(data);});
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await require('playwright')[engine].launch();const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});try{
 const p=await ctx.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
 await p.clock.setFixedTime(new Date('2026-12-05T15:00:00Z'));
 await p.addInitScript(()=>{window.persistCalls={query:0,request:0};Object.defineProperty(navigator.storage,'persisted',{configurable:true,value:async()=>{window.persistCalls.query++;return false;}});Object.defineProperty(navigator.storage,'persist',{configurable:true,value:async()=>{window.persistCalls.request++;return true;}});});
 await p.goto(url+'fixture.html');await p.evaluate(()=>localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Perfil anterior à migração',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'})));
 const ready=async()=>{await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',{},{timeout:15000});assert.equal(await p.locator('#mtSessionGate').isHidden(),true,await p.locator('#mtSessionMessage').textContent());assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);};
 await p.goto(url);await ready();
 const result=await p.evaluate(async()=>{const now=Date.now(),day=86400000,policy=storageAlertPolicy({usage:75,quota:100},{},now),attentionUntil=now+policy.snoozeDays*day,critical=storageAlertPolicy({usage:90,quota:100},{meuTreinoStorageAlertAt:String(attentionUntil)},now+day),criticalUntil=now+day,criticalSnooze=storageAlertPolicy({usage:90,quota:100},{meuTreinoStorageAlertAt:String(criticalUntil),meuTreinoStorageAlertLevelV1:'critical'},now);return {normalAttention:policy,escalation:critical,criticalSnooze,remainingDays:(attentionUntil-now-day)/day};});
 assert.equal(result.normalAttention.due,true);assert.equal(result.normalAttention.snoozeDays,30);assert.equal(result.escalation.level,'critical');assert.equal(result.escalation.snoozeDays,1);assert.equal(result.escalation.due,true,'Alerta crítico não deve herdar adiamento legado de atenção');assert.equal(result.criticalSnooze.level,'critical');assert.equal(result.criticalSnooze.snoozeDays,1);assert.equal(result.criticalSnooze.due,false,'Adiamento crítico de um dia deve ser respeitado');assert.equal(result.remainingDays,29);
 const persistence=page=>page.evaluate(()=>({calls:window.persistCalls,guard:localStorage.getItem('meuTreinoMigrationGuardV1'),legacyMarker:localStorage.getItem('meuTreinoStoragePersistenceRequestedV1')}));
 await p.waitForFunction(()=>window.persistCalls.request===1&&localStorage.getItem('meuTreinoMigrationGuardV1')==='persistence-requested');
 assert.deepEqual(await persistence(p),{calls:{query:1,request:1},guard:'persistence-requested',legacyMarker:null});
 await p.reload();await ready();
 assert.deepEqual(await persistence(p),{calls:{query:0,request:0},guard:'persistence-requested',legacyMarker:null});
 // An already-persistent origin must not receive a new request.
 const persistentCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const already=await persistentCtx.newPage();
  await already.clock.setFixedTime(new Date('2026-12-05T15:00:00Z'));
  await already.addInitScript(()=>{window.persistCalls={query:0,request:0};Object.defineProperty(navigator.storage,'persisted',{configurable:true,value:async()=>{window.persistCalls.query++;return true;}});Object.defineProperty(navigator.storage,'persist',{configurable:true,value:async()=>{window.persistCalls.request++;return true;}});});
  await already.goto(url);await already.waitForFunction(()=>globalThis.MeuTreinoWorkoutUI?.active&&!MeuTreinoWorkoutUI.busy&&localStorage.getItem('meuTreinoMigrationGuardV1')==='persistence-requested');
  assert.deepEqual(await persistence(already),{calls:{query:1,request:0},guard:'persistence-requested',legacyMarker:null});
  await already.reload();await already.waitForFunction(()=>globalThis.MeuTreinoWorkoutUI?.active&&!MeuTreinoWorkoutUI.busy);
  assert.deepEqual(await persistence(already),{calls:{query:0,request:0},guard:'persistence-requested',legacyMarker:null});
 }finally{await persistentCtx.close();}
 const save=await p.evaluate(()=>new Promise(resolve=>{MeuTreinoWorkoutUI.route('saveProfile',{profileName:'Perfil atualizado no IndexedDB',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'71'},()=>resolve(true));}));assert.equal(save,true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 const before=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.read();}finally{repo.close();}});
 assert.equal(JSON.parse(before.values.smartWorkoutProfileV1).profileName,'Perfil atualizado no IndexedDB');
 // Simulate loss of only the authoritative snapshot. Never do this in a real user context.
 await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{await new Promise((resolve,reject)=>{const tx=repo.db.transaction('snapshots','readwrite');tx.objectStore('snapshots').delete('current');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});}finally{repo.close();}});
 await p.reload();await p.waitForFunction(()=>document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout:20000});
 assert.equal(await p.locator('#mtSessionGate').isVisible(),true);
 assert.match(await p.locator('#mtSessionMessage').textContent(),/base atual.*não foi encontrada/);
 assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),false);
 const after=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.read();}finally{repo.close();}});
 assert.equal(after,null,'A ausência da base atual não autoriza remigração da fonte antiga');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('smartWorkoutProfileV1')).profileName),'Perfil anterior à migração');
 assert.deepEqual(await persistence(p),{calls:{query:0,request:0},guard:'persistence-requested',legacyMarker:null});
 await p.locator('#mtSessionRescue').waitFor({state:'visible'});
 const report={engine,baseline:'1.1.44',candidate:true,attentionToCritical:{suppressed:false,remainingDays:29,criticalSnoozeRespected:true},persistenceRequest:{calledOnce:true,notRepeatedOnReload:true,alreadyPersistentNotRequested:true,mocked:true},missingSnapshot:{blocked:true,remigratedStaleProfile:false,legacyPreserved:true,emergencyExportAvailable:true,simulated:true,revisionBefore:before.revision},allPassed:true,note:'Synthetic regression; not proof of real browser eviction or physical storage capacity.'};
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','independent-storage-'+engine+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await ctx.close();}}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
