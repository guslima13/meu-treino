// Independent diagnostics on the official baseline. All destructive fixtures are disposable.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium';
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/fixture.html')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Disposable audit fixture</title>');const p=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await require('playwright')[engine].launch();const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});try{
 const p=await ctx.newPage(),url='http://127.0.0.1:'+server.address().port+'/';
 await p.clock.setFixedTime(new Date('2026-12-05T15:00:00Z'));
 await p.addInitScript(()=>{window.persistCalls={query:0,request:0};Object.defineProperty(navigator.storage,'persisted',{configurable:true,value:async()=>{window.persistCalls.query++;return false;}});Object.defineProperty(navigator.storage,'persist',{configurable:true,value:async()=>{window.persistCalls.request++;return true;}});});
 await p.goto(url+'fixture.html');await p.evaluate(()=>localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Perfil anterior à migração',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'})));
 const ready=async()=>{await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',{},{timeout:15000});assert.equal(await p.locator('#mtSessionGate').isHidden(),true,await p.locator('#mtSessionMessage').textContent());assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);};
 await p.goto(url);await ready();
 const result=await p.evaluate(async()=>{const now=Date.now(),day=86400000,policy=storageAlertPolicy({usage:75,quota:100},{},now),snooze=now+policy.snoozeDays*day,critical=storageAlertPolicy({usage:90,quota:100},{meuTreinoStorageAlertAt:String(snooze)},now+day);return {normalAttention:policy,escalation:critical,remainingDays:(snooze-now-day)/day};});
 assert.equal(result.normalAttention.due,true);assert.equal(result.normalAttention.snoozeDays,30);assert.equal(result.escalation.level,'critical');assert.equal(result.escalation.snoozeDays,1);assert.equal(result.escalation.due,false);assert.equal(result.remainingDays,29);
 const persistence=await p.evaluate(()=>({calls:window.persistCalls,legacyMarker:localStorage.getItem('meuTreinoStoragePersistenceRequestedV1')}));
 assert.deepEqual(persistence.calls,{query:0,request:0});assert.equal(persistence.legacyMarker,null);
 const save=await p.evaluate(()=>new Promise(resolve=>{MeuTreinoWorkoutUI.route('saveProfile',{profileName:'Perfil atualizado no IndexedDB',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'71'},()=>resolve(true));}));assert.equal(save,true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 const before=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.read();}finally{repo.close();}});
 assert.equal(JSON.parse(before.values.smartWorkoutProfileV1).profileName,'Perfil atualizado no IndexedDB');
 // Simulate loss of only the authoritative snapshot. Never do this in a real user context.
 await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{await new Promise((resolve,reject)=>{const tx=repo.db.transaction('snapshots','readwrite');tx.objectStore('snapshots').delete('current');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});}finally{repo.close();}});
 await p.reload();await ready();
 const after=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.read();}finally{repo.close();}});
 assert.equal(JSON.parse(after.values.smartWorkoutProfileV1).profileName,'Perfil anterior à migração');assert.equal(after.values.meuTreinoMigrationSourceFingerprintV1,before.values.meuTreinoMigrationSourceFingerprintV1);
 const report={engine,baseline:'1.1.44',attentionToCritical:{suppressed:true,remainingDays:29},persistenceRequest:{called:false,mocked:true},missingSnapshot:{remigratedStaleProfile:true,simulated:true,revisionBefore:before.revision,revisionAfter:after.revision},note:'Diagnostic reproduction of existing behavior, NOT approval of behavior or proof of real browser eviction.'};
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','independent-storage-'+engine+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await ctx.close();}}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
