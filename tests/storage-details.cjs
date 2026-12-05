// New manual path in default IndexedDB, synthetic isolated legacy fixture.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{let b;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));b=await playwright[engine].launch();
 const c=await b.newContext({serviceWorkers:'block',timezoneId:'UTC',viewport:{width:390,height:844}});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
 const url='http://127.0.0.1:'+server.address().port+'/';
 await p.goto(url+'?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});
 await p.evaluate(()=>{
  day='Segunda';if(!futureCommit(x=>{const e={id:'storage-test-a',name:'Supino armazenamento',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:'Preservar anotação'};x.exerciseCatalog=[e,{...structuredClone(e),id:'storage-test-variation',equipment:'Halteres'}];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Ficha');
  startWorkout();toggleSet(0,0,true);finishWorkout();state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;if(!save())throw Error('Expirar janela');
  if(!futureCommit(x=>{const sample=x.completedWorkouts[0];for(const [id,week,date] of [['discard','2026-03-01','2026-03-02'],['protected-old','2026-05-24','2026-05-25'],['cross','2026-05-31','2026-06-01']]){x.completedWorkouts.push({...structuredClone(sample),id,week,startedAt:date+'T10:00:00.000Z',finishedAt:date+'T10:30:00.000Z',durationMs:1800000});x.weeklyChecks[week]={'Segunda_0':[true,false]};}}))throw Error('Histórico');
  localStorage.setItem('other-app','preserve');
 });
 await p.goto(url);await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden&&MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy,null,{timeout:30000});
 const snapshot=()=>p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open();let snap;try{snap=await repo.read();}finally{repo.close();}return {snap,other:localStorage.getItem('other-app'),legacy:localStorage.getItem('smartWorkoutData'),summary:summaryLoadsMarkup(),weekly:weeklyGroups().map(g=>weeklyPeriods().map(d=>weeklyRecords(g.group,d))),fixed:{workouts:state.workouts,catalog:state.exerciseCatalog,loadHistory:state.loadHistory,library:state.trainingLibrary.current,future:state.futureAdjustments}};});
 // Startup selects today's weekday; explicitly select the fixture's Monday through the real UI.
 await p.locator('.daybtn[data-day="Segunda"]').click();
 await p.waitForFunction(()=>day==='Segunda'&&state.workouts[day]?.[0]?.id==='storage-test-a'&&!MeuTreinoWorkoutUI.busy);
 const before=await snapshot();
 const futureSeries=await p.evaluate(()=>{const render=(sets,loads,unit)=>{const box=document.createElement('div');box.innerHTML=futureAttrs({sets,loads,measureUnit123:unit,equipment:'Esteira',grip:'-',execution:'-',note:'Manter anotação'});return [...box.children].map(x=>x.textContent);};return [render(1,['01:00'],'time'),render(2,['30','45'],'time'),render(1,['20'],'kg'),render(3,['20','25','30'],'kg'),render(1,[''],'time')];});
 assert.deepEqual(futureSeries.map(rows=>rows.filter(s=>/^Série[s]?:/.test(s))),[['Série: 1 (60 min.)'],['Séries: 2 (30 min. / 45 min.)'],['Série: 1'],['Séries: 3'],['Série: 1']]);
 assert.ok(futureSeries.every(rows=>!rows.some(s=>s.startsWith('Duração:'))&&rows.includes('Observações: Manter anotação')));

 // Completed exercises are collapsed by default. Expand via the actual user control.
 const card=p.locator('#exerciseList .exercise').first();
 if(await card.evaluate(el=>el.classList.contains('is-collapsed')))await p.locator('#exerciseList .exercise-collapse-all-btn').click();
 await card.locator('.actions button[onclick^="editExercise"]').click();await p.locator('#modal.open').waitFor({state:'visible'});
 const fixedName=await p.locator('#fName').evaluate(el=>{const c=getComputedStyle(el);return {disabled:el.disabled,locked:el.classList.contains('locked-exercise-name'),background:c.backgroundColor,border:c.borderRightWidth,opacity:c.opacity,cursor:c.cursor,value:el.value,icon:c.backgroundImage};});
 assert.equal(fixedName.disabled,true);assert.equal(fixedName.locked,true);assert.equal(fixedName.background,'rgb(28, 33, 30)');assert.equal(fixedName.border,'1px');assert.equal(fixedName.opacity,'1');assert.equal(fixedName.cursor,'not-allowed');assert.match(fixedName.icon,/data:image/);
 await p.locator('#otherVariationsBtn').click();await p.locator('#otherVariationsTitle').waitFor({state:'visible'});
 const titleColor=await p.locator('#otherVariationsTitle').evaluate(el=>getComputedStyle(el).color);assert.equal(titleColor,'rgb(244, 245, 242)');
 await p.locator('#otherVariationsDialog').getByRole('button',{name:'Fechar'}).click();await p.evaluate(()=>closeModal());assert.deepEqual((await snapshot()).snap,before.snap);
 const preview=await p.evaluate(()=>MeuTreinoWorkoutUI.previewHistoryCleanup(true));assert.equal(preview.removed.workouts,1);assert.equal(preview.protectedWorkouts,1);
 const open=async()=>{await p.locator('#headerMenuTrigger').click();await p.getByRole('button',{name:/ARMAZENAMENTO/}).click();await p.locator('#storageDetails .storage-total').waitFor({state:'visible'});};
 await p.evaluate(()=>openInfoCatalog());
 const muscle=p.locator('#newMuscle'),addMuscle=p.locator('[data-catalog-add="muscle"]');
 for(const empty of ['', '   ']){
  await muscle.fill(empty);await addMuscle.click();
  await p.locator('#catalogNotice').waitFor({state:'visible'});
  assert.match(await p.locator('#catalogNotice').textContent(),/Informe uma opção para Grupo muscular/);
  assert.equal(await p.locator('#catalogEditDialog').isHidden(),true);
  await p.locator('#catalogNotice').getByRole('button',{name:'OK',exact:true}).click();
 }
 await muscle.fill('Grupo de teste');await addMuscle.click();await p.locator('#catalogEditDialog').waitFor({state:'visible'});
 assert.equal(await p.locator('#catalogEditInput').inputValue(),'Grupo de teste');
 await p.locator('#cancelCatalogEditBtn').click();await muscle.fill('');await p.evaluate(()=>closeInfoCatalog());
 assert.deepEqual((await snapshot()).snap,before.snap);
 await open();assert.equal(await p.locator('#storageReview').isEnabled(),true);
 assert.equal(await p.locator('#storageDetails').evaluate(el=>el.classList.contains('summary-page')),true);
 assert.equal(await p.locator('#storageDetails').getAttribute('aria-labelledby'),'storageDetailsTitle');
 assert.equal(await p.locator('#storageDetails details[open]').count(),0);
 assert.equal(await p.locator('#storageActionsHelp,#storageCloseHelp,#storageDetails .summary-page-intro').count(),0);
 const storageSubtitle=await p.locator('#storageDetails .summary-page-topline .eyebrow').evaluate(el=>({text:el.textContent.trim().toLocaleLowerCase('pt-BR'),menu:document.getElementById('menuDescriptionStorage').textContent.trim().toLocaleLowerCase('pt-BR'),color:getComputedStyle(el).color}));assert.equal(storageSubtitle.text,storageSubtitle.menu);assert.equal(storageSubtitle.color,'rgb(215, 255, 0)');
 assert.equal(await p.locator('#storageDetails details').count(),2);
 const preserved=p.locator('#storageDetails .storage-block').filter({has:p.getByRole('heading',{name:'O que será preservado',exact:true})});
 assert.equal(await preserved.count(),1);assert.equal(await preserved.locator('.storage-note').isVisible(),true);assert.match(await preserved.textContent(),/Fichas, cadastros, cargas, ajustes/);assert.equal(await preserved.locator('details,summary').count(),0);
 const headingGap=await p.evaluate(()=>{const h=document.getElementById('storageDetailsTitle'),first=document.querySelector('#storageDetailsContent .storage-block'),ref=document.querySelector('#summaryPage h1');return {gap:first.getBoundingClientRect().top-h.getBoundingClientRect().bottom,expected:parseFloat(getComputedStyle(ref).marginBottom),margin:parseFloat(getComputedStyle(h).marginBottom)};});
 assert.equal(headingGap.margin,headingGap.expected,JSON.stringify(headingGap));assert.ok(Math.abs(headingGap.gap-headingGap.expected)<=1,JSON.stringify(headingGap));
 const bars=await p.locator('#storageDetails details summary').evaluateAll(els=>els.map(el=>{const c=getComputedStyle(el),r=el.getBoundingClientRect(),a=getComputedStyle(el,'::after');return {left:r.left,right:r.right,height:r.height,gap:c.gap,display:c.display,justify:c.justifyContent,marker:a.content,flex:a.flexShrink};}));assert.ok(bars.every(v=>v.left===bars[0].left&&v.right===bars[0].right&&v.height===bars[0].height&&v.height>=44&&v.gap==='12px'&&v.display==='flex'&&v.justify==='space-between'&&v.marker!=='none'&&v.flex==='0'),JSON.stringify(bars));
 assert.equal(await p.locator('#storageReview').evaluate(el=>el.classList.contains('primary')),true);
 await p.locator('#storageRefresh').click();await p.locator('#storageDetails .storage-total').waitFor({state:'visible'});assert.deepEqual((await snapshot()).snap,before.snap);
 const categories=p.locator('#storageDetails summary').filter({hasText:'Detalhamento dos dados'});
 await categories.click();assert.equal(await categories.locator('..').getAttribute('open'),'');
 await categories.click();assert.equal(await categories.locator('..').getAttribute('open'),null);
 for(const id of ['storageClose','storageRefresh','storageBackup','storageReview']){assert.equal(await p.locator('#'+id).getAttribute('aria-describedby'),null);assert.ok(await p.locator('#'+id).textContent());}
 await p.locator('#storageClose').click();await p.locator('#storageDetails').waitFor({state:'hidden'});assert.deepEqual((await snapshot()).snap,before.snap);
 // Exercise the real weekly chart legend in the same fixture, not synthetic markup.
 const navKey='smartWorkoutUiState_v1';
 const assertNavigationOnly=(prior,next,screen)=>{
  const {revision:prevRev,values:prevValues,...prevMeta}=prior,{revision:nextRev,values:nextValues,...nextMeta}=next;
  assert.deepEqual(nextMeta,prevMeta);assert.equal(nextRev,prevRev+1);
  const {[navKey]:previousNav,...previousData}=prevValues,{[navKey]:nextNav,...nextData}=nextValues;
  assert.deepEqual(nextData,previousData);assert.equal(JSON.parse(nextNav).screen,screen);
 };
 await p.evaluate(()=>{openWeeklyEvolution();selectWeeklyExercise(weeklyGroups()[0].key);});
 await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&readUiState().screen==='weekly');
 const weeklyOpen=await snapshot();assertNavigationOnly(before.snap,weeklyOpen.snap,'weekly');
 await p.locator('#weeklyChartTab').click();
 await p.locator('#weeklyEvolutionPage .weekly131-legend-row').first().waitFor({state:'visible'});
 for(const [width,height] of [[320,640],[390,844],[844,390],[1280,800]]){
  await p.setViewportSize({width,height});
  const geom=await p.locator('#weeklyEvolutionPage .weekly131-legend-row').evaluateAll(rows=>rows.map(r=>{const a=r.firstElementChild.getBoundingClientRect(),v=r.lastElementChild.getBoundingClientRect(),s=r.querySelector('.weekly132-statuses').getBoundingClientRect(),c=getComputedStyle(r);return {current:r.classList.contains('weekly131-legend-current'),left:a.left,right:v.right,statusRight:s.right,padding:c.paddingInlineStart,paddingEnd:c.paddingInlineEnd};}));
  assert.equal(geom.length,4);assert.equal(geom[0].current,true);assert.ok(geom.every(x=>Math.abs(x.left-geom[0].left)<=1&&Math.abs(x.right-geom[0].right)<=1&&x.padding===geom[0].padding&&x.paddingEnd===geom[0].paddingEnd),JSON.stringify({width,geom}));
 }
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>closeWeeklyEvolution());
 await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&readUiState().screen==='workout');
 const weeklyClosed=await snapshot();assertNavigationOnly(weeklyOpen.snap,weeklyClosed.snap,'workout');
 assert.deepEqual(weeklyClosed.fixed,before.fixed);assert.deepEqual(weeklyClosed.weekly,before.weekly);assert.equal(weeklyClosed.summary,before.summary);assert.equal(weeklyClosed.legacy,before.legacy);assert.equal(weeklyClosed.other,before.other);
 // Only the validated navigation preference and revision changed. Use the new exact snapshot for subsequent storage assertions.
 before.snap=weeklyClosed.snap;
 await open();
 await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const a11y=await p.evaluate(async()=>{const r=await axe.run(document.getElementById('storageDetails'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return {violations:r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))};});
 console.log(JSON.stringify({engine,storageAccessibility:a11y}));assert.deepEqual(a11y.violations,[]);
 // Measure the two previously inconclusive targets in every engine,
 // including when axe marks them conclusive. No change to production CSS.
 const {calibrate,runRenderedContrast}=require('./rendered-contrast.cjs');
 await calibrate(p);
 const rendered=await runRenderedContrast(p,[['#storageDetailsTitle'],['#storageDetails .summary-page-topline .eyebrow'],['#storageDetailsContent > .storage-block:first-child > .storage-note:first-of-type']]);
 console.log(JSON.stringify({engine,storageRenderedContrast:rendered}));
 assert.equal(rendered.length,3);
 // A rendered-review result requires investigation, not automatic CSS changes.
 assert.ok(!rendered.some(r=>r.status==='rendered-review'),JSON.stringify(rendered));
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});
 fs.writeFileSync(path.join(root,'reports','storage-contrast-'+engine+'.json'),JSON.stringify({engine,a11y,rendered},null,2));
 const dates=await p.evaluate(()=>[['2027-01-02','2026-07-01','2026-06-21','2026-06-28'],['2024-03-02','2023-09-01','2023-08-20','2023-08-27'],['2024-08-02','2024-02-01','2024-01-21','2024-01-28']].map(([now,cutoff,older,transition])=>{const x=structuredClone(state);x.weeklyChecks={[older]:{},[transition]:{}};const plan=historyCleanupPlan(x,new Date(now+'T12:00:00'));return {cutoff:plan.cutoff,expected:cutoff,oldRemoved:!Object.hasOwn(plan.candidate.weeklyChecks,older),transitionKept:Object.hasOwn(plan.candidate.weeklyChecks,transition)};}));
 for(const d of dates){assert.equal(d.cutoff,d.expected);assert.equal(d.oldRemoved,true);assert.equal(d.transitionKept,true);}
 console.log(JSON.stringify({engine,calendarBoundaries:dates}));
 const report=await p.evaluate(()=>{const v=MeuTreinoWorkoutUI.storageDetails(),r=storageLogicalBreakdown(v,localStorage);return {total:r.total,sum:r.rows.reduce((n,a)=>n+a.bytes,0),expected:Object.values(v).filter(x=>typeof x==='string').reduce((n,x)=>n+new TextEncoder().encode(x).length,0)+[...MeuTreinoMigration.keys,MeuTreinoMigration.guardKey].reduce((n,k)=>n+(localStorage.getItem(k)===null?0:new TextEncoder().encode(localStorage.getItem(k)).length),0)};});assert.equal(report.total,report.sum);assert.equal(report.total,report.expected);
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});
 for(const [width,height] of [[320,640],[390,844],[844,390],[1280,800]]){await p.setViewportSize({width,height});const geom=await p.evaluate(()=>{const el=document.querySelector('#storageDetails .summary-page-shell'),r=el.getBoundingClientRect();return {width:r.width,x:r.x,right:r.right,scroll:el.scrollWidth,client:el.clientWidth};});assert.ok(geom.x>=-1&&geom.right<=width+1&&geom.scroll<=geom.client+1,JSON.stringify(geom));await p.screenshot({path:path.join(root,'reports','storage-'+engine+'-'+width+'.png')});}
 await p.locator('#storageReview').click();await p.locator('#storageManualConfirm').getByRole('button',{name:'Cancelar'}).click();assert.deepEqual((await snapshot()).snap,before.snap);
 // Quota failure in the actual manual cleanup, not a mocked domain method.
 await p.evaluate(()=>{window.storageOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='snapshots')throw new DOMException('Quota simulada','QuotaExceededError');return window.storageOriginalPut.apply(this,args);};});
 const failure=p.locator('#auditIndexedDBSaveFailure');
 try{
  await p.locator('#storageReview').click();await p.locator('#storageManualConfirm').getByRole('button',{name:'Apagar históricos'}).click();
  await failure.waitFor({state:'visible',timeout:30000});
  assert.match(await failure.locator('h2').textContent(),/Espaço insuficiente/);
  assert.match(await failure.locator('p').textContent(),/exportar um backup/);
  assert.deepEqual((await snapshot()).snap,before.snap);
 }finally{await p.evaluate(()=>{IDBObjectStore.prototype.put=window.storageOriginalPut;});}
 await failure.getByRole('button',{name:'Tentar novamente',exact:true}).click();
 await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('catalogNotice').hidden,null,{timeout:30000});
 assert.match(await p.locator('#catalogNotice').textContent(),/Registros antigos elegíveis excluídos/);
 const after=await snapshot(),data=JSON.parse(after.snap.values.smartWorkoutData);
 assert.ok(!data.completedWorkouts.some(w=>w.id==='discard'));assert.ok(data.completedWorkouts.some(w=>w.id==='protected-old'));assert.ok(data.completedWorkouts.some(w=>w.id==='cross'));
 assert.equal(after.summary,before.summary);assert.deepEqual(after.weekly,before.weekly);assert.deepEqual(after.fixed,before.fixed);assert.equal(after.legacy,before.legacy);assert.equal(after.other,'preserve');
 assert.equal(after.snap.values.smartWorkoutData,after.snap.values.smartWorkoutRecoveryV2);
 await p.reload();await p.waitForFunction(()=>document.getElementById('mtSessionGate').hidden&&MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy,null,{timeout:30000});
 const reopened=await snapshot();assert.equal(reopened.summary,before.summary);assert.deepEqual(reopened.fixed,before.fixed);assert.ok(!JSON.parse(reopened.snap.values.smartWorkoutData).completedWorkouts.some(w=>w.id==='discard'));assert.deepEqual(errors,[]);
 console.log(JSON.stringify({engine,manualCleanup:true,summaryPreserved:true,weeklyPreserved:true,retention:true,cancel:true,reopen:true,legacyPreserved:true,categorySum:true,viewportChecks:4,manualQuotaRetry:true,calendarBoundaries:3,storageAxe:true}));
 await c.close();
 }finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
