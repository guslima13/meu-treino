// Explicit history cleanup, retention boundary and atomic recovery copy.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,backupPayload:prepareBackupPayload,backupReminderDue,storageAlertPolicy,historyCleanupPlan,protectedSession:s=>actionDeadline(s)>Date.now(),prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  startWorkout();toggleSet(0,0,true);finishWorkout();
  state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;check(save(),'Expirar janela');
  check(futureCommit(x=>{
   const sample=x.completedWorkouts[0];
   for(const date of ['2026-05-25','2026-06-01','2026-07-06']){const cal=captureWorkoutCalendar(new Date(date+'T12:00:00Z'));(x.performanceDays114||={})[date]={trainingId:x.trainingLibrary.current.id,trainingName:x.trainingLibrary.current.name,planned:true,calendar:cal};}
   for(const [id,week,date] of [['old-record','2026-05-24','2026-05-25'],['cross-record','2026-05-31','2026-06-01'],['recent-record','2026-07-05','2026-07-06']]){
    x.completedWorkouts.push({...structuredClone(sample),calendar:undefined,id,week,startedAt:date+'T10:00:00.000Z',finishedAt:date+'T10:30:00.000Z',durationMs:1800000});
    x.weeklyChecks[week]={'Segunda_0':[true,false]};
   }
  }),'Preparação de histórico antigo');
  const raw=localStorage.getItem(K),name='integrated-cleanup-test',estimate={usage:80,quota:100};
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const before=session.confirmed(),preview=session.previewHistoryCleanup();
  check(preview.cutoff==='2026-06-01'&&preview.removed.workouts===1&&preview.removed.performanceDays===1&&preview.removed.checkWeeks>=1&&preview.estimatedBytes>0,'Prévia indica período, contagem e tamanho');
  const cleanup=(extra={})=>session.cleanupHistory({expectedRevision:preview.revision,expectedCutoff:preview.cutoff,confirmed:true,estimate,...extra});
  await rejects(()=>cleanup({confirmed:false}));
  await rejects(()=>cleanup({expectedRevision:preview.revision-1}));
  await rejects(()=>cleanup({expectedCutoff:'2026-05-01'}));
  await rejects(()=>cleanup({estimate:{usage:20,quota:100}}));
  const snapshot=session.storage.snapshot(),put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=put.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>cleanup());}finally{IDBObjectStore.prototype.put=put;}
  check(auditCanonical138(session.storage.snapshot())===auditCanonical138(snapshot),'Falha não altera base nem cópia');
  await session.retry();
  const final=session.confirmed(),values=session.storage.snapshot().values;
  check(!final.completedWorkouts.some(w=>w.id==='old-record')&&final.completedWorkouts.some(w=>w.id==='cross-record'),'Semana de transição preservada');
  check(!final.weeklyChecks['2026-05-24']&&final.weeklyChecks['2026-05-31'],'Marcações de transição preservadas');
  for(const key of ['workouts','exerciseCatalog','loadHistory','trainingLibrary','futureAdjustments'])check(auditCanonical138(final[key])===auditCanonical138(before[key]),'Preservação '+key);
  check(values[K]===values[R]&&!values.smartWorkoutUndoHistory,'Cópia atualizada atomicamente');
  check(!final.performanceDays114['2026-05-25']&&final.performanceDays114['2026-06-01']&&final.performanceDays114['2026-07-06'],'Planejamento diário acompanha retenção');
  check(!JSON.parse(values[R]).performanceDays114['2026-05-25'],'Cópia de recuperação sem planejamento excluído');
  check(!JSON.parse(values[K]).completedWorkouts.some(w=>w.id==='old-record')&&!JSON.parse(values[R]).completedWorkouts.some(w=>w.id==='old-record'),'Cargas planejadas purgadas junto com registro');
  check(final.completedWorkouts.every(w=>JSON.stringify(w.exercises[0].plannedLoads)==='[null,"25"]'),'Planejadas dos registros retidos intactas');
  const revision=session.revision;session.close();repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  check(session.revision===revision&&!session.confirmed().completedWorkouts.some(w=>w.id==='old-record'),'Reabertura não restaura excluídos');
  check(session.previewHistoryCleanup().count===0,'Sem registros restantes elegíveis');
  session.close();check(localStorage.getItem(K)===raw,'Fonte legada preservada na auditoria');
  return {preview:true,confirmation:true,capacity:true,transition:true,loads:true,rollback:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
