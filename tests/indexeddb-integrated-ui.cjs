// Functional, responsive and accessibility audit with the default IndexedDB runtime.
// All data are synthetic; no localStorage fixture or forced visibility of dialogs.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),playwright=require('playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium',timeout=60000;
const out=path.join(root,'reports','integrated-ui-'+engine);fs.mkdirSync(out,{recursive:true});
const report=[];let failed=0;
const {runRenderedContrast,calibrate}=require('./rendered-contrast.cjs');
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
    if(viewport.width===390){const calibration=await calibrate(p);console.log(JSON.stringify({engine,renderedCalibration:calibration}));}
    const audit=async(name,selector)=>{
     stage=name;await p.locator(selector).waitFor({state:'visible',timeout});await settled(p);
     const row=await p.evaluate(async selector=>{const el=document.querySelector(selector);const a=await axe.run(el,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});const bounds=el.getBoundingClientRect();return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),bounds:{x:bounds.x,width:bounds.width},violations:a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),incomplete:a.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))};},selector);
     // Resolve simple, opaque computed backgrounds without guessing about
     // overlapping layers, gradients, opacity, SVG or offscreen controls.
     // Complex cases are explicitly left for rendered/manual review.
     const contrast=await p.evaluate(targets=>{
      const parse=s=>{const m=/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;};
      const linear=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;};
      const luminance=c=>.2126*linear(c[0])+.7152*linear(c[1])+.0722*linear(c[2]);
      const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      return targets.map(target=>{
       let el;try{if(target.length===1&&typeof target[0]==='string')el=document.querySelector(target[0]);}catch(_){}
       if(!el)return {target,status:'manual',reason:'selector'};
       const cs=getComputedStyle(el),text=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent.trim()).join(' ').trim();
       const fg=parse(cs.color),threshold=parseFloat(cs.fontSize)>=24||parseFloat(cs.fontSize)>=18.6667&&Number(cs.fontWeight)>=700?3:4.5;
       const backgrounds=[];let opaque=null,complex=false;
       for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n),bg=parse(c.backgroundColor);backgrounds.push({tag:n.tagName,background:c.backgroundColor,image:c.backgroundImage,opacity:c.opacity});if(c.opacity!=='1'||c.filter!=='none'||c.mixBlendMode!=='normal'||c.backdropFilter&&c.backdropFilter!=='none')complex=true;if(opaque===null){if(c.backgroundImage!=='none'||!bg||bg[3]>0&&bg[3]<1)complex=true;else if(bg[3]===1)opaque=bg;}}
       const diagnostic={target,text:text.slice(0,100),foreground:cs.color,fontSize:cs.fontSize,fontWeight:cs.fontWeight,threshold,backgrounds:backgrounds.filter(x=>x.image!=='none'||x.opacity!=='1'||x.background!=='rgba(0, 0, 0, 0)').slice(0,6)};
       if(!text||el.namespaceURI!=='http://www.w3.org/1999/xhtml'||el.getAttribute('aria-hidden')==='true')return {...diagnostic,status:'manual',reason:'symbol or nested text; assess non-text meaning and contrast separately'};
       if(complex||!fg||fg[3]!==1||!opaque||cs.textShadow!=='none'||(cs.webkitTextFillColor&&cs.webkitTextFillColor!==cs.color))return {...diagnostic,status:'manual',reason:'complex background/foreground; no guessed ratio'};
       const value=ratio(fg,opaque);return {...diagnostic,status:value>=threshold?'simple-pass':'simple-review',ratio:Math.round(value*100)/100};
      });
     },row.incomplete.filter(v=>v.id==='color-contrast').flatMap(v=>v.nodes));
     report.push({viewport,name,...row,contrast});
     if(viewport.width===390&&contrast.length){
      const counts={};for(const r of contrast)counts[r.status]=(counts[r.status]||0)+1;
      console.log(JSON.stringify({engine,name,contrastCounts:counts,contrastReview:contrast.filter(r=>r.status==='simple-review'),contrastExamples:contrast.filter(r=>r.status==='manual').slice(0,2)}));
     }
     await p.screenshot({path:path.join(out,viewport.width+'-'+name+'.png'),animations:'disabled'});
     if(viewport.width===390){
      const rendered=await runRenderedContrast(p,row.incomplete.filter(v=>v.id==='color-contrast').flatMap(v=>v.nodes));
      const counts={},manualReasons={};for(const r of rendered){counts[r.status]=(counts[r.status]||0)+1;if(r.status==='manual')manualReasons[r.reason]=(manualReasons[r.reason]||0)+1;}
      const passed=rendered.filter(r=>r.status==='rendered-pass');
      report[report.length-1].renderedContrast=rendered;
      console.log(JSON.stringify({engine,name,renderedCounts:counts,manualReasons,minPassingRatio:passed.length?Math.min(...passed.map(r=>r.minRatio)):null,renderedReview:rendered.filter(r=>r.status==='rendered-review').map(({target,text,threshold,minRatio,medianRatio,maxRatio,maxCoverage})=>({target,text,threshold,minRatio,medianRatio,maxRatio,maxCoverage}))}));
      await settled(p);
     }
     const serious=row.violations.filter(v=>['critical','serious'].includes(v.impact));
     assert.ok(!row.incomplete.some(v=>v.id==='aria-prohibited-attr'&&v.nodes.some(n=>['.summary','.toolbar','.weekly132-key'].includes(n[0]))),'Named groups must have a compatible role');if(row.overflow>1||serious.length){failed++;console.error('FAIL '+name+' '+viewport.width+' '+JSON.stringify({overflow:row.overflow,serious}));}else console.log(JSON.stringify({engine,viewport,name,overflow:row.overflow,serious:0,incomplete:row.incomplete.length,incompleteDetails:row.incomplete,otherViolations:row.violations.filter(v=>!['critical','serious'].includes(v.impact))}));
    };
    await audit('treino','main');
    assert.equal(await p.getByRole('group',{name:'Resumo das conclusões',exact:true}).count(),1);
    assert.equal(await p.getByRole('group',{name:'Gerenciar treino',exact:true}).count(),1);
    await p.evaluate(()=>openBackupMenu());await audit('fichas','#backupMenuConfirm');await p.evaluate(()=>closeBackupMenu());
    await p.evaluate(()=>openInfoCatalog());await audit('cadastro','#infoCatalogModal');
    for(const label of ['exercício','grupo muscular','equipamento','execução','pegada']){const btn=p.locator('#infoCatalogModal').getByRole('button',{name:'Adicionar '+label,exact:true});assert.equal(await btn.count(),1);assert.equal(await btn.textContent(),'+');}
    await p.evaluate(()=>closeInfoCatalog());
    await p.evaluate(()=>openSummaryPage());await audit('resumo','#summaryPage');await p.evaluate(()=>closeSummaryPage());await settled(p);
    await p.evaluate(()=>openWeeklyEvolution());await audit('evolucao-inicial','#weeklyEvolutionPage');
    const weekly=await p.evaluate(()=>{const entry=weeklyGroups()[0];selectWeeklyExercise(entry.key);setWeeklyView('numbers');const weeks=weeklyPeriods(),records=weeks.map(d=>weeklyRecords(entry.group,d)),metrics=weeklyPeriodMetrics(records);return {keys:weeks.map(weeklyDateKey),averages:records.map(r=>r.average),metrics,history:state.completedWorkouts.length};});
    assert.deepEqual(weekly.keys,['2026-11-29','2026-11-22','2026-11-15','2026-11-08']);assert.deepEqual(weekly.averages,[50,40,30,20]);assert.equal(weekly.metrics.first,20);assert.equal(weekly.metrics.last,50);assert.equal(weekly.metrics.evolution,150);assert.equal(weekly.history,156);
    assert.equal(await p.locator('#weeklyEvolutionContent .weekly-week-card').count(),4);assert.equal(await p.locator('#weeklyEvolutionContent .weekly-current').count(),1);
    await audit('evolucao-numeros','#weeklyEvolutionPage');
    await p.locator('#weeklyChartTab').click();assert.equal(await p.locator('#weeklyEvolutionContent .weekly131-legend-row').count(),4);assert.equal(await p.locator('#weeklyEvolutionContent svg circle.dot').count(),4);
    await audit('evolucao-grafico','#weeklyEvolutionPage');assert.equal(await p.getByRole('group',{name:'Legenda dos símbolos',exact:true}).count(),1);await p.evaluate(()=>closeWeeklyEvolution());await settled(p);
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
    if(viewport.width===390){
     stage='quota-routes';
     const read=()=>p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return {snapshot:await repo.read(),legacy:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))};}finally{repo.close();}});
     const fail=async(action,check,verify,discard=false)=>{
      await settled(p);const before=await read();
      await p.evaluate(()=>{window.uiOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='snapshots')throw new DOMException('Quota simulada','QuotaExceededError');return window.uiOriginalPut.apply(this,args);};});
      const dialog=p.locator('#auditIndexedDBSaveFailure');
      try{
       await action();await dialog.waitFor({state:'visible',timeout});await settled(p);
       assert.match(await dialog.locator('h2').textContent(),/Espaço insuficiente/);assert.match(await dialog.locator('p').textContent(),/liberar espaço/);assert.match(await dialog.locator('p').textContent(),/exportar um backup/);
       assert.deepEqual(await read(),before);if(check)await check();
      }finally{await p.evaluate(()=>{IDBObjectStore.prototype.put=window.uiOriginalPut;});}
      if(discard){await dialog.getByRole('button',{name:'Descartar alterações',exact:true}).click();await p.locator('#ruleConfirmation .primary').click();await settled(p);assert.deepEqual(await read(),before);}
      else{await dialog.getByRole('button',{name:'Tentar novamente',exact:true}).click();await settled(p);const after=await read();assert.equal(after.snapshot.revision,before.snapshot.revision+1);assert.deepEqual(after.legacy,before.legacy);if(verify)await verify(after.snapshot.values,before.snapshot.values);}
     };
     await p.evaluate(()=>openMyProfile());await p.locator('#profileName').fill('Perfil quota');await p.locator('#profileBirth').fill('01/01/1990');await p.locator('#profileHeight').fill('175');await p.locator('#profileWeight').fill('75');
     await fail(()=>p.locator('#profileSave').click(),async()=>{assert.equal(await p.locator('#profileName').inputValue(),'Perfil quota');assert.equal(await p.locator('#myProfilePage').isVisible(),true);},async(v,b)=>{assert.equal(JSON.parse(v.smartWorkoutProfileV1).profileName,'Perfil quota');assert.equal(v.smartWorkoutData,b.smartWorkoutData);});
     await p.evaluate(()=>openFuturePage());await p.evaluate(()=>futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:days[0]}));await settled(p);
     await fail(()=>p.locator('#futureEditorText').fill('Ajuste protegido sob quota'),async()=>assert.equal(await p.locator('#futureEditorText').inputValue(),'Ajuste protegido sob quota'),async(v,b)=>{assert.equal(JSON.parse(v.smartWorkoutFutureDraftV1).draft.text,'Ajuste protegido sob quota');assert.equal(v.smartWorkoutData,b.smartWorkoutData);});
     await fail(()=>p.locator('#futureEditorSave').click(),async()=>assert.equal(await p.locator('#futureEditorText').inputValue(),'Ajuste protegido sob quota'),async(v,b)=>{assert.equal(v.smartWorkoutRecoveryV2,b.smartWorkoutData);assert.equal(JSON.parse(v.smartWorkoutData).futureAdjustments.some(n=>n.text==='Ajuste protegido sob quota'),true);});
     await p.evaluate(()=>closeFuturePage());await settled(p);
     await fail(()=>p.evaluate(()=>document.getElementById('menuDescriptionsToggle').click()),null,async(v,b)=>{assert.notEqual(v.meuTreinoMenuDescriptionsExpanded,b.meuTreinoMenuDescriptionsExpanded);assert.equal(v.smartWorkoutData,b.smartWorkoutData);});
     await fail(()=>p.evaluate(()=>{day='Terça';persistUiState();}),null,async(v,b)=>{assert.equal(JSON.parse(v.smartWorkoutUiState_v1).selectedDay,'Terça');assert.equal(v.smartWorkoutData,b.smartWorkoutData);});
     await p.evaluate(raw=>importData(new File([raw],'quota-restore.json',{type:'application/json'})),raw);
     await p.locator('#importBackupConfirm').waitFor({state:'visible',timeout});
     await fail(()=>p.evaluate(()=>{document.getElementById('auditRestoreFuture').checked=true;confirmImportBackup();}),null,async(v,b)=>{assert.equal(v.smartWorkoutRecoveryV2,b.smartWorkoutData);assert.equal(JSON.parse(v.smartWorkoutData).completedWorkouts.length,156);});
     await p.evaluate(()=>closeCatalogNotice());await settled(p);
     // Abort a native transaction after put and destroy the document while
     // the operation is unconfirmed. This is not a power-loss test.
     stage='aborted-close';
     const before=await read();
     await p.evaluate(()=>{window.uiOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const req=window.uiOriginalPut.apply(this,args);if(this.name==='snapshots'){this.transaction.abort();window.uiAbortInjected=true;}return req;};MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Não confirmado'});});
     await p.waitForFunction(()=>window.uiAbortInjected===true,null,{timeout});await p.close();
     const reopened=await ctx.newPage();await reopened.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));await reopened.goto(url);await ready(reopened);
     const persisted=await reopened.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();try{return {snapshot:await repo.read(),legacy:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))};}finally{repo.close();}});
     const actualWorkout=JSON.parse(persisted.snapshot.values.smartWorkoutData),priorWorkout=JSON.parse(before.snapshot.values.smartWorkoutData);
      const changedFields=[...new Set([...Object.keys(actualWorkout),...Object.keys(priorWorkout)])].filter(k=>JSON.stringify(actualWorkout[k])!==JSON.stringify(priorWorkout[k]));
      assert.equal(persisted.snapshot.values.smartWorkoutData,before.snapshot.values.smartWorkoutData,'Campos divergentes após interrupção: '+changedFields.join(', '));assert.equal(persisted.snapshot.values.smartWorkoutRecoveryV2,before.snapshot.values.smartWorkoutRecoveryV2);assert.deepEqual(persisted.legacy,before.legacy);
     console.log(JSON.stringify({engine,quotaRoutes:['profile','draft','future-save','preference','navigation','restore'],abortedClose:true,legacyPreserved:true}));
    }
   }catch(e){failed++;report.push({viewport,stage,error:String(e.stack||e)});console.error('FAIL '+engine+' '+viewport.width+' '+stage+' '+e.stack);}finally{await ctx.close();}
  }
  // A quota error during the first native write must keep the startup gate
  // closed, with clear guidance, without treating it as corrupt data.
  const startup=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
  try{
   await startup.addInitScript(()=>{if(!sessionStorage.getItem('quotaStartupRetry')){const put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='snapshots')throw new DOMException('Quota simulada','QuotaExceededError');return put.apply(this,args);};}localStorage.setItem('other-application','preserve');});
   const p=await startup.newPage();await p.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));await p.goto(url);
   await p.waitForFunction(()=>document.getElementById('mtSessionGate').dataset.blocked==='true',null,{timeout});assert.match(await p.locator('#mtSessionMessage').textContent(),/Espaço insuficiente/);assert.match(await p.locator('#mtSessionMessage').textContent(),/liberar espaço/);
   assert.equal(await p.locator('#mtSessionReset').count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem('other-application')),'preserve');
   await p.evaluate(()=>sessionStorage.setItem('quotaStartupRetry','1'));await p.locator('#mtSessionRetry').click();await ready(p);
   assert.equal(await p.evaluate(()=>localStorage.getItem('other-application')),'preserve');
   console.log(JSON.stringify({engine,startupQuota:true,retry:true,unrelatedDataPreserved:true}));
  }catch(e){failed++;report.push({stage:'startup-quota',error:String(e.stack||e)});console.error('FAIL startup-quota '+e.stack);}finally{await startup.close();}
 }finally{await browser?.close();server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({engine,report,failed},null,2));}
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
