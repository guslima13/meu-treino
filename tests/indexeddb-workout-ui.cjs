// Real workout UI routing in isolated audit mode; no startup cutover.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
 const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
 const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
 const initial=await p.evaluate(async()=>{
  day='Segunda';
  if(!futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Ficha inicial');
  const repository=await MeuTreinoIndexedDB.open({name:'workout-ui-audit'});
  const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});
  window.testWorkoutSession=session;
  MeuTreinoWorkoutUI.attachForAudit(session);
  return localStorage.getItem('smartWorkoutData');
 });
 const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 const read=()=>p.evaluate(()=>({status:state.sessions.Segunda.status,marks:state.weeklyChecks[weekKey()]?.Segunda_0||[],history:state.completedWorkouts,legacy:localStorage.getItem('smartWorkoutData'),revision:testWorkoutSession.revision}));
 await p.locator('#startWorkoutBtn').click();await settled();
 assert.equal((await read()).status,'active');
 await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};document.querySelector('#exerciseList .set-done-btn').click();});
 await settled();
 await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});
 assert.equal((await read()).marks[0]===true,false);
 await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});
 await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
 assert.equal((await read()).marks[0],true);
 await p.evaluate(()=>changeLoad(0,1,'35'));await settled();
 await p.evaluate(()=>document.querySelector('#exerciseList .exercise-done-btn').click());await settled();
 assert.deepEqual((await read()).marks.slice(0,2),[true,true]);
 await p.locator('#ruleConfirmation[data-workout-completion] .primary').click();const firstFinishClick=await p.evaluate(()=>performance.now());await settled();
 const final=await read();assert.equal(final.status,'finished');assert.equal(final.history.length,1);assert.deepEqual(final.history[0].exercises[0].loads,['20','35']);
 assert.equal(final.legacy,initial);
 await p.locator('#workoutBalance114').getByRole('button',{name:'Fechar',exact:true}).click();
 // Exercise both existing confirmation dialogs with the IndexedDB bridge active.
 const originalId=final.history[0].id;
 await p.evaluate(()=>resetDay());
 await p.locator('#resetConfirm').waitFor({state:'visible'});
 await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};confirmResetDay();});
 await settled();
 await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});
 const failedRestart=await read();assert.equal(failedRestart.status,'finished');assert.equal(failedRestart.revision,final.revision);assert.deepEqual(failedRestart.history,final.history);
 await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});
 await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
 const restarted=await read();assert.equal(restarted.status,'active');assert.equal(restarted.history.length,0);assert.equal(restarted.marks[0]===true,false);
 await p.evaluate(()=>finishWorkout());await p.locator('#ruleConfirmation .primary').click();await settled();
 const restored=await read();assert.equal(restored.status,'finished');assert.deepEqual(restored.history,final.history);
 await p.evaluate(()=>returnDay());await p.locator('#returnConfirm').waitFor({state:'visible'});
 await p.locator('#returnConfirm .primary').click();await settled();
 const returned=await read();assert.equal(returned.status,'active');assert.deepEqual(returned.marks.slice(0,2),[true,true]);
 // The same critical button intentionally ignores repeated clicks within 400ms.
 // Use the page's monotonic clock to ensure this is a separate user action.
 await p.waitForFunction(first=>performance.now()-first>=450,firstFinishClick);
 await p.locator('#finishWorkoutBtn').click();await p.locator('#ruleConfirmation[data-workout-completion] .primary').click();await settled();
 const finishedAgain=await read();
 if(finishedAgain.status!=='finished')console.error('Diagnóstico da nova finalização:',await p.evaluate(()=>({day,status:state.sessions[day]?.status,confirmedStatus:testWorkoutSession.confirmed().sessions[day]?.status,revision:testWorkoutSession.revision,pending:testWorkoutSession.pending()?.kind,blocked:testWorkoutSession.blocked,clock:clockUnsafe110(),tabConflict,dialogs:[...document.querySelectorAll('.confirm-backdrop:not([hidden]) h2')].map(e=>e.textContent)})));
