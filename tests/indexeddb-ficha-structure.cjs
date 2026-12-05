// Structural exercise changes, catalog deletion, history and adjustments.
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
 for(const name of ['indexeddb','migration','workout-storage','session'])await p.addScriptTag({path:path.join(root,'src/storage',name+'.js')});
 const result=await p.evaluate(async()=>{
  const K='smartWorkoutData',R='smartWorkoutRecoveryV2',D='smartWorkoutFutureDraftV1',P='smartWorkoutProfileV1';
  const check=(v,msg)=>{if(!v)throw Error(msg);};
  const rejects=async(fn)=>{try{await fn();}catch(e){return e;}throw Error('Esperava falha');};
  const rules={
   classifyWorkout(x){if(!isValidWorkoutData(x))return 'invalid';try{auditDeduplicate138(x);}catch{return 'conflict';}try{const y=normalizeState(x);return isValidWorkoutData(y)&&!auditIntegrity138(y).length?'valid':'conflict';}catch{return 'invalid';}},
   validateMetadata(v){try{if(v[P]!=null)validateBackupProfile(JSON.parse(v[P]));validateBackupSettings(Object.fromEntries(backupSettingKeys().map(k=>[k,v[k]??null])));if(v[D]!=null){const o=JSON.parse(v[D]);if(!o||typeof o.generation!=='string'||!Object.hasOwn(o,'draft'))return false;if(v[K]!=null){const x=normalizeState(JSON.parse(v[K]));if(o.generation===x.auditDraftGeneration138&&!auditDraftValid138(x,o.draft))return false;}}return true;}catch{return false;}},
   validateWorkout:x=>isValidWorkoutData(x)&&!auditIntegrity138(x).length,
   validateDraft:(x,d)=>auditDraftValid138(x,d),newGeneration:()=>newExerciseId('draft-base'),
   fresh:()=>freshWorkoutState(),normalize:x=>normalizeState(x),isOpen:isWorkoutOpenStatus,
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,replaceCard:prepareFichaReplace,swapCards:prepareFichaSwap,deleteCard:prepareFichaDelete,moveCard:prepareFichaMove,reorderCards:prepareFichaReorder,deleteCatalogExercise:prepareCatalogDelete,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{
   const base={muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};
   x.exerciseCatalog=['a','b','c','d'].map(id=>({...base,id:'integration-'+id,name:'Exercício '+id}));
   x.workouts=Object.fromEntries(days.map(d=>[d,[]]));
   x.workouts.Segunda=x.exerciseCatalog.slice(0,2).map(e=>structuredClone(e));
   x.workouts.Terça=[structuredClone(x.exerciseCatalog[2])];
   x.selectedDay=day;delete x.emptyNewLibrary;
   x.futureAdjustments=[{id:'note-b',ficha:x.trainingLibrary.current.id,exerciseId:'integration-b',day:null,text:'Ajuste do exercício B',done:false}];
  }),'Preparação da ficha');
  startWorkout();toggleSet(1,0,true);finishWorkout();
  const history=state.completedWorkouts[0].id;
  state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;check(save(),'Expirar janela da fixture');
  const raw=localStorage.getItem(K),name='integrated-structure-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const mode=(action,extra={})=>session.fichaMode({action,confirmed:true,...extra});
  const op=(action,extra)=>session.fichaStructure({action,confirmed:true,selectedDay:'Segunda',...extra});
  const signature=exerciseVariationSignature(state.exerciseCatalog.find(e=>e.id==='integration-b'));
  const removeB=()=>session.deleteCatalogExercise({signature,confirmed:true});
  const ids=(x,d)=>x.workouts[d].map(e=>e.id).join(',');
  await rejects(()=>op('reorder',{targetDay:'Segunda',index:0,toIndex:1}));
  await mode('begin-edit');
  await rejects(()=>removeB());
  await rejects(()=>op('replace',{targetDay:'Segunda',index:0,exerciseId:'integration-c'}));
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);this.transaction.abort();return req;};
  try{await rejects(()=>op('reorder',{targetDay:'Segunda',index:0,toIndex:1}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(ids(session.confirmed(),'Segunda')==='integration-a,integration-b','Falha mantém ordem');
  const reordered=await session.retry();
  check(ids(reordered,'Segunda')==='integration-b,integration-a'&&reordered.weeklyChecks[weekKey()].Segunda_0[0]===true,'Séries acompanham reordenação');
  await op('move',{sourceDay:'Segunda',targetDay:'Terça',index:0});
  check(ids(session.confirmed(),'Segunda')==='integration-a'&&ids(session.confirmed(),'Terça')==='integration-c,integration-b','Movimentação');
  await rejects(()=>op('delete',{targetDay:'Segunda',index:0}));
  await op('swap',{targetDay:'Segunda',index:0,sourceDay:'Terça',sourceIndex:0});
  await op('replace',{targetDay:'Terça',index:1,exerciseId:'integration-d'});
  await op('delete',{targetDay:'Terça',index:1});
  check(ids(session.confirmed(),'Segunda')==='integration-c'&&ids(session.confirmed(),'Terça')==='integration-a','Troca, substituição e exclusão');
  check(session.confirmed().futureAdjustments.some(t=>t.id==='note-b'),'Ajuste protegido durante edição');
  await rejects(()=>removeB()); // still in recoverable ficha
  await rejects(()=>mode('finish-edit'));
  const finished=await mode('finish-edit',{confirmedLoss:true});
  check(!finished.futureAdjustments.some(t=>t.id==='note-b'),'Ajuste removido só após confirmação');
  await removeB();
  const final=session.confirmed();
  check(!final.exerciseCatalog.some(e=>e.id==='integration-b')&&final.exerciseIdentity.retired[signature]==='integration-b','Identidade preservada');
  check(final.completedWorkouts.some(w=>w.id===history&&w.exercises.some(e=>e.exerciseId==='integration-b')),'Histórico preservado');
  const revision=session.revision;session.close();
  repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  const actual=session.confirmed();check(session.revision===revision,'Reabertura');session.close();
  check(localStorage.getItem(K)===raw,'Fonte preservada');
  // Compare the same shared operations with the original save and UI mode handlers.
  beginWorkoutEditing();moveExerciseToPosition(0,1);
  openMoveDayDialog(0);moveExerciseToDay('Terça');
  pendingDirectExerciseSwap={targetDay:'Segunda',targetIndex:0,sourceDay:'Terça',sourceIndex:0};confirmDirectExerciseSwap();
  day='Terça';window.exerciseReplacementTarget=1;window.exerciseReplacementCatalog=[state.exerciseCatalog.find(e=>e.id==='integration-d')];chooseReplacement(0);
  deleteExercise(1);confirmDeleteExercise();day='Segunda';
  concludeWorkoutEditing(true);performDeleteExerciseFromGlobalCatalog(signature,'Exercício b');
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  const eqFull=(a,b,label)=>check(auditCanonical138(a)===auditCanonical138(b),label+' esperado='+JSON.stringify(a)+' obtido='+JSON.stringify(b));
  eqFull(expected.workouts,actual.workouts,'Paridade ficha');
  eqFull(expected.exerciseCatalog,actual.exerciseCatalog,'Paridade catálogo');
  eqFull(expected.completedWorkouts,actual.completedWorkouts,'Paridade histórico');
  eqFull(expected.futureAdjustments,actual.futureAdjustments,'Paridade ajustes');
  eqFull(expected.exerciseIdentity,actual.exerciseIdentity,'Paridade identidade');
  return {reorder:true,move:true,swap:true,replace:true,delete:true,history:true,adjustments:true,rollback:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
