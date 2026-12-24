const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const playwright=require('playwright'),engine=process.argv[2]||'chromium';
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await playwright[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  for(const indexedDB of [false,true]){
   const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'UTC',serviceWorkers:'block',reducedMotion:'reduce',hasTouch:engine==='chromium'});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   await page.evaluate(async indexedDB=>{
    day='Segunda';
    const exercises=[['A','20','25'],['B','30','35'],['C','40','45']].map(([name,...loads])=>({id:'order-'+name,name:'Exercício '+name,muscle:'Peitoral',equipment:'Barra',grip:'Pronada',execution:'Bilateral',note:'',sets:2,loads}));
    if(!futureCommit(x=>{x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts[day]=structuredClone(exercises);x.exerciseCatalog=structuredClone(exercises);x.selectedDay=day;delete x.emptyNewLibrary;}))throw Error('Fixture');
    if(indexedDB){
     const repository=await MeuTreinoIndexedDB.open({name:'order-completion-test'});
     const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});
     window.orderSession=session;MeuTreinoWorkoutUI.attachForAudit(session);
    }
    render();
   },indexedDB);
   const settled=()=>page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
   const read=()=>page.evaluate(()=>({ids:state.workouts[day].map(e=>e.id),marks:state.workouts[day].map((_,i)=>[...checksFor(day,i)]),status:state.sessions[day].status,history:state.completedWorkouts,loads:state.sessions[day].performedLoads||{}}));
   const reorder=async(from,to)=>{await page.evaluate(([from,to])=>moveExerciseToPosition(from,to),[from,to]);await settled();};
   assert.equal(await page.locator('#exerciseList .exercise[data-reorder=true]').count(),3);
   // Press-and-drag an actual collapsed card, only the lightweight visual preview follows.
   const cards=page.locator('#exerciseList .exercise');
   await cards.first().scrollIntoViewIfNeeded();
   let a=await cards.first().boundingBox(),b=await cards.nth(1).boundingBox();
   const x=a.x+18,y=a.y+36;
   await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(470);
   const preview=page.locator('.exercise-drag-floating');
   await preview.waitFor();
   assert.equal(await preview.locator('button,input,svg,.set-row,.exercise').count(),0);
   assert.match(await preview.innerText(),/Exercício A/);
   assert.equal(await page.locator('.exercise-drag-placeholder').count(),1);
   await page.mouse.move(x,b.y+b.height-12,{steps:10});await page.mouse.up();await settled();
   assert.deepEqual((await read()).ids,['order-B','order-A','order-C']);
   assert.equal(await preview.count(),0);
   // Native touch long-press and drag (Chromium CDP, without a synthetic DOM pointer).
   await cards.first().scrollIntoViewIfNeeded();a=await cards.first().boundingBox();b=await cards.nth(1).boundingBox();
   if(engine==='chromium'){
    const cdp=await page.context().newCDPSession(page);
    const t=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await t('touchStart',[{x:a.x+18,y:a.y+36}]);await page.waitForTimeout(470);
    await preview.waitFor();await t('touchMove',[{x:a.x+18,y:b.y+b.height-12}]);await t('touchEnd',[]);await settled();await cdp.detach();
   }else{
    await page.mouse.move(a.x+18,a.y+36);await page.mouse.down();await page.waitForTimeout(470);
    await preview.waitFor();await page.mouse.move(a.x+18,b.y+b.height-12,{steps:10});await page.mouse.up();await settled();
   }
   assert.deepEqual((await read()).ids,['order-A','order-B','order-C']);
   // Start a workout and preserve marks/captured loads when moving the exercised card.
   await page.evaluate(()=>startWorkout());await settled();
   await page.evaluate(()=>toggleSet(0,0,true));await settled();
   // Drag the expanded, partially completed exercise in a live session.
   await page.evaluate(()=>{exerciseCollapseOverrides.set(day+'_0',false);render();});
   await cards.first().scrollIntoViewIfNeeded();a=await cards.first().boundingBox();const last=await cards.last().boundingBox();
   const dragStart=await cards.first().locator('.exnum').boundingBox();
   await page.mouse.move(dragStart.x+5,dragStart.y+5);await page.mouse.down();await page.waitForTimeout(470);
   await preview.waitFor();assert.equal(await preview.locator('button,input,svg,.set-row,.exercise').count(),0);
   await page.mouse.move(dragStart.x+5,Math.min(835,last.y+last.height-10),{steps:10});
   if(last.y+last.height-10>835)await page.waitForTimeout(1100);
   await page.mouse.up();await settled();
   let data=await read();
   assert.deepEqual(data.ids,['order-B','order-C','order-A']);
   assert.equal(data.marks[2][0],true);assert.equal(data.marks[0][0]===true,false);
   assert.equal(data.loads['order-A']['0'],'20');
   assert.equal(await page.locator('#exerciseList .exercise[data-reorder=true]').count(),3);
   assert.equal(await page.locator('#exerciseList .replace-exercise-icon:not(:disabled)').count(),0);
   await page.evaluate(()=>toggleExercise(0));await settled();
   await page.evaluate(()=>toggleExercise(1));await settled();
   assert.equal(await page.locator('#ruleConfirmation').count(),0);
   const prompt=page.locator('#ruleConfirmation[data-workout-completion]');
   if(indexedDB){
    await page.evaluate(()=>{window.originalOrderPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalOrderPut.apply(this,args);this.transaction.abort();return request;};toggleSet(2,1,true);});
    await settled();await page.locator('#auditIndexedDBSaveFailure').waitFor();
    assert.equal(await prompt.count(),0);assert.notEqual((await read()).marks[2][1],true);
    await page.evaluate(()=>{IDBObjectStore.prototype.put=window.originalOrderPut;});
    await page.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
   }else{await page.evaluate(()=>toggleSet(2,1,true));await settled();}
   await prompt.waitFor();
   assert.equal(await prompt.locator('h2').textContent(),'Deseja encerrar o treino?');
   assert.deepEqual(await prompt.locator('.confirm-actions button').allTextContents(),['Voltar','Confirmar']);
   assert.equal(await prompt.locator('button').first().evaluate(e=>document.activeElement===e),true);
   assert.equal((await read()).status,'active');assert.equal((await read()).history.length,0);
   await prompt.getByRole('button',{name:'Voltar',exact:true}).click();
   assert.equal(await prompt.count(),0);assert.equal((await read()).status,'active');
   await reorder(2,0);assert.equal(await prompt.count(),0);
   await page.evaluate(()=>toggleSet(0,1,false));await settled();
   assert.equal(await prompt.count(),0);
   await page.evaluate(()=>toggleExercise(0));await settled();await prompt.waitFor();
   await prompt.getByRole('button',{name:'Voltar',exact:true}).click();
   await page.evaluate(()=>finishWorkout());await prompt.waitFor();
   await prompt.getByRole('button',{name:'Confirmar',exact:true}).click();await settled();
   data=await read();assert.equal(data.status,'finished');assert.equal(data.history.length,1);
   assert.deepEqual(data.history[0].exercises.map(e=>[e.exerciseId,e.loads,e.completedSets]),[
    ['order-A',['20','25'],[true,true]],['order-B',['30','35'],[true,true]],['order-C',['40','45'],[true,true]]
   ]);
   const history=JSON.stringify(data.history);
   await reorder(0,2);
   assert.equal(JSON.stringify((await read()).history),history);
   assert.deepEqual((await read()).ids,['order-B','order-C','order-A']);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({engine,indexedDB,mouse:true,touch:engine==='chromium'?'native-CDP':'not-tested',activeReorder:true,confirmation:true,historyPreserved:true,completionRetry:indexedDB}));
   await page.close();
  }
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