assert.equal(finishedAgain.status,'finished');assert.equal(finishedAgain.history.length,1);assert.equal(finishedAgain.history[0].id,originalId);assert.equal(finishedAgain.legacy,initial);
 const persisted=await p.evaluate(async()=>{const s=await testWorkoutSession.storage.repository.read();return JSON.parse(s.values.smartWorkoutData);});
 assert.equal(persisted.completedWorkouts.length,1);
 assert.deepEqual(persisted.completedWorkouts[0].exercises[0].loads,['20','35']);
 console.log(JSON.stringify({engine,realUI:true,start:true,mark:true,load:true,bulk:true,finish:true,retry:true,restart:true,return:true,cancelRestoresHistory:true,legacyUntouched:true}));
 }finally{await ctx.close();}
 // Independent fixture: exercise the actual library confirmation UI with a saved history.
 const libraryCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await libraryCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const e={id:'integration-library-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Ficha inicial');
   startWorkout();toggleSet(0,0,true);finishWorkout();
   const firstId=state.trainingLibrary.current.id;
   state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;if(!save())throw Error('Expiração da janela da fixture');
   requestLibrary('new');confirmLibraryAction();
   if(!futureCommit(x=>{x.workouts.Terça=[structuredClone(x.exerciseCatalog.find(e=>e.id==='integration-library-a'))];}))throw Error('Segunda ficha');
   concludeBuild();
   if(state.buildMode||!state.trainingLibrary.archived.some(t=>t.id===firstId))throw Error('Arquivo inicial');
   const secondId=state.trainingLibrary.current.id,legacy=localStorage.getItem('smartWorkoutData');
   const repository=await MeuTreinoIndexedDB.open({name:'library-ui-audit'});
   const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});
   window.testLibrarySession=session;
   const libraryAction=session.libraryAction.bind(session);
   session.libraryAction=async args=>{window.testLibraryOperationError=null;try{return await libraryAction(args);}catch(e){window.testLibraryOperationError={action:args.action,message:e.message};throw e;}};
   MeuTreinoWorkoutUI.attachForAudit(session);openBackupMenu();setLibraryTab('history');
   return {firstId,secondId,legacy,history:structuredClone(state.completedWorkouts)};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(()=>({current:state.trainingLibrary.current.id,archived:state.trainingLibrary.archived.map(t=>t.id),history:state.completedWorkouts,build:!!state.buildMode,rollback:state.buildRollback,legacy:localStorage.getItem('smartWorkoutData'),revision:testLibrarySession.revision,menuHidden:document.getElementById('backupMenuConfirm').hidden}));
  const request=async(action,id=null)=>{await p.evaluate(({action,id})=>requestLibrary(action,id),{action,id});await p.locator('#libraryConfirm').waitFor({state:'visible'});};
  const confirm=async()=>{
   // The existing UI intentionally debounces repeated critical clicks for 400 ms.
   // Independent user confirmations must be separated by that interval, not bypass the guard.
   await p.waitForTimeout(450);
   await p.locator('#libraryConfirm .primary').click();
   await p.locator('#libraryConfirm').waitFor({state:'hidden'});
   await settled();
  };
  const before=await read();
  await request('activate',fixture.firstId);
  await p.locator('#libraryConfirm').getByRole('button',{name:'Voltar'}).click();
  assert.equal((await read()).revision,before.revision);
  await request('activate',fixture.firstId);
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};});
  await confirm();await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});
  const failed=await read();assert.equal(failed.current,fixture.secondId);assert.equal(failed.revision,before.revision);assert.deepEqual(failed.history,fixture.history);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});
  await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const activated=await read();assert.equal(activated.current,fixture.firstId);assert.ok(activated.archived.includes(fixture.secondId));assert.deepEqual(activated.history,fixture.history);
  await p.evaluate(()=>setLibraryTab('history'));await request('delete',fixture.secondId);await confirm();
  const deleted=await read();assert.ok(!deleted.archived.includes(fixture.secondId));assert.deepEqual(deleted.history,fixture.history);
  await p.evaluate(()=>setLibraryTab('current'));await request('new');await confirm();
  const created=await read();
  if(!created.build){
   const diagnosis=await p.evaluate(()=>{
    const s=testLibrarySession,raw=s.confirmed();
    let candidate=null,error=null,valid=null,problems=null;
    try{candidate=s.rules.libraryAction(raw,{action:'new',id:null},day);s.rules.libraryCommit(raw,candidate);s.rules.prepare(candidate,candidate.selectedDay);valid=isValidWorkoutData(candidate);problems=auditIntegrity138(candidate);}catch(e){error=e.message;}
    return {day,selectedDay:raw.selectedDay,uiBuild:!!state.buildMode,savedBuild:!!s.confirmed().buildMode,revision:s.revision,blocked:s.blocked,busy:s.busy,pending:!!s.pending(),libraryLocked:libraryLocked(),clockUnsafe:clockUnsafe110(),dialog:document.getElementById('libraryConfirm').hidden,notices:[...document.querySelectorAll('.confirm-backdrop:not([hidden]) h2')].map(e=>e.textContent),candidate: candidate?{build:candidate.buildMode,valid,problems}:null,error,operationError:window.testLibraryOperationError||null};
   });
   console.error('Diagnóstico da criação de ficha: '+JSON.stringify(diagnosis));
  }
  assert.equal(created.build,true,'Criação deve confirmar modo de construção');
  assert.equal(created.rollback.current.id,fixture.firstId,'Cópia da ficha anterior');
  assert.equal(created.menuHidden,true,'Menu fechado após confirmação');
  assert.deepEqual(created.history,fixture.history);
  assert.equal(created.legacy,fixture.legacy);
  const persisted=await p.evaluate(async()=>JSON.parse((await testLibrarySession.storage.repository.read()).values.smartWorkoutData));
  assert.equal(persisted.buildMode,true);assert.equal(persisted.buildRollback.current.id,fixture.firstId);assert.deepEqual(persisted.completedWorkouts,fixture.history);
  console.log(JSON.stringify({engine,realLibraryUI:true,confirmation:true,activation:true,deletion:true,construction:true,retry:true,historyPreserved:true,legacyUntouched:true}));
  // Continue from the confirmed construction with the real card and mode handlers.
  const snapshot=()=>p.evaluate(()=>({build:!!state.buildMode,edit:!!state.editRollback,current:state.trainingLibrary.current.id,name:state.trainingLibrary.current.name,workouts:structuredClone(state.workouts),catalog:structuredClone(state.exerciseCatalog),history:structuredClone(state.completedWorkouts),legacy:localStorage.getItem('smartWorkoutData'),revision:testLibrarySession.revision}));
  const submitCard=async(adding,note)=>{
   await p.evaluate(({adding,note})=>{
    if(adding){openBuildAdd();const i=exercisePickerVariants.findIndex(e=>e.id==='integration-library-a');if(i<0)throw Error('Exercício indisponível');fNameSelect.value=String(i);fNameSelect.dispatchEvent(new Event('change',{bubbles:true}));}
    else editExercise(0);
    fNote.value=note;
   },{adding,note});
   await p.waitForTimeout(450);
   await p.evaluate(()=>document.querySelector('#exerciseForm').requestSubmit());
   await settled();
   await p.waitForFunction(()=>!modal.classList.contains('open'));
  };
  const confirmRule=async()=>{await p.locator('#ruleConfirmation .primary').click();await settled();};
  await submitCard(true,'Rascunho cancelado');
  const draft=await snapshot();assert.equal(draft.workouts.Segunda[0].note,'Rascunho cancelado');assert.equal(draft.catalog[0].note,'');
  await p.evaluate(()=>requestCancelBuild());await confirmRule();
  const cancelled=await snapshot();assert.equal(cancelled.build,false);assert.equal(cancelled.current,fixture.firstId);assert.equal(cancelled.workouts.Segunda[0].note,'');
  await p.evaluate(()=>openBackupMenu());await request('new');await confirm();
  await submitCard(true,'Ficha concluída');
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};concludeBuild();});
  await settled();await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.equal((await snapshot()).build,true);assert.equal((await snapshot()).catalog[0].note,'');
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});
  await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const built=await snapshot();assert.equal(built.build,false);assert.equal(built.catalog[0].note,'Ficha concluída');
  await p.evaluate(()=>{openBackupMenu();renameLibrary(state.trainingLibrary.current.id);document.getElementById('libraryRenameInput').value='Ficha renomeada';});
  await p.locator('#libraryRenameForm button[type=submit]').click();await settled();assert.equal((await snapshot()).name,'Ficha renomeada');
  await p.evaluate(()=>beginWorkoutEditing());await settled();assert.equal((await snapshot()).edit,true);
  await submitCard(false,'Edição cancelada');await p.evaluate(()=>cancelWorkoutEditing());await confirmRule();
  assert.equal((await snapshot()).workouts.Segunda[0].note,'Ficha concluída');
  await p.evaluate(()=>beginWorkoutEditing());await settled();await submitCard(false,'Edição confirmada');
  await p.evaluate(()=>concludeWorkoutEditing());await settled();
  const edited=await snapshot();assert.equal(edited.edit,false);assert.equal(edited.workouts.Segunda[0].note,'Edição confirmada');assert.equal(edited.catalog[0].note,'Edição confirmada');
  await p.evaluate(()=>beginWorkoutEditing());await settled();await p.evaluate(()=>cancelWorkoutEditing());await settled();assert.equal((await snapshot()).edit,false);
  assert.deepEqual(edited.history,fixture.history);assert.equal(edited.legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realFichaModeUI:true,rename:true,add:true,edit:true,buildCancel:true,buildFinish:true,editCancel:true,editFinish:true,unchangedExit:true,retry:true,historyPreserved:true,legacyUntouched:true}));
 }finally{await libraryCtx.close();}
 const structureCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await structureCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const base={muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=['a','b','c','d'].map(id=>({...base,id:'integration-'+id,name:'Exercício '+id}));x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=x.exerciseCatalog.slice(0,2).map(e=>structuredClone(e));x.workouts.Terça=[structuredClone(x.exerciseCatalog[2])];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[{id:'note-b',ficha:x.trainingLibrary.current.id,exerciseId:'integration-b',day:null,text:'Ajuste B',done:false}];}))throw Error('Fixture');
   startWorkout();toggleSet(1,0,true);finishWorkout();
   state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;if(!save())throw Error('Expirar janela');
   const legacy=localStorage.getItem('smartWorkoutData'),legacyHistory=structuredClone(state.completedWorkouts);
   const expectedHistory=normalizeState(JSON.parse(legacy)).completedWorkouts;
   // Normalization adds missing evolution snapshots. Verify explicitly that no original historical field changed.
   const withoutNewSnapshots=structuredClone(expectedHistory);
   withoutNewSnapshots.forEach((w,i)=>w.exercises.forEach((e,j)=>{if(!Object.hasOwn(legacyHistory[i].exercises[j],'evolutionAttributesSnapshot'))delete e.evolutionAttributesSnapshot;}));
   if(auditCanonical138(withoutNewSnapshots)!==auditCanonical138(legacyHistory))throw Error('Normalização modificou histórico original');
   const history=structuredClone(expectedHistory);
   const repository=await MeuTreinoIndexedDB.open({name:'structure-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testStructureSession=session;MeuTreinoWorkoutUI.attachForAudit(session);
   if(auditCanonical138(state.completedWorkouts)!==auditCanonical138(history))throw Error('Histórico após migração divergente');
   return {legacy,history};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(()=>({mon:state.workouts.Segunda.map(e=>e.id),tue:state.workouts.Terça.map(e=>e.id),marks:state.weeklyChecks[weekKey()]?.Segunda_0||[],history:state.completedWorkouts,adjustments:state.futureAdjustments,edit:!!state.editRollback,revision:testStructureSession.revision,legacy:localStorage.getItem('smartWorkoutData')}));
  await p.evaluate(()=>beginWorkoutEditing());await settled();assert.equal((await read()).edit,true);
  const before=await read();
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};moveExerciseToPosition(0,1);});
  await settled();await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.deepEqual((await read()).mon,before.mon);assert.equal((await read()).revision,before.revision);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();assert.deepEqual((await read()).mon,['integration-b','integration-a']);assert.equal((await read()).marks[0],true);
  await p.evaluate(()=>{openMoveDayDialog(0);moveExerciseToDay('Terça');});await settled();assert.deepEqual((await read()).tue,['integration-c','integration-b']);
  await p.evaluate(()=>{replaceExercise(0);chooseReplacement(window.exerciseReplacementCatalog.findIndex(e=>e.id==='integration-c'));});await p.locator('#duplicateActiveExerciseConfirm').waitFor({state:'visible'});await p.locator('#confirmDirectExerciseSwap').click();await settled();assert.deepEqual((await read()).mon,['integration-c']);
  await p.evaluate(()=>{day='Terça';auditRenderNavigation();replaceExercise(1);chooseReplacement(window.exerciseReplacementCatalog.findIndex(e=>e.id==='integration-d'));});await settled();assert.deepEqual((await read()).tue,['integration-a','integration-d']);
  await p.evaluate(()=>undoLastAction());await settled();assert.deepEqual((await read()).tue,['integration-a','integration-b']);
  await p.evaluate(()=>{replaceExercise(1);chooseReplacement(window.exerciseReplacementCatalog.findIndex(e=>e.id==='integration-d'));});await settled();assert.deepEqual((await read()).tue,['integration-a','integration-d']);
  await p.evaluate(()=>deleteExercise(1));await p.evaluate(()=>confirmDeleteExercise());await settled();assert.deepEqual((await read()).tue,['integration-a']);
  await p.evaluate(()=>undoLastAction());await settled();assert.deepEqual((await read()).tue,['integration-a','integration-d']);
  await p.evaluate(()=>{deleteExercise(1);confirmDeleteExercise();});await settled();
  assert.ok((await read()).adjustments.some(t=>t.id==='note-b'));
  await p.evaluate(()=>concludeWorkoutEditing());await p.locator('#ruleConfirmation').waitFor({state:'visible'});await p.locator('#ruleConfirmation .primary').click();await settled();
  const final=await read();assert.equal(await p.locator('#auditResume').count(),0,'Uma nova edição não é uma edição recuperada na inicialização');assert.equal(final.edit,false);assert.deepEqual(final.mon,['integration-c']);assert.deepEqual(final.tue,['integration-a']);assert.ok(!final.adjustments.some(t=>t.id==='note-b'));assert.deepEqual(final.history,fixture.history);assert.equal(final.legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realStructureUI:true,reorder:true,move:true,swap:true,replace:true,delete:true,undo:true,retry:true,adjustmentConfirmation:true,historyPreserved:true,legacyUntouched:true}));
 }finally{await structureCtx.close();}
 const catalogCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await catalogCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const e={id:'catalog-ui-a',name:'Supino teste',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];x.newExercisePickerSignatures=[];}))throw Error('Fixture');
   startWorkout();toggleSet(0,0,true);finishWorkout();state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;if(!save())throw Error('Expirar janela');
   const legacy=localStorage.getItem('smartWorkoutData');
   const repository=await MeuTreinoIndexedDB.open({name:'catalog-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testCatalogSession=session;MeuTreinoWorkoutUI.attachForAudit(session);openInfoCatalog();
   return {legacy,history:structuredClone(state.completedWorkouts)};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(()=>({catalog:state.exerciseCatalog,workouts:state.workouts,markers:state.newExercisePickerSignatures,history:state.completedWorkouts,revision:testCatalogSession.revision,legacy:localStorage.getItem('smartWorkoutData')}));
  const initial=await read();
  await p.evaluate(()=>{openExerciseVariation('Remada auditoria');window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};saveExerciseVariation();});
  await settled();await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.deepEqual((await read()).catalog,initial.catalog);assert.equal((await read()).revision,initial.revision);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const created=await read();const item=created.catalog.find(e=>e.name==='Remada auditoria');assert.ok(item);assert.equal(created.markers.length,1);
  await p.evaluate(()=>{const ex=state.exerciseCatalog.find(e=>e.id==='catalog-ui-a');pendingExerciseRename={signature:exerciseVariationSignature(ex),original:structuredClone(ex)};document.getElementById('catalogEditInput').value='Supino renomeado';saveExerciseCatalogRename();});await settled();
  const renamed=await read();assert.equal(renamed.catalog.find(e=>e.id==='catalog-ui-a').name,'Supino renomeado');assert.equal(renamed.workouts.Segunda[0].name,'Supino renomeado');assert.deepEqual(renamed.history,fixture.history);
  await p.evaluate(()=>{const ex=state.exerciseCatalog.find(e=>e.name==='Remada auditoria');clearNewExercisePickerMark(ex);});await settled();assert.equal((await read()).markers.length,0);
  await p.evaluate(()=>{const ex=state.exerciseCatalog.find(e=>e.name==='Remada auditoria');performDeleteExerciseFromGlobalCatalog(exerciseVariationSignature(ex),ex.name);});await settled();assert.ok(!(await read()).catalog.some(e=>e.id===item.id));
  await p.evaluate(()=>undoLastAction());await settled();assert.ok((await read()).catalog.some(e=>e.id===item.id));
  await p.evaluate(()=>{const ex=state.exerciseCatalog.find(e=>e.id==='catalog-ui-a');performDeleteExerciseFromGlobalCatalog(exerciseVariationSignature(ex),ex.name);});await settled();assert.ok((await read()).catalog.some(e=>e.id==='catalog-ui-a'));
  const final=await read();assert.deepEqual(final.history,fixture.history);assert.equal(final.legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realCatalogUI:true,registration:true,rename:true,delete:true,linkedProtection:true,marker:true,undo:true,retry:true,historyPreserved:true,legacyUntouched:true}));
  await p.evaluate(()=>{closeCatalogNotice();const i=getAllExerciseVariants().findIndex(e=>e.id==='catalog-ui-a');openExerciseCatalogEdit(i);fNote.value='Nota do cadastro';saveSharedCatalogExercise();});await settled();
  assert.equal((await read()).catalog.find(e=>e.id==='catalog-ui-a').note,'Nota do cadastro');assert.equal((await read()).workouts.Segunda[0].note,'Nota do cadastro');
  const attrs=()=>p.evaluate(()=>({catalogs:state.catalogs,units:state.muscleUnits123,prepositions:state.equipmentPrepositions,history:state.completedWorkouts,workouts:state.workouts,legacy:localStorage.getItem('smartWorkoutData')}));
  await p.evaluate(()=>{askEquipmentPreposition('Halter auditoria');document.getElementById('equipmentPrepositionChoice').value='com';saveEquipmentPreposition();});await settled();assert.equal((await attrs()).prepositions['Halter auditoria'],'com');
  await p.evaluate(()=>{openCatalogEdit('equipment','Halter auditoria');document.getElementById('catalogEditInput').value='Halter renomeado';saveCatalogEdit();});await p.locator('#ruleConfirmation .primary').click();await settled();assert.equal((await attrs()).prepositions['Halter renomeado'],'com');
  await p.evaluate(()=>{deleteCatalogValue('equipment','Barra');for(const el of document.querySelectorAll('#catalogDependencyList select'))el.value='Halter renomeado';saveCatalogDependencyChanges();});await settled();assert.equal((await read()).workouts.Segunda[0].equipment,'Halter renomeado');assert.ok(!(await attrs()).catalogs.equipment.includes('Barra'));
  await p.evaluate(()=>undoLastAction());await settled();assert.equal((await read()).workouts.Segunda[0].equipment,'Barra');
  await p.evaluate(()=>{openNewMuscle124('Aeróbico auditoria');document.getElementById('catalogEditInput').value='Aeróbico auditoria';document.getElementById('catalogEditUnit123').value='time';saveCatalogEdit();});await settled();assert.ok((await attrs()).catalogs.muscle.includes('Aeróbico auditoria'));
  await p.evaluate(()=>{openCatalogEdit('muscle','Peitoral');document.getElementById('catalogEditUnit123').value='time';saveCatalogEdit();});await p.locator('#ruleConfirmation .primary').click();await settled();
  assert.equal(await p.evaluate(()=>categoryUnit123('Peitoral',state)),'time');assert.ok((await read()).workouts.Segunda[0].loads.every(v=>!v));assert.deepEqual((await attrs()).history,fixture.history);
  assert.equal((await attrs()).legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realAttributeUI:true,masterEdit:true,attributeAdd:true,preposition:true,rename:true,dependencyDelete:true,undo:true,unitChange:true,historyPreserved:true,legacyUntouched:true}));
 }finally{await catalogCtx.close();}
 const futureCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await futureCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const e={id:'future-ui-a',name:'Supino futuro',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');
   const legacy=localStorage.getItem('smartWorkoutData'),draftLegacy=localStorage.getItem('smartWorkoutFutureDraftV1');
   const repository=await MeuTreinoIndexedDB.open({name:'future-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testFutureSession=session;MeuTreinoWorkoutUI.attachForAudit(session);openFuturePage();futureGoDay('Segunda');
   return {legacy,draftLegacy,ficha:state.trainingLibrary.current.id};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(()=>({notes:state.futureAdjustments,draft:state.futureDraft||null,revision:testFutureSession.revision,legacy:localStorage.getItem('smartWorkoutData'),draftLegacy:localStorage.getItem('smartWorkoutFutureDraftV1'),badge:document.getElementById('futureMenuCount').textContent,editor:!document.getElementById('futureEditor').hidden}));
  const open=async(exerciseId=null,id=null)=>p.evaluate(({exerciseId,id})=>{const n=id?state.futureAdjustments.find(t=>t.id===id):null;futureOpenEditor(n||futureTarget(exerciseId?state.exerciseCatalog.find(e=>e.id===exerciseId):null),n);},{exerciseId,id});
  const type=async(texts)=>{await p.evaluate(texts=>{const el=document.getElementById('futureEditorText');for(const text of texts){el.value=text;el.dispatchEvent(new Event('input',{bubbles:true}));}},texts);await settled();};
  const save=async()=>{await p.evaluate(()=>futureSaveEditor());await settled();};
  await open('future-ui-a');await type(['A','Ajuste','Ajuste completo']);assert.equal((await read()).draft.text,'Ajuste completo');assert.equal((await read()).notes.length,0);
  // The stored overlay is independently readable, and reopening the editor recovers the latest text.
  const persisted=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open({name:'future-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository:repo,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});const result=session.confirmed().futureDraft;session.close();return result;});
  assert.equal(persisted.text,'Ajuste completo');
  await p.evaluate(()=>{futureHideEditor();closeFuturePage();openFuturePage();});assert.equal(await p.locator('#futureEditorText').inputValue(),'Ajuste completo');
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};const el=document.getElementById('futureEditorText');el.value='Rascunho após falha';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.equal((await read()).draft.text,'Ajuste completo');assert.equal(await p.locator('#futureEditorText').inputValue(),'Rascunho após falha');
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();assert.equal((await read()).draft.text,'Rascunho após falha');
  await save();const first=await read();assert.equal(first.notes.length,1);assert.equal(first.notes[0].text,'Rascunho após falha');assert.equal(first.draft,null);assert.equal(first.editor,false);
  await open(null,first.notes[0].id);await type(['Edição confirmada']);await save();assert.equal((await read()).notes[0].text,'Edição confirmada');
  await open(null,first.notes[0].id);await type(['Edição descartada']);await p.evaluate(()=>futureCloseEditor());await p.locator('#ruleConfirmation .primary').click();await settled();assert.equal((await read()).draft,null);assert.equal((await read()).notes[0].text,'Edição confirmada');
  await p.evaluate(()=>futureGoDay('Segunda'));await open();await type(['Ajuste geral']);await save();
  const toggle=async id=>{await p.evaluate(id=>{const n=state.futureAdjustments.find(t=>t.id===id);futureDay=futureDayFor(n)||'Segunda';futureExpanded.add(futureKey(n));renderFuturePage();const box=[...document.querySelectorAll('[data-note-check]')].find(e=>e.dataset.noteCheck===id);box.checked=!box.checked;box.dispatchEvent(new Event('change',{bubbles:true}));},id);await settled();};
  await toggle(first.notes[0].id);assert.equal((await read()).notes.find(t=>t.id===first.notes[0].id).done,true);assert.equal((await read()).badge,'1');
  await toggle(first.notes[0].id);assert.equal((await read()).notes.find(t=>t.id===first.notes[0].id).done,false);
  await toggle(first.notes[0].id);await p.evaluate(()=>futureDeleteCompleted());await p.locator('#ruleConfirmation .primary').click();await settled();assert.deepEqual((await read()).notes.map(t=>t.text),['Ajuste geral']);
  const remaining=(await read()).notes[0].id;await p.evaluate(id=>futureDeleteNote(id),remaining);await p.locator('#ruleConfirmation .primary').click();await settled();
  const final=await read();assert.equal(final.notes.length,0);assert.equal(final.draft,null);assert.equal(final.legacy,fixture.legacy);assert.equal(final.draftLegacy,fixture.draftLegacy);
  console.log(JSON.stringify({engine,realFutureUI:true,create:true,edit:true,discard:true,toggle:true,delete:true,deleteCompleted:true,draftRecovery:true,latestInput:true,retry:true,legacyUntouched:true}));
 }finally{await futureCtx.close();}
 const backupCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',acceptDownloads:true});
 try{
  const p=await backupCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const e={id:'backup-ui-a',name:'Supino backup',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[{id:'local-note',ficha:x.trainingLibrary.current.id,exerciseId:e.id,day:null,text:'Ajuste local',done:false}];}))throw Error('Fixture');
   localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Perfil local',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'}));
   localStorage.setItem('smartWorkoutUiState_v1',JSON.stringify({selectedDay:'Segunda',filter:'days'}));
   const keys=['smartWorkoutData','smartWorkoutProfileV1','smartWorkoutUiState_v1','smartWorkoutFutureDraftV1','meuTreinoLastExport'];
   const legacy=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
   const repository=await MeuTreinoIndexedDB.open({name:'backup-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testBackupSession=session;MeuTreinoWorkoutUI.attachForAudit(session);
   return {legacy,keys};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(keys=>({workouts:state.workouts,notes:state.futureAdjustments,metadata:testBackupSession.storage.snapshot().values,revision:testBackupSession.revision,legacy:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))}),fixture.keys);
  const initial=await read();
  await p.evaluate(()=>{window.originalBlobURL=URL.createObjectURL;URL.createObjectURL=()=>{throw Error('Falha simulada');};exportData();});await settled();
  assert.equal((await read()).revision,initial.revision);assert.equal((await read()).metadata.meuTreinoLastExport,initial.metadata.meuTreinoLastExport);
  await p.evaluate(()=>{URL.createObjectURL=window.originalBlobURL;closeCatalogNotice();});
  const downloaded=p.waitForEvent('download');await p.evaluate(()=>exportData());const download=await downloaded;await settled();
  assert.match(download.suggestedFilename(),/^backup-meu-treino_.*\.json$/);
  const payload=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(payload.backupProfile.profileName,'Perfil local');assert.equal(payload.workouts.Segunda[0].loads[0],'20');assert.equal(Object.hasOwn(payload,'futureDraft'),false);
  const exported=await read();assert.equal(exported.metadata.meuTreinoLastExport,payload.backupExportedAt);
  const importRaw=async raw=>{await p.evaluate(raw=>importData(new File([raw],'backup.json',{type:'application/json'})),raw);};
  await importRaw('{');await p.locator('#catalogNotice').waitFor({state:'visible'});assert.equal((await read()).revision,exported.revision);
  await p.evaluate(()=>closeCatalogNotice());await importRaw(JSON.stringify({...payload,appSchema:999}));await p.locator('#catalogNotice').waitFor({state:'visible'});assert.equal((await read()).revision,exported.revision);
  await p.evaluate(()=>closeCatalogNotice());
  const target=structuredClone(payload);target.workouts.Segunda[0].loads=['30','35'];target.exerciseCatalog[0].loads=['30','35'];target.futureAdjustments[0].text='Ajuste importado';target.backupProfile.profileName='Perfil importado';target.backupSettings.smartWorkoutUiState_v1=JSON.stringify({selectedDay:'Terça',filter:'muscle'});
  await importRaw(JSON.stringify(target));await p.locator('#importBackupConfirm').waitFor({state:'visible'});
  await p.evaluate(()=>{document.getElementById('auditRestoreProfile').checked=true;document.getElementById('auditRestoreLayout').checked=true;document.getElementById('auditRestoreFuture').checked=true;window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};confirmImportBackup();});
  await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.deepEqual(await read(),exported);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const restored=await read();assert.deepEqual(restored.workouts.Segunda[0].loads,['30','35']);assert.equal(restored.notes[0].text,'Ajuste importado');assert.equal(JSON.parse(restored.metadata.smartWorkoutProfileV1).profileName,'Perfil importado');assert.equal(JSON.parse(restored.metadata.smartWorkoutUiState_v1).selectedDay,'Terça');assert.match(await p.locator('.greeting').textContent(),/Perfil/);
  assert.equal(restored.metadata.smartWorkoutRecoveryV2,exported.metadata.smartWorkoutData);
  await p.evaluate(()=>closeCatalogNotice());
  const second=structuredClone(target);second.backupProfile.profileName='Não substituir';second.futureAdjustments[0].text='Não substituir';second.backupSettings.smartWorkoutUiState_v1=JSON.stringify({selectedDay:'Quarta'});
  await importRaw(JSON.stringify(second));await p.locator('#importBackupConfirm').waitFor({state:'visible'});await p.evaluate(()=>{for(const id of ['auditRestoreProfile','auditRestoreLayout','auditRestoreFuture'])document.getElementById(id).checked=false;confirmImportBackup();});await settled();
  const final=await read();assert.equal(final.notes[0].text,'Ajuste importado');assert.equal(final.metadata.smartWorkoutProfileV1,restored.metadata.smartWorkoutProfileV1);assert.equal(final.metadata.smartWorkoutUiState_v1,restored.metadata.smartWorkoutUiState_v1);assert.deepEqual(final.legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realBackupUI:true,download:true,failedDownload:true,invalid:true,newer:true,restore:true,choices:true,rollback:true,retry:true,legacyUntouched:true}));
 }finally{await backupCtx.close();}
 const safetyCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await safetyCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';
   if(!futureCommit(x=>{const e={id:'safety-ui-a',name:'Supino segurança',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');
   startWorkout();toggleSet(0,0,true);finishWorkout();state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;if(!save())throw Error('Expirar janela');
   if(!futureCommit(x=>{const sample=x.completedWorkouts[0];for(const [id,week,date] of [['old-record','2026-05-24','2026-05-25'],['cross-record','2026-05-31','2026-06-01'],['recent-record','2026-07-05','2026-07-06']]){x.completedWorkouts.push({...structuredClone(sample),calendar:undefined,id,week,startedAt:date+'T10:00:00.000Z',finishedAt:date+'T10:30:00.000Z',durationMs:1800000});x.weeklyChecks[week]={'Segunda_0':[true,false]};}}))throw Error('Histórico');
   localStorage.setItem('meuTreinoBackupFirstUse',String(Date.now()-91*86400000));localStorage.removeItem('meuTreinoLastExport');localStorage.removeItem('meuTreinoBackupSnooze');localStorage.removeItem('meuTreinoStorageAlertAt');
   const keys=['smartWorkoutData','smartWorkoutRecoveryV2','meuTreinoBackupFirstUse','meuTreinoBackupSnooze','meuTreinoStorageAlertAt'];const legacy=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
   const repository=await MeuTreinoIndexedDB.open({name:'safety-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testSafetySession=session;
   window.testCapacity={usage:20,quota:100};window.testStorageManager=navigator.storage;window.testCapacityReads=[];
   // Hold the StorageManager wrapper and mock its prototype as well. WebKit can recreate host-object wrappers between calls; an instance-only mock is not a stable fixture.
   const mockEstimate=async()=>{const estimate=structuredClone(window.testCapacity);window.testCapacityReads.push(estimate);return estimate;};
   Object.defineProperty(Object.getPrototypeOf(window.testStorageManager),'estimate',{configurable:true,writable:true,value:mockEstimate});
   Object.defineProperty(window.testStorageManager,'estimate',{configurable:true,value:mockEstimate});
   const cleanup=session.cleanupHistory.bind(session);session.cleanupHistory=async options=>{try{return await cleanup(options);}catch(error){window.testCleanupError={name:error.name,message:error.message,expectedRevision:options.expectedRevision,actualRevision:session.revision,expectedCutoff:options.expectedCutoff};throw error;}};
   MeuTreinoWorkoutUI.attachForAudit(session);return {legacy,keys};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(keys=>({history:state.completedWorkouts,workouts:state.workouts,catalog:state.exerciseCatalog,loadHistory:state.loadHistory,checks:state.weeklyChecks,metadata:testSafetySession.storage.snapshot().values,revision:testSafetySession.revision,legacy:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))}),fixture.keys);
  await p.evaluate(()=>auditCheckIndexedDBReminder());await p.locator('#auditBackupReminder').waitFor({state:'visible'});await p.locator('#auditBackupReminder').getByRole('button',{name:'Agora não'}).click();await settled();
  assert.equal(Number((await read()).metadata.meuTreinoBackupSnooze),Date.parse('2026-12-03T15:00:00Z')+7*86400000);
  await p.evaluate(()=>auditCheckIndexedDBReminder());assert.equal(await p.locator('#auditBackupReminder').count(),0);
  await p.evaluate(async()=>{window.testCapacity={};await auditCheckStorageCapacity();});assert.equal(await p.locator('#historyReviewPrompt').isVisible(),false);
  await p.evaluate(async()=>{window.testCapacity={usage:74,quota:100};await auditCheckStorageCapacity();});assert.equal(await p.locator('#historyReviewPrompt').isVisible(),false);
  await p.evaluate(async()=>{window.testCapacity={usage:80,quota:100};await auditCheckStorageCapacity();});await p.locator('#historyReviewPrompt').waitFor({state:'visible'});assert.match(await p.locator('#auditStorageStats').textContent(),/80%/);
  assert.deepEqual(await p.evaluate(()=>navigator.storage.estimate()),{usage:80,quota:100});
  const before=await read();await p.locator('#historyReviewDelete').click();await p.locator('#ruleConfirmation').waitFor({state:'visible'});assert.match(await p.locator('#ruleConfirmation').textContent(),/01\/06\/2026/);
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};});
  await p.locator('#ruleConfirmation .primary').click();
  try{await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible',timeout:10000});}catch(e){console.error('Diagnóstico limpeza',await p.evaluate(()=>({busy:auditBusy(document.getElementById('historyReviewPrompt')),pending:testSafetySession.pending(),revision:testSafetySession.revision,blocked:testSafetySession.blocked,clock:clockUnsafe110(),error:window.testCleanupError,capacityReads:window.testCapacityReads,dialogs:[...document.querySelectorAll('.confirm-backdrop:not([hidden])')].filter(el=>getComputedStyle(el).display!=='none').map(el=>({id:el.id,text:el.textContent.slice(0,500)}))})));throw e;}
  assert.deepEqual(await read(),before);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const after=await read();assert.ok(!after.history.some(w=>w.id==='old-record'));assert.ok(after.history.some(w=>w.id==='cross-record'));assert.ok(after.checks['2026-05-31']);assert.deepEqual(after.workouts,before.workouts);assert.deepEqual(after.catalog,before.catalog);assert.deepEqual(after.loadHistory,before.loadHistory);assert.equal(after.metadata.smartWorkoutRecoveryV2,after.metadata.smartWorkoutData);assert.equal(Number(after.metadata.meuTreinoStorageAlertAt),Date.parse('2026-12-03T15:00:00Z')+30*86400000);assert.deepEqual(after.legacy,fixture.legacy);
  await p.evaluate(()=>closeCatalogNotice());await p.evaluate(()=>auditCheckStorageCapacity());assert.equal(await p.locator('#historyReviewPrompt').isVisible(),false);
  console.log(JSON.stringify({engine,realSafetyUI:true,reminder:true,snooze:true,capacity:true,unknownCapacity:true,cleanup:true,transitionWeek:true,atomicRecovery:true,retry:true,legacyUntouched:true}));
 }finally{await safetyCtx.close();}
 const rescueCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC',acceptDownloads:true});
 try{
  const p=await rescueCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  await p.evaluate(async()=>{
   day='Segunda';if(!futureCommit(x=>{const e={id:'rescue-ui-a',name:'Supino resgate',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');
   localStorage.setItem('other-application','preserve');
   const repository=await MeuTreinoIndexedDB.open({name:'rescue-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testRescueSession=session;MeuTreinoWorkoutUI.attachForAudit(session);
   openFuturePage();futureGoDay('Segunda');futureOpenEditor(futureTarget(state.exerciseCatalog[0]));window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};const el=document.getElementById('futureEditorText');el.value='Rascunho emergencial';el.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});
  const downloadPromise=p.waitForEvent('download');await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Exportar backup'}).click();const download=await downloadPromise;
  const payload=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(payload.futureDraft.text,'Rascunho emergencial');assert.equal(payload.workouts.Segunda[0].id,'rescue-ui-a');assert.equal(await p.evaluate(()=>testRescueSession.storage.snapshot().values.meuTreinoLastExport??null),null);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  await p.evaluate(()=>{futureHideEditor();closeFuturePage();openDataBackup();});await p.locator('#auditResetAllBtn').click();await p.locator('#auditResetFirst').waitFor({state:'visible'});await p.locator('#auditResetFirst').getByRole('button',{name:'Voltar'}).click();assert.ok(await p.evaluate(()=>testRescueSession.confirmed().exerciseCatalog.length));
  const resetPreview=await p.evaluate(()=>testRescueSession.previewReset());
  await p.locator('#auditResetAllBtn').click();await p.locator('#auditResetFirst').getByRole('button',{name:'Continuar'}).click();await p.locator('#auditResetText').fill('apagar tudo');assert.equal(await p.locator('#auditResetSecond .danger').isEnabled(),false);
  await p.locator('#auditResetText').fill('APAGAR TUDO');
  await p.evaluate(()=>{const session=testRescueSession,reset=session.resetAll.bind(session);session.resetAll=async options=>{window.testResetArguments=structuredClone(options);try{return await reset(options);}catch(error){window.testResetError={name:error.name,code:error.code,message:error.message,expectedRevision:options.expectedRevision,actualRevision:session.revision};throw error;}};});
  await p.locator('#auditResetSecond .danger').click();
  await p.waitForFunction(()=>!document.getElementById('mtSessionRetry').hidden&&document.getElementById('mtSessionRetry').textContent==='Reabrir aplicativo',{},{timeout:15000});
  const resetOutcome=await p.evaluate(()=>({message:document.getElementById('mtSessionMessage').textContent,error:window.testResetError,args:window.testResetArguments}));
  assert.equal(resetOutcome.args.expectedRevision,resetPreview.revision);assert.equal(resetOutcome.args.expectedLegacyFingerprint,resetPreview.legacyFingerprint);assert.match(resetOutcome.args.expectedLegacyFingerprint,/^[a-f0-9]{64}$/);assert.equal(resetOutcome.args.confirmed,true);assert.equal(resetOutcome.args.confirmationText,'APAGAR TUDO');
  assert.ok(resetOutcome.message.includes('Dados do Meu Treino apagados'),JSON.stringify(resetOutcome));
  const final=await p.evaluate(async()=>{const repo=await MeuTreinoIndexedDB.open({name:'rescue-ui-audit'});const snapshot=await repo.read();repo.close();return {keys:Object.keys(snapshot.values),legacy:localStorage.getItem('smartWorkoutData'),other:localStorage.getItem('other-application')};});
  assert.equal(final.keys.length,1);assert.equal(final.legacy,null);assert.equal(final.other,'preserve');
  console.log(JSON.stringify({engine,realRescueUI:true,pendingDraftExport:true,resetCancel:true,typedConfirmation:true,reset:true,otherDataPreserved:true}));
 }finally{await rescueCtx.close();}
 const profileCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await profileCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';if(!futureCommit(x=>{const e={id:'profile-ui-a',name:'Supino perfil',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');
   localStorage.setItem('smartWorkoutProfileV1',JSON.stringify({profileName:'Nome anterior',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'}));localStorage.setItem('meuTreinoMenuDescriptionsExpanded','0');
   const keys=['smartWorkoutData','smartWorkoutProfileV1','meuTreinoMenuDescriptionsExpanded','smartWorkoutUiState_v1'];const legacy=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
   const repository=await MeuTreinoIndexedDB.open({name:'profile-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testProfileSession=session;MeuTreinoWorkoutUI.attachForAudit(session);openMyProfile();return {legacy,keys};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(keys=>({values:testProfileSession.storage.snapshot().values,legacy:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),revision:testProfileSession.revision}),fixture.keys);
  assert.equal(await p.locator('#profileName').inputValue(),'Nome anterior');
  const before=await read();await p.locator('#profileName').fill('Nome atualizado');await p.locator('#profileHeight').fill('175');await p.locator('#profileWeight').fill('75');
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};});
  await p.locator('#profileSave').click();await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.deepEqual(await read(),before);assert.equal(await p.locator('#profileName').inputValue(),'Nome atualizado');assert.equal(await p.locator('#myProfilePage').isVisible(),true);
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();
  const saved=await read();assert.equal(JSON.parse(saved.values.smartWorkoutProfileV1).profileName,'Nome atualizado');assert.equal(JSON.parse(saved.values.smartWorkoutProfileV1).profileHeight,'1,75');assert.equal(saved.values.smartWorkoutData,before.values.smartWorkoutData);assert.equal(await p.locator('#myProfilePage').isVisible(),false);
  await p.evaluate(()=>openMyProfile());assert.equal(await p.locator('#profileName').inputValue(),'Nome atualizado');await p.evaluate(()=>closeMyProfile());
  await p.evaluate(()=>{document.getElementById('menuDescriptionsToggle').click();});await settled();assert.equal((await read()).values.meuTreinoMenuDescriptionsExpanded,'1');assert.equal(await p.locator('#menuDescriptionsToggle').getAttribute('aria-expanded'),'true');
  const payload=await p.evaluate(()=>testProfileSession.backupPayload());assert.equal(payload.backupProfile.profileName,'Nome atualizado');assert.equal(payload.backupSettings.meuTreinoMenuDescriptionsExpanded,'1');
  const reopened=await p.evaluate(async()=>{const repository=await MeuTreinoIndexedDB.open({name:'profile-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});const v=session.storage.snapshot().values;session.close();return v;});
  assert.equal(reopened.smartWorkoutProfileV1,saved.values.smartWorkoutProfileV1);assert.equal(reopened.meuTreinoMenuDescriptionsExpanded,'1');assert.deepEqual((await read()).legacy,fixture.legacy);
  console.log(JSON.stringify({engine,realProfileUI:true,save:true,retry:true,menuPreference:true,backup:true,reopen:true,legacyUntouched:true}));
 }finally{await profileCtx.close();}
 const navCtx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
  const p=await navCtx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
  const fixture=await p.evaluate(async()=>{
   day='Segunda';if(!futureCommit(x=>{const e={id:'nav-ui-a',name:'Supino navegação',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:2,loads:['20','25'],note:''};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}))throw Error('Fixture');
   const legacy=localStorage.getItem('smartWorkoutUiState_v1'),data=localStorage.getItem('smartWorkoutData');
   const repository=await MeuTreinoIndexedDB.open({name:'nav-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});window.testNavSession=session;MeuTreinoWorkoutUI.attachForAudit(session);return {legacy,data};
  });
  const settled=()=>p.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
  const read=()=>p.evaluate(()=>({values:testNavSession.storage.snapshot().values,ui:readUiState(),revision:testNavSession.revision,legacy:localStorage.getItem('smartWorkoutUiState_v1'),data:localStorage.getItem('smartWorkoutData')}));
  const initial=await read();await p.evaluate(()=>{day='Terça';persistUiState();auditRenderNavigation();});await settled();
  let saved=await read();assert.equal(saved.ui.selectedDay,'Terça');assert.equal(saved.values.smartWorkoutData,initial.values.smartWorkoutData);assert.equal(saved.ui.scrollY,0);
  await p.evaluate(()=>{day='Segunda';persistUiState();day='Quarta';persistUiState();day='Segunda';persistUiState();});await settled();assert.equal((await read()).ui.selectedDay,'Segunda');
  // A foreground operation requested during a navigation write is not lost.
  await p.evaluate(()=>{activeSummaryFilter='muscle';persistUiState();MeuTreinoWorkoutUI.route('renameFicha',{id:state.trainingLibrary.current.id,name:'Ficha navegação'},()=>{});});await settled();assert.equal(await p.evaluate(()=>state.trainingLibrary.current.name),'Ficha navegação');assert.equal((await read()).ui.filter,'muscle');
  await p.evaluate(()=>beginWorkoutEditing());await settled();await p.evaluate(()=>{day='Terça';persistUiState();auditRenderNavigation();});await settled();const edit=await read();assert.equal(edit.ui.draftMode,'edit');assert.equal(edit.ui.selectedDay,'Terça');assert.equal(edit.ui.draftId,await p.evaluate(()=>state.trainingLibrary.current.id));
  await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.originalPut.apply(this,args);this.transaction.abort();return request;};day='Quarta';persistUiState();});
  await p.locator('#auditIndexedDBSaveFailure').waitFor({state:'visible'});assert.equal((await read()).revision,edit.revision);assert.equal((await read()).ui.selectedDay,'Terça');
  await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut;});await p.locator('#auditIndexedDBSaveFailure').getByRole('button',{name:'Tentar novamente'}).click();await settled();assert.equal((await read()).ui.selectedDay,'Quarta');
  const reopened=await p.evaluate(async()=>{const repository=await MeuTreinoIndexedDB.open({name:'nav-ui-audit'});const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});const ui=JSON.parse(session.storage.snapshot().values.smartWorkoutUiState_v1);const result={ui,editing:!!session.confirmed().editRollback,backup:JSON.parse(session.backupPayload().backupSettings.smartWorkoutUiState_v1)};session.close();return result;});
  assert.equal(reopened.editing,true);assert.equal(reopened.ui.selectedDay,'Quarta');assert.deepEqual(reopened.backup,reopened.ui);
  const final=await read();assert.equal(final.legacy,fixture.legacy);assert.equal(final.data,fixture.data);
  console.log(JSON.stringify({engine,realNavigationUI:true,latestNavigation:true,foregroundAction:true,draftDay:true,retry:true,backup:true,reopen:true,legacyUntouched:true}));
 }finally{await navCtx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
