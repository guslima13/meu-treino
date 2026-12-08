// Backup validation and atomic restore.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,currentFutureTarget:(x,t)=>futureCurrent(x)?.meta.id===t.ficha&&futureTargetValid(x,t),backupPayload:prepareBackupPayload,backupImport:prepareBackupImport,backupRestore:prepareBackupRestore,protectedSession:s=>actionDeadline(s)>Date.now(),prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  const raw=localStorage.getItem(K),name='integrated-backup-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const original=session.confirmed(),revision0=session.revision;
  const draft={ficha:original.trainingLibrary.current.id,exerciseId:'integration-a',day:null,id:null,text:'Rascunho local'};
  await session.protectFutureDraft(draft);
  const exported=JSON.parse(JSON.stringify(session.backupPayload()));
  check(!Object.hasOwn(exported,'futureDraft')&&!Object.hasOwn(exported,'auditDraftGeneration138'),'Exportação sem rascunho');
  const old=structuredClone(exported);delete old.appSchema;delete old.backupProfile;delete old.backupSettings;delete old.futureAdjustments;
  check(session.previewBackup(JSON.stringify(old)).imported.appSchema===114,'Backup anterior sem campos opcionais');
  await rejects(()=>session.previewBackup('{'));
  await rejects(()=>session.previewBackup(JSON.stringify({...exported,appSchema:999})));
  const beforeMalformed=session.storage.snapshot();
  for(const appSchema of [null,true,false,{},[],'','114x','NaN','115',-1,113.5,'113.5']){
   const raw=JSON.stringify({...exported,appSchema});
   await rejects(()=>session.previewBackup(raw));
   await rejects(()=>session.restoreBackup({raw,choices:{profile:true,layout:true,future:true},expectedRevision:session.revision,confirmed:true}));
   check(auditCanonical138(session.storage.snapshot())===auditCanonical138(beforeMalformed),'Versão inválida não altera dados');
  }
  check(session.previewBackup(JSON.stringify({...old,appSchema:'112'})).imported.appSchema===114,'Versão histórica numérica em texto compatível');
  const target=structuredClone(exported);
  target.workouts.Segunda[0].loads=['30','35'];target.exerciseCatalog[0].loads=['30','35'];
  const hist={id:'restore-history-114',trainingId:original.trainingLibrary.current.id,trainingName:original.trainingLibrary.current.name,day:'Segunda',week:'2026-11-29',startedAt:'2026-11-30T10:00:00.000Z',finishedAt:'2026-11-30T10:30:00.000Z',durationMs:1800000,exercises:[{exerciseId:'integration-a',exerciseName:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',measureUnit123:'kg',completedSets:[true,false],loads:['20',''],plannedLoads:[null,'25'],average:20}]};
  target.completedWorkouts=[hist];
  const evidenceCalendar=captureWorkoutCalendar(new Date('2026-12-01T12:00:00Z'));
  target.performanceDays114={'2026-12-01':{trainingId:original.trainingLibrary.current.id,trainingName:original.trainingLibrary.current.name,planned:true,calendar:evidenceCalendar}};
  const malformed=structuredClone(target);malformed.performanceDays114['2026-12-01'].planned='true';await rejects(()=>session.previewBackup(JSON.stringify(malformed)));
  const wrongDate=structuredClone(target);wrongDate.performanceDays114['2026-12-01'].calendar.date='2026-12-02';await rejects(()=>session.previewBackup(JSON.stringify(wrongDate)));
  target.futureAdjustments=[{id:'backup-note',ficha:original.trainingLibrary.current.id,exerciseId:'integration-a',day:null,text:'Ajuste do backup',done:false}];
  target.backupProfile={profileName:'Teste',profileBirth:'01/01/1990',profileHeight:'1,70',profileWeight:'70'};
  target.backupSettings.smartWorkoutUiState_v1=JSON.stringify({selectedDay:'Terça'});
  const input=JSON.stringify(target);
  const restore=(choices,revision=session.revision)=>session.restoreBackup({raw:input,choices,expectedRevision:revision,confirmed:true});
  await rejects(()=>restore({future:true},revision0));
  await rejects(()=>session.restoreBackup({raw:input,choices:{},expectedRevision:session.revision}));
  const todayCalendar=captureWorkoutCalendar(new Date());
  const expectedEvidence={...target.performanceDays114,[todayCalendar.date]:{trainingId:original.trainingLibrary.current.id,trainingName:original.trainingLibrary.current.name,planned:false,calendar:todayCalendar}};
  check(todayCalendar.date==='2026-12-03','Data civil fixa da observação atual');
  const before=session.storage.snapshot(),originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);this.transaction.abort();return req;};
  try{await rejects(()=>restore({future:true,layout:true,profile:true}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(auditCanonical138(session.storage.snapshot())===auditCanonical138(before),'Falha mantém todos os valores');
  check(session.confirmed().futureDraft.text===draft.text,'Falha preserva rascunho');
  await session.retry();
  const after=session.storage.snapshot(),confirmed=session.confirmed();
  check(confirmed.workouts.Segunda[0].loads[0]==='30'&&confirmed.futureAdjustments[0].text==='Ajuste do backup','Dados restaurados');
  check(auditCanonical138(confirmed.performanceDays114)===auditCanonical138(expectedEvidence),'Planejamento diário restaurado sem preencher lacunas históricas; apenas observação de hoje');
  check(JSON.stringify(confirmed.completedWorkouts[0].exercises[0].plannedLoads)==='[null,"25"]'&&confirmed.completedWorkouts[0].exercises[0].average===20,'Restauração efetiva preserva carga planejada separada');
  check(JSON.parse(after.values[P]).profileName==='Teste'&&JSON.parse(after.values.smartWorkoutUiState_v1).selectedDay==='Terça','Perfil e interface restaurados');
  check(after.values[R]===before.values[K]&&!confirmed.futureDraft&&!after.values[D]&&!after.values.smartWorkoutImportJournalV2,'Recuperação e limpeza atômicas');
  const revision=session.revision;session.close();repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  check(session.revision===revision&&session.confirmed().futureAdjustments[0].text==='Ajuste do backup','Reabrir restauração');
  check(auditCanonical138(session.confirmed().performanceDays114)===auditCanonical138(expectedEvidence),'Planejamento diário após reabertura');
  check(JSON.stringify(session.confirmed().completedWorkouts[0].exercises[0].plannedLoads)==='[null,"25"]','Planejadas duráveis após reabertura');
  const second=structuredClone(target);second.futureAdjustments[0].text='Não substituir';second.backupProfile.profileName='Outro';second.backupSettings.smartWorkoutUiState_v1=JSON.stringify({selectedDay:'Quarta'});
  await session.restoreBackup({raw:JSON.stringify(second),choices:{future:false,layout:false,profile:false},expectedRevision:session.revision,confirmed:true});
  const actual=session.confirmed(),metadata=session.storage.snapshot().values;
  check(actual.futureAdjustments[0].text==='Ajuste do backup'&&JSON.parse(metadata[P]).profileName==='Teste'&&JSON.parse(metadata.smartWorkoutUiState_v1).selectedDay==='Terça','Opções respeitadas');
  const legacy=prepareBackupRestore(prepareBackupImport(input),original,{future:true,layout:true,profile:true});
  check(auditCanonical138(legacy.imported.workouts)===auditCanonical138(confirmed.workouts),'Paridade ficha');
  check(auditCanonical138(legacy.imported.futureAdjustments)===auditCanonical138(confirmed.futureAdjustments),'Paridade ajustes');
  const emergency=structuredClone(target);emergency.futureDraft={ficha:original.trainingLibrary.current.id,exerciseId:'integration-a',day:null,id:'backup-note',text:'Rascunho emergencial'};
  await session.restoreBackup({raw:JSON.stringify(emergency),choices:{future:true},expectedRevision:session.revision,confirmed:true});
  check(session.confirmed().futureDraft?.text==='Rascunho emergencial','Rascunho de backup emergencial restaurado');
  session.close();repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  check(session.confirmed().futureDraft?.text==='Rascunho emergencial','Rascunho emergencial após reabertura');
  session.close();check(localStorage.getItem(K)===raw,'Fonte preservada');
  return {export:true,legacy:true,invalid:true,newer:true,restore:true,choices:true,rollback:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
