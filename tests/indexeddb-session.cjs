// First integrated domain path: migrate an actual legacy active workout,
 // finish via the same rule used by the application, commit to IndexedDB.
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
 const result=await p.evaluate(async()=>{
  const K='smartWorkoutData',R='smartWorkoutRecoveryV2',D='smartWorkoutFutureDraftV1',P='smartWorkoutProfileV1';
  const check=(v,msg)=>{if(!v)throw Error(msg);};
  const rejects=async(fn)=>{try{await fn();}catch(e){return e;}throw Error('Esperava falha');};
  const rules=MeuTreinoAppRules.create();
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  startWorkout();toggleSet(0,0,true);
  const raw=localStorage.getItem(K);check(JSON.parse(raw).sessions.Segunda.status==='active','Treino real em andamento');
  const name='integrated-session-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let opened=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}),session=opened.session;
  check(opened.created&&session.confirmed().sessions.Segunda.status==='active','Migração real');
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>session.finish({targetDay:'Segunda'}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(session.confirmed().sessions.Segunda.status==='active'&&session.pending().kind==='workout'&&localStorage.getItem(K)===raw,'Falha sem confirmação falsa');
  const result=await session.retry();check(result.sessions.Segunda.status==='finished'&&result.completedWorkouts.length===1,'Finalização após retry');
  check(result.completedWorkouts[0].exercises[0].completedSets.join(',')==='true,false'&&result.completedWorkouts[0].exercises[0].loads.join(',')==='20,','Séries e cargas');
  const committed=await repository.read();
  check(JSON.parse(committed.values[R]).sessions.Segunda.status==='active','Cópia anterior');
  const indexedRaw=JSON.parse(committed.values[K]);
  await rejects(()=>session.finish({targetDay:'Segunda'}));check(session.confirmed().completedWorkouts.length===1,'Sem duplicidade');
  session.close();repository=await MeuTreinoIndexedDB.open({name});
  opened=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});session=opened.session;
  check(!opened.created&&session.confirmed().completedWorkouts.length===1&&session.revision===2,'Reabertura sem voltar ao legado');
  const reopenedState=session.confirmed();
  session.close();
  check(localStorage.getItem(K)===raw,'Fonte legada intocada');
  // Compare against the actual current application's synchronous path.
  finishWorkout();
  const legacyRaw=JSON.parse(localStorage.getItem(K));
  const strip=x=>{const y=structuredClone(x);delete y.id;return y;};
  // Compare the exact stored record on both sides first. The only independent
  // value is the newly generated workout ID. Canonicalization ignores key order,
  // not fields, types or values. Then compare the hydrated records separately:
  // normalizeState adds evolutionAttributesSnapshot when reopening a history.
  const compare=(expected,actual,label)=>{
   const a=strip(expected),b=strip(actual);
   check(auditCanonical138(a)===auditCanonical138(b),label+' | esperado='+JSON.stringify(a)+' | obtido='+JSON.stringify(b));
  };
  compare(legacyRaw.completedWorkouts[0],indexedRaw.completedWorkouts[0],'Paridade do registro gravado');
  const normalizedLegacy=normalizeState(structuredClone(legacyRaw));
  compare(normalizedLegacy.completedWorkouts[0],result.completedWorkouts[0],'Paridade do registro hidratado');
  compare(normalizedLegacy.completedWorkouts[0],reopenedState.completedWorkouts[0],'Paridade do registro reaberto');
  check(auditCanonical138(result.completedWorkouts[0].exercises[0].evolutionAttributesSnapshot)===auditCanonical138({muscle:'Peitoral',equipment:'Barra',execution:'Bilateral'}),'Atributos históricos preservados');
  check(state.sessions.Segunda.status===result.sessions.Segunda.status&&state.sessions.Segunda.returnExpiresAt===result.sessions.Segunda.returnExpiresAt,'Paridade janela de retorno');
  return {migration:true,finish:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);
 // Verify the real bootstrap never starts the legacy runtime over a
 // migrated default database, without injecting modules into the page.
 const baseline=await p.evaluate(async()=>{
  const repository=await MeuTreinoIndexedDB.open();
  const rules=MeuTreinoAppRules.create();
  const {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const snapshot=session.storage.snapshot(),legacy=localStorage.getItem('smartWorkoutData');
  session.close();return {snapshot,legacy};
 });
 await p.reload();
 await p.locator('#mtSessionMessage').filter({hasText:'A abertura no modo anterior foi bloqueada'}).waitFor({state:'visible',timeout:15000});
 assert.equal(await p.locator('#mtSessionGate').isVisible(),true);
 const after=await p.evaluate(async()=>{
  const repository=await MeuTreinoIndexedDB.open();
  try{return {snapshot:await repository.read(),legacy:localStorage.getItem('smartWorkoutData'),legacyStarted:typeof state!=='undefined'};}finally{repository.close();}
 });
 assert.equal(after.legacyStarted,false);
 assert.deepEqual(after.snapshot,baseline.snapshot);
 assert.equal(after.legacy,baseline.legacy);
 console.log(JSON.stringify({engine,...result,realBuild:true,startupProtection:true}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
