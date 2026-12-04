// Construction and editing modes: confirmation, cancellation, isolation, rollback and parity.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  const raw=localStorage.getItem(K),name='integrated-ficha-modes-test',firstId=state.trainingLibrary.current.id;
  const repo1=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository:repo1,legacyStorage:localStorage,rules});
  const mode=(action,extra={})=>session.fichaMode({action,confirmed:true,...extra});
  const newFicha=()=>session.libraryAction({action:'new',confirmed:true,selectedDay:'Segunda'});
  const card=(exercise,extra={})=>session.editCard({targetDay:'Segunda',exercise,confirmed:true,...extra});
  const getMaster=()=>structuredClone(session.confirmed().exerciseCatalog.find(e=>e.id==='integration-a'));
  const eqFull=(a,b,label)=>check(auditCanonical138(a)===auditCanonical138(b),label+' esperado='+JSON.stringify(a)+' obtido='+JSON.stringify(b));
  const originalPut=IDBObjectStore.prototype.put;
  const abort=async fn=>{IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);this.transaction.abort();return req;};try{await rejects(fn);}finally{IDBObjectStore.prototype.put=originalPut;}};
  await newFicha();
  await rejects(()=>mode('finish-build')); // Cannot conclude an empty ficha.
  const buildingMaster=getMaster(),draft={...buildingMaster,note:'Rascunho de construção',sets:3,loads:['20','25','30']};
  await card(draft,{adding:true});await rejects(()=>card(draft,{adding:true}));
  check(session.confirmed().exerciseCatalog[0].note===''&&session.confirmed().workouts.Segunda[0].note===draft.note,'Catálogo separado do rascunho');
  await abort(()=>mode('cancel-build'));
  check(session.confirmed().buildMode&&session.confirmed().buildRollback.current.id===firstId,'Falha de cancelamento não elimina proteção');
  const cancelled=await session.retry();
  check(!cancelled.buildMode&&cancelled.trainingLibrary.current.id===firstId&&cancelled.workouts.Segunda[0].note==='','Cancelamento recupera a ficha original');
  await newFicha();await card(draft,{adding:true});
  await abort(()=>mode('finish-build'));
  check(session.confirmed().buildMode&&session.confirmed().exerciseCatalog[0].note==='','Falha não confirma catálogo nem conclusão');
  const built=await session.retry(),secondId=built.trainingLibrary.current.id;
  check(!built.buildMode&&secondId!==firstId&&built.trainingLibrary.archived.some(t=>t.id===firstId)&&built.exerciseCatalog[0].note===draft.note,'Conclusão arquiva e confirma catálogo');
  await mode('begin-edit');await card({...getMaster(),note:'Edição a cancelar',sets:2,loads:['20','25']},{index:0});
  await rejects(()=>mode('cancel-edit',{confirmed:false}));
  await mode('cancel-edit');
  check(!session.confirmed().editRollback&&session.confirmed().workouts.Segunda[0].note===draft.note&&session.confirmed().exerciseCatalog[0].note===draft.note,'Cancelamento da edição preserva ficha e catálogo');
  await mode('begin-edit');
  await card({...getMaster(),note:'Edição definitiva',sets:2,loads:['21','26']},{index:0});
  await abort(()=>mode('finish-edit'));
  check(session.confirmed().editRollback&&session.confirmed().exerciseCatalog[0].note===draft.note,'Falha de conclusão mantém edição e catálogo anterior');
  await session.retry();
  const revision=session.revision;session.close();
  const repo2=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository:repo2,legacyStorage:localStorage,rules}));
  const actual=session.confirmed();check(session.revision===revision&&!actual.editRollback&&!actual.buildMode&&actual.exerciseCatalog[0].note==='Edição definitiva','Reabertura após edição');
  session.close();check(localStorage.getItem(K)===raw,'Fonte legada intacta');
  // Use the shared card rule and the actual legacy save and mode handlers.
  const legacyCard=(exercise,options)=>{prepareFichaCard(state,'Segunda',exercise,options);check(save('card'),'Gravar card no legado');};
  const legacyNew=()=>{requestLibrary('new');confirmLibraryAction();};
  legacyNew();legacyCard(draft,{adding:true});cancelBuild();
  legacyNew();legacyCard(draft,{adding:true});concludeBuild();
  beginWorkoutEditing();legacyCard({...draft,note:'Edição a cancelar',sets:2,loads:['20','25']},{index:0});restoreWorkoutEditing();
  beginWorkoutEditing();legacyCard({...draft,note:'Edição definitiva',sets:2,loads:['21','26']},{index:0});concludeWorkoutEditing();
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  eqFull(expected.workouts,actual.workouts,'Paridade ficha');
  eqFull(expected.exerciseCatalog,actual.exerciseCatalog,'Paridade catálogo');
  eqFull(expected.trainingLibrary,actual.trainingLibrary,'Paridade biblioteca');
  eqFull(expected.completedWorkouts,actual.completedWorkouts,'Paridade histórico');
  return {buildCancel:true,buildFinish:true,editCancel:true,editFinish:true,card:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
