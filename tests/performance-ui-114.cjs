// Real app page; isolate each browser context and use committed synthetic fixtures.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();const url='http://127.0.0.1:'+server.address().port+'/';
 for(const viewport of [{width:320,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
 const context=await browser.newContext({viewport,timezoneId:'UTC',reducedMotion:'reduce',serviceWorkers:'block'});try{
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
 await page.goto(url+'?auditoria-legado=1');await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
 await page.evaluate(()=>{
  const e={id:'performance-a',name:'Supino desempenho',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:3,loads:['20','25','30']};
  day='Quinta';
  if(!futureCommit(x=>{
   const cal=d=>captureWorkoutCalendar(new Date(d+'T12:00:00Z'));
   x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Quinta=[structuredClone(e)];delete x.emptyNewLibrary;
   x.trainingLibrary.current.name='Ficha atual';x.trainingLibrary.next=4;
   x.trainingLibrary.archived=[{id:2,name:'Ficha arquivada',created:'01/11/2025',archived:'30/11/2025',periods:[{start:'01/11/2025',end:'30/11/2025'}],snapshot:librarySnapshot(x,'Quinta')}];
   const w=(id,ficha,name,date,done,n=3)=>({id,trainingId:ficha,trainingName:name,day:'Terça',week:cal(date).week,calendar:cal(date),startedAt:date+'T10:00:00Z',finishedAt:date+'T11:00:00Z',durationMs:3600000,exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,equipment:e.equipment,execution:e.execution,grip:e.grip,measureUnit123:'kg',completedSets:Array.from({length:n},(_,i)=>i<done),loads:Array.from({length:n},(_,i)=>i<done?'20':''),plannedLoads:Array.from({length:n},(_,i)=>i<done?null:'25'),average:20}]});
   // Separate certain evidence (Dec 2 / Nov 29) from an ambiguous legacy week.
   const legacy=w('legacy',1,'Ficha sem data civil','2026-11-16',2);delete legacy.calendar;
   x.completedWorkouts=[w('d1',1,'Ficha histórica A','2026-12-01',2),w('d2',3,'Ficha excluída','2026-12-01',1,1),w('d3',2,'Ficha antiga arquivada','2025-11-25',3),legacy];
   x.performanceDays114={'2026-11-17':{trainingId:1,trainingName:'Ficha atual',planned:true,calendar:cal('2026-11-17')},'2026-12-02':{trainingId:1,trainingName:'Ficha atual',planned:true,calendar:cal('2026-12-02')},'2026-11-29':{trainingId:1,trainingName:'Ficha atual',planned:false,calendar:cal('2026-11-29')}};
   x.selectedDay=day;
  }))throw Error('Fixture inválida');
 });
 await page.goto(url);await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});
 await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);
 const alignment=await page.evaluate(()=>{
  const x=structuredClone(state),record=x.completedWorkouts.find(w=>w.id==='d2'),ex=record.exercises[0];
  const key=record.week;x.weeklyPlans||={};x.weeklyPlans[key]=[{id:ex.exerciseId,name:ex.exerciseName,muscle:ex.muscle,equipment:ex.equipment,execution:ex.execution,grip:ex.grip,measureUnit123:'kg',trainingId:record.trainingId,planningCycle:planningCycle122(record),day:record.day,sets:3,finalized:true,version:evolutionVersion({id:ex.exerciseId,...ex},x)}];
  const before=JSON.stringify(x),summary=weeklyPerformanceSummarizer152(x)(record),date=historicalDisplayDate151(record);
  const calendar=MeuTreinoTrainingHistory.dayStatus(x,date,[{...summary,date}],record.trainingId,Date.now(),localDateKey(),historicalDisplayDate151);
  const evolution=weeklyRecords({ids:[weeklyEvolutionIdentity(ex,x)],muscle:ex.muscle},new Date(key+'T00:00:00'),null,x);
  return {planned:summary.planned,done:summary.done,calendar:calendar.status,weekly:weeklyRecordedSeriesCount135(evolution.records.find(r=>r.workout.id==='d2')),unchanged:JSON.stringify(x)===before};
 });
 assert.deepEqual(alignment,{planned:3,done:1,calendar:'partial',weekly:3,unchanged:true});
 const before=await page.evaluate(()=>JSON.stringify(state.completedWorkouts));
 const menu=page.locator('#headerMenuTrigger');await menu.click();const item=page.locator('#performanceMenu114');assert.equal(await item.isVisible(),true);
 const order=await page.locator('#headerMenu .header-menu-item .menu-item-title').allTextContents();assert.equal(order[order.indexOf('MINHA EVOLUÇÃO')+1],'MEU DESEMPENHO');assert.equal(order[order.indexOf('MEU DESEMPENHO')+1],'AJUSTES FUTUROS');
 await item.click();const panel=page.locator('#performancePage114'),stats=panel.locator('#performanceMetrics114 strong'),period=panel.locator('#performancePeriodTitle114');
 assert.equal(await period.textContent(),'Dezembro de 2026');
 assert.equal(await panel.locator('.evolution-info').getAttribute('open'),null);
 await panel.locator('.evolution-info summary').click();assert.notEqual(await panel.locator('.evolution-info').getAttribute('open'),null);
 await panel.locator('.evolution-info summary').click();
 assert.equal(await panel.locator('#performanceUndatedButton114').isVisible(),false,'Recorded finalization supplies display date');
 assert.equal(await panel.evaluate(e=>!!e.closest('[inert]')),false,'Page remains interactive');
 assert.equal(await menu.evaluate(e=>!!e.closest('[inert]')),true,'Workout behind page is inert');
 assert.equal(await page.locator('#forgottenWorkoutConfirm').evaluate(e=>!!e.closest('[inert]')),false,'Existing warning can still open');
 assert.deepEqual(await stats.allTextContents(),['2','1','2h 0min','1h 0min','3/4','75%']);
 const day=d=>panel.locator('[data-performance-date="'+d+'"]');
 assert.match(await day('2026-12-01').getAttribute('class'),/partial/);assert.match(await day('2026-12-02').getAttribute('class'),/missed/);assert.match(await day('2026-12-04').getAttribute('class'),/future/);
 const fit=()=>panel.evaluate(el=>({wide:el.scrollWidth-el.clientWidth,doc:document.documentElement.scrollWidth-innerWidth}));assert.ok(Object.values(await fit()).every(v=>v<=1));
 await day('2026-12-01').click();const modal=page.locator('#performanceDetails114');assert.equal(await modal.locator('h2').textContent(),'DETALHES DO TREINO');assert.equal(await modal.locator('.performance-session').count(),2);assert.match(await modal.innerText(),/Ficha histórica A/);assert.match(await modal.innerText(),/Ficha excluída/);
 await modal.getByRole('button',{name:'Fechar',exact:true}).click();assert.equal(await day('2026-12-01').evaluate(e=>document.activeElement===e),true);
 await day('2026-12-02').click();assert.match(await modal.innerText(),/Previsto e não realizado/);const scroll=await panel.evaluate(e=>e.scrollTop);
 await page.mouse.move(2,2);await page.mouse.wheel(0,300);assert.equal(await panel.evaluate(e=>e.scrollTop),scroll);await page.mouse.click(2,2);await modal.waitFor({state:'detached'});
 const choose=async(id,value)=>page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},value);
 const options=await panel.locator('#performanceFicha114 option').allTextContents();assert.ok(options.some(v=>v.includes('Arquivada'))&&options.some(v=>v.includes('Excluída')));
 await panel.locator('#performanceFicha114').locator('..').locator('.styled-select-trigger').click();
 await panel.locator('#performanceFicha114').locator('..').locator('.styled-select-option').filter({hasText:'Excluída'}).click();assert.deepEqual(await stats.allTextContents(),['1','1','1h 0min','1h 0min','1/1','100%']);assert.match(await day('2026-12-02').getAttribute('class'),/unknown/);
 await choose('performanceFicha114','');await panel.locator('[data-performance-period="all"]').click();
 assert.equal(await panel.locator('.performance-bar').count(),2);await panel.locator('[data-performance-bar="2026"]').click();assert.equal(await period.textContent(),'2026');assert.equal(await panel.locator('.performance-bar').count(),12);
 for(const m of ['days','durationMs','percent','sessions']){await choose('performanceMetric114',m);assert.equal(await panel.locator('.performance-bar').count(),12);assert.ok(Object.values(await fit()).every(v=>v<=1));}
 await choose('performanceMetric114','percent');assert.equal(await panel.locator('[data-performance-bar="10"] .performance-bar-value').textContent(),'—');
 await panel.locator('[data-performance-bar="11"]').click();assert.equal(await period.textContent(),'Novembro de 2026');assert.match(await day('2026-11-16').getAttribute('class'),/partial/);await day('2026-11-16').click();assert.match(await modal.innerText(),/Ficha sem data civil/);assert.match(await modal.innerText(),/Data da finalização registrada/);await modal.getByRole('button',{name:'Fechar',exact:true}).click();assert.match(await day('2026-11-29').getAttribute('class'),/rest/);assert.match(await day('2026-11-28').getAttribute('class'),/unknown/);assert.match(await day('2026-11-17').getAttribute('class'),/unknown/);assert.equal(await day('2026-11-17').isDisabled(),true,'Ambiguous legacy week cannot be classified as a missed workout');
 await panel.locator('[data-performance-step="1"]').click();assert.equal(await period.textContent(),'Dezembro de 2026');assert.deepEqual(await stats.allTextContents(),['2','1','2h 0min','1h 0min','3/4','75%']);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const axe=async(sel)=>page.evaluate(async s=>(await window.axe.run(document.querySelector(s),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),sel);
 assert.deepEqual(await axe('#performancePage114'),[]);
 await panel.locator('[data-performance-period="year"]').click();assert.deepEqual(await axe('#performancePage114'),[]);await panel.locator('[data-performance-period="month"]').click();
 await day('2026-12-01').click();assert.deepEqual(await axe('#performanceDetails114'),[]);await modal.getByRole('button',{name:'Fechar',exact:true}).click();
 await panel.locator('#performanceBack114').click();await panel.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>document.querySelector('main').inert),false);assert.equal(await menu.evaluate(e=>!!e.closest('[inert]')),false);
 assert.equal(await page.evaluate(()=>JSON.stringify(state.completedWorkouts)),before,'Consultation must not change history');
 await page.evaluate(()=>MeuTreinoWorkoutUI.route('start',{targetDay:'Quinta',selectedDay:'Quinta'}));await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);
 await page.evaluate(()=>openPerformance114());assert.match(await day('2026-12-03').getAttribute('class'),/running/);assert.deepEqual(await stats.allTextContents(),['2','1','2h 0min','1h 0min','3/4','75%']);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,viewport,calendar:true,metrics:true,filter:true,drilldown:true,modal:true,running:true,accessibility:true,readOnly:true}));
 }finally{await context.close();}
 }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
