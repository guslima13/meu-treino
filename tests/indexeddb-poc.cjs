// Simulações descartáveis. Não acessar o aplicativo publicado nem dados pessoais.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const playwright=require('playwright');
const engine=process.argv[2]||'chromium';
assert.ok(['chromium','firefox','webkit'].includes(engine));
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
(async()=>{
 let browser;const results=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await playwright[engine].launch({headless:true});
 for(const years of [1,3,5,10])for(const scenario of [{name:'moderado',daysPerWeek:3,exercises:5},{name:'intenso',daysPerWeek:5,exercises:8}]){
  const context=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',viewport:{width:390,height:844}});
  try{
   const page=await context.newPage();
   await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   const result=await page.evaluate(async ({years,scenario})=>{
    // Use application functions and native Storage. Each year = 52 weeks; synthetic
    // plans and finished workouts; annual archived sheets; monthly notes.
    const x=structuredClone(state), active=x.trainingLibrary.current;
    const first=weeklyStart(new Date());first.setDate(first.getDate()-7*(52*years-1));
    const iso=d=>d.toISOString().slice(0,10);
    const dateAt=(w,d=0)=>{const t=new Date(first);t.setDate(t.getDate()+7*w+d);return t;};
    const byDay=Object.fromEntries(days.map((d,i)=>[d,i<scenario.daysPerWeek?Array.from({length:scenario.exercises},(_,j)=>({id:'sim-'+i+'-'+j,name:'Exercício simulado '+(i+1)+'-'+(j+1),muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'Observação de teste de armazenamento',sets:3,loads:['20','25','30']})):[]]));
    x.workouts=byDay;x.exerciseCatalog=Object.values(byDay).flat();delete x.emptyNewLibrary;
    x.completedWorkouts=[];x.weeklyChecks={};x.weeklyPlans={};x.sessions={};x.futureAdjustments=[];
    x.trainingLibrary.archived=[];x.trainingLibrary.current={...active,id:years,name:'Ficha '+years,created:iso(dateAt(52*(years-1))),periods:[{start:iso(dateAt(52*(years-1))),end:null}]};x.trainingLibrary.next=years+1;
    const baseSnapshot={workouts:structuredClone(byDay),checks:{},notes:{},weeklyChecks:{},sessions:{},selectedDay:days[0]};
    for(let y=0;y<years-1;y++){
     const created=iso(dateAt(52*y)),archived=iso(dateAt(52*(y+1)));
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
    // Current week marks need to match the actual snapshot. Do not simulate an open workout.
    const valid=isValidWorkoutData(x),issues=auditIntegrity138(x);
    if(!valid||issues.length)return {years,scenario:scenario.name,valid,issues,fixtureError:true};
    const raw=JSON.stringify(x);
    const bytes=(k,v)=>2*(k.length+v.length);
    const key='smartWorkoutData',recovery='smartWorkoutRecoveryV2',journal='smartWorkoutImportJournalV2';
    const journalRaw=JSON.stringify({smartWorkoutData:raw});
    const other=Object.keys(localStorage).filter(k=>![key,recovery,journal].includes(k)).reduce((s,k)=>s+bytes(k,localStorage.getItem(k)),0);
    const estimatedNormal=other+bytes(key,raw)+bytes(recovery,raw);
    const estimatedImportPeak=estimatedNormal+bytes(journal,journalRaw);
    // Prototype only: raw state in a transactional key-value store, without
    // modifying any production storage code or deleting the legacy source.
    const name='meu-treino-poc-isolated';
    function open(){return new Promise((resolve,reject)=>{
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('records');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('IndexedDB bloqueado'));
    });}
    function write(db,entries,abort=false){return new Promise((resolve,reject)=>{
      const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
      tx.oncomplete=()=>resolve(true);tx.onabort=()=>abort?resolve(false):reject(tx.error||Error('Transação abortada'));
      for(const [k,v] of entries)store.put(v,k);
      if(abort)tx.abort();
    });}
    function read(db,keys){return new Promise((resolve,reject)=>{
      const tx=db.transaction('records','readonly'),store=tx.objectStore('records'),out={};
      tx.oncomplete=()=>resolve(out);tx.onabort=()=>reject(tx.error||Error('Leitura abortada'));
      for(const k of keys){const req=store.get(k);req.onsuccess=()=>{out[k]=req.result;};}
    });}
    const ensure=(condition,message)=>{if(!condition)throw Error(message);};
    const original=localStorage.getItem(key);
    const legacy=original??JSON.stringify(state);
    ensure(isValidWorkoutData(JSON.parse(legacy)),'Fonte local inválida');
    if(original===null)localStorage.setItem(key,legacy);
    // Copy the actual legacy strings; null is distinct from an absent record.
    const legacyKeys=[key,recovery,'smartWorkoutProfileV1','smartWorkoutUiState_v1','smartWorkoutFutureDraftV1','smartWorkoutNewExercisePickerSignatures','meuTreinoHistoryReviewAtV1','meuTreinoLastExport','meuTreinoBackupSnooze','meuTreinoBackupFirstUse','meuTreinoLastWriteAt','meuTreinoStorageAlertAt'];
    const source=Object.fromEntries(legacyKeys.map(k=>[k,localStorage.getItem(k)]));
    const untouched=()=>legacyKeys.every(k=>localStorage.getItem(k)===source[k]);
    const migration=[...Object.entries(source),['migration-complete',true]];
    let db=await open();
    try{
     ensure(await write(db,migration,true)===false,'Abortar migração');
     const afterAbort=await read(db,[key,'migration-complete']);
     ensure(afterAbort[key]===undefined&&afterAbort['migration-complete']===undefined&&untouched(),'Migração abortada alterou dados');
     ensure(await write(db,migration),'Migração não concluída');
     db.close();db=await open();
     const imported=await read(db,[...legacyKeys,'migration-complete']);
     ensure(imported['migration-complete']===true&&legacyKeys.every(k=>imported[k]===source[k])&&untouched(),'Cópia de migração inconsistente');
     // A second initialization sees the marker and must not overwrite newer data.
     const started=performance.now();
     ensure(await write(db,[[key,raw],[recovery,raw],['revision',1]]),'Gravação em volume falhou');
     const writeMs=performance.now()-started;
     ensure(await write(db,[[key,'incompleto'],[recovery,'incompleto'],['revision',2]],true)===false,'Falha simulada não abortou');
     db.close();db=await open();
     const readStarted=performance.now();
     const saved=await read(db,[key,recovery,'revision','migration-complete']);
     const readMs=performance.now()-readStarted;
     ensure(saved[key]===raw&&saved[recovery]===raw&&saved.revision===1&&saved['migration-complete']===true&&untouched(),'Falha de atomicidade ou recuperação');
     const restored=JSON.parse(saved[key]);
     ensure(isValidWorkoutData(restored)&&auditIntegrity138(restored).length===0,'Dados restaurados inválidos');
     // Successful atomic replacement including preferences.
     ensure(await write(db,[[key,raw],[recovery,legacy],['revision',2],['smartWorkoutUiState_v1','{"poc":true}']]),'Substituição falhou');
     const replaced=await read(db,[key,recovery,'revision','smartWorkoutUiState_v1']);
     ensure(replaced[key]===raw&&replaced[recovery]===legacy&&replaced.revision===2&&replaced.smartWorkoutUiState_v1==='{"poc":true}'&&untouched(),'Substituição inconsistente');
     return {years,scenario:scenario.name,valid,workouts:x.completedWorkouts.length,estimatedNormal,estimatedImportPeak,legacyMigration:true,abortedMigrationSafe:true,atomicRollback:true,reopened:true,atomicReplacement:true,legacyPreserved:true,writeMs,readMs};
    }finally{db.close();}
   },{years,scenario});
   // Verify the committed value is visible in a freshly loaded document and
   // usable with the network disabled (not an offline startup test).
   if(result.valid&&!result.fixtureError){
    await page.reload();await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
    await context.setOffline(true);
    result.offlineRead=await page.evaluate(()=>new Promise((resolve,reject)=>{
     const req=indexedDB.open('meu-treino-poc-isolated',1);
     req.onerror=()=>reject(req.error);
     req.onsuccess=()=>{const db=req.result,tx=db.transaction('records','readonly'),store=tx.objectStore('records'),data=store.get('smartWorkoutData'),rev=store.get('revision');tx.oncomplete=()=>{db.close();resolve(rev.result===2&&typeof data.result==='string'&&isValidWorkoutData(JSON.parse(data.result)));};tx.onabort=()=>{db.close();reject(tx.error);};};
    }));
   }
   results.push({...result,engine});console.log(JSON.stringify({...result,engine}));
  }finally{await context.close();}
 }
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','indexeddb-poc-'+engine+'.json'),JSON.stringify({method:'Synthetic 52-week years; native IndexedDB transactional prototype; legacy copy and abort; reopen and offline read; not integrated migration; excludes dedicated load-history growth and physical devices',results},null,2)+'\n');
 assert.equal(results.length,8);assert.ok(results.every(r=>r.valid&&!r.fixtureError&&r.legacyMigration&&r.abortedMigrationSafe&&r.atomicRollback&&r.reopened&&r.atomicReplacement&&r.legacyPreserved&&r.offlineRead),'Fixture inválida; não interpretar resultados');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
