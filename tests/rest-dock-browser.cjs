// Real app page; isolate each browser context and use committed synthetic fixtures.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();const url='http://127.0.0.1:'+server.address().port+'/';
 for(const viewport of [{width:320,height:640},{width:390,height:844}]){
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
   const legacy=w('legacy',1,'Ficha sem data civil','2026-11-30',2);delete legacy.calendar;
   x.completedWorkouts=[w('d1',1,'Ficha histórica A','2026-12-01',2),w('d2',3,'Ficha excluída','2026-12-01',1,1),w('d3',2,'Ficha antiga arquivada','2025-11-25',3),legacy];
   x.performanceDays114={'2026-12-02':{trainingId:1,trainingName:'Ficha atual',planned:true,calendar:cal('2026-12-02')},'2026-11-29':{trainingId:1,trainingName:'Ficha atual',planned:false,calendar:cal('2026-11-29')}};
   x.selectedDay=day;
  }))throw Error('Fixture inválida');
 });
 await page.goto(url);await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});
 await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);

 const dock=page.locator('#restTimerDock'),button=page.locator('#restTimerButton'),toggle=page.locator('#restTimerToggle'),restart=page.locator('#restTimerRestart');
 const choose=async mode=>{await page.evaluate(()=>openSettings());await page.locator('#restTimerMode').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},mode);await page.locator('#settingsSave').click();await page.evaluate(()=>{cancelSettings();closeHeaderMenu();});};
 const checkFooterGap=async visible=>{
  const measurement=await page.evaluate(async hasDock=>{
   const main=document.querySelector('main'),list=document.getElementById('exerciseList'),previous=list.style.minHeight;
   // A short synthetic fixture may not scroll. Ensure the test measures the actual end of a scrollable workout.
   try{if(document.scrollingElement.scrollHeight<=innerHeight)list.style.minHeight=innerHeight+'px';
    window.scrollTo(0,document.scrollingElement.scrollHeight);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const panel=document.getElementById('workoutQuickActions').getBoundingClientRect(),finish=document.getElementById('finishWorkoutBtn').getBoundingClientRect(),dock=document.getElementById('restTimerDock').getBoundingClientRect();
    return {top:panel.top-finish.bottom,bottom:(hasDock?dock.top:innerHeight)-panel.bottom,spacer:document.getElementById('restTimerSpacer').offsetHeight,dock:dock.height,toolbarHidden:main.querySelector('.bottom-dashboard > .toolbar').hidden};
   }finally{list.style.minHeight=previous;}
  },visible);
  assert.equal(measurement.toolbarHidden,true);assert.ok(Math.abs(measurement.top-12)<=1,JSON.stringify(measurement));assert.ok(Math.abs(measurement.top-measurement.bottom)<=1,JSON.stringify(measurement));
  if(visible)assert.ok(Math.abs(measurement.spacer-measurement.dock)<=1,JSON.stringify(measurement));else assert.equal(measurement.spacer,0);
  console.log(JSON.stringify({engine,viewport,footerGap:measurement,withDock:visible}));
 };
 await choose('auto');assert.equal(await dock.isVisible(),false);
 await page.evaluate(()=>MeuTreinoWorkoutUI.route('start',{targetDay:'Quinta',selectedDay:'Quinta'}));await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);
 await dock.waitFor({state:'visible'});const position=await dock.evaluate(e=>({position:getComputedStyle(e).position,rect:e.getBoundingClientRect().toJSON(),width:innerWidth,height:innerHeight}));
 assert.equal(position.position,'fixed');assert.ok(position.rect.height<=64,'Dock compact without shrinking 44px controls');assert.ok((await toggle.boundingBox()).height>=44);for(const control of [toggle,restart]){const size=await control.evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,inset:getComputedStyle(e,'::before').top,icon:e.querySelector('svg').getBoundingClientRect().width}));assert.ok(size.width>=44&&size.height>=44);assert.equal(size.inset,'2px');assert.equal(size.icon,20);}assert.ok(position.rect.left>=0&&position.rect.right<=position.width+1&&Math.abs(position.rect.bottom-position.height)<=1);
 assert.equal(await page.locator('#startWorkoutBtn #restTimerButton').count(),0);await checkFooterGap(true);
 await page.evaluate(()=>toggleSet(0,0,true));await page.waitForFunction(()=>state.weeklyChecks[state.sessions.Quinta.week].Quinta_0?.[0]===true&&!MeuTreinoWorkoutUI.busy);
 await page.waitForFunction(()=>document.getElementById('restTimerToggle').getAttribute('aria-label')==='Pausar descanso');
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:15Z'));await page.waitForFunction(()=>document.querySelector('#restTimerButton b').textContent==='00:45');
 await toggle.click();assert.equal(await toggle.getAttribute('aria-label'),'Continuar descanso');
 await page.reload();await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);await dock.waitFor({state:'visible'});assert.equal(await toggle.getAttribute('aria-label'),'Continuar descanso');assert.equal(await button.locator('b').innerText(),'00:45');
 await toggle.click();await restart.click();assert.equal(await button.locator('b').innerText(),'01:00');
 await button.click();await page.locator('#restTimerDialog').waitFor({state:'visible'});await page.locator('#restTimerDialog [data-rest=close]').click();
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));assert.ok(Math.abs((await dock.boundingBox()).y+position.rect.height-viewport.height)<=1);
 const before=await page.evaluate(()=>JSON.stringify({sessions:state.sessions,workouts:state.workouts,checks:state.weeklyChecks}));
 await choose('off');assert.equal(await dock.isVisible(),false);assert.equal(await page.locator('#restTimerSpacer').evaluate(e=>e.offsetHeight),0);assert.equal(await page.evaluate(()=>localStorage.getItem(MeuTreinoRestTimer.runtimeKey)),null);
 await checkFooterGap(false);
 await choose('manual');await dock.waitFor({state:'visible'});await checkFooterGap(true);assert.equal(await toggle.getAttribute('aria-label'),'Iniciar descanso');assert.equal(await page.evaluate(()=>JSON.stringify({sessions:state.sessions,workouts:state.workouts,checks:state.weeklyChecks})),before);
 await toggle.click();assert.equal(await toggle.getAttribute('aria-label'),'Pausar descanso');
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:25Z'));await page.waitForFunction(()=>document.querySelector('#restTimerButton b').textContent==='00:50');
 await page.reload();await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);await dock.waitFor({state:'visible'});assert.equal(await toggle.getAttribute('aria-label'),'Pausar descanso');assert.equal(await button.locator('b').innerText(),'00:50');
 await page.clock.setFixedTime(new Date('2026-12-03T15:01:00Z'));await page.evaluate(()=>finishWorkout());await page.waitForFunction(()=>state.sessions.Quinta?.status==='finished'&&!MeuTreinoWorkoutUI.busy);await dock.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>localStorage.getItem(MeuTreinoRestTimer.runtimeKey)),null);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,viewport,fixed:true,auto:true,pause:true,reload:true,manual:true,off:true,unchangedWorkout:true}));
 }finally{await context.close();}
 }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
