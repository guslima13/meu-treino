// Real IndexedDB, real UI finish command, isolated synthetic fixtures.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();const url='http://127.0.0.1:'+server.address().port+'/';
 async function fixture(viewport,fn){
  const ctx=await browser.newContext({viewport,timezoneId:'UTC',reducedMotion:'reduce',serviceWorkers:'block'});try{
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('pageerror:',String(e));});page.on('console',msg=>{if(msg.type()==='warning')console.log('browser warning:',msg.text());});
   // Advance wall and monotonic clocks together; keep the official clock guard enabled.
   await page.clock.install({time:new Date('2026-12-03T15:00:00Z')});
   const at=async t=>{const delta=Date.parse('2026-12-03T'+t+'Z')-await page.evaluate(()=>Date.now());if(delta<0)throw Error('Relógio de teste retrocedeu');await page.clock.fastForward(delta);};
   await page.goto(url+'?auditoria-legado=1');await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   await page.evaluate(()=>{
    const e={id:'balance-a',name:'Supino balanço',muscle:'Peitoral',equipment:'Barra',grip:'Pronada',execution:'Bilateral',note:'',sets:3,loads:['20','25','30']};
    const b={...e,id:'balance-b',name:'Remada balanço',muscle:'Costas',sets:1,loads:['20']};
    day='Quinta';if(!futureCommit(x=>{x.exerciseCatalog=[e,b];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Quinta=[structuredClone(e),structuredClone(b)];delete x.emptyNewLibrary;x.trainingLibrary.current.name='Ficha balanço';x.selectedDay=day;}))throw Error('Fixture inválida');
   });
   await page.goto(url);await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);
   const modal=page.locator('#workoutBalance114'),finished=async()=>{try{await page.waitForFunction(()=>state.sessions.Quinta?.status==='finished'&&!MeuTreinoWorkoutUI.busy,undefined,{timeout:10000});}catch(e){console.error('finish diagnosis',await page.evaluate(()=>({day,session:state.sessions.Quinta?.status,clockUnsafe:clockUnsafe110(),busy:MeuTreinoWorkoutUI.busy,overlays:[...document.querySelectorAll('.confirm-backdrop:not([hidden])')].map(x=>x.id)})));throw e;}};
   const idle=()=>page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
   const start=async()=>{await page.evaluate(()=>startWorkout());await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);};
   const mark=async(i,j)=>{await page.evaluate(([i,j])=>toggleSet(i,j,true),[i,j]);await page.waitForFunction(([i,j])=>state.weeklyChecks[state.sessions.Quinta.week]['Quinta_'+i]?.[j]===true&&!MeuTreinoWorkoutUI.busy,[i,j]);};
   const finish=async()=>{await page.evaluate(()=>finishWorkout());const prompt=page.locator('#ruleConfirmation[data-workout-completion] .primary');if(await prompt.count())await prompt.click();};
   const close=async()=>{await modal.getByRole('button',{name:'Fechar',exact:true}).click();await modal.waitFor({state:'detached'});};
   const record=()=>page.evaluate(()=>structuredClone(state.completedWorkouts));
   const reopen=async kind=>{await page.locator(kind==='return'?'#pauseWorkoutBtn':'#resetBtn').click();await page.locator(kind==='return'?'#returnConfirm .confirm-actions .primary':'#resetConfirm .confirm-actions .primary').click();await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);};
   const check=async(done,planned,exDone,percent,minutes,status)=>{
    await modal.waitFor();assert.equal(await modal.locator('h2').textContent(),'TREINO FINALIZADO');
    assert.equal(await modal.locator('.performance-session strong').textContent(),'Ficha balanço');
    assert.equal(await modal.locator('.performance-detail-date').textContent(),'03/12/2026');
    assert.deepEqual(await modal.locator('.performance-field b').allTextContents(),[minutes,exDone+'/2',done+'/'+planned,percent+'%']);
    assert.match(await modal.locator('.performance-session-status').textContent(),new RegExp(status));
    assert.equal(await modal.getByRole('progressbar').getAttribute('aria-valuenow'),String(percent));
    const parity=await page.evaluate(()=>{const w=state.completedWorkouts.find(w=>w.day==='Quinta'&&w.finishedAt===state.sessions.Quinta.finishedAt);if(!w)throw Error('Sessão finalizada indisponível');const r=weeklyPerformanceSummarizer152(state)(w);return [...[performanceDuration114(r.durationMs),performanceRatio114(r.exercisesDone,r.exercisesPlanned),performanceRatio114(r.done,r.planned),performancePercent114(r.percent)],r.status];});
    assert.deepEqual(parity,[minutes,exDone+'/2',done+'/'+planned,percent+'%',status==='completo'?'complete':'partial'],'Balanço e Meu Desempenho: mesma sessão e indicadores');
    assert.equal(await modal.locator('h2').evaluate(e=>getComputedStyle(e).fontSize),'20px');
    const geom=await modal.locator('.confirm-dialog').evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,w:e.scrollWidth-e.clientWidth};});
    assert.ok(geom.x>=0&&geom.y>=-1&&geom.right<=viewport.width+1&&geom.bottom<=viewport.height+1&&geom.w<=1,JSON.stringify(geom));
    assert.equal(await modal.getByRole('button',{name:'Fechar',exact:true}).evaluate(e=>document.activeElement===e),true);
   };
   await fn({page,at,modal,finished,idle,start,mark,finish,close,record,reopen,check});
   assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
 }
 for(const viewport of [{width:320,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
  await fixture(viewport,async({page,at,modal,finished,idle,start,mark,finish,close,record,reopen,check})=>{
   await start();await mark(0,0);await mark(1,0);await at('15:52:00');
   // Click the real finish control; this must commit before creating the dialog.
   await page.locator('#finishWorkoutBtn').click();await finished();await check(2,4,1,50,'52min','parcial');
   const prior=await record(),deadline=await page.evaluate(()=>state.sessions.Quinta.returnExpiresAt);
   await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   assert.deepEqual(await page.evaluate(async()=> (await axe.run(document.querySelector('#workoutBalance114'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))),[]);
   const scroll=await page.evaluate(()=>scrollY);await page.mouse.move(2,2);await page.mouse.wheel(0,300);assert.equal(await page.evaluate(()=>scrollY),scroll);
   await page.keyboard.press('Tab');assert.equal(await modal.getByRole('button',{name:'Fechar',exact:true}).evaluate(e=>document.activeElement===e),true);
   await page.mouse.move(2,2);await page.mouse.down();await page.mouse.move(18,2);await page.mouse.up();assert.equal(await modal.isVisible(),true,'Drag must not dismiss');
   await page.mouse.click(2,2);await modal.waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'pauseWorkoutBtn');
   assert.equal(await page.evaluate(()=>state.sessions.Quinta.returnExpiresAt),deadline);assert.deepEqual(await record(),prior);
   // Retomar: one ID, exclude the time spent outside the workout.
   await at('15:54:00');await reopen('return');await mark(0,1);await mark(0,2);await at('16:04:00');await finish();await finished();
   await check(4,4,2,100,'1h 2min','completo');const updated=await record();assert.equal(updated.length,1);assert.equal(updated[0].id,prior[0].id);
   await close();assert.equal(await page.locator('#resetBtn').isEnabled(),true);
   // Reiniciar then cancel without marks: restore prior, no success dialog.
   await at('16:05:00');await reopen('restart');await finish();await page.locator('#ruleConfirmation .confirm-actions .primary').click();await finished();assert.equal(await modal.count(),0);assert.deepEqual(await record(),updated);
   // A successful subsequent return still yields a new balance, not a duplicate.
   await at('16:06:00');await reopen('return');await at('16:07:00');await finish();await finished();await check(4,4,2,100,'1h 3min','completo');
   const lastDeadline=await page.evaluate(()=>state.sessions.Quinta.returnExpiresAt);await at('16:18:00');await page.evaluate(()=>updateWorkoutActionClock());assert.equal(await page.evaluate(()=>state.sessions.Quinta.returnExpiresAt),lastDeadline);assert.ok(await page.evaluate(()=>actionDeadline(state.sessions.Quinta)<=Date.now()),'Original deadline expired');
   await close();assert.equal(await page.locator('#pauseWorkoutBtn').isEnabled(),false);
   await page.reload();await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await idle();assert.equal(await modal.count(),0);assert.equal((await record()).length,1);
   console.log(JSON.stringify({engine,viewport,partial:true,complete:true,return:true,restartCancellation:true,deadline:true,reload:true,modal:true,accessibility:true}));
  });
 }
 await fixture({width:390,height:844},async({page,at,modal,finished,idle,start,mark,finish,close,record,check})=>{
   await start();await mark(0,0);await at('15:10:00');
   const before=await record();
   await page.evaluate(()=>{window.balanceOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const req=window.balanceOriginalPut.apply(this,args);this.transaction.abort();return req;};});
   await finish();const failure=page.locator('#auditIndexedDBSaveFailure');await failure.waitFor();
   assert.equal(await modal.count(),0);assert.deepEqual(await record(),before);
   await page.evaluate(()=>{IDBObjectStore.prototype.put=window.balanceOriginalPut;});
   await failure.getByRole('button',{name:'Tentar novamente',exact:true}).click();await finished();await check(1,4,0,25,'10min','parcial');await close();
   assert.equal((await record()).length,1);console.log(JSON.stringify({engine,failedCommit:true,retry:true,exactlyOnce:true}));
 });
 await fixture({width:390,height:844},async({page,at,modal,finished,idle,start,mark,finish,close,record,reopen,check})=>{
   await start();await mark(0,0);await at('15:10:00');await finish();await finished();await check(1,4,0,25,'10min','parcial');const prior=await record();await close();
   await at('15:11:00');await reopen('restart');await mark(1,0);await at('15:16:00');await finish();await finished();await check(1,4,1,25,'5min','parcial');
   assert.equal((await record()).length,1);assert.equal((await record())[0].id,prior[0].id);await close();assert.equal(await page.locator('#resetBtn').isEnabled(),false);
   console.log(JSON.stringify({engine,successfulRestart:true,replacedRecord:true,noSecondRestart:true}));
 });
 await fixture({width:390,height:844},async({page,at,modal,finished,idle,start,mark,finish,close,record,check})=>{
   await start();await mark(0,0);await at('15:05:00');
   await page.evaluate(()=>{window.balanceOriginalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const req=window.balanceOriginalPut.apply(this,args);this.transaction.abort();return req;};});
   await finish();const failure=page.locator('#auditIndexedDBSaveFailure');await failure.waitFor();
   await page.evaluate(()=>{IDBObjectStore.prototype.put=window.balanceOriginalPut;});
   await failure.getByRole('button',{name:'Descartar alterações',exact:true}).click();
   await page.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
   await idle();assert.equal(await modal.count(),0);assert.equal((await record()).length,0);
   assert.equal(await page.evaluate(()=>state.sessions.Quinta.status),'active');
   await at('15:06:00');await finish();await finished();await check(1,4,0,25,'6min','parcial');await close();
   console.log(JSON.stringify({engine,discard:true,subsequentFinish:true}));
 });
 await fixture({width:390,height:844},async({page,at,modal,finished,idle,start,mark,finish,record})=>{
   await start();await finish();await page.locator('#ruleConfirmation .confirm-actions .primary').click();await idle();assert.equal(await modal.count(),0);assert.equal((await record()).length,0);
   await start();await mark(0,0);await at('23:59:00');await page.evaluate(()=>auditCheckForgottenWorkouts());await finished();
   assert.equal(await modal.count(),0);const r=await record();assert.equal(r.length,1);assert.equal(r[0].finishedAt,'2026-12-03T23:59:00.000Z');
   assert.equal(await page.evaluate(()=>state.sessions.Quinta.returnExpiresAt),null);
   await page.reload();await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await idle();assert.equal(await modal.count(),0);
   console.log(JSON.stringify({engine,emptyCancel:true,automatic:true,noStartupPopup:true}));
 });
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
