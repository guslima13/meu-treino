// First integrated domain path: migrate an actual legacy active workout,
 // finish via the same rule used by the application, commit to IndexedDB.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await playwright[engine].launch();
 const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'UTC'});
 try{
 const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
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
   finish:prepareFinishedWorkout,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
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
  check(JSON.parse((await repository.read()).values[R]).sessions.Segunda.status==='active','Cópia anterior');
  await rejects(()=>session.finish({targetDay:'Segunda'}));check(session.confirmed().completedWorkouts.length===1,'Sem duplicidade');
  session.close();repository=await MeuTreinoIndexedDB.open({name});
  opened=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});session=opened.session;
  check(!opened.created&&session.confirmed().completedWorkouts.length===1&&session.revision===2,'Reabertura sem voltar ao legado');
  session.close();
  check(localStorage.getItem(K)===raw,'Fonte legada intocada');
  // Compare against the actual current application's synchronous path.
  finishWorkout();
  const expected=state.completedWorkouts[0],actual=result.completedWorkouts[0];
  const strip=x=>{const y=structuredClone(x);delete y.id;return y;};
  check(JSON.stringify(strip(expected))===JSON.stringify(strip(actual)),'Paridade da regra de finalização');
  check(state.sessions.Segunda.status===result.sessions.Segunda.status&&state.sessions.Segunda.returnExpiresAt===result.sessions.Segunda.returnExpiresAt,'Paridade janela de retorno');
  return {migration:true,finish:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
