// Real automatic startup in the staged audit entry point; no manual attach.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});try{
 const base='http://127.0.0.1:'+server.address().port+'/',url=base+'?auditoria-indexeddb=1';
 const legacy=await ctx.newPage();await legacy.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await legacy.goto(base);await legacy.locator('#mtSessionGate').waitFor({state:'hidden'});
 await legacy.evaluate(()=>{day='Quinta';if(!futureCommit(x=>{const e={id:'cutover-a',name:'Supino migração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Quinta=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Perfil migração',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'}));});
 await legacy.close();
 const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.addInitScript(()=>{window.beforeLegacy=Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));});
 const ready=async()=>{await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',{},{timeout:15000});const gate=await p.evaluate(()=>({hidden:document.getElementById('mtSessionGate').hidden,text:document.getElementById('mtSessionMessage').textContent,active:MeuTreinoWorkoutUI.active}));assert.equal(gate.hidden,true,JSON.stringify(gate));assert.equal(gate.active,true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);};
 const read=()=>p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();const snap=await repo.read();repo.close();return {revision:snap.revision,values:snap.values,day,legacy:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])),before:window.beforeLegacy,active:MeuTreinoWorkoutUI.active};});
 await p.goto(url);await ready();const first=await read();assert.equal(first.day,'Quinta');assert.deepEqual(first.legacy,first.before);assert.equal(JSON.parse(first.values.smartWorkoutData).workouts.Quinta[0].id,'cutover-a');assert.equal(JSON.parse(first.values.smartWorkoutProfileV1).profileName,'Perfil migração');
 await p.locator('#startWorkoutBtn').click();await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);await p.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);const marked=await read();assert.equal(JSON.parse(marked.values.smartWorkoutData).weeklyChecks['2026-11-29'].Quinta_0[0],true);assert.deepEqual(marked.legacy,first.legacy);
 await p.reload();await ready();const reopened=await read();assert.equal(JSON.parse(reopened.values.smartWorkoutData).sessions.Quinta.status,'active');assert.equal(JSON.parse(reopened.values.smartWorkoutData).weeklyChecks['2026-11-29'].Quinta_0[0],true);assert.deepEqual(reopened.legacy,first.legacy);assert.equal(reopened.values.meuTreinoMigrationSourceFingerprintV1,first.values.meuTreinoMigrationSourceFingerprintV1);
 await p.close();const oldMode=await ctx.newPage();await oldMode.goto(base);await oldMode.waitForFunction(()=>document.getElementById('mtSessionGate').dataset.blocked==='true');
 // WebKit may release a destroyed document's native lock asynchronously.
 // Exercise the real explicit retry path rather than accepting a different
 // block reason as proof that the downgrade guard was reached.
 if((await oldMode.locator('#mtSessionMessage').textContent()).includes('já está aberto')){
  await oldMode.locator('#mtSessionRetry').click();
  await oldMode.waitForFunction(()=>document.getElementById('mtSessionMessage').textContent.includes('IndexedDB'),{},{timeout:10000});
 }
 assert.match(await oldMode.locator('#mtSessionMessage').textContent(),/IndexedDB/);
 assert.equal(await oldMode.locator('#mtSessionGate').isVisible(),true);
 assert.equal(await oldMode.evaluate(()=>MeuTreinoWorkoutUI.active),false);
 assert.equal(await oldMode.evaluate(()=>{return typeof state;}),'undefined');
 await oldMode.close();
 console.log(JSON.stringify({engine,automaticMigration:true,legacyUntouched:true,profile:true,workout:true,reopen:true,downgradeBlocked:true}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
