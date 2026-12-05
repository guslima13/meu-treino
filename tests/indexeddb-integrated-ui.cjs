// Functional, responsive and accessibility audit with the default IndexedDB runtime.
// All data are synthetic; no localStorage fixture or forced visibility of dialogs.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),playwright=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium',timeout=60000;
const out=path.join(root,'reports','integrated-ui-'+engine);fs.mkdirSync(out,{recursive:true});
const report=[];let failed=0;
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{const body=fs.readFileSync(file);res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{return res.writeHead(404).end();}});
const ready=async p=>{await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout});assert.equal(await p.evaluate(()=>MeuTreinoWorkoutUI.active),true);await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});};
const settled=p=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy,null,{timeout});
(async()=>{let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(const viewport of [{width:320,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
   const ctx=await browser.newContext({viewport,timezoneId:'UTC',serviceWorkers:'block',reducedMotion:'reduce'});let stage='startup';
   try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(timeout);
    await p.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));await p.goto(url);await ready(p);
    const raw=await p.evaluate(async({years,scenario})=>{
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


     // Distinct values for the last four weeks and a sentinel outside the window.
     const keys=weeklyPeriods().map(weeklyDateKey);
     const older=new Date(weeklyPeriods()[3]);older.setDate(older.getDate()-7);
     const testId=normalized.workouts[days[0]][0].id;
     for(const w of normalized.completedWorkouts){const e=w.exercises.find(e=>e.exerciseId===testId);if(!e)continue;const n=keys.indexOf(w.week),value=n>=0?50-10*n:w.week===weeklyDateKey(older)?999:null;if(value!==null){e.loads=e.loads.map(()=>String(value));e.average=value;}}
     return JSON.stringify(prepareBackupPayload(normalized,null,{}));
    },{years:1,scenario:{daysPerWeek:3,exercises:5}});
    stage='import';await p.evaluate(raw=>importData(new File([raw],'ui-audit.json',{type:'application/json'})),raw);
    await p.waitForFunction(()=>!document.getElementById('importBackupConfirm').hidden||!document.getElementById('catalogNotice').hidden,null,{timeout});
    assert.equal(await p.locator('#importBackupConfirm').isVisible(),true);
    await p.evaluate(()=>{document.getElementById('auditRestoreFuture').checked=true;confirmImportBackup();});
    await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('catalogNotice').hidden,null,{timeout});
    assert.equal(await p.locator('#importBackupConfirm').isHidden(),true);await p.evaluate(()=>closeCatalogNotice());await p.reload();await ready(p);
    await p.evaluate(()=>{day=days[0];auditRenderNavigation();});await settled(p);
    await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const audit=async(name,selector)=>{
     stage=name;await p.locator(selector).waitFor({state:'visible',timeout});await settled(p);
     const row=await p.evaluate(async selector=>{const el=document.querySelector(selector);const a=await axe.run(el,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});const bounds=el.getBoundingClientRect();return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),bounds:{x:bounds.x,width:bounds.width},violations:a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:a.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))};},selector);
     report.push({viewport,name,...row});
     await p.screenshot({path:path.join(out,viewport.width+'-'+name+'.png'),animations:'disabled'});
     const serious=row.violations.filter(v=>['critical','serious'].includes(v.impact));if(row.overflow>1||serious.length){failed++;console.error('FAIL '+name+' '+viewport.width+' '+JSON.stringify({overflow:row.overflow,serious}));}else console.log(JSON.stringify({engine,viewport,name,overflow:row.overflow,serious:0,incomplete:row.incomplete.length}));
    };
    await audit('treino','main');
    await p.evaluate(()=>openBackupMenu());await audit('fichas','#backupMenuConfirm');await p.evaluate(()=>closeBackupMenu());
    await p.evaluate(()=>openInfoCatalog());await audit('cadastro','#infoCatalogModal');await p.evaluate(()=>closeInfoCatalog());
    await p.evaluate(()=>openSummaryPage());await audit('resumo','#summaryPage');await p.evaluate(()=>closeSummaryPage());await settled(p);
    await p.evaluate(()=>openWeeklyEvolution());await audit('evolucao-inicial','#weeklyEvolutionPage');
    const weekly=await p.evaluate(()=>{const entry=weeklyGroups()[0];selectWeeklyExercise(entry.key);setWeeklyView('numbers');const weeks=weeklyPeriods(),records=weeks.map(d=>weeklyRecords(entry.group,d)),metrics=weeklyPeriodMetrics(records);return {keys:weeks.map(weeklyDateKey),averages:records.map(r=>r.average),metrics,history:state.completedWorkouts.length};});
    assert.deepEqual(weekly.keys,['2026-11-29','2026-11-22','2026-11-15','2026-11-08']);assert.deepEqual(weekly.averages,[50,40,30,20]);assert.equal(weekly.metrics.first,20);assert.equal(weekly.metrics.last,50);assert.equal(weekly.metrics.evolution,150);assert.equal(weekly.history,156);
    assert.equal(await p.locator('#weeklyEvolutionContent .weekly-week-card').count(),4);assert.equal(await p.locator('#weeklyEvolutionContent .weekly-current').count(),1);
    await audit('evolucao-numeros','#weeklyEvolutionPage');
    await p.locator('#weeklyChartTab').click();assert.equal(await p.locator('#weeklyEvolutionContent .weekly131-legend-row').count(),4);assert.equal(await p.locator('#weeklyEvolutionContent svg circle.dot').count(),4);
    await audit('evolucao-grafico','#weeklyEvolutionPage');await p.evaluate(()=>closeWeeklyEvolution());await settled(p);
    await p.evaluate(()=>openFuturePage());await audit('ajustes','#futurePage');await p.evaluate(()=>futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:days[0]}));await audit('editor','#futureEditor');await p.evaluate(()=>futureCloseEditor());await settled(p);await p.evaluate(()=>closeFuturePage());
    stage='dialog-keyboard';await p.locator('#startWorkoutBtn').focus();
    await p.evaluate(()=>ruleConfirm('Descartar alterações','Confirme apenas a operação de teste.',()=>{window.uiAuditConfirmed=true;}));
    const dialog=p.locator('#ruleConfirmation'),buttons=dialog.getByRole('button');assert.equal(await buttons.count(),2);
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Voltar');
    await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Confirmar');
    await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Voltar');
    await audit('confirmacao','#ruleConfirmation');
    await buttons.first().click();assert.equal(await dialog.count(),0);assert.equal(await p.evaluate(()=>window.uiAuditConfirmed===true),false);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'startWorkoutBtn');
    await settled(p);assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,viewport,fourWeeks:true,keyboard:true,pageErrors:0}));
   }catch(e){failed++;report.push({viewport,stage,error:String(e.stack||e)});console.error('FAIL '+engine+' '+viewport.width+' '+stage+' '+e.stack);}finally{await ctx.close();}
  }
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({engine,report,failed},null,2));}
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
