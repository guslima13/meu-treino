// Real automatic startup in the staged audit entry point; no manual attach.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const {execFileSync}=require('node:child_process');
let simulateUpdate=false,simulateFailedUpdate=false,officialFiles=null;
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 // Real same-origin blank document for fixtures, without running app startup.
 if(pathname==='/startup-fixture.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end('<!doctype html><html><head><title>Startup fixture</title></head><body></body></html>');}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 let body;try{body=officialFiles?.[path.relative(root,file)]??fs.readFileSync(file);}catch{return res.writeHead(404).end();}
 if(simulateFailedUpdate&&pathname==='/service-worker.js')body=Buffer.from(body.toString('utf8').replace(/meu-treino-v\d+/,'meu-treino-v998').replace('const FILES_TO_CACHE = [',"const FILES_TO_CACHE = ['./missing-install-resource.html',"));
 if(simulateUpdate&&pathname==='/service-worker.js')body=Buffer.from(body.toString('utf8').replace(/meu-treino-v\d+/,'meu-treino-v999'));
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(body);
});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});try{
 const base='http://127.0.0.1:'+server.address().port+'/',url=base,legacyUrl=base+'?auditoria-legado=1';
 const legacy=await ctx.newPage();await legacy.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await legacy.goto(legacyUrl);await legacy.locator('#mtSessionGate').waitFor({state:'hidden'});
 await legacy.evaluate(()=>{day='Quinta';if(!futureCommit(x=>{const e={id:'cutover-a',name:'Supino migração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Quinta=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Perfil migração',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'}));});
 await legacy.close();
 const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.addInitScript(()=>{window.beforeLegacy=Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='meuTreinoMigrationGuardV1').sort().map(k=>[k,localStorage.getItem(k)]));});
 const ready=async()=>{await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',{},{timeout:15000});const gate=await p.evaluate(()=>({hidden:document.getElementById('mtSessionGate').hidden,text:document.getElementById('mtSessionMessage').textContent,active:MeuTreinoWorkoutUI.active}));assert.equal(gate.hidden,true,JSON.stringify(gate));assert.equal(gate.active,true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);};
 const read=()=>p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();const snap=await repo.read();repo.close();return {revision:snap.revision,values:snap.values,day,legacy:Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='meuTreinoMigrationGuardV1').sort().map(k=>[k,localStorage.getItem(k)])),before:window.beforeLegacy,active:MeuTreinoWorkoutUI.active};});
 await p.goto(url);
 // Closing the sole fixture page may release Web Locks asynchronously in
 // WebKit. Exercise the real explicit retry; never bypass the lock, accept
 // another block reason, or weaken the subsequent data comparisons.
 await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout:15000});
 if(!await p.locator('#mtSessionGate').isHidden()&&(await p.locator('#mtSessionMessage').textContent()).includes('já está aberto')){
  assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),false);
  assert.equal(ctx.pages().length,1);
  await p.locator('#mtSessionRetry').click();
  await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:10000});
  console.log(JSON.stringify({engine,initialClosedFixtureLockRetry:true}));
 }
 await ready();assert.ok(await p.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')));assert.equal(new URL(p.url()).search,'');const first=await read();assert.equal(first.day,'Quinta');assert.deepEqual(first.legacy,first.before);assert.equal(JSON.parse(first.values.smartWorkoutData).workouts.Quinta[0].id,'cutover-a');assert.equal(JSON.parse(first.values.smartWorkoutProfileV1).profileName,'Perfil migração');
 await p.locator('#startWorkoutBtn').click();await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);await p.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);const marked=await read();assert.equal(JSON.parse(marked.values.smartWorkoutData).weeklyChecks['2026-11-29'].Quinta_0[0],true);assert.deepEqual(marked.legacy,first.legacy);
 await p.reload();await ready();const reopened=await read();assert.equal(JSON.parse(reopened.values.smartWorkoutData).sessions.Quinta.status,'active');assert.equal(JSON.parse(reopened.values.smartWorkoutData).weeklyChecks['2026-11-29'].Quinta_0[0],true);assert.deepEqual(reopened.legacy,first.legacy);assert.equal(reopened.values.meuTreinoMigrationSourceFingerprintV1,first.values.meuTreinoMigrationSourceFingerprintV1);
 // Recover the original session at the reminder boundary, persist its
 // dismissal, and close it on the original date when reopened next day.
 const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 await p.clock.setFixedTime(new Date('2026-12-03T23:35:00Z'));await p.reload();await ready();
 await p.locator('#forgottenWorkoutConfirm').waitFor({state:'visible'});
 await p.locator('#keepForgottenWorkout').click();await settled();
 let s=JSON.parse((await read()).values.smartWorkoutData).sessions.Quinta;
 assert.equal(s.forgottenNoticeDismissedFor,s.startedAt);
 await p.reload();await ready();assert.equal(await p.locator('#forgottenWorkoutConfirm').isVisible(),false);
 await p.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));await p.reload();await ready();
 const completed=JSON.parse((await read()).values.smartWorkoutData);assert.equal(completed.sessions.Quinta.status,'finished');assert.equal(completed.completedWorkouts.length,1);assert.equal(completed.completedWorkouts[0].finishedAt,'2026-12-03T23:59:00.000Z');assert.deepEqual(completed.completedWorkouts[0].exercises[0].completedSets,[true,false]);assert.equal(await p.evaluate(()=>day),'Sexta');
 await p.reload();await ready();assert.deepEqual(JSON.parse((await read()).values.smartWorkoutData).completedWorkouts,completed.completedWorkouts);
 // Real edit and construction handlers, with an independently saved navigation day.
 await p.evaluate(()=>{day='Quinta';auditRenderNavigation();beginWorkoutEditing();});await settled();
 await p.evaluate(()=>{editExercise(0);fNote.value='Edição recuperada';document.getElementById('exerciseForm').requestSubmit();});await settled();
 await p.evaluate(()=>{day='Sexta';persistUiState();auditRenderNavigation();});await settled();
 await p.reload();await ready();await p.locator('#auditResume').waitFor({state:'visible'});assert.match(await p.locator('#auditResume h2').textContent(),/Edição/);
 assert.equal(await p.evaluate(()=>day),'Sexta');assert.equal(await p.evaluate(()=>state.workouts.Quinta[0].note),'Edição recuperada');
 await p.locator('#auditResume').getByRole('button',{name:'Continuar',exact:true}).click();
 await p.evaluate(()=>{day='Quinta';auditRenderNavigation();restoreWorkoutEditing();});await settled();assert.equal(await p.evaluate(()=>!!state.editRollback),false);assert.equal(await p.evaluate(()=>state.workouts.Quinta[0].note),'');
 // An unchanged edit must exit safely on reopen, with no resume prompt.
 await p.evaluate(()=>beginWorkoutEditing());await settled();await p.reload();await ready();assert.equal(await p.evaluate(()=>!!state.editRollback),false);assert.equal(await p.locator('#auditResume').count(),0);
 const originalId=await p.evaluate(()=>state.trainingLibrary.current.id);
 await p.evaluate(()=>{requestLibrary('new');confirmLibraryAction();});await settled();
 await p.evaluate(()=>{day='Quinta';auditRenderNavigation();openBuildAdd();const i=exercisePickerVariants.findIndex(e=>e.id==='cutover-a');if(i<0)throw Error('Exercício indisponível');fNameSelect.value=String(i);fNameSelect.dispatchEvent(new Event('change',{bubbles:true}));fNote.value='Construção recuperada';document.getElementById('exerciseForm').requestSubmit();});await settled();
 await p.evaluate(()=>{day='Sexta';persistUiState();auditRenderNavigation();});await settled();
 await p.reload();await ready();await p.locator('#auditResume').waitFor({state:'visible'});assert.match(await p.locator('#auditResume h2').textContent(),/Construção/);assert.equal(await p.evaluate(()=>day),'Sexta');assert.equal(await p.evaluate(()=>state.workouts.Quinta[0].note),'Construção recuperada');
 await p.locator('#auditResume').getByRole('button',{name:'Cancelar',exact:true}).click();await settled();assert.equal(await p.evaluate(()=>!!state.buildMode),false);assert.equal(await p.evaluate(()=>state.trainingLibrary.current.id),originalId);
 // The domain normalizer may enrich this legacy-shaped history entry when
 // restoring the original ficha. Require the exact attribute snapshot and
 // compare every other field, including loads, dates and completed sets.
 const expectedHistory=structuredClone(completed.completedWorkouts);
 expectedHistory[0].exercises[0].evolutionAttributesSnapshot={equipment:'Barra',execution:'Bilateral',muscle:'Peitoral'};
 assert.deepEqual(JSON.parse((await read()).values.smartWorkoutData).completedWorkouts,expectedHistory);
 // A protected future adjustment draft survives document destruction.
 await p.evaluate(()=>{openFuturePage();futureGoDay('Quinta');futureOpenEditor(futureTarget(state.exerciseCatalog.find(e=>e.id==='cutover-a')));const e=document.getElementById('futureEditorText');e.value='Ajuste recuperado';e.dispatchEvent(new Event('input',{bubbles:true}));});await settled();
 assert.equal(await p.evaluate(()=>state.futureDraft.text),'Ajuste recuperado');
 await p.reload();await ready();await p.evaluate(()=>openFuturePage());await p.locator('#futureEditor').waitFor({state:'visible'});assert.equal(await p.locator('#futureEditorText').inputValue(),'Ajuste recuperado');await p.locator('#futureEditorSave').click();await settled();assert.equal(await p.evaluate(()=>state.futureAdjustments[0].text),'Ajuste recuperado');assert.equal(await p.evaluate(()=>state.futureDraft??null),null);
 assert.deepEqual((await read()).legacy,first.legacy);
 console.log(JSON.stringify({engine,automaticResume:true,forgottenNotice:true,expiredWorkout:true,noDuplicateHistory:true,editDraft:true,unchangedEdit:true,buildDraft:true,futureDraft:true,legacyUntouched:true}));
 await p.close();const oldMode=await ctx.newPage();await oldMode.goto(legacyUrl);await oldMode.waitForFunction(()=>document.getElementById('mtSessionGate').dataset.blocked==='true');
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
 // Exercise startup recovery through independent browser contexts, not a
 // manually attached storage session. All corruption is confined to fixtures.
 const K='smartWorkoutData',R='smartWorkoutRecoveryV2',O='meuTreinoRecoveryOriginal',F='meuTreinoMigrationSourceFingerprintV1';
 const fixture=first.legacy,valid=first.values[K],broken='{startup-corruption';
 const releaseFixture={...fixture};
 delete releaseFixture.smartWorkoutFutureDraftV1;
 const releaseData=JSON.parse(releaseFixture[K]);
 // The historical app in this scenario is v51/schema 112, not candidate schema 113.
 releaseData.appSchema=112;
 delete releaseData.auditDraftGeneration138;
 delete releaseData.skipWeeklyGapRecovery;
 delete releaseData.futureDraft;
 const releaseFicha=releaseData.trainingLibrary?.current?.id;
 if(!Number.isSafeInteger(releaseFicha))throw Error('Ficha histórica inválida para teste de atualização');
 releaseData.futureAdjustments=[{id:'release-note',ficha:releaseFicha,exerciseId:null,day:'Quinta',text:'Preservar atualização oficial',done:false}];
 releaseFixture[K]=JSON.stringify(releaseData);
 // The previous release had no candidate-only recovery journal or fingerprint.
 releaseFixture[R]=JSON.stringify(releaseData);
 delete releaseFixture[O];
 delete releaseFixture[F];
 delete releaseFixture.smartWorkoutImportJournalV2;
 delete releaseFixture.meuTreinoResetPendingV1;
 delete releaseFixture.meuTreinoRecoveryDraftOriginalV1;
 delete releaseFixture.meuTreinoStoragePersistenceRequestedV1;
 const rawRead=page=>page.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return await repo.readRaw();}finally{repo.close();}});
 // Upgrade may initialize the approved weight history and observe the current
 // day. Independently construct the expected changes; compare every other
 // field, the prior raw recovery, the exact revision count, and the full
 // envelope on subsequent offline reopening. Never accept arbitrary diffs.
 function assertFeatureUpgrade(before,after,nowISO,{legacyConfirmedWorkout=false}={}){
  const expected=structuredClone(before), prior=JSON.parse(before.values[K]), next=structuredClone(prior);
  const now=new Date(nowISO), date=nowISO.slice(0,10), dayStartAt=Date.parse(date+'T00:00:00Z');
  const dayIndex=now.getUTCDay(), weekday=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][dayIndex];
  const week=new Date(dayStartAt-dayIndex*86400000).toISOString().slice(0,10);
  const meta=prior.trainingLibrary.current;
  const observation={trainingId:meta.id,trainingName:meta.name,planned:!!prior.workouts[weekday]?.length,calendar:{date,week,zone:'UTC',dayStartAt,noticeAt:dayStartAt+23.5*3600000,cutoffAt:dayStartAt+(23*60+59)*60000}};
  if(JSON.stringify(prior.performanceDays114?.[date])!==JSON.stringify(observation)){
   (next.performanceDays114||={})[date]=observation;
   next.appSchema=114;
   // The 1.1.47 and 1.1.48 fixtures contain a confirmed legacy workout. Their
   // preexisting domain normalization enriches the exercise snapshot
   // using the historical attributes, never the current catalog.
   if(legacyConfirmedWorkout){
    assert.equal(next.completedWorkouts.length,1);
    assert.equal(next.completedWorkouts[0].exercises.length,1);
    const e=next.completedWorkouts[0].exercises[0];
    assert.equal(e.exerciseId,'cutover-a');
    assert.deepEqual([e.equipment,e.execution,e.muscle],['Barra','Bilateral','Peitoral']);
    assert.equal(Object.hasOwn(e,'evolutionAttributesSnapshot'),false);
    e.evolutionAttributesSnapshot={equipment:'Barra',execution:'Bilateral',muscle:'Peitoral'};
   }
   const actual=JSON.parse(after.values[K]);
   assert.match(actual.auditDraftGeneration138,/^draft-base_/);
   assert.notEqual(actual.auditDraftGeneration138,prior.auditDraftGeneration138);
   next.auditDraftGeneration138=actual.auditDraftGeneration138;
   assert.deepEqual(actual,next,'Somente a observação de hoje e os metadados previstos de esquema, geração e atributos históricos podem mudar');
   expected.values[K]=after.values[K];
   expected.values[R]=before.values[K];
   delete expected.values.smartWorkoutFutureDraftV1;
   expected.values.meuTreinoLastWriteAt=String(+now);
   expected.revision++;
  }
  const profileKey='smartWorkoutProfileV1',profile=JSON.parse(before.values[profileKey]??'null');
  if(profile&&!Object.hasOwn(profile,'weightHistoryV1')){
   const weight=Number(profile.profileWeight.replace(',','.'));
   assert.ok(Number.isFinite(weight)&&weight>0);
   expected.values[profileKey]=JSON.stringify({...profile,weightHistoryV1:[{date,w:weight}]});
   expected.revision++;
  }
  assert.deepEqual(after,expected,'Migração deve preservar integralmente todos os demais dados');
  return after;
 }
 const sourceRead=page=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>!['meuTreinoMigrationGuardV1','meuTreinoStoragePersistenceRequestedV1'].includes(k)).sort().map(k=>[k,localStorage.getItem(k)])));
 const waitGate=page=>page.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',{},{timeout:15000});
 const assertReady=async page=>{await waitGate(page);assert.equal(await page.locator('#mtSessionGate').isHidden(),true,await page.locator('#mtSessionMessage').textContent());assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),true);await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);};
 const assertBlocked=async page=>{await waitGate(page);assert.equal(await page.locator('#mtSessionGate').isVisible(),true);assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),false);await page.locator('#mtSessionRescue').waitFor({state:'visible'});};
 const patchDB=(page,patch)=>page.evaluate(async patch=>{const repo=await MeuTreinoIndexedDB.open();try{const before=await repo.read();return await repo.commit(before.revision,patch);}finally{repo.close();}},patch);
 async function startupScenario(entries,run,{reset=false}={}){
  const context=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',acceptDownloads:true});
  try{
   const page=await context.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
   // Same origin without loading the application or acquiring its lock.
   await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries)){if(v!==null)localStorage.setItem(k,v);}localStorage.setItem('otherAppKey','preservar');},entries);
   const before=await sourceRead(page);
   await run(page,before);
   assert.deepEqual(await sourceRead(page),reset?{otherAppKey:'preservar'}:before);
  }finally{await context.close();}
 }
 // Recover damaged legacy primary during the actual initial migration.
 await startupScenario({...fixture,[K]:broken,[R]:valid},async(page,before)=>{
  await page.goto(url);await assertReady(page);
  const recovered=await rawRead(page);
  assert.equal(recovered.values[K],valid);assert.equal(recovered.values[O],broken);assert.equal(recovered.values[R],valid);assert.ok(recovered.values[F]);
  await page.getByText('Dados recuperados',{exact:true}).waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>state.workouts.Quinta[0].id),'cutover-a');
  await page.reload();await assertReady(page);assert.deepEqual(await rawRead(page),recovered);
 });
 // An existing IndexedDB base must recover only from its own valid copy,
 // retaining the corrupt bytes and never restoring the stale legacy source.
 await startupScenario(fixture,async page=>{
  await page.goto(url);await assertReady(page);const original=await rawRead(page);
  const damaged=await patchDB(page,{[K]:broken,[R]:original.values[K]});
  await page.reload();await assertReady(page);const recovered=await rawRead(page);
  assert.equal(recovered.revision,damaged.revision+1);assert.equal(recovered.values[K],original.values[K]);assert.equal(recovered.values[O],broken);assert.equal(recovered.values[F],original.values[F]);
  assert.equal(await page.evaluate(()=>state.workouts.Quinta[0].id),'cutover-a');
  await page.getByText('Dados recuperados',{exact:true}).waitFor({state:'visible'});
  await page.reload();await assertReady(page);assert.deepEqual(await rawRead(page),recovered);
 });
 // Without a valid recovery copy, fail closed and export the exact evidence.
 await startupScenario(fixture,async(page,before)=>{
  await page.goto(url);await assertReady(page);
  const damaged=await patchDB(page,{[K]:broken,[R]:'{bad-recovery'});
  await page.reload();await assertBlocked(page);assert.deepEqual(await rawRead(page),damaged);
  const downloadPromise=page.waitForEvent('download');await page.locator('#mtSessionRescue').click();const download=await downloadPromise;
  const evidence=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(evidence.format,'meu-treino-emergency-evidence-v1');assert.deepEqual(evidence.indexedDB,damaged);assert.equal(evidence.legacy[K],before[K]);assert.equal(Object.hasOwn(evidence.legacy,'otherAppKey'),false);
  await page.locator('#mtSessionRetry').click();await page.waitForLoadState('domcontentloaded');await assertBlocked(page);assert.deepEqual(await rawRead(page),damaged);
 });
 // The blocked UI permits only explicit reset of diagnosed corruption.
 const resetThroughGate=async page=>{
  await page.locator('#mtSessionReset').click();
  const input=page.locator('#mtSessionResetText'),confirm=page.locator('#mtSessionResetConfirmButton');
  await input.fill('apagar tudo');assert.equal(await confirm.isDisabled(),true);
  await input.fill('APAGAR TUDO');assert.equal(await confirm.isEnabled(),true);
  await confirm.click();
  await page.waitForFunction(()=>document.getElementById('mtSessionMessage').textContent.includes('Dados do Meu Treino apagados'));
  const cleared=await rawRead(page);assert.deepEqual(Object.keys(cleared.values),[F]);
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),false);
  assert.deepEqual(await sourceRead(page),{otherAppKey:'preservar'});
  await page.locator('#mtSessionRetry').click();await page.waitForLoadState('domcontentloaded');await assertReady(page);
  const fresh=JSON.parse((await rawRead(page)).values[K]);assert.equal(fresh.completedWorkouts.length,0);assert.equal(fresh.workouts.Quinta.length,0);assert.deepEqual(fresh.futureAdjustments??[],[]);assert.deepEqual(await page.evaluate(()=>state.futureAdjustments??[]),[]);assert.equal(fresh.trainingLibrary.archived.length,0);assert.equal(fresh.loadHistory.length,0);assert.equal(Object.values(fresh.workouts).every(items=>Array.isArray(items)&&items.length===0),true);
 };
 await startupScenario({...fixture,[K]:broken,[R]:'{bad-recovery'},async(page,before)=>{
  await page.goto(url);await assertBlocked(page);
  await page.locator('#mtSessionReset').click();await page.locator('#mtSessionResetText').fill('APAGAR TUDO');
  await page.locator('#mtSessionResetConfirm').getByRole('button',{name:'Voltar',exact:true}).click();
  assert.equal(await rawRead(page),null);assert.deepEqual(await sourceRead(page),before);
  await resetThroughGate(page);
 },{reset:true});
 await startupScenario(fixture,async page=>{
  await page.goto(url);await assertReady(page);
  const damaged=await patchDB(page,{[K]:broken,[R]:'{bad-recovery'});
  await page.reload();await assertBlocked(page);assert.deepEqual(await rawRead(page),damaged);
  await resetThroughGate(page);
 },{reset:true});
 // A newer schema cannot be discarded from the corruption recovery screen.
 await startupScenario({...fixture,[K]:JSON.stringify({...JSON.parse(valid),appSchema:999}),[R]:valid},async page=>{
  await page.goto(url);await assertBlocked(page);await page.waitForLoadState('load');
  assert.match(await page.locator('#mtSessionMessage').textContent(),/versão mais recente/);
  assert.equal(await page.locator('#mtSessionReset').count(),0);assert.equal(await rawRead(page),null);
 });
 // The preview must be invalidated if the source changes before confirmation.
 await startupScenario({...fixture,[K]:broken,[R]:'{bad-recovery'},async(page,before)=>{
  await page.goto(url);await assertBlocked(page);await page.locator('#mtSessionReset').click();
  await page.evaluate(()=>localStorage.setItem('smartWorkoutData','{changed-after-preview'));
  await page.locator('#mtSessionResetText').fill('APAGAR TUDO');await page.locator('#mtSessionResetConfirmButton').click();
  await page.waitForFunction(()=>document.getElementById('mtSessionMessage').textContent.includes('Não foi possível confirmar a redefinição'));
  assert.equal(await rawRead(page),null);assert.equal(await page.evaluate(()=>localStorage.getItem('smartWorkoutData')),'{changed-after-preview');
  await page.evaluate(raw=>localStorage.setItem('smartWorkoutData',raw),before[K]);
 });
 console.log(JSON.stringify({engine,corruptLegacyReset:true,corruptIndexedDBReset:true,resetCancel:true,typedConfirmation:true,newerSchemaProtected:true,stalePreviewProtected:true,unrelatedDataPreserved:true}));
 // Abort the actual first IndexedDB transaction after put but before commit;
 // the retry must start from the untouched source, not a partial snapshot.
 await startupScenario(fixture,async(page,before)=>{
  await page.addInitScript(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(value,...args){
    const request=put.call(this,value,...args);
    if(this.name==='snapshots'&&value?.revision===1&&!sessionStorage.getItem('cutoverAbortOnce')){
     sessionStorage.setItem('cutoverAbortOnce','1');this.transaction.abort();
    }
    return request;
   };
  });
  await page.goto(url);await assertBlocked(page);assert.equal(await rawRead(page),null);assert.deepEqual(await sourceRead(page),before);assert.equal(await page.locator('#mtSessionReset').count(),0);
  await page.locator('#mtSessionRetry').click();await page.waitForLoadState('domcontentloaded');await assertReady(page);
  const migrated=await rawRead(page);assert.ok(migrated.values[F]);assert.equal(JSON.parse(migrated.values[K]).workouts.Quinta[0].id,'cutover-a');
  assert.equal(JSON.parse(migrated.values.smartWorkoutProfileV1).profileName,'Perfil migração');
  await page.reload();await assertReady(page);assert.deepEqual(await rawRead(page),migrated);
 });
 console.log(JSON.stringify({engine,startupLegacyRecovery:true,startupIndexedDBRecovery:true,unrecoverableBlocked:true,emergencyEvidence:true,atomicMigrationAbort:true,retryMigration:true,idempotentReopen:true,legacyUntouched:true}));
 // Decision 34: no lock capability must block before hydration or writes.
 await startupScenario(fixture,async(page,before)=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'locks',{configurable:true,value:undefined}));
  await page.goto(url);await waitGate(page);
  assert.equal(await page.locator('#mtSessionGate').isVisible(),true);
  assert.match(await page.locator('#mtSessionMessage').textContent(),/proteção necessária/);
  assert.equal(await page.locator('#mtSessionRetry').isHidden(),true);
  assert.equal(await page.evaluate(()=>typeof state),'undefined');
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),false);
  assert.equal(await rawRead(page),null);assert.deepEqual(await sourceRead(page),before);
 });
 // Decision 30: original day expires without any completed set or history.
 await startupScenario(fixture,async page=>{
  await page.goto(url);await assertReady(page);
  const initial=JSON.parse((await rawRead(page)).values[K]);
  await page.locator('#startWorkoutBtn').click();
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.clock.setFixedTime(new Date('2026-12-03T23:35:00Z'));await page.reload();await assertReady(page);
  await page.locator('#forgottenWorkoutConfirm').waitFor({state:'visible'});
  await page.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));await page.reload();await assertReady(page);
  const expired=JSON.parse((await rawRead(page)).values[K]);
  assert.equal(expired.sessions.Quinta.status,'idle');assert.equal(expired.sessions.Quinta.startedAt,null);
  assert.deepEqual(expired.completedWorkouts,initial.completedWorkouts);assert.deepEqual(expired.workouts,initial.workouts);
  assert.deepEqual(expired.loadHistory,initial.loadHistory);
  assert.equal((expired.weeklyChecks['2026-11-29']?.Quinta_0||[]).some(Boolean),false);
  const snapshot=await rawRead(page);await page.reload();await assertReady(page);assert.deepEqual(await rawRead(page),snapshot);
 });
 console.log(JSON.stringify({engine,missingWebLocksBlocked:true,emptyExpiredWorkoutCancelled:true,historyUnchanged:true}));
 // Decisions 18, 19, 35: exercise the real worker and UI, including an
 // installation that fails because a required precache resource is missing.
 const safetyUpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const page=await safetyUpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},fixture);
  const source=await sourceRead(page);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  const original=await rawRead(page);
  simulateFailedUpdate=true;
  await page.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready,active=reg.active;
   window.failedInstallRedundant=false;window.originalActiveWorker=active;
   reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;const inspect=()=>{if(w.state==='redundant')window.failedInstallRedundant=true;};w.addEventListener('statechange',inspect);inspect();},{once:true});
   try{await reg.update();}catch(_){}
  });
  await page.waitForFunction(async()=>{const reg=await navigator.serviceWorker.getRegistration();return window.failedInstallRedundant&&reg.active===window.originalActiveWorker&&!reg.waiting&&!reg.installing;},{},{timeout:20000});
  // Lifecycle changes and UI observers are asynchronous. Demand dismissal
  // within two existing inspection intervals; still require exact snapshot and old worker.
  await page.locator('#safeUpdateDialog').waitFor({state:'detached',timeout:4000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);assert.equal(await page.locator('#reviewUpdateNotice').isHidden(),true);
  assert.equal(await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r.active===window.originalActiveWorker&&!r.waiting&&!r.installing;}),true);
  assert.deepEqual(await rawRead(page),original);
  // Even offline, the old installed shell remains functional after failure.
  await safetyUpdateCtx.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});await assertReady(page);
  assert.deepEqual(await rawRead(page),original);
  assert.equal(await page.evaluate(async()=>{const r=await caches.open('meu-treino-v65');return !!await r.match(new URL('./index.html',location.href).href);}),true);
  assert.deepEqual(await sourceRead(page),source);
  console.log(JSON.stringify({engine,failedInstallationPreservesActive:true,offlineAfterFailure:true,legacyUntouched:true}));
 }finally{simulateFailedUpdate=false;await safetyUpdateCtx.setOffline(false);await safetyUpdateCtx.close();}
 // A new online context isolates activity guards from an offline registration
 // startup: the actual worker registration must be established before staging.
 const activityCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const page=await activityCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},fixture);
  const source=await sourceRead(page);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
  // Start a workout before offering the successful update.
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  simulateUpdate=true;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;try{await r.update();}catch(_){}});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,{},{timeout:20000});
  const blocked=async()=>{await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});assert.equal(await page.locator('#safeUpdateDialog').count(),0);assert.equal(await page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting),true);};
  await blocked();
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  // Advance beyond the ten-minute return/restart window, but remain below
  // the app's 15-minute clock-discontinuity threshold.
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  assert.equal(await page.evaluate(()=>clockUnsafe110()),false);
  // The approved automatic post-workout balance is a foreground dialog.
  // A waiting worker must not offer activation on top of it, even when
  // the workout's protected return period has ended.
  const balance=page.locator('#workoutBalance114');
  await balance.waitFor({state:'visible',timeout:20000});
  await blocked();
  await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await balance.waitFor({state:'detached',timeout:4000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  // Deterministically model the waiting getter disappearing in the page
  // while a genuine worker waits. The underlying worker is not activated.
  const beforeStaleOffer=await rawRead(page);
  await page.evaluate(async()=>{
   const proto=ServiceWorkerRegistration.prototype,descriptor=Object.getOwnPropertyDescriptor(proto,'waiting');
   if(!descriptor?.get||!descriptor.configurable)throw Error('Getter waiting indisponível para simulação');
   window.waitingDescriptor146=descriptor;
   const r=await navigator.serviceWorker.ready;window.waitingWorker146=r.waiting;window.activeWorker146=r.active;
   if(!window.waitingWorker146||window.waitingWorker146.state!=='installed')throw Error('Worker em espera ausente');
   Object.defineProperty(proto,'waiting',{...descriptor,get(){return null;}});
   window.waitingWorker146.dispatchEvent(new Event('statechange'));
  });
  await page.locator('#safeUpdateDialog').waitFor({state:'detached',timeout:4000});
  assert.equal(await page.locator('#reviewUpdateNotice').isHidden(),true);assert.deepEqual(await rawRead(page),beforeStaleOffer);
  await page.evaluate(async()=>{
   Object.defineProperty(ServiceWorkerRegistration.prototype,'waiting',window.waitingDescriptor146);
   const r=await navigator.serviceWorker.ready;
   if(r.active!==window.activeWorker146||r.waiting!==window.waitingWorker146)throw Error('Worker alterado sem confirmação');
   window.waitingWorker146.dispatchEvent(new Event('statechange'));
  });
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});assert.deepEqual(await rawRead(page),beforeStaleOffer);
  console.log(JSON.stringify({engine,staleUpdateOfferDismissed:true,waitingRestored:true,noUnauthorizedActivation:true,snapshotPreserved:true}));
  // Exercise the actual update confirmation recheck with activity that begins
  // after the prompt was offered. UI handlers are invoked in the test only.
  await page.evaluate(()=>beginWorkoutEditing());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!!state.editRollback);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).evaluate(b=>b.click());
  await blocked();
  await page.evaluate(()=>restoreWorkoutEditing());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!state.editRollback);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  await page.evaluate(()=>{requestLibrary('new');confirmLibraryAction();});await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!!state.buildMode);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).evaluate(b=>b.click());
  await blocked();
  await page.evaluate(()=>cancelBuild());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!state.buildMode);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const backup=await page.evaluate(()=>JSON.stringify(prepareBackupPayload(state,null,{})));
  await page.evaluate(raw=>importData(new File([raw],'backup.json',{type:'application/json'})),backup);
  await page.locator('#importBackupConfirm').waitFor({state:'visible'});
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).evaluate(b=>b.click());
  await blocked();
  await page.evaluate(()=>closeImportBackupDialog());
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  await page.evaluate(()=>window.safetyUpdateMarker=true);
  const saved=await rawRead(page);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.safetyUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,{},{timeout:20000});
  await assertReady(page);
  assert.deepEqual(await rawRead(page),saved);assert.deepEqual(await sourceRead(page),source);
  assert.equal(JSON.parse(saved.values[K]).completedWorkouts.length,1);
  console.log(JSON.stringify({engine,activeWorkoutDeferred:true,editingDeferred:true,constructionDeferred:true,importDeferred:true,explicitUpdate:true,historyPreserved:true}));
 }finally{simulateUpdate=false;await activityCtx.close();}
 // A real waiting Service Worker must defer activation for an open editor,
 // a failed write and an unprotected draft, but allow a confirmed draft.
 const updateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const page=await updateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},fixture);
  const before=await sourceRead(page);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,{},{timeout:20000});
  await page.evaluate(()=>{openFuturePage();futureGoDay('Quinta');futureOpenEditor(futureTarget());});
  await page.locator('#futureEditorText').fill('Rascunho protegido para atualização');
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!MeuTreinoWorkoutUI.draftBusy&&state.futureDraft?.text==='Rascunho protegido para atualização');
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.readyForUpdate(state.futureDraft)),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('smartWorkoutFutureDraftV1')),before.smartWorkoutFutureDraftV1??null);
  simulateUpdate=true;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,{},{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  // Abort an actual draft transaction; even an absent UI draft must not
  // make a pending write eligible for activation.
  await page.evaluate(()=>{window.updateOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const req=window.updateOriginalPut.apply(this,args);this.transaction.abort();return req;};});
  await page.locator('#futureEditorText').fill('Rascunho após nova tentativa');
  await page.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.readyForUpdate(null)),false);
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.readyForUpdate(state.futureDraft)),false);
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  await page.evaluate(()=>{IDBObjectStore.prototype.put=window.updateOriginalPut;});
  await page.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!MeuTreinoWorkoutUI.draftBusy&&state.futureDraft?.text==='Rascunho após nova tentativa');
  // Simulate a recovered draft outside its editor without discarding it.
  // This isolates the protection check from the existing open-editor guard.
  await page.evaluate(()=>{futureHideEditor();closeFuturePage();window.confirmedUpdateDraft=structuredClone(state.futureDraft);state.futureDraft.text='texto não confirmado';});
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.readyForUpdate(state.futureDraft)),false);
  await page.waitForFunction(()=>!auditBusy()&&!document.getElementById('reviewUpdateNotice').hidden);
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  await page.evaluate(()=>{state.futureDraft=window.confirmedUpdateDraft;window.updateDocumentMarker=true;});
  assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.readyForUpdate(state.futureDraft)),true);
  const saved=await rawRead(page);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.updateDocumentMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,{},{timeout:20000});
  await assertReady(page);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v999')&&!keys.includes('meu-treino-v65');}),true);
  assert.deepEqual(await rawRead(page),saved);assert.deepEqual(await sourceRead(page),before);
  await page.evaluate(()=>openFuturePage());
  await page.locator('#futureEditor').waitFor({state:'visible'});
  assert.equal(await page.locator('#futureEditorText').inputValue(),'Rascunho após nova tentativa');
  console.log(JSON.stringify({engine,waitingWorker:true,openEditorDeferred:true,pendingWriteDeferred:true,unconfirmedDraftDeferred:true,confirmedDraftUpdate:true,draftRecovered:true,legacyUntouched:true}));
 }finally{simulateUpdate=false;await updateCtx.close();}
 // Actual official 1.1.41/v51 → candidate 1.1.54/v65, in each engine.
 // Serve immutable historical HTML/worker on the same disposable origin;
 // no simulated legacy runtime and no fabricated Service Worker activation.
 const releaseCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='788094383aa3eabc700fd42a5bf956b435bc7d84';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await releaseCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');
  await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.41/);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v51')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const entry=await sourceRead(page);
  const previous=await page.evaluate(()=>JSON.parse(localStorage.getItem('smartWorkoutData')));
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.41/);
  await page.waitForFunction(()=>!auditBusy(document.getElementById('safeUpdateDialog'))&&!pendingImportedBackup&&!window.meuTreinoReadingBackup&&!storageRollbackPending&&!futureEditor&&!state.futureDraft&&!document.querySelector('#headerMenu:not([hidden]),.replace-modal-backdrop'),null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.menu-version')?.textContent.includes('1.1.54')&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  const snapshot=await rawRead(page);
  assert.deepEqual(await sourceRead(page),entry);
  assert.equal(snapshot.values[K],entry[K]);assert.ok(snapshot.values[F]);
  const finalLegacy=JSON.parse(entry[K]);
  assert.deepEqual(finalLegacy,{...previous,selectedDay:finalLegacy.selectedDay,auditDraftGeneration138:finalLegacy.auditDraftGeneration138});
  const legacyProfile=JSON.parse(entry.smartWorkoutProfileV1??'null');const migratedProfile=JSON.parse(snapshot.values.smartWorkoutProfileV1??'null');assert.deepEqual(migratedProfile,legacyProfile&&!legacyProfile.weightHistoryV1?{...legacyProfile,weightHistoryV1:[{date:'2026-12-03',w:Number(legacyProfile.profileWeight.replace(',','.'))}]}:legacyProfile);
  assert.equal(JSON.parse(snapshot.values[K]).futureAdjustments[0].text,'Preservar atualização oficial');
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v51')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await releaseCtx.setOffline(true);
  const reopened=await releaseCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(reopened),snapshot);assert.deepEqual(await sourceRead(reopened),entry);
  console.log(JSON.stringify({engine,officialToCandidate:'1.1.41/v51 → 1.1.54/v65',explicitUpdate:true,atomicMigration:true,profile:true,historyPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;await releaseCtx.setOffline(false);await releaseCtx.close();}
 // Published IndexedDB runtime -> current development HTML on a
 // disposable origin. Actual candidate worker and HTML, no cache simulation.
 const currentUpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await currentUpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);;
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.42/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const before=await rawRead(page),legacyBefore=await sourceRead(page);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails').count(),0);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.locator('#storageDetails').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-03T15:00:00Z');assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v53')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await currentUpdateCtx.setOffline(true);
  const reopened=await currentUpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  console.log(JSON.stringify({engine,officialIndexedDBToDevelopment:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await currentUpdateCtx.setOffline(false);await currentUpdateCtx.close();}
 // Published IndexedDB runtime -> current development HTML on a
 // disposable origin. Actual candidate worker and HTML, no cache simulation.
 const current143UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='01febe64643575fb9798dd936156b3367dffa071';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current143UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);;
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.43/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const before=await rawRead(page),legacyBefore=await sourceRead(page);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.confirm-backdrop').count(),1);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-03T15:00:00Z');assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v54')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current143UpdateCtx.setOffline(true);
  const reopened=await current143UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  console.log(JSON.stringify({engine,official143ToCandidate154:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current143UpdateCtx.setOffline(false);await current143UpdateCtx.close();}
 // Actual current public 1.1.44/v55 -> 1.1.54/v65; verify marker adoption without rewriting snapshot.
 const current144UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='59a68ce9fb734351185f6ff1c467ee1f34d3500b';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current144UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);;
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.44/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const before=await rawRead(page),legacyBefore=await sourceRead(page);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.summary-page').count(),1);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),null);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.ok(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')));
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-03T15:00:00Z');assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v55')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current144UpdateCtx.setOffline(true);
  const reopened=await current144UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  console.log(JSON.stringify({engine,official144ToCandidate154:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current144UpdateCtx.setOffline(false);await current144UpdateCtx.close();}
 // Actual current public 1.1.45/v56 -> 1.1.54/v65; verify preservation of the existing marker and exact snapshot.
 const current145UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='a34c797a46d52d954adc4d84ff948c059d480eb9';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current145UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);;
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.45/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.summary-page').count(),1);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-03T15:00:00Z');assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v56')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current145UpdateCtx.setOffline(true);
  const reopened=await current145UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official145ToCandidate154:true,guardPreserved:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current145UpdateCtx.setOffline(false);await current145UpdateCtx.close();}
 // Actual current public 1.1.46/v57 -> 1.1.54/v65; verify preservation of the existing marker and exact snapshot.
 const current146UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='4a79cb16ac0d76f125a71483815e7066598c7611';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current146UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);;
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.46/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.summary-page').count(),1);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-03T15:00:00Z');assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v57')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current146UpdateCtx.setOffline(true);
  const reopened=await current146UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official146ToCandidate154:true,guardPreserved:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current146UpdateCtx.setOffline(false);await current146UpdateCtx.close();}
 // Actual current public 1.1.47/v58 -> 1.1.54/v65; verify preservation of the existing marker and exact snapshot.
 const current147UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='398748f2b1eb70cac943817c68acbab54cb7a1b3';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current147UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.47/);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  // Create a real confirmed workout on the exact public 1.1.47 runtime before upgrading.
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await page.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));await page.reload();await assertReady(page);
  assert.equal(await page.evaluate(()=>state.completedWorkouts.length),1);
  assert.deepEqual(await page.evaluate(()=>state.completedWorkouts[0].exercises[0].completedSets),[true,false]);
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.summary-page').count(),1);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-04T08:00:00Z',{legacyConfirmedWorkout:true});assert.deepEqual(await sourceRead(page),legacyBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v58')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current147UpdateCtx.setOffline(true);
  const reopened=await current147UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official147ToCandidate154:true,guardPreserved:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current147UpdateCtx.setOffline(false);await current147UpdateCtx.close();}
 // Actual current public 1.1.48/v59 -> 1.1.54/v65; verify preservation of the existing marker and exact snapshot.
 const current148UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='7800a484559bcba647503761b6160db5a01aa5a3';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current148UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.48/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v59')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha IndexedDB preservada'}));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha IndexedDB preservada',null,{timeout:20000});
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  // Create a real confirmed workout on the exact public 1.1.48 runtime before upgrading.
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await page.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));await page.reload();await assertReady(page);
  assert.equal(await page.evaluate(()=>state.completedWorkouts.length),1);
  // Record the exact published history before the update, including its native metadata.
  const oldHistory=await page.evaluate(()=>structuredClone(state.completedWorkouts));
  assert.deepEqual(await page.evaluate(()=>state.completedWorkouts[0].exercises[0].completedSets),[true,false]);
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  assert.notEqual(before.values[K],legacyBefore[K]);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  assert.deepEqual(await rawRead(page),before);assert.equal(await page.locator('#storageDetails.summary-page').count(),1);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});
  await assertReady(page);
  assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.locator('#storageDetails.summary-page').count(),1);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  const upgraded=assertFeatureUpgrade(before,await rawRead(page),'2026-12-04T08:00:00Z',{legacyConfirmedWorkout:true});assert.deepEqual(await sourceRead(page),legacyBefore);
  const expectedHistory=structuredClone(oldHistory);
  expectedHistory[0].exercises[0].evolutionAttributesSnapshot={equipment:'Barra',execution:'Bilateral',muscle:'Peitoral'};
  assert.deepEqual(await page.evaluate(()=>state.completedWorkouts),expectedHistory);
  assert.equal(await page.locator('#settingsPage').count(),1);
  assert.equal(await page.locator('#weightEvolution').count(),1);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v59')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current148UpdateCtx.setOffline(true);
  const reopened=await current148UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-04T08:00:00Z'));
  await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.deepEqual(await rawRead(reopened),upgraded);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.locator('#storageDetails.summary-page').count(),1);assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official148ToCandidate154:true,guardPreserved:true,candidateVersion:'1.1.54',candidateCache:'v65',explicitUpdate:true,approvedMigrationOnly:true,offlineSnapshotEqual:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current148UpdateCtx.setOffline(false);await current148UpdateCtx.close();}
 // Direct official 1.1.49/v60 -> candidate 1.1.54/v65.
 // No schema or backup-format change is authorized; compare the complete raw
 // IndexedDB envelope, not merely counts or selected historical fields.
 const current149UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='a36cd2efba3219e1ef032b385c5c21e0d06eca7b';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current149UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.49/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v60')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha oficial preservada'}));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha oficial preservada');
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const active=await rawRead(page);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  assert.deepEqual(await rawRead(page),active);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.49/);
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  const balance=page.locator('#workoutBalance114');await balance.waitFor({state:'visible'});await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  const original=JSON.parse(before.values[K]);assert.equal(original.appSchema,114);assert.equal(original.completedWorkouts.length,1);assert.deepEqual(original.completedWorkouts[0].exercises[0].completedSets,[true,false]);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});await assertReady(page);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(page),before,'Atualização direta não deve reescrever a base confirmada');
  assert.deepEqual(await sourceRead(page),legacyBefore);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v60')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current149UpdateCtx.setOffline(true);
  const reopened=await current149UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);assert.deepEqual(await rawRead(reopened),before);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official149ToCandidate154:true,officialCommit:stable,candidateVersion:'1.1.54',candidateCache:'v65',activeUpdateBlocked:true,explicitUpdate:true,rawSnapshotEqual:true,offlineSnapshotEqual:true,guardPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current149UpdateCtx.setOffline(false);await current149UpdateCtx.close();}
 // Direct official 1.1.50/v61 -> candidate 1.1.54/v65.
 // No schema or backup-format change is authorized; compare the complete raw
 // IndexedDB envelope, not merely counts or selected historical fields.
 const current150UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='0d85b1d9efb846543fd5ca8f96fc31b150212341';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current150UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.50/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v61')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha oficial preservada'}));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha oficial preservada');
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const active=await rawRead(page);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  assert.deepEqual(await rawRead(page),active);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.50/);
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  const balance=page.locator('#workoutBalance114');await balance.waitFor({state:'visible'});await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  const original=JSON.parse(before.values[K]);assert.equal(original.appSchema,114);assert.equal(original.completedWorkouts.length,1);assert.deepEqual(original.completedWorkouts[0].exercises[0].completedSets,[true,false]);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});await assertReady(page);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(page),before,'Atualização direta não deve reescrever a base confirmada');
  assert.deepEqual(await sourceRead(page),legacyBefore);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v61')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current150UpdateCtx.setOffline(true);
  const reopened=await current150UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);assert.deepEqual(await rawRead(reopened),before);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official150ToCandidate154:true,officialCommit:stable,candidateVersion:'1.1.54',candidateCache:'v65',activeUpdateBlocked:true,explicitUpdate:true,rawSnapshotEqual:true,offlineSnapshotEqual:true,guardPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current150UpdateCtx.setOffline(false);await current150UpdateCtx.close();}
 // Direct official 1.1.51/v62 -> candidate 1.1.54/v65.
 // No schema or backup-format change is authorized; compare the complete raw
 // IndexedDB envelope, not merely counts or selected historical fields.
 const current151UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='0a886f29193e1af2b81f32c2cbe72426f4d2ff6f';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current151UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.51/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v62')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha oficial preservada'}));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha oficial preservada');
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const active=await rawRead(page);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  assert.deepEqual(await rawRead(page),active);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.51/);
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  const balance=page.locator('#workoutBalance114');await balance.waitFor({state:'visible'});await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  const original=JSON.parse(before.values[K]);assert.equal(original.appSchema,114);assert.equal(original.completedWorkouts.length,1);assert.deepEqual(original.completedWorkouts[0].exercises[0].completedSets,[true,false]);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});await assertReady(page);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(page),before,'Atualização direta não deve reescrever a base confirmada');
  assert.deepEqual(await sourceRead(page),legacyBefore);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v62')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current151UpdateCtx.setOffline(true);
  const reopened=await current151UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);assert.deepEqual(await rawRead(reopened),before);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  console.log(JSON.stringify({engine,official151ToCandidate154:true,officialCommit:stable,candidateVersion:'1.1.54',candidateCache:'v65',activeUpdateBlocked:true,explicitUpdate:true,rawSnapshotEqual:true,offlineSnapshotEqual:true,guardPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current151UpdateCtx.setOffline(false);await current151UpdateCtx.close();}
 // Direct official 1.1.52/v63 -> candidate 1.1.54/v65.
 // No schema or backup-format change is authorized; compare the complete raw
 // IndexedDB envelope, not merely counts or selected historical fields.
 const current152UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='67f495e7922b97d188a0549f4952ae86edbde491';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current152UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.52/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v63')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha oficial preservada'}));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha oficial preservada');
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const active=await rawRead(page);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  assert.deepEqual(await rawRead(page),active);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.52/);
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  const balance=page.locator('#workoutBalance114');await balance.waitFor({state:'visible'});await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const preferencesBefore=await page.evaluate(()=>{const S=MeuTreinoLocalSettings;S.write(localStorage,{...S.read(localStorage),cards:'open',progress:'open',balance:true,timer:{mode:'manual',seconds:90,sound:false}});return localStorage.getItem(S.key);});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  const original=JSON.parse(before.values[K]);assert.equal(original.appSchema,114);assert.equal(original.completedWorkouts.length,1);assert.deepEqual(original.completedWorkouts[0].exercises[0].completedSets,[true,false]);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});await assertReady(page);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(page),before,'Atualização direta não deve reescrever a base confirmada');
  assert.equal(await page.evaluate(()=>localStorage.getItem(MeuTreinoLocalSettings.key)),preferencesBefore,'Preferências locais preservadas');
  assert.deepEqual(await sourceRead(page),legacyBefore);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v63')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current152UpdateCtx.setOffline(true);
  const reopened=await current152UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);assert.deepEqual(await rawRead(reopened),before);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem(MeuTreinoLocalSettings.key)),preferencesBefore);
  console.log(JSON.stringify({engine,localPreferencesPreserved:true,official152ToCandidate154:true,officialCommit:stable,candidateVersion:'1.1.54',candidateCache:'v65',activeUpdateBlocked:true,explicitUpdate:true,rawSnapshotEqual:true,offlineSnapshotEqual:true,guardPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current152UpdateCtx.setOffline(false);await current152UpdateCtx.close();}
 // Direct official 1.1.53/v64 -> candidate 1.1.54/v65.
 // No schema or backup-format change is authorized; compare the complete raw
 // IndexedDB envelope, not merely counts or selected historical fields.
 const current153UpdateCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const stable='ecc123b0dad05cfc91f31435150ec7866cbda202';
  officialFiles=Object.fromEntries(['index.html','service-worker.js','sw.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{cwd:root,maxBuffer:4*1024*1024})]));
  const page=await current153UpdateCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);localStorage.setItem('otherAppKey','preservar');},releaseFixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.53/);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v64')&&!keys.includes('meu-treino-v65');}),true);
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha oficial preservada'}));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.trainingLibrary.current.name==='Ficha oficial preservada');
  await page.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='active');
  await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const active=await rawRead(page);
  officialFiles=null;
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting,null,{timeout:20000});
  await page.locator('#reviewUpdateNotice').waitFor({state:'visible',timeout:20000});
  assert.equal(await page.locator('#safeUpdateDialog').count(),0);
  assert.deepEqual(await rawRead(page),active);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.53/);
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  const balance=page.locator('#workoutBalance114');await balance.waitFor({state:'visible'});await balance.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));
  assert.equal(await page.evaluate(()=>!!protectedWorkoutDay()),false);
  await page.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
  const preferencesBefore=await page.evaluate(()=>{const S=MeuTreinoLocalSettings;S.write(localStorage,{...S.read(localStorage),cards:'open',progress:'open',balance:true,timer:{mode:'manual',seconds:90,sound:false}});return localStorage.getItem(S.key);});
  const before=await rawRead(page),legacyBefore=await sourceRead(page),guardBefore=await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1'));assert.ok(guardBefore);
  const original=JSON.parse(before.values[K]);assert.equal(original.appSchema,114);assert.equal(original.completedWorkouts.length,1);assert.deepEqual(original.completedWorkouts[0].exercises[0].completedSets,[true,false]);
  await page.evaluate(()=>window.currentUpdateMarker=true);
  await page.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
  await page.waitForFunction(()=>window.currentUpdateMarker===undefined&&document.getElementById('mtSessionGate')?.hidden&&globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:20000});await assertReady(page);
  assert.match(await page.locator('.menu-version').textContent(),/1\.1\.54/);
  assert.deepEqual(await rawRead(page),before,'Atualização direta não deve reescrever a base confirmada');
  assert.equal(await page.evaluate(()=>localStorage.getItem(MeuTreinoLocalSettings.key)),preferencesBefore,'Preferências locais preservadas');
  assert.deepEqual(await sourceRead(page),legacyBefore);assert.equal(await page.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await page.evaluate(async()=>{const keys=await caches.keys();const other=await caches.open('outro-app-cache');return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v64')&&await (await other.match(new URL('other',location.href)))?.text()==='preservar';}),true);
  await page.close();await current153UpdateCtx.setOffline(true);
  const reopened=await current153UpdateCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:11:00Z'));await reopened.goto(url,{waitUntil:'domcontentloaded'});await assertReady(reopened);
  assert.match(await reopened.locator('.menu-version').textContent(),/1\.1\.54/);assert.deepEqual(await rawRead(reopened),before);assert.deepEqual(await sourceRead(reopened),legacyBefore);assert.equal(await reopened.evaluate(()=>localStorage.getItem('meuTreinoMigrationGuardV1')),guardBefore);
  assert.equal(await reopened.evaluate(()=>localStorage.getItem(MeuTreinoLocalSettings.key)),preferencesBefore);
  console.log(JSON.stringify({engine,localPreferencesPreserved:true,official153ToCandidate154:true,officialCommit:stable,candidateVersion:'1.1.54',candidateCache:'v65',activeUpdateBlocked:true,explicitUpdate:true,rawSnapshotEqual:true,offlineSnapshotEqual:true,guardPreserved:true,legacyUntouched:true,unrelatedCachePreserved:true,offlineReopen:true}));
 }finally{officialFiles=null;simulateUpdate=false;await current153UpdateCtx.setOffline(false);await current153UpdateCtx.close();}
 // Real PWA cache and IndexedDB must coexist. Use a separate context with
 // service workers enabled, a warm shell, and actual offline emulation.
 const offlineCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC'});
 try{
  const page=await offlineCtx.newPage();await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries)){if(v!==null)localStorage.setItem(k,v);}localStorage.setItem('otherAppKey','preservar');},fixture);
  const before=await sourceRead(page);
  await page.goto(url);await assertReady(page);
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,{},{timeout:20000});
  const cached=await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.ready;
   const shell=await caches.match(new URL('./index.html',registration.scope).href);
   return {controlled:!!navigator.serviceWorker.controller,active:registration.active?.state,html:shell?await shell.text():null};
  });
  assert.equal(cached.controlled,true);assert.equal(cached.active,'activated');
  assert.equal(cached.html,fs.readFileSync(path.join(root,'index.html'),'utf8'));
  const original=await rawRead(page);assert.ok(original.values[F]);assert.deepEqual(await sourceRead(page),before);assert.equal(new URL(page.url()).search,'');
  const settle=()=>page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await offlineCtx.setOffline(true);
  try{
   // A cache miss must fail; the test must not pass on a live network.
   assert.equal(await page.evaluate(async()=>{try{await fetch('./startup-fixture.html?offline-probe=1',{cache:'no-store'});return false;}catch{return true;}}),true);
   const offlineResponse=await page.reload({waitUntil:'domcontentloaded'});assert.equal(offlineResponse.status(),200);
   await assertReady(page);assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
   assert.deepEqual(await rawRead(page),original);
   await page.locator('#startWorkoutBtn').click();await settle();
   await page.evaluate(()=>document.querySelector('#exerciseList .set-done-btn').click());await settle();
   await page.evaluate(()=>changeLoad(0,1,'35'));await settle();
   const active=await rawRead(page),data=JSON.parse(active.values[K]);
   assert.equal(data.sessions.Quinta.status,'active');
   assert.equal(data.weeklyChecks['2026-11-29'].Quinta_0[0],true);
   assert.equal(String(data.workouts.Quinta[0].loads[1]),'35');
   await page.reload({waitUntil:'domcontentloaded'});await assertReady(page);
   assert.deepEqual(await rawRead(page),active);
   await page.locator('#finishWorkoutBtn').click();await settle();
   const finished=await rawRead(page),history=JSON.parse(finished.values[K]);
   assert.equal(history.sessions.Quinta.status,'finished');assert.equal(history.completedWorkouts.length,1);
   assert.deepEqual(history.completedWorkouts[0].exercises[0].completedSets,[true,false]);
   assert.equal(String(history.workouts.Quinta[0].loads[1]),'35');
   // Close the document, then cold-open the same cached entry while offline.
   await page.close();
   const reopened=await offlineCtx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
   const response=await reopened.goto(url,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
   await assertReady(reopened);assert.equal(await reopened.evaluate(()=>!!navigator.serviceWorker.controller),true);
   assert.deepEqual(await rawRead(reopened),finished);assert.deepEqual(await sourceRead(reopened),before);
   await offlineCtx.setOffline(false);
   assert.equal(await reopened.evaluate(async()=>{try{const res=await fetch('./startup-fixture.html?online-probe=1',{cache:'no-store'});return res.ok;}catch{return false;}}),true);
   await reopened.reload({waitUntil:'domcontentloaded'});await assertReady(reopened);
   assert.deepEqual(await rawRead(reopened),finished);assert.deepEqual(await sourceRead(reopened),before);
   console.log(JSON.stringify({engine,realServiceWorker:true,cachedShell:true,offlineNetworkBlocked:true,offlineStart:true,offlineLoad:true,offlineFinish:true,offlineColdReopen:true,reconnect:true,historyPreserved:true,legacyUntouched:true}));
  }finally{await offlineCtx.setOffline(false);}
 }finally{await offlineCtx.close();}

 // Real timer integration, not a simulated timer object. Exercise the
 // confirmed IndexedDB mark, UI controls, elapsed civil time, and offline
 // persistence on the disposable origin in every supported engine.
 const timerCtx=await browser.newContext({serviceWorkers:'allow',timezoneId:'UTC',viewport:{width:390,height:844}});
 try{
  const page=await timerCtx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const time=async seconds=>page.clock.setFixedTime(new Date(Date.parse('2026-12-03T15:00:00Z')+seconds*1000));
  await time(0);
  await page.goto(base+'startup-fixture.html');await page.evaluate(entries=>{for(const [k,v] of Object.entries(entries))if(v!==null)localStorage.setItem(k,v);},fixture);
  await page.goto(url);await assertReady(page);await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
  assert.equal(await page.locator('#restTimerButton').isHidden(),true);
  await page.evaluate(()=>{openSettings();const e=document.getElementById('restTimerMode');e.value='auto';e.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('#settingsSave').click();
  assert.deepEqual(await page.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer),{mode:'auto',seconds:60,sound:false});
  await page.reload();await assertReady(page);
  assert.equal(await page.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer.mode),'auto');
  await timerCtx.setOffline(true);
  await page.locator('#startWorkoutBtn').click();
  await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);
  const button=page.locator('#restTimerButton'),dialog=page.locator('#restTimerDialog');
  await button.waitFor({state:'visible'});
  const remaining=async expected=>page.waitForFunction(t=>document.querySelector('#restTimerButton b').textContent===t,expected,{timeout:5000});
  const mark=async(index,done)=>{await page.evaluate(({index,done})=>toggleSet(0,index,done),{index,done});await page.waitForFunction(({index,done})=>!MeuTreinoWorkoutUI.busy&&(checksFor(day,0)[index]===true)===done,{index,done});};
  await mark(0,true);await time(15);await remaining('00:45');
  await page.reload({waitUntil:'domcontentloaded'});await assertReady(page);await remaining('00:45');
  await time(20);await remaining('00:40');
  await mark(0,false);await remaining('00:40');
  await mark(0,true);await remaining('01:00');
  await time(35);await remaining('00:45');
  await button.click();await dialog.waitFor({state:'visible'});
  await dialog.locator('[data-rest="start"]').click();await time(50);await remaining('00:45');
  await dialog.locator('[data-rest="start"]').click();await time(65);await remaining('00:30');
  await dialog.locator('[data-rest="close"]').click();
  await time(95);await remaining('00:00');assert.equal(await button.locator('.rest-dock-label').textContent(),'Descanso concluído');assert.equal(await button.evaluate(e=>e.classList.contains('rest-complete')),true);
  await button.click();await dialog.locator('[data-seconds="30"]').click();await remaining('00:30');
  await dialog.locator('[data-rest="restart"]').click();await time(105);await remaining('00:20');
  await dialog.locator('[data-rest="cancel"]').click();await remaining('00:30');
  await dialog.locator('[data-rest="close"]').click();
  await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');
  await button.waitFor({state:'hidden'});await page.locator('#workoutBalance114').getByRole('button',{name:'Fechar',exact:true}).click();
  const saved=await rawRead(page),record=JSON.parse(saved.values[K]).completedWorkouts.at(-1);
  assert.equal(record.durationMs,105000);assert.deepEqual(record.exercises[0].completedSets,[true,false]);
  assert.deepEqual(await page.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer),{mode:'auto',seconds:30,sound:false});
  const backup=await page.evaluate(()=>prepareBackupPayload(state,null,collectBackupSettings()));
  for(const key of ['meuTreinoLocalSettingsV1','meuTreinoRestTimerLocalV1','meuTreinoLastPageLocalV1','meuTreinoRestTimerRuntimeV1'])assert.equal(Object.hasOwn(backup.backupSettings||{},key),false);
  await page.reload({waitUntil:'domcontentloaded'});await assertReady(page);
  assert.deepEqual(await rawRead(page),saved);assert.equal(await page.evaluate(()=>MeuTreinoLocalSettings.read(localStorage).timer.seconds),30);assert.equal(await button.isHidden(),true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({engine,realTimerUI:true,confirmedAutoMark:true,unmarkDoesNotRestart:true,pauseResume:true,elapsedTime:true,quickInterval:true,cancel:true,finishStopsTimer:true,workoutDurationPreserved:true,localPreferences:true,offline:true}));
 }finally{await timerCtx.setOffline(false);await timerCtx.close();}

 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
