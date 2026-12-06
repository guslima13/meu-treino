// Controlled A/B benchmark: exact pinned HTML, same browser/runner, sequential,
// alternating order, shared synthetic backup, isolated contexts, real UI paths.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{performance}=require('node:perf_hooks');
const playwright=require('playwright'),engine=process.argv[2]||'webkit',root=path.resolve(__dirname,'..');
// Baseline is the approved first optimization; compare the checked-out candidate.
const commits={before:process.env.MT_AB_BASELINE||'66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2',after:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()};
const html=Object.fromEntries(Object.entries(commits).map(([key,sha])=>[key,execFileSync('git',['show',sha+':index.html'],{cwd:root,maxBuffer:20*1024*1024})]));
assert.notDeepEqual(html.before,html.after);
const referenceFile=execFileSync('git',['show',commits.before+':src/scripts/core/19-weekly-evolution.js'],{cwd:root,encoding:'utf8'});
const referenceSource=referenceFile.slice(referenceFile.indexOf('function recordEvolutionVersions(x){'),referenceFile.indexOf('// A planning cycle survives'));
assert.ok(referenceSource.startsWith('function recordEvolutionVersions(x){'));
const timeout=120000,report=path.join(root,'reports','performance-storage-'+engine+'.json');
const result={engine,commits,method:'Sequential paired runs in the same runner; four pairs per size, AB/BA/AB/BA; identical backup; 2 warmup and 6 measured series toggles per trial; wall clock, no instrumentation during mark samples; separate diagnostics of query time, native snapshot bytes, DOM mutation counts and Chromium JS heap after GC; fresh isolated context per trial; no physical device claim',trials:[],summaries:[]};
const write=()=>{fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');};
function serverFor(variant){return http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'||pathname==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html[variant]);}
 const file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 let body;try{body=fs.readFileSync(file);}catch{return res.writeHead(404).end();}
 const mime={'.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(body);
});}
const servers=Object.fromEntries(Object.keys(commits).map(k=>[k,serverFor(k)]));
const url=k=>'http://127.0.0.1:'+servers[k].address().port+'/';
const median=xs=>{const a=[...xs].sort((a,b)=>a-b),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
const round=x=>Math.round(x*10)/10;
const ready=async page=>{await page.waitForFunction(()=>document.getElementById('mtSessionGate').hidden||document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout});assert.equal(await page.locator('#mtSessionGate').isHidden(),true,await page.locator('#mtSessionMessage').textContent());assert.equal(await page.evaluate(()=>MeuTreinoWorkoutUI.active),true);await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});};
const newPage=async(browser,variant)=>{
 const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',viewport:{width:390,height:844}});
 try{const page=await ctx.newPage();page.setDefaultTimeout(timeout);page.setDefaultNavigationTimeout(timeout);await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));await page.goto(url(variant));await ready(page);return {ctx,page};}catch(e){await ctx.close();throw e;}
};
async function makeFixture(browser,years){
 const {ctx,page}=await newPage(browser,'before');
 try{return await page.evaluate(async({years,scenario})=>{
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

    // The app preserves but does not interpret the legacy loadHistory array.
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

    return {raw:JSON.stringify(payload),workouts:normalized.completedWorkouts.length,loads:normalized.loadHistory.length,historyHash:await hash(history),loadsHash:await hash(normalized.loadHistory)};
 },{years,scenario:{daysPerWeek:5,exercises:8}});}finally{await ctx.close();}
}
const read=page=>page.evaluate(async()=>{
 const repo=await MeuTreinoIndexedDB.open();let snap;try{snap=await repo.read();}finally{repo.close();}
 const x=JSON.parse(snap.values.smartWorkoutData);
 const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
 const projection=x.completedWorkouts.map(w=>[w.id,w.week,w.trainingId,w.startedAt,w.finishedAt,w.exercises.map(e=>[e.exerciseId,e.loads,e.completedSets])]);
 return {revision:snap.revision,workouts:x.completedWorkouts.length,loads:x.loadHistory.length,historyHash:await hash(projection),loadsHash:await hash(x.loadHistory),primaryHash:await hash(snap.values.smartWorkoutData),recoveryHash:await hash(snap.values.smartWorkoutRecoveryV2??null),valid:isValidWorkoutData(x)&&auditIntegrity138(x).length===0,legacy:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])),active:Object.entries(x.sessions||{}).filter(([d,s])=>s.status==='active').map(([d,s])=>({day:d,marks:x.weeklyChecks[s.week]?.[d+'_0']??[]}))};
});
async function trial(browser,variant,years,pair,fixture){
 const {ctx,page}=await newPage(browser,variant);let stage='import';
 let cdp=null;const heap=async()=>{if(!cdp)return null;await cdp.send('HeapProfiler.collectGarbage');const r=await cdp.send('Runtime.getHeapUsage');return {usedSize:r.usedSize,totalSize:r.totalSize};};
 try{
  const legacy=(await read(page)).legacy;
  await page.evaluate(raw=>importData(new File([raw],'synthetic-ab.json',{type:'application/json'})),fixture.raw);
  await page.waitForFunction(()=>!document.getElementById('importBackupConfirm').hidden||!document.getElementById('catalogNotice').hidden,null,{timeout});
  assert.equal(await page.locator('#importBackupConfirm').isVisible(),true,await page.locator('#catalogNotice').textContent());
  await page.evaluate(()=>{document.getElementById('auditRestoreFuture').checked=true;confirmImportBackup();});
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('catalogNotice').hidden,null,{timeout});
  assert.equal(await page.locator('#importBackupConfirm').isHidden(),true,await page.locator('#catalogNotice').textContent());
  await page.evaluate(()=>closeCatalogNotice());
  stage='start';
  await page.clock.setFixedTime(new Date('2026-12-07T15:00:00Z'));await page.reload();await ready(page);
  const base=await read(page);
  assert.equal(base.valid,true);for(const key of ['workouts','loads','historyHash','loadsHash'])assert.equal(base[key],fixture[key],key);assert.deepEqual(base.legacy,legacy);
  await page.evaluate(()=>{day=days[0];auditRenderNavigation();});await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});
  await page.locator('#startWorkoutBtn').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions[day]?.status==='active',null,{timeout});
  const started=await read(page);
  // Untimed diagnostics before paired mark samples. Heap snapshots are JS heap
  // after explicit GC, not peak memory or total browser process memory.
  if(engine==='chromium')cdp=await ctx.newCDPSession(page);
  const heapBefore=await heap();
  const query=await page.evaluate(async referenceSource=>{
   const measure=(fn,n)=>{let value;const t=performance.now();for(let i=0;i<n;i++)value=fn();return {ms:(performance.now()-t)/n,value};};
   const meta=measure(()=>MeuTreinoWorkoutUI.readSetting('meuTreinoMenuDescriptionsExpanded'),20);
   const summary=measure(()=>summaryDayMarkup(),5);
   const evolution=measure(()=>{const periods=weeklyPeriods(),buckets=typeof weeklyQueryWorkouts==='function'?weeklyQueryWorkouts(periods):null;return weeklyGroups().map(g=>periods.map(d=>weeklyRecords(g.group,d,buckets?.get(weeklyDateKey(d)))));},3);
   // Check exact parity with original full-history traversal in this same
   // fixture, including records without week and boundary dates.
   if(typeof weeklyQueryWorkouts==='function'){
    const periods=weeklyPeriods(),original=state.completedWorkouts;
    try{
     const sample=original[0],d=periods[0],end=new Date(d);end.setDate(end.getDate()+7);
     if(sample){state.completedWorkouts=[...original,...[d,new Date(+end-1),end].map((date,i)=>({...sample,id:'query-legacy-'+i,week:undefined,calendar:undefined,finishedAt:date.toISOString()}))];}
     const groups=weeklyGroups(),buckets=weeklyQueryWorkouts(periods);
     const direct=groups.map(g=>periods.map(d=>weeklyRecords(g.group,d)));
     const scoped=groups.map(g=>periods.map(d=>weeklyRecords(g.group,d,buckets.get(weeklyDateKey(d)))));
     if(JSON.stringify(direct)!==JSON.stringify(scoped))throw Error('Scoped weekly query differs from full scan');
    }finally{state.completedWorkouts=original;}
   }
   const reference=new Function('return ('+referenceSource+')')();
   // Compare complete outputs, not just the displayed summary. Exercise the
   // legacy execution fallback and duplicated planning entries on isolated data.
   const input=structuredClone(state),sample=input.completedWorkouts?.[0]?.exercises?.[0];
   if(sample){delete sample.execution;delete sample.evolutionAttributesSnapshot;sample.evolutionVersion=JSON.stringify([sample.exerciseId,'  Árvore  ','Bilateral','-']);}
   const plan=Object.values(input.weeklyPlans||{})[0];if(plan?.length)plan.push({...plan[0],sets:Number(plan[0].sets)+1});
   const expected=structuredClone(input),actual=structuredClone(input);reference(expected);recordEvolutionVersions(actual);
   if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error('Normalization differs from pinned reference');
   const copies=Array.from({length:3},()=>structuredClone(state));const t0=performance.now();for(const c of copies)recordEvolutionVersions(c);const normalizationMs=(performance.now()-t0)/copies.length;
   const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,'0')).join('');
   return {normalizationMs,metadataMs:meta.ms,summaryMs:summary.ms,evolutionMs:evolution.ms,summaryHash:await hash(summary.value),evolutionHash:await hash(evolution.value)};
  },referenceSource);
  const heapAfterQueries=await heap();
  // Each pair starts from equivalent logical data. Same series is toggled
  // on/off, with two warmup operations excluded from the measurements.
  stage='mark';const samples=[],warmup=[];
  for(let i=0;i<8;i++){
   const done=i%2===0,start=performance.now();
   await page.evaluate(done=>toggleSet(0,0,done),done);
   await page.waitForFunction(done=>!MeuTreinoWorkoutUI.busy&&(state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[0]===true)===done,done,{timeout});
   const elapsed=round(performance.now()-start);(i<2?warmup:samples).push(elapsed);
   assert.equal(await page.locator('#auditIndexedDBSaveFailure').count(),0);
  }
  stage='verify';const after=await read(page);
  const heapAfterMarks=await heap();
  // Separate diagnostic operation, not included in wall-clock samples.
  // Instrument only native snapshot put and DOM observer; restore in finally.
  const diagnostic=await page.evaluate(async()=>{
   const orig=IDBObjectStore.prototype.put,enc=new TextEncoder();let writes=0,logicalBytes=0,domMutations=0,added=0,removed=0;
   const observer=new MutationObserver(list=>{for(const r of list){domMutations++;added+=r.addedNodes.length;removed+=r.removedNodes.length;}});
   observer.observe(document.body,{subtree:true,childList:true,attributes:true});
   IDBObjectStore.prototype.put=function(v,...args){if(this.name==='snapshots'){writes++;logicalBytes+=enc.encode(JSON.stringify(v)).length;}return orig.call(this,v,...args);};
   try{toggleSet(0,0,true);const start=performance.now();while(MeuTreinoWorkoutUI.busy||state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[0]!==true){if(performance.now()-start>120000)throw Error('diagnostic timeout');await new Promise(r=>setTimeout(r,10));}
    return {writes,logicalBytes,domMutations,added,removed};
   }finally{IDBObjectStore.prototype.put=orig;observer.disconnect();}
  });
  const diagnosticState=await read(page);assert.equal(diagnosticState.valid,true);assert.equal(diagnosticState.revision,after.revision+1);
  // Restore same logical mark state for reload parity; diagnostic excluded.
  await page.evaluate(()=>toggleSet(0,0,false));
  await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.weeklyChecks[state.sessions[day].week]?.[day+'_0']?.[0]===false,null,{timeout});
  const final=await read(page);assert.equal(final.valid,true);assert.equal(final.revision,after.revision+2);
  assert.equal(after.revision,started.revision+8);
  assert.equal(after.valid,true);for(const key of ['workouts','loads','historyHash','loadsHash'])assert.equal(after[key],fixture[key],key);assert.deepEqual(after.legacy,legacy);
  assert.equal(after.active.length,1);assert.equal(after.active[0].marks[0],false);assert.notEqual(after.primaryHash,after.recoveryHash);
  await page.reload();await ready(page);const reopened=await read(page);
  assert.equal(reopened.primaryHash,final.primaryHash);assert.equal(reopened.recoveryHash,final.recoveryHash);assert.deepEqual(reopened.active,final.active);
  return {variant,years,pair,samples,warmup,medianMs:round(median(samples)),minMs:Math.min(...samples),maxMs:Math.max(...samples),query,diagnostic,heapBefore,heapAfterQueries,heapAfterMarks,valid:true};
 }catch(e){throw Error(variant+' '+years+' years pair '+pair+' stage '+stage+': '+e.stack);}finally{await ctx.close();}
}
(async()=>{let browser;
 try{
  await Promise.all(Object.values(servers).map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));browser=await playwright[engine].launch();
  for(const years of [1,3,5,10]){
   const fixture=await makeFixture(browser,years);
   for(let pair=1;pair<=4;pair++){
    const order=pair%2?['before','after']:['after','before'];
    for(const variant of order){const t=await trial(browser,variant,years,pair,fixture);result.trials.push(t);write();console.log(JSON.stringify({engine,trial:t}));}
   }
   const trials=result.trials.filter(t=>t.years===years),before=trials.filter(t=>t.variant==='before'),after=trials.filter(t=>t.variant==='after');
   for(const b of before){const a=after.find(t=>t.pair===b.pair);assert.equal(a.query.summaryHash,b.query.summaryHash,'Resumo divergente');assert.equal(a.query.evolutionHash,b.query.evolutionHash,'Evolução divergente');}
   const metric=fn=>({before:round(median(before.map(fn))),after:round(median(after.map(fn)))});
   const extra={normalizationMs:metric(t=>t.query.normalizationMs),metadataMs:metric(t=>t.query.metadataMs),summaryMs:metric(t=>t.query.summaryMs),evolutionMs:metric(t=>t.query.evolutionMs),snapshotLogicalBytes:metric(t=>t.diagnostic.logicalBytes),nativeWrites:metric(t=>t.diagnostic.writes),domMutations:metric(t=>t.diagnostic.domMutations),addedNodes:metric(t=>t.diagnostic.added),heapAfterMarks:engine==='chromium'?metric(t=>t.heapAfterMarks.usedSize):null};
   const pairs=before.map(b=>{const a=after.find(t=>t.pair===b.pair);return {pair:b.pair,before:b.medianMs,after:a.medianMs,ratio:round(100*a.medianMs/b.medianMs)};});
   const b=median(before.map(t=>t.medianMs)),a=median(after.map(t=>t.medianMs));
   const summary={years,beforeMedianMs:round(b),afterMedianMs:round(a),changePercent:round(100*(a/b-1)),pairedMedianChangePercent:round(median(pairs.map(p=>p.ratio))-100),pairs,samplesPerVariant:24,allIntegrityChecks:true,extra};
   result.summaries.push(summary);write();console.log(JSON.stringify({engine,abSummary:summary}));
  }
  assert.equal(result.trials.length,32);result.success=true;
 }catch(e){result.success=false;result.error=String(e.stack||e);throw e;}finally{await browser?.close();for(const s of Object.values(servers))s.close();write();}
})().catch(e=>{console.error(e);process.exitCode=1;});
