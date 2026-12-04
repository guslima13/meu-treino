// Catalog registration and archived ficha operations with rollback and legacy parity.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação da ficha');
  // Seed two actual fichas through the current application's workflow.
  startWorkout();toggleSet(0,0,true);finishWorkout();
  const firstId=state.trainingLibrary.current.id,historyId=state.completedWorkouts[0].id;
  // Fixture only: expire the existing post-finish grace period before changing fichas.
  state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;check(save(),'Expirar janela da fixture');
  requestLibrary('new');confirmLibraryAction();check(state.buildMode,'Criar segunda ficha');
  check(futureCommit(x=>{x.workouts.Terça=[structuredClone(x.exerciseCatalog.find(e=>e.id==='integration-a'))];}),'Exercício da segunda ficha');
  concludeBuild();check(!state.buildMode&&state.trainingLibrary.archived.some(t=>t.id===firstId),'Arquivar primeira ficha');
  const secondId=state.trainingLibrary.current.id,raw=localStorage.getItem(K),name='integrated-library-test';
  const exercise={name:'Remada integração',muscle:'-',equipment:'-',execution:'-',grip:'-'};
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const library=(action,id=null,extra={})=>session.libraryAction({action,id,confirmed:true,...extra});
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>session.registerExercise({exercise}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(!session.confirmed().exerciseCatalog.some(e=>e.name===exercise.name),'Cadastro não confirmado após falha');
  const registered=await session.retry(),entry=registered.exerciseCatalog.find(e=>e.name===exercise.name);
  check(entry&&registered.newExercisePickerSignatures.includes(exerciseVariationSignature(entry)),'Novo exercício e marcador');
  const rev=session.revision;await rejects(()=>session.registerExercise({exercise}));check(session.revision===rev,'Duplicidade bloqueada');
  await rejects(()=>library('activate',firstId,{confirmed:false}));
  IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
  try{await rejects(()=>library('activate',firstId));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(session.confirmed().trainingLibrary.current.id===secondId,'Falha mantém ficha ativa');
  const activated=await session.retry();
  check(activated.trainingLibrary.current.id===firstId&&activated.workouts.Segunda[0].id==='integration-a'&&activated.trainingLibrary.archived.some(t=>t.id===secondId),'Reativação com vínculo original');
  check(activated.completedWorkouts.some(w=>w.id===historyId),'Histórico preservado na reativação');
  await rejects(()=>library('delete',firstId));
  const deleted=await library('delete',secondId);
  check(!deleted.trainingLibrary.archived.some(t=>t.id===secondId)&&deleted.completedWorkouts.some(w=>w.id===historyId),'Exclusão de ficha preserva histórico');
  const built=await library('new');
  check(built.buildMode&&built.buildRollback.current.id===firstId&&built.buildRollback.snapshot.workouts.Segunda[0].id==='integration-a'&&days.every(d=>built.workouts[d].length===0),'Construção protege ficha anterior');
  const finalRevision=session.revision;session.close();
  repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));
  const actual=session.confirmed();check(session.revision===finalRevision&&actual.buildMode&&actual.buildRollback.current.id===firstId,'Reabertura preserva construção');
  session.close();check(localStorage.getItem(K)===raw,'Legado preservado');
  openExerciseVariation(exercise.name);saveExerciseVariation();
  check(state.exerciseCatalog.some(e=>e.name===exercise.name),'Cadastro pela interface original');
  requestLibrary('activate',firstId);confirmLibraryAction();requestLibrary('delete',secondId);confirmLibraryAction();requestLibrary('new');confirmLibraryAction();
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  // Report precise differences without weakening the equality assertion.
  const differences=(a,b,path='
  compare(expected.trainingLibrary,actual.trainingLibrary,'Paridade de fichas');
  compare(expected.buildRollback.snapshot,actual.buildRollback.snapshot,'Paridade do snapshot');
  compare(expected.completedWorkouts,actual.completedWorkouts,'Paridade do histórico');
  const strip=e=>{const v=structuredClone(e);delete v.id;return v;};
  compare(strip(expected.exerciseCatalog.find(e=>e.name===exercise.name)),strip(actual.exerciseCatalog.find(e=>e.name===exercise.name)),'Paridade do cadastro');
  return {registration:true,duplicate:true,activation:true,deletion:true,construction:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
,out=[])=>{
   if(auditCanonical138(a)===auditCanonical138(b))return out;
   if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
     if(!Object.hasOwn(a,key)||!Object.hasOwn(b,key))out.push({path:path+'.'+key,expected:a[key],actual:b[key],missing:!Object.hasOwn(a,key)?'expected':'actual'});
     else differences(a[key],b[key],path+'.'+key,out);
    }
   }else out.push({path,expected:a,actual:b});
   return out;
  };
  const compare=(a,b,label)=>check(auditCanonical138(a)===auditCanonical138(b),label+' | '+JSON.stringify(differences(a,b).slice(0,30)));
  compare(expected.trainingLibrary,actual.trainingLibrary,'Paridade de fichas');
  compare(expected.buildRollback.snapshot,actual.buildRollback.snapshot,'Paridade do snapshot');
  compare(expected.completedWorkouts,actual.completedWorkouts,'Paridade do histórico');
  const strip=e=>{const v=structuredClone(e);delete v.id;return v;};
  compare(strip(expected.exerciseCatalog.find(e=>e.name===exercise.name)),strip(actual.exerciseCatalog.find(e=>e.name===exercise.name)),'Paridade do cadastro');
  return {registration:true,duplicate:true,activation:true,deletion:true,construction:true,rollback:true,retry:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
