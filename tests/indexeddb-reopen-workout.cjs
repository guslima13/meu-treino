// Integrated cancel, restart, return and recovery with parity against legacy storage.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,cancel:prepareCancelledWorkout,reopen:prepareReopenedWorkout,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  const raw=localStorage.getItem(K),name='integrated-reopen-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const targetDay='Segunda',action={targetDay,index:0,set:0};
  const start=()=>session.start({targetDay});
  const finish=(extra={})=>session.finish({targetDay,...extra});
  const cancel=()=>finish({confirmedCancellation:true});
  const reopen=(kind,extra={})=>session.reopen({targetDay,kind,expectedFinishedAt:session.confirmed().sessions[targetDay].finishedAt,confirmed:true,...extra});
  await start();
  const revision=session.revision;
  await rejects(()=>finish());check(session.revision===revision,'Confirmação de cancelamento obrigatória');
  const empty=await cancel();check(empty.sessions[targetDay].status==='idle'&&empty.completedWorkouts.length===0,'Cancelamento sem registro');
  await start();await session.mark({...action,done:true});
  const first=await finish(),original=structuredClone(first.completedWorkouts[0]);
  check(first.completedWorkouts.length===1,'Primeiro histórico');
  await rejects(()=>reopen('restart',{confirmed:false}));
  await rejects(()=>reopen('restart',{expectedFinishedAt:'2000-01-01T00:00:00Z'}));
  const beforeRestart=session.revision;
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>reopen('restart'));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(session.revision===beforeRestart&&session.confirmed().completedWorkouts[0].id===original.id,'Falha de reinício mantém histórico');
  const restarted=await session.retry();
  check(restarted.sessions[targetDay].status==='active'&&restarted.sessions[targetDay].restartCount===1&&restarted.completedWorkouts.length===0&&restarted.sessions[targetDay].actionRecovery.record.id===original.id,'Reinício protege registro anterior');
  check(!restarted.weeklyChecks[restarted.sessions[targetDay].week]?.Segunda_0?.[0],'Reinício limpa séries');
  const restored=await cancel();
  check(restored.completedWorkouts.length===1&&restored.completedWorkouts[0].id===original.id&&restored.sessions[targetDay].restartCount===1,'Cancelamento restaura histórico sem liberar segundo reinício');
  check(auditCanonical138(restored.completedWorkouts[0])===auditCanonical138(original),'Registro anterior integral');
  await rejects(()=>reopen('restart'));
  const returned=await reopen('return');
  check(returned.sessions[targetDay].status==='active'&&returned.weeklyChecks[returned.sessions[targetDay].week].Segunda_0[0]===true&&returned.sessions[targetDay].performedLoads['integration-a'][0]==='20','Retorno preserva série e carga');
  await session.mark({...action,set:1,done:true});
  const final=await finish();
  check(final.completedWorkouts.length===1&&final.completedWorkouts[0].id===original.id&&final.completedWorkouts[0].exercises[0].completedSets.every(Boolean)&&final.sessions[targetDay].resetExpiresAt===null,'Retorno substitui o mesmo registro');
  const finalRevision=session.revision;
  session.close();repository=await MeuTreinoIndexedDB.open({name});
  ({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  check(session.revision===finalRevision&&session.confirmed().completedWorkouts[0].id===original.id,'Reabertura mantém registro');
  const actual=session.confirmed();session.close();
  // A separate disposable repository tests the automatic cancellation path.
  // The automatic flag is supplied by the existing forgotten-workout scheduler.
  const autoRepo=await MeuTreinoIndexedDB.open({name:'integrated-auto-cancel-test'});
  const auto=(await MeuTreinoStorageSession.open({repository:autoRepo,legacyStorage:localStorage,rules})).session;
  try{
   await auto.start({targetDay});
   const noSeries=await auto.finish({targetDay,automatic:true});
   check(noSeries.sessions[targetDay].status==='idle'&&noSeries.completedWorkouts.length===0,'Cancelamento automático sem registro vazio');
   await auto.start({targetDay});await auto.mark({...action,done:true});
   const firstAuto=await auto.finish({targetDay});
   await auto.reopen({targetDay,kind:'restart',expectedFinishedAt:firstAuto.sessions[targetDay].finishedAt,confirmed:true});
   const recoveredAuto=await auto.finish({targetDay,automatic:true});
   check(recoveredAuto.completedWorkouts.length===1&&recoveredAuto.completedWorkouts[0].id===firstAuto.completedWorkouts[0].id,'Cancelamento automático restaura o mesmo registro');
   check(recoveredAuto.sessions[targetDay].returnExpiresAt===null&&recoveredAuto.sessions[targetDay].resetExpiresAt===null,'Cancelamento automático encerra a janela de retorno');
  }finally{auto.close();}
  check(localStorage.getItem(K)===raw,'Fonte preservada');
  // Execute the actual legacy UI path with the identical operations.
  const confirmCancel=()=>{finishWorkout();const button=document.querySelector('#ruleConfirmation .primary');check(button,'Diálogo de cancelamento');button.onclick();};
  startWorkout();confirmCancel();startWorkout();toggleSet(0,0,true);finishWorkout();
  resetDay();confirmResetDay();confirmCancel();returnDay();confirmResetDay();toggleSet(0,1,true);finishWorkout();document.querySelector('#ruleConfirmation[data-workout-completion] .primary')?.click();
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  const strip=x=>{const y=structuredClone(x);delete y.id;return y;};
  check(expected.completedWorkouts.length===1,'Legado tem um registro');
  check(auditCanonical138(strip(expected.completedWorkouts[0]))===auditCanonical138(strip(actual.completedWorkouts[0])),'Paridade de histórico');
  check(auditCanonical138(expected.sessions[targetDay])===auditCanonical138(actual.sessions[targetDay]),'Paridade da sessão');
  check(auditCanonical138(expected.weeklyChecks)===auditCanonical138(actual.weeklyChecks),'Paridade das séries');
  return {cancel:true,automaticCancel:true,restart:true,return:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
