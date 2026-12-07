// Capacity of the integrated default runtime. Synthetic data only; no live app.
// Timings include UI/domain validation, serialization and native transactions.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 let body;try{body=fs.readFileSync(file);}catch{return res.writeHead(404).end();}
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(body);
});
const timeout=120000,report=path.join(root,'reports','indexeddb-capacity-'+engine+'.json');
const results=[];
const writeReport=()=>{fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify({engine,method:'Default IndexedDB app; synthetic 52-week years; real backup import/export, full-save adjustment, reopen and second restore; opaque synthetic legacy loadHistory records; UTF-8 logical lengths, not physical database size; origin estimate sampled after operations, not measured peak; CI timings only; series profiling has instrumentation overhead and nested inclusive durations must not be summed',results},null,2)+'\n');};
(async()=>{let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(const years of [1,3,5,10])for(const scenario of [{name:'moderado',daysPerWeek:3,exercises:5},{name:'intenso',daysPerWeek:5,exercises:8}]){
   const context=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',viewport:{width:390,height:844},acceptDownloads:true});
   const row={years,scenario:scenario.name};let stage='startup';
   try{
    const page=await context.newPage();page.setDefaultTimeout(timeout);page.setDefaultNavigationTimeout(timeout);
    await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));
    const ready=async()=>{await page.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout});assert.equal(await page.locator('#mtSessionGate').isHidden(),true,await page.locator('#mtSessionMessage').textContent());assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),true);await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});};
    const measure=async(name,fn)=>{const start=performance.now();const value=await fn();row[name]=Math.round(performance.now()-start);return value;};
    const snapshot=()=>page.evaluate(async()=>{
     const repo=await MeuTreinoIndexedDB.open(),start=performance.now();let snap;
     try{snap=await repo.read();}finally{repo.close();}
     const readMs=performance.now()-start;
     const enc=new TextEncoder(),hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
     const raw=snap.values.smartWorkoutData,recovery=snap.values.smartWorkoutRecoveryV2??null,x=JSON.parse(raw);
     // Cleanup sets a one-shot planning-recovery marker; startup consumes it.
     // The generation token is also internal metadata, not user workout data.
     const stable=x=>{const v=structuredClone(x);delete v.skipWeeklyGapRecovery;delete v.auditDraftGeneration138;return v;};
     const recoveryData=recovery?JSON.parse(recovery):null;
     const projection=x.completedWorkouts.map(w=>[w.id,w.week,w.trainingId,w.startedAt,w.finishedAt,w.exercises.map(e=>[e.exerciseId,e.loads,e.completedSets])]);
     let estimate=null;try{const v=await navigator.storage.estimate();estimate={usage:v.usage??null,quota:v.quota??null};}catch(_){}
     return {revision:snap.revision,readMs,primaryBytes:enc.encode(raw).length,recoveryBytes:recovery?enc.encode(recovery).length:0,logicalSnapshotBytes:enc.encode(JSON.stringify(snap)).length,primaryHash:await hash(raw),recoveryHash:await hash(recovery),fieldHashes:Object.fromEntries(await Promise.all(Object.entries(x).map(async([k,v])=>[k,await hash(v)]))),stableHash:await hash(stable(x)),recoveryStableHash:recoveryData?await hash(stable(recoveryData)):null,historyHash:await hash(projection),loadsHash:await hash(x.loadHistory),notesHash:await hash(x.futureAdjustments||[]),workouts:x.completedWorkouts.length,loadRecords:x.loadHistory.length,archived:x.trainingLibrary.archived.length,notes:(x.futureAdjustments||[]).length,valid:isValidWorkoutData(x)&&auditIntegrity138(x).length===0,estimate,legacy:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))};
    });
    await measure('initialOpenMs',async()=>{await page.goto(url);await ready();});assert.equal(new URL(page.url()).search,'');
    const initial=await snapshot();assert.ok(initial.valid);
    stage='generate';row.fixture=await page.evaluate(async({years,scenario})=>{
    const x=structuredClone(state), active=x.trainingLibrary.current;
    const first=weeklyStart(new Date());first.setDate(first.getDate()-7*(52*years-1));
    // Library periods use Brazilian calendar dates, unlike ISO workout timestamps.
    const libraryDateOf=d=>d.toLocaleDateString('pt-BR',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'});
    const dateAt=(w,d=0)=>{const t=new Date(first);t.setDate(t.getDate()+7*w+d);return t;};
    const byDay=Object.fromEntries(days.map((d,i)=>[d,i<scenario.daysPerWeek?Array.from({length:scenario.exercises},(_,j)=>({id:'sim-'+i+'-'+j,name:'Exercício simulado '+(i+1)+'-'+(j+1),muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'Observação de teste de armazenamento',sets:3,loads:['20','25','30']})):[]]));
    x.workouts=byDay;x.exerciseCatalog=Object.values(byDay).flat();delete x.emptyNewLibrary;
    x.completedWorkouts=[];x.weeklyChecks={};x.weeklyPlans={};x.sessions={};x.futureAdjustments=[];
    x.trainingLibrary.archived=[];x.trainingLibrary.current={...active,id:years,name:'Ficha '+years,created:libraryDateOf(dateAt(52*(years-1))),periods:[{start:libraryDateOf(dateAt(52*(years-1))),end:null}]};x.trainingLibrary.next=years+1;
    const baseSnapshot={workouts:structuredClone(byDay),checks:{},notes:{},weeklyChecks:{},sessions:{},selectedDay:days[0]};
    for(let y=0;y<years-1;y++){
     const created=libraryDateOf(dateAt(52*y)),archived=libraryDateOf(dateAt(52*(y+1)));
     x.trainingLibrary.archived.push({id:y+1,name:'Ficha '+(y+1),created,archived,periods:[{start:created,end:archived}],snapshot:structuredClone(baseSnapshot)});
    }
    for(let w=0;w<52*years;w++){
     const week=weeklyDateKey(dateAt(w)),trainingId=Math.floor(w/52)+1,plan=[],marks={};
     for(const [i,d] of days.entries()){
      if(w===52*years-1&&i+1>dateAt(w).getDay()+new Date().getDay())continue;
      const exs=byDay[d];if(!exs.length)continue;
      const started=dateAt(w,i+1);started.setHours(8);if(started>new Date())continue;
      const finished=new Date(+started+3600000);
      const exercises=exs.map((e,j)=>{
       marks[d+'_'+j]=[true,true,true];
       const measureUnit123=exerciseUnit123(e);
       const version=evolutionVersion(e,x);
       plan.push({trainingId,planningCycle:0,finalized:true,id:e.id,name:e.name,muscle:e.muscle,equipment:e.equipment,execution:e.execution,grip:e.grip,sets:e.sets,day:d,measureUnit123,version});
       return {exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,equipment:e.equipment,execution:e.execution,grip:e.grip,measureUnit123,variationSignature:exerciseVariationSignature(e),evolutionVersion:version,loads:[...e.loads],completedSets:[true,true,true],average:25};
      });
      x.completedWorkouts.push({id:'sim-'+w+'-'+i,day:d,trainingId,planningCycle:0,trainingName:'Ficha '+trainingId,week,startedAt:started.toISOString(),finishedAt:finished.toISOString(),durationMs:3600000,exercises});
     }
     x.weeklyPlans[week]=plan;x.weeklyChecks[week]=marks;
     if(w%4===0)x.futureAdjustments.push({id:'note-'+w,ficha:trainingId,exerciseId:null,day:days[0],text:'Anotação simulada de acompanhamento e revisão da ficha.',done:true});
    }

    // The app retains legacy loadHistory records only until eligible for explicit cleanup.
    // One opaque synthetic entry per performed exercise models retained bytes.
    x.loadHistory=x.completedWorkouts.flatMap(w=>w.exercises.map(e=>({exerciseId:e.exerciseId,date:w.finishedAt,trainingId:w.trainingId,loads:[...e.loads],unit:e.measureUnit123})));
    const issues=auditIntegrity138(x);if(!isValidWorkoutData(x)||issues.length)throw Error('Fixture inválida: '+issues.slice(0,5).join('; '));
    const expectedWorkouts=52*years*scenario.daysPerWeek;
    if(x.completedWorkouts.length!==expectedWorkouts||x.loadHistory.length!==expectedWorkouts*scenario.exercises)throw Error('Volume sintético inesperado');
    const normalized=normalizeState(structuredClone(x));
    if(normalized.completedWorkouts.length!==expectedWorkouts||normalized.loadHistory.length!==x.loadHistory.length||normalized.trainingLibrary.archived.length!==years-1)throw Error('Normalização alterou volumes esperados');
    const payload=prepareBackupPayload(normalized,null,{});
    const enc=new TextEncoder(),hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
    const history=normalized.completedWorkouts.map(w=>[w.id,w.week,w.trainingId,w.startedAt,w.finishedAt,w.exercises.map(e=>[e.exerciseId,e.loads,e.completedSets])]);
    window.capacityFixtureFile=new File([JSON.stringify(payload)],'synthetic-capacity.json',{type:'application/json'});
    return {workouts:normalized.completedWorkouts.length,loadRecords:normalized.loadHistory.length,archived:normalized.trainingLibrary.archived.length,notes:(normalized.futureAdjustments||[]).length,historyHash:await hash(history),loadsHash:await hash(normalized.loadHistory),notesHash:await hash(normalized.futureAdjustments||[]),backupBytes:window.capacityFixtureFile.size};
    },{years,scenario});
    const expectData=(actual,expected)=>{assert.equal(actual.valid,true);for(const key of ['workouts','loadRecords','archived','notes','historyHash','loadsHash','notesHash'])assert.equal(actual[key],expected[key],key);assert.deepEqual(actual.legacy,initial.legacy);};
    const waitPreview=async()=>{await page.waitForFunction(()=>!document.getElementById('importBackupConfirm').hidden||!document.getElementById('catalogNotice').hidden,null,{timeout});assert.equal(await page.locator('#importBackupConfirm').isVisible(),true,await page.locator('#catalogNotice').textContent());};
    const confirm=async()=>{await page.evaluate(()=>{document.getElementById('auditRestoreFuture').checked=true;confirmImportBackup();});await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&(!document.getElementById('catalogNotice').hidden||!!document.getElementById('auditIndexedDBSaveFailure')),null,{timeout});assert.equal(await page.locator('#importBackupConfirm').isHidden(),true,await page.locator('#catalogNotice').textContent());await page.evaluate(()=>closeCatalogNotice());};
    stage='firstImport';await measure('previewImportMs',async()=>{await page.evaluate(()=>{importData(window.capacityFixtureFile);delete window.capacityFixtureFile;});await waitPreview();});await measure('confirmImportMs',confirm);
    row.imported=await snapshot();expectData(row.imported,row.fixture);assert.equal(row.imported.recoveryHash,initial.primaryHash);
    stage='reopen';await measure('reopenMs',async()=>{await page.reload();await ready();});row.reopened=await snapshot();expectData(row.reopened,row.fixture);assert.equal(row.reopened.primaryHash,row.imported.primaryHash,'Campos divergentes: '+[...new Set([...Object.keys(row.imported.fieldHashes),...Object.keys(row.reopened.fieldHashes)])].filter(k=>row.imported.fieldHashes[k]!==row.reopened.fieldHashes[k]).join(', '));
    stage='draftAndSave';await page.evaluate(()=>{openFuturePage();futureGoDay(days[0]);futureOpenEditor(futureTarget());});
    await measure('protectDraftMs',async()=>{await page.locator('#futureEditorText').fill('Novo ajuste após utilização prolongada');await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!MeuTreinoWorkoutUI.draftBusy&&state.futureDraft?.text==='Novo ajuste após utilização prolongada',null,{timeout});});
    await measure('saveAdjustmentMs',async()=>{await page.locator('#futureEditorSave').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.futureAdjustments?.some(n=>n.text==='Novo ajuste após utilização prolongada'),null,{timeout});});
    await page.evaluate(()=>closeFuturePage());
    row.saved=await snapshot();assert.equal(row.saved.recoveryHash,row.reopened.primaryHash);assert.equal(row.saved.notes,row.fixture.notes+1);assert.equal(row.saved.historyHash,row.fixture.historyHash);assert.equal(row.saved.loadsHash,row.fixture.loadsHash);assert.equal(row.saved.archived,row.fixture.archived);assert.equal(row.saved.valid,true);
    stage='export';const download=await measure('exportMs',async()=>{const promise=page.waitForEvent('download',{timeout});await page.evaluate(()=>exportData());const d=await promise;await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});return d;});
    const file=await download.path();row.exportBytes=fs.statSync(file).size;assert.ok(row.exportBytes>0);
    const exported=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(exported.completedWorkouts.length,row.saved.workouts);assert.equal(exported.loadHistory.length,row.saved.loadRecords);assert.equal(exported.futureAdjustments.length,row.saved.notes);assert.equal(Object.hasOwn(exported,'futureDraft'),false);
    stage='secondRestore';await measure('previewReimportMs',async()=>{await page.locator('#importFile').setInputFiles(file,{timeout});await waitPreview();});await measure('confirmReimportMs',confirm);
    row.restored=await snapshot();expectData(row.restored,row.saved);assert.equal(row.restored.recoveryHash,row.saved.primaryHash);
    stage='finalReopen';await measure('finalReopenMs',async()=>{await page.reload();await ready();});row.final=await snapshot();expectData(row.final,row.saved);assert.equal(row.final.primaryHash,row.restored.primaryHash);assert.equal(row.final.recoveryHash,row.restored.recoveryHash);
    stage='storageDetailsAndProtectedPreview';row.storageDetails=await page.evaluate(()=>{
     const data=MeuTreinoWorkoutUI.storageDetails(),start=performance.now(),details=storageLogicalBreakdown(data,localStorage),reportMs=performance.now()-start;
     const t=performance.now(),plan=historyCleanupPlan(state,new Date(),true),previewMs=performance.now()-t;
     const fixed=x=>({workouts:x.workouts,exerciseCatalog:x.exerciseCatalog,futureAdjustments:x.futureAdjustments,library:x.trainingLibrary.current,archived:x.trainingLibrary.archived.map(a=>({id:a.id,workouts:a.snapshot.workouts,notes:a.snapshot.notes}))});
     if(!eq(fixed(state),fixed(plan.candidate)))throw Error('Limpeza alterou dados essenciais');
     if(!isValidWorkoutData(plan.candidate)||auditIntegrity138(plan.candidate).length)throw Error('Plano inválido');
     return {reportMs,previewMs,logicalBytes:details.total,categorySum:details.rows.reduce((n,x)=>n+x.bytes,0),reductionBytes:plan.estimatedBytes,removed:plan.removed};
    });assert.equal(row.storageDetails.logicalBytes,row.storageDetails.categorySum);assert.ok(row.storageDetails.reductionBytes>0);console.log(JSON.stringify({engine,years,scenario:row.scenario,storageDetails:row.storageDetails}));
    // Ten-year cleanup uses the real default UI and transaction; only the
    // estimate is controlled. Never interpret simulated quota as physical space.
    if(years===10){
     stage='capacityAlertAndCleanup';
     const retained=await page.evaluate(async()=>{
      const repo=await MeuTreinoIndexedDB.open();let snap;try{snap=await repo.read();}finally{repo.close();}
      const x=JSON.parse(snap.values.smartWorkoutData);
      const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
      const projection=w=>[w.id,w.week,w.trainingId,w.startedAt,w.finishedAt,w.exercises.map(e=>[e.exerciseId,e.loads,e.completedSets])];
      const expected=x.completedWorkouts.filter(w=>w.week>='2026-05-31');
      const expectedLoads=x.loadHistory.filter(w=>{const t=new Date(Date.parse(w.date)+14*3600000);t.setDate(t.getDate()-t.getDay());return t.toISOString().slice(0,10)>='2026-05-31';});
      const fixed={workouts:x.workouts,catalog:x.exerciseCatalog,notes:x.futureAdjustments,library:x.trainingLibrary.current,archived:x.trainingLibrary.archived.map(t=>({id:t.id,name:t.name,periods:t.periods,workouts:t.snapshot.workouts}))};
      return {count:expected.length,loadsHash:await hash(expectedLoads),historyHash:await hash(expected.map(projection)),fixedHash:await hash(fixed),lastExport:snap.values.meuTreinoLastExport,crossing:expected.filter(w=>w.week==='2026-05-31').length};
     });
     assert.ok(retained.crossing>0);
     // WebKit may recreate the StorageManager wrapper. Keep it alive and mock
      // its prototype too, as in the previously validated workout-ui suite.
      await page.evaluate(()=>{
       const manager=window.capacityManager=navigator.storage,proto=Object.getPrototypeOf(manager);
       window.capacityEstimateDescriptors={instance:Object.getOwnPropertyDescriptor(manager,'estimate'),prototype:Object.getOwnPropertyDescriptor(proto,'estimate')};
       window.capacityTestUsage=74.99;window.capacityEstimateReads=[];
       const mock=async()=>{const estimate={usage:window.capacityTestUsage,quota:100};window.capacityEstimateReads.push(estimate);return estimate;};
       Object.defineProperty(proto,'estimate',{configurable:true,writable:true,value:mock});
       Object.defineProperty(manager,'estimate',{configurable:true,value:mock});
      });
      assert.deepEqual(await page.evaluate(()=>navigator.storage.estimate()),{usage:74.99,quota:100});
     try{
      await page.evaluate(()=>auditCheckStorageCapacity());
      assert.equal(await page.locator('#historyReviewPrompt').isHidden(),true);
      assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.route('cleanupHistory',{expectedRevision:MeuTreinoWorkoutUI.previewHistoryCleanup().revision,expectedCutoff:'2026-06-01',confirmed:true})),true);
      await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('catalogNotice').hidden,null,{timeout});
      await page.evaluate(()=>closeCatalogNotice());
      assert.equal((await snapshot()).primaryHash,row.final.primaryHash);
      await page.evaluate(()=>{window.capacityTestUsage=75;});
       assert.deepEqual(await page.evaluate(()=>navigator.storage.estimate()),{usage:75,quota:100});
       const policy=await page.evaluate(()=>MeuTreinoWorkoutUI.storageAlert());
       assert.equal(policy.due,true,JSON.stringify(policy));assert.equal(policy.level,'attention');
       try{
        await page.waitForFunction(async()=>{await auditCheckStorageCapacity();return !document.getElementById('historyReviewPrompt').hidden;},null,{timeout:30000,polling:250});
       }catch(error){
        console.error('Diagnóstico do alerta de capacidade',await page.evaluate(async()=>({busy:auditBusy(),policy:await MeuTreinoWorkoutUI.storageAlert(),estimate:await navigator.storage.estimate(),reads:window.capacityEstimateReads.slice(-10),dialogs:[...document.querySelectorAll('.confirm-backdrop:not([hidden])')].filter(el=>getComputedStyle(el).display!=='none').map(el=>el.id)})));throw error;
       }
      await page.locator('#historyReviewPrompt').waitFor({state:'visible',timeout});
      assert.match(await page.locator('#auditStorageStats').textContent(),/Atenção/);
      assert.equal(await page.locator('#historyReviewPrompt').getByRole('button',{name:'Exportar backup',exact:true}).isVisible(),true);
      await page.locator('#historyReviewDelete').click();
      await page.locator('#ruleConfirmation').waitFor({state:'visible',timeout});
      const warning=await page.locator('#ruleConfirmation p').textContent();
      assert.match(warning,/01\/06\/2026/);assert.match(warning,/Recomendamos exportar um backup/);
      assert.ok(warning.includes(String(row.final.workouts-retained.count)+' treino(s)'));
      await page.locator('#ruleConfirmation').getByRole('button',{name:'Voltar',exact:true}).click();
      assert.equal((await snapshot()).primaryHash,row.final.primaryHash);
      // Critical estimate, same real cleanup path. No new export is required.
      await page.evaluate(()=>{window.capacityTestUsage=90;});
       assert.deepEqual(await page.evaluate(()=>navigator.storage.estimate()),{usage:90,quota:100});
      await page.locator('#historyReviewDelete').click();
      await measure('cleanupConfirmMs',async()=>{
       await page.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
       await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('catalogNotice').hidden,null,{timeout});
       assert.match(await page.locator('#catalogNotice').textContent(),/Registros antigos excluídos/);await page.evaluate(()=>closeCatalogNotice());
      });
      const cleaned=await snapshot();assert.equal(cleaned.workouts,retained.count);assert.equal(cleaned.historyHash,retained.historyHash);assert.equal(cleaned.loadsHash,retained.loadsHash);assert.equal(cleaned.notesHash,row.final.notesHash);assert.equal(cleaned.archived,row.final.archived);assert.equal(cleaned.primaryHash,cleaned.recoveryHash);assert.equal(cleaned.valid,true);assert.deepEqual(cleaned.legacy,initial.legacy);
      const protectedData=await page.evaluate(async()=>{
       const repo=await MeuTreinoIndexedDB.open();let snap;try{snap=await repo.read();}finally{repo.close();}
       const x=JSON.parse(snap.values.smartWorkoutData);
       const fixed={workouts:x.workouts,catalog:x.exerciseCatalog,notes:x.futureAdjustments,library:x.trainingLibrary.current,archived:x.trainingLibrary.archived.map(t=>({id:t.id,name:t.name,periods:t.periods,workouts:t.snapshot.workouts}))};
       return {fixedHash:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(fixed)))),b=>b.toString(16).padStart(2,'0')).join(''),lastExport:snap.values.meuTreinoLastExport,snooze:Number(snap.values.meuTreinoStorageAlertAt)-Date.now()};
      });
      assert.equal(protectedData.fixedHash,retained.fixedHash);assert.equal(protectedData.lastExport,retained.lastExport);assert.equal(protectedData.snooze,86400000);
      await page.reload();await ready();const after=await snapshot();
      assert.equal(after.stableHash,cleaned.stableHash,'Dados funcionais alterados após reabertura');
      assert.equal(after.recoveryStableHash,after.stableHash,'Cópia de recuperação divergente após reabertura');
      assert.equal(after.historyHash,cleaned.historyHash,'Histórico de treinos alterado após reabertura');
      assert.equal(after.loadsHash,cleaned.loadsHash,'Histórico legado de cargas alterado após reabertura');
      assert.equal(after.notesHash,cleaned.notesHash,'Ajustes futuros alterados após reabertura');
      row.cleanup={cutoff:'2026-06-01',removedWorkouts:row.final.workouts-cleaned.workouts,retainedWorkouts:cleaned.workouts,transitionWorkouts:retained.crossing,loadRecords:cleaned.loadRecords,primaryBytes:cleaned.primaryBytes,recoveryBytes:cleaned.recoveryBytes,logicalSnapshotBytes:cleaned.logicalSnapshotBytes,logicalReductionBytes:row.final.logicalSnapshotBytes-cleaned.logicalSnapshotBytes,confirmMs:row.cleanupConfirmMs,normalCapacityRejected:true,cancelPreserved:true,backupOptional:true,criticalSnooze:true,confirmedCopiesEqual:true,reopenPreserved:true};
      console.log(JSON.stringify({engine,years,scenario:row.scenario,cleanup:row.cleanup}));
     }finally{await page.evaluate(()=>{
       const manager=window.capacityManager,descriptors=window.capacityEstimateDescriptors;if(!manager||!descriptors)return;
       for(const [target,descriptor] of [[manager,descriptors.instance],[Object.getPrototypeOf(manager),descriptors.prototype]]){if(descriptor)Object.defineProperty(target,'estimate',descriptor);else delete target.estimate;}
      });}
    }
    // Measure actual workout operations against the full accumulated base.
    // The ten-year cleanup above is destructive only inside the fixture;
    // restore the original downloaded backup before testing its latency.
    stage='workoutPerformance';
    if(years===10){
     await page.locator('#importFile').setInputFiles(file,{timeout});await waitPreview();await confirm();
     expectData(await snapshot(),row.final);
    }
    // Open a new week rather than manipulating stored completed sessions.
    await page.clock.setFixedTime(new Date('2026-12-07T15:00:00Z'));
    await page.reload();await ready();
    const beforeWorkout=await snapshot();expectData(beforeWorkout,row.final);
    await page.evaluate(()=>{day=days[0];auditRenderNavigation();});
    const settleWorkout=()=>page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});
    await settleWorkout();
    const workoutDay=await page.evaluate(()=>day);
    await measure('startWorkoutMs',async()=>{await page.locator('#startWorkoutBtn').click();await page.waitForFunction(d=>!MeuTreinoWorkoutUI.busy&&state.sessions[d]?.status==='active',workoutDay,{timeout});});
    const quotaFailure=async(action,verify)=>{
     const before=await snapshot();
     await page.evaluate(()=>{window.capacityOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='snapshots')throw new DOMException('Quota simulada','QuotaExceededError');return window.capacityOriginalPut.apply(this,args);};});
     try{
      await action();
      const dialog=page.locator('#auditIndexedDBSaveFailure');await dialog.waitFor({state:'visible',timeout});
      assert.match(await dialog.locator('h2').textContent(),/Espaço insuficiente/);
      assert.match(await dialog.locator('p').textContent(),/exportar um backup/);
      assert.match(await dialog.locator('p').textContent(),/liberar espaço/);
      assert.equal(await dialog.getByRole('button',{name:'Exportar backup',exact:true}).isVisible(),true);
      await settleWorkout();
      const failed=await snapshot();assert.equal(failed.revision,before.revision);assert.equal(failed.primaryHash,before.primaryHash);assert.equal(failed.recoveryHash,before.recoveryHash);assert.deepEqual(failed.legacy,initial.legacy);
      await verify();
     }finally{await page.evaluate(()=>{IDBObjectStore.prototype.put=window.capacityOriginalPut;});}
     await page.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente',exact:true}).click();await settleWorkout();
    };
    const mark=async j=>page.evaluate(j=>toggleSet(0,j,true),j);
    const checkMark=(j,expected)=>page.evaluate(({j,expected})=>{const s=state.sessions[day];return (state.weeklyChecks[s.week]?.[day+'_0']?.[j]===true)===expected;},{j,expected});
    if(years===10){
     stage='quotaMark';await quotaFailure(()=>mark(0),async()=>assert.equal(await checkMark(0,false),true));
     assert.equal(await checkMark(0,true),true);
    }
    // Keep the ordinary timing uninstrumented; measure another series with
    // scoped profiling immediately afterwards. No validation or writes skipped.
    const j=years===10?1:0;
    await measure('markSetMs',async()=>{await mark(j);await page.waitForFunction(j=>!MeuTreinoWorkoutUI.busy&&state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[j]===true,j,{timeout});});
    stage='profileSeries';
    row.profile=await page.evaluate(async()=>{
     const repo=await MeuTreinoIndexedDB.open(),repoProto=Object.getPrototypeOf(repo);repo.close();
     const adapter=MeuTreinoWorkoutStorage.WorkoutStorage.prototype;
     const metrics={},stack=[],restore=[];
     const add=(name,elapsed,exclusive)=>{const m=metrics[name]||={calls:0,inclusiveMs:0,exclusiveMs:0};m.calls++;m.inclusiveMs+=elapsed;m.exclusiveMs+=exclusive;};
     function sync(name,fn){return function(...args){const frame={children:0};stack.push(frame);const start=performance.now();try{return fn.apply(this,args);}finally{const elapsed=performance.now()-start;stack.pop();if(stack.length)stack[stack.length-1].children+=elapsed;add(name,elapsed,Math.max(0,elapsed-frame.children));}};}
     function asyncMeasure(name,fn){return async function(...args){const start=performance.now();try{return await fn.apply(this,args);}finally{add(name,performance.now()-start,0);}};}
     const patch=(obj,key,name,async=false)=>{const original=obj[key];if(typeof original!=='function')throw Error('Profiling missing '+key);obj[key]=(async?asyncMeasure:sync)(name,original);restore.push(()=>{obj[key]=original;});};
     // These classic-script functions are invoked by the real application
     // rules. Wrap their bindings, not a separate prototype implementation.
     const normal=normalizeState,valid=isValidWorkoutData,integrity=auditIntegrity138,renderNav=auditRenderNavigation;
     try{
      normalizeState=sync('normalize',normal);restore.push(()=>{normalizeState=normal;});
      isValidWorkoutData=sync('validateShape',valid);restore.push(()=>{isValidWorkoutData=valid;});
      auditIntegrity138=sync('validateIntegrity',integrity);restore.push(()=>{auditIntegrity138=integrity;});
      auditRenderNavigation=sync('renderNavigation',renderNav);restore.push(()=>{auditRenderNavigation=renderNav;});
      patch(globalThis,'structuredClone','clone');patch(JSON,'parse','parse');patch(JSON,'stringify','stringify');
      patch(adapter,'checkWorkout','checkWorkout');patch(adapter,'commitWorkout','commitWorkout',true);
      patch(repoProto,'commit','repositoryCommit',true);patch(IDBObjectStore.prototype,'put','nativePut');
      const start=performance.now();
      toggleSet(0,2,true);
      const result=await new Promise((resolve,reject)=>{
       function check(){if(!MeuTreinoWorkoutUI.busy){const done=state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[2]===true;if(done)return resolve(performance.now()-start);return reject(Error('Série não confirmada'));}
        if(performance.now()-start>120000)return reject(Error('Profiling timeout'));setTimeout(check,10);}
       check();
      });
      return {totalMs:result,metrics};
     }finally{while(restore.length)restore.pop()();}
    });
    for(const name of ['normalize','validateShape','validateIntegrity','clone','parse','stringify','checkWorkout','commitWorkout','repositoryCommit','nativePut','renderNavigation'])assert.ok(row.profile.metrics[name]?.calls>0,'Profiling missing '+name);
    assert.equal(row.profile.metrics.repositoryCommit.calls,1);
    // The confirmed mutation result replaces the redundant UI hydration.
    // Full candidate/previous/final validation and a native transaction remain.
    assert.equal(row.profile.metrics.normalize.calls,2);
    assert.equal(row.profile.metrics.validateShape.calls,3);
    assert.equal(row.profile.metrics.validateIntegrity.calls,3);
    assert.equal(row.profile.metrics.nativePut.calls,1);
    // Two deep copies still protect the mutable candidate and pending patch.
    // Text-only envelopes are independently copied; adapter isolation tests cover both object layers.
    assert.equal(row.profile.metrics.clone.calls,2,'Text envelope optimization retains the two mutable defensive copies');
    console.log(JSON.stringify({engine,years,scenario:row.scenario,profile:row.profile}));
    if(years===10){
     stage='quotaFinish';await quotaFailure(()=>page.locator('#finishWorkoutBtn').click(),async()=>{assert.equal(await page.evaluate(()=>state.sessions[day].status),'active');assert.equal(await page.evaluate(()=>state.completedWorkouts.length),beforeWorkout.workouts);});
     await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions[day].status==='finished',null,{timeout});
     // Retry timing is measured separately from a normal finish below.
     row.quotaMarkAndFinish=true;
    }else{
     await measure('finishWorkoutMs',async()=>{await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions[day].status==='finished',null,{timeout});});
    }
    const finished=await snapshot();assert.equal(finished.workouts,beforeWorkout.workouts+1);assert.equal(finished.loadsHash,beforeWorkout.loadsHash);assert.equal(finished.notesHash,beforeWorkout.notesHash);assert.equal(finished.archived,beforeWorkout.archived);assert.equal(finished.valid,true);
    const originalHistory=await page.evaluate(async n=>{const records=state.completedWorkouts.slice(0,n).map(w=>[w.id,w.week,w.trainingId,w.startedAt,w.finishedAt,w.exercises.map(e=>[e.exerciseId,e.loads,e.completedSets])]);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(records)))),b=>b.toString(16).padStart(2,'0')).join('');},beforeWorkout.workouts);
    assert.equal(originalHistory,beforeWorkout.historyHash);
    await page.reload();await ready();const finishedReopen=await snapshot();assert.equal(finishedReopen.historyHash,finished.historyHash);assert.equal(finishedReopen.workouts,finished.workouts);
    // After the quota retry, use another week for an ordinary ten-year
    // finish measurement, avoiding the return/restart protection window.
    if(years===10){
     stage='normalFinishAfterQuota';
     await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));await page.reload();await ready();await page.evaluate(()=>{day=days[0];auditRenderNavigation();});await settleWorkout();
     await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions[day].status==='active',null,{timeout});
     await mark(0);await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[0]===true,null,{timeout});
     await measure('finishWorkoutMs',async()=>{await page.locator('#finishWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions[day].status==='finished',null,{timeout});});
     const again=await snapshot();assert.equal(again.workouts,finished.workouts+1);assert.equal(again.valid,true);assert.equal(again.loadsHash,beforeWorkout.loadsHash);
    }
    console.log(JSON.stringify({engine,years,scenario:row.scenario,startWorkoutMs:row.startWorkoutMs,markSetMs:row.markSetMs,finishWorkoutMs:row.finishWorkoutMs,quotaMarkAndFinish:row.quotaMarkAndFinish??null,historyPreserved:true}));
    // Report the confirmed two-copy envelope; a transient candidate/backup
    // may require extra memory/disk. Never equate an estimate with a quota.
    row.maxObservedUsage=Math.max(...[row.imported,row.reopened,row.saved,row.restored,row.final].map(x=>x.estimate?.usage??0));row.success=true;
    for(const key of ['imported','reopened','saved','restored','final'])delete row[key].legacy;
    results.push(row);writeReport();console.log(JSON.stringify({engine,years,scenario:row.scenario,workouts:row.final.workouts,loadRecords:row.final.loadRecords,primaryBytes:row.final.primaryBytes,recoveryBytes:row.final.recoveryBytes,logicalSnapshotBytes:row.final.logicalSnapshotBytes,exportBytes:row.exportBytes,initialOpenMs:row.initialOpenMs,confirmImportMs:row.confirmImportMs,reopenMs:row.reopenMs,saveAdjustmentMs:row.saveAdjustmentMs,exportMs:row.exportMs,confirmReimportMs:row.confirmReimportMs,success:true}));
   }catch(error){results.push({...row,success:false,stage,error:String(error?.stack||error)});writeReport();throw error;}finally{await context.close();}
  }
  assert.equal(results.length,8);assert.ok(results.every(x=>x.success));
 }finally{await browser?.close();server.close();writeReport();}
})().catch(e=>{console.error(e);process.exitCode=1;});
