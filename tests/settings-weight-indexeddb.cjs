// Real-origin integration test. Disposable context and ephemeral local server only.
// Run after npm ci and npx playwright install chromium. Never use production URL.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{return res.writeHead(404).end();}});
(async()=>{let browser,ctx;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch();ctx=await browser.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',serviceWorkers:'allow'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(30000);
 const url=`http://127.0.0.1:${server.address().port}/`,ready=async()=>{await p.locator('#mtSessionGate').waitFor({state:'hidden'});await p.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);};
 const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 const profile=()=>p.evaluate(()=>JSON.parse(MeuTreinoWorkoutUI.readSetting('smartWorkoutProfileV1')));
 await p.goto(url);await ready();await p.evaluate(()=>openMyProfile());
 for(const [id,value] of Object.entries({profileName:'Perfil fictício',profileBirth:'01011980',profileHeight:'1,80',profileWeight:'80'}))await p.locator('#'+id).fill(value);
 await p.locator('#profileSave').click();await p.locator('#myProfilePage').waitFor({state:'hidden'});await settled();const first=await profile();assert.equal(first.weightHistoryV1.length,1);assert.equal(first.weightHistoryV1[0].w,80);
 await p.evaluate(()=>openMyProfile());await p.locator('#weightEvolution summary').click();await p.locator('#weightHistoryButton').click();await p.locator('.weight-add').click();await p.locator('#weightRecordDate').fill('2025-01-01');await p.locator('#weightRecordValue').fill('84');await p.locator('#weightRecordForm [type=submit]').click();await p.locator('#weightEditorDialog').waitFor({state:'detached'});await settled();assert.equal((await profile()).weightHistoryV1.length,2);
 assert.equal(await p.locator('[data-delete]').first().isDisabled(),true);await p.locator('.weight-close').click();await p.evaluate(()=>closeMyProfile());
 await p.evaluate(()=>openSettings());await p.evaluate(()=>{const el=document.getElementById('restTimerMode');el.value='auto';el.dispatchEvent(new Event('change',{bubbles:true}));});await p.locator('#settingsSave').click();assert.equal(await p.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer.mode),'auto');
 await p.reload();await ready();assert.equal((await profile()).weightHistoryV1.length,2);assert.equal(await p.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer.mode),'auto');
 // Exercise application restore route with actual revision and storage.
 const original=await profile();const result=await p.evaluate(()=>{const current=JSON.parse(MeuTreinoWorkoutUI.readSetting('smartWorkoutProfileV1'));const payload=prepareBackupPayload(state,current,collectBackupSettings());return JSON.stringify(payload);});
 const restore=async(raw,choices)=>{await p.evaluate(({raw,choices})=>{const preview=MeuTreinoWorkoutUI.previewBackup(raw);window.__restoreDone=false;MeuTreinoWorkoutUI.route('restoreBackup',{raw,choices,expectedRevision:preview.expectedRevision,confirmed:true},()=>window.__restoreDone=true);},{raw,choices});await p.waitForFunction(()=>window.__restoreDone&&!MeuTreinoWorkoutUI.busy);};
 const changed=JSON.parse(result);changed.backupProfile.profileName='Nome substituído';await restore(JSON.stringify(changed),{profile:false,layout:false,future:false});assert.deepEqual(await profile(),original);
 await restore(JSON.stringify(changed),{profile:true,layout:false,future:false});assert.equal((await profile()).profileName,'Nome substituído');assert.deepEqual((await profile()).weightHistoryV1,original.weightHistoryV1);
 const old=structuredClone(changed);delete old.backupProfile.weightHistoryV1;await restore(JSON.stringify(old),{profile:true,layout:false,future:false,weightHistoryLoss:true});assert.equal((await profile()).weightHistoryV1.length,1);assert.equal(await p.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer.mode),'auto');
 // Confirm durable reload, then test cold navigation offline with installed SW.
 await p.reload();await ready();assert.equal((await profile()).weightHistoryV1.length,1);
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);await p.reload();await ready();assert.equal((await profile()).weightHistoryV1.length,1);await ctx.setOffline(false);
 assert.deepEqual(errors,[]);console.log('PASS: perfil, histórico, preferências, reabertura, restauração seletiva e offline (IndexedDB real).');
 }finally{if(ctx)await ctx.close();if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
