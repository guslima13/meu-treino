// Backup reminder and capacity alert policy with controlled clock.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,backupPayload:prepareBackupPayload,backupReminderDue,storageAlertPolicy,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  const DAY=86400000,base=Date.now(),raw=localStorage.getItem(K),name='integrated-reminders-test';
  let now=base;rules.now=()=>now;
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  // Fixture: isolate policy from the existing app's first-use timestamp.
  await session.storage.begin({meuTreinoBackupFirstUse:null,meuTreinoLastExport:null,meuTreinoBackupSnooze:null,meuTreinoStorageAlertAt:null,meuTreinoStorageAlertLevelV1:null},'fixture');
  await session.initializeBackupReminder();
  now=base+90*DAY-1;check(!session.reminderDue(),'Antes de 90 dias');
  now++;check(session.reminderDue()&&!session.reminderDue({busy:true}),'Prazo e bloqueio durante atividade');
  await session.postponeBackupReminder();
  now+=7*DAY-1;check(!session.reminderDue(),'Adiar sete dias');
  now++;check(session.reminderDue(),'Lembrete após adiamento');
  const before=session.storage.snapshot();
  check(await session.requestBackupExport(()=>false)===false,'Falha detectada');
  await rejects(()=>session.requestBackupExport(()=>{throw Error('Download indisponível');}));
  check(auditCanonical138(session.storage.snapshot())===auditCanonical138(before)&&session.reminderDue(),'Falha não reinicia prazo');
  check(await session.requestBackupExport(raw=>{const p=JSON.parse(raw);return !!p.workouts&&!Object.hasOwn(p,'futureDraft');}),'Solicitação de exportação');
  check(!session.reminderDue()&&session.storage.snapshot().values.meuTreinoBackupSnooze==null,'Exportação solicitada reinicia prazo');
  const exp=Date.parse(session.storage.snapshot().values.meuTreinoLastExport);
  now=exp+90*DAY;check(session.reminderDue(),'Novo prazo de 90 dias');
  const normal=await session.storageAlert({estimate:{usage:74.99,quota:100}}),attention=await session.storageAlert({estimate:{usage:75,quota:100}});
  check(normal.known&&!normal.due&&attention.due&&attention.snoozeDays===30,'Limite de atenção');
  check(!(await session.storageAlert({estimate:{usage:95,quota:100},busy:true})).due,'Não interromper atividade');
  check(!(await session.storageAlert({estimate:{usage:50,quota:0}})).known,'Estimativa indisponível');
  await session.postponeStorageAlert({usage:75,quota:100});
  check(session.storage.readValue('meuTreinoStorageAlertLevelV1')==='attention','Faixa gravada junto ao adiamento');
  check((await session.storageAlert({estimate:{usage:90,quota:100}})).due,'Escalada imediata após adiar atenção');
  check(!(await session.storageAlert({estimate:{usage:90,quota:100},busy:true})).due,'Escalada não interrompe atividade');
  now+=30*DAY-1;check(!(await session.storageAlert({estimate:{usage:75,quota:100}})).due,'Adiar atenção por 30 dias');
  now++;check((await session.storageAlert({estimate:{usage:90,quota:100}})).due,'Limite crítico');
  await session.postponeStorageAlert({usage:90,quota:100});
  check(session.storage.readValue('meuTreinoStorageAlertLevelV1')==='critical','Faixa crítica gravada');
  now+=DAY-1;check(!(await session.storageAlert({estimate:{usage:90,quota:100}})).due,'Adiar crítico por um dia');
  now++;check((await session.storageAlert({estimate:{usage:90,quota:100}})).due,'Retorno do alerta crítico');
  await session.storage.begin({meuTreinoStorageAlertAt:String(now+30*DAY),meuTreinoStorageAlertLevelV1:null},'fixture-legacy-snooze');
  check(!(await session.storageAlert({estimate:{usage:75,quota:100}})).due,'Prazo antigo de atenção preservado');
  check((await session.storageAlert({estimate:{usage:90,quota:100}})).due,'Prazo antigo sem faixa não suprime crítico');
  const revision=session.revision;session.close();repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  check(session.revision===revision&&Date.parse(session.storage.snapshot().values.meuTreinoLastExport)===exp,'Metadados persistidos');
  check(session.storage.snapshot().values[K]===raw,'Nenhuma exclusão ou alteração de treinos');
  session.close();check(localStorage.getItem(K)===raw,'Fonte preservada');
  return {reminder:true,snooze:true,failedExport:true,capacity:true,unknown:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
