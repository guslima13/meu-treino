// Integrated start, mark, load, finish and recovery with parity against legacy storage.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,backupPayload:prepareBackupPayload,backupImport:prepareBackupImport,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  const raw=localStorage.getItem(K),name='integrated-active-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let opened=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}),session=opened.session;
  const action={targetDay:'Segunda',index:0,set:0};
  const started=await session.start({targetDay:'Segunda'});
  check(started.sessions.Segunda.status==='active','Início confirmado');
  await rejects(()=>session.start({targetDay:'Segunda'}));
  check(session.revision===2,'Início duplicado bloqueado');
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>session.mark({...action,done:true}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(!session.confirmed().weeklyChecks[started.sessions.Segunda.week]?.Segunda_0?.[0]&&session.pending().kind==='workout','Falha preserva marcação anterior');
  const marked=await session.retry();
  check(marked.weeklyChecks[started.sessions.Segunda.week].Segunda_0[0]===true&&marked.sessions.Segunda.performedLoads['integration-a'][0]==='20','Marca e carga realizada');
  const changed=await session.changeLoad({...action,value:'30'});
  check(changed.workouts.Segunda[0].loads[0]==='30'&&changed.sessions.Segunda.performedLoads['integration-a'][0]==='20','Alteração não reescreve carga realizada');
  await session.mark({...action,done:false});
  const again=await session.mark({...action,done:true});
  check(again.sessions.Segunda.performedLoads['integration-a'][0]==='30','Nova marcação usa carga atual');
  await rejects(()=>session.mark({...action,set:999,done:true}));
  check(session.revision===6,'Série inválida não grava');
  // Inject an abort on finalization; the confirmed snapshot must not gain history.
  const beforeFinish=session.confirmed();
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>session.finish({targetDay:'Segunda'}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(auditCanonical138(session.confirmed())===auditCanonical138(beforeFinish),'Falha de finalização preserva histórico');
  const finished=await session.retry();
  check(finished.completedWorkouts.length===1&&finished.completedWorkouts[0].exercises[0].loads.join(',')==='30,','Histórico correto');
  const history=finished.completedWorkouts[0].exercises[0];
  check(JSON.stringify(history.plannedLoads)==='[null,"25"]'&&history.average===30,'Carga prevista separada da média e realizada');
  const exported=session.backupPayload();
  check(exported.appSchema===114,'Schema de backup com novo histórico');
  const roundTrip=session.previewBackup(JSON.stringify(exported)).imported;
  check(auditCanonical138(roundTrip.completedWorkouts[0].exercises[0].plannedLoads)===auditCanonical138(history.plannedLoads),'Backup preserva planejadas');
  const invalid=structuredClone(exported);invalid.completedWorkouts[0].exercises[0].plannedLoads=['30','25'];
  await rejects(()=>session.previewBackup(JSON.stringify(invalid)));
  const old=structuredClone(exported);old.appSchema=113;delete old.completedWorkouts[0].exercises[0].plannedLoads;
  check(!Object.hasOwn(session.previewBackup(JSON.stringify(old)).imported.completedWorkouts[0].exercises[0],'plannedLoads'),'Backup antigo não inventa planejadas');
  session.close();repository=await MeuTreinoIndexedDB.open({name});
  opened=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});session=opened.session;
  check(session.revision===7&&session.confirmed().completedWorkouts.length===1,'Reabertura');
  const actual=session.confirmed();session.close();
  check(localStorage.getItem(K)===raw,'Fonte preservada');
  startWorkout();toggleSet(0,0,true);changeLoad(0,0,'30');toggleSet(0,0,false);toggleSet(0,0,true);finishWorkout();
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  const strip=x=>{const y=structuredClone(x);delete y.id;return y;};
  check(auditCanonical138(strip(expected.completedWorkouts[0]))===auditCanonical138(strip(actual.completedWorkouts[0])),'Paridade do histórico');
  check(auditCanonical138(expected.sessions.Segunda)===auditCanonical138(actual.sessions.Segunda),'Paridade da sessão');
  check(auditCanonical138(expected.weeklyChecks)===auditCanonical138(actual.weeklyChecks),'Paridade da semana');
  return {start:true,mark:true,changeLoad:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
