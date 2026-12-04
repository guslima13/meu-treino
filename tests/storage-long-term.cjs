// Simulações descartáveis. Não acessar o aplicativo publicado nem dados pessoais.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
(async()=>{
 let browser;const results=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({headless:true});
 for(const years of [1,3,5,10])for(const scenario of [{name:'moderado',daysPerWeek:3,exercises:5},{name:'intenso',daysPerWeek:5,exercises:8}]){
  const context=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',viewport:{width:390,height:844}});
  try{
   const page=await context.newPage();
   await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   const result=await page.evaluate(({years,scenario})=>{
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
    // Test the native browser quota, in an isolated disposable origin.
    let stage='data',nativeNormal=false,nativeImportPeak=false,error=null;
    try{
     localStorage.setItem(key,raw);stage='recovery';localStorage.setItem(recovery,raw);nativeNormal=true;
     stage='journal';localStorage.setItem(journal,journalRaw);nativeImportPeak=true;stage='complete';
    }catch(e){error=e.name+': '+e.message;}
    return {years,scenario:scenario.name,valid,workouts:x.completedWorkouts.length,weeks:Object.keys(x.weeklyPlans).length,archived:x.trainingLibrary.archived.length,notes:x.futureAdjustments.length,estimatedNormal,estimatedImportPeak,referenceBytes:5*1024*1024,nativeNormal,nativeImportPeak,stage,error,retainedData:localStorage.getItem(key)===raw,retainedRecovery:localStorage.getItem(recovery)===raw};
   },{years,scenario});
   results.push(result);console.log(JSON.stringify(result));
  }finally{await context.close();}
 }
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','storage-long-term.json'),JSON.stringify({method:'Synthetic 52-week years; UTF-16 reference estimate; native Chromium storage probe; excludes dedicated load-history growth and other devices; not an actual import or transaction; quota failure is a measurement, not a regression',results},null,2)+'\n');
 assert.equal(results.length,8);assert.ok(results.every(r=>r.valid&&!r.fixtureError),'Fixture inválida; não interpretar resultados');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
