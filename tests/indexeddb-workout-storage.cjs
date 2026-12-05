// Test the actual async adapter with the existing app's domain validators and
// a workout produced by the existing lifecycle, in disposable browser storage.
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
 for(const name of ['indexeddb','workout-storage'])await p.addScriptTag({path:path.join(root,'src/storage',name+'.js')});
 const result=await p.evaluate(async()=>{
  const K='smartWorkoutData',R='smartWorkoutRecoveryV2',D='smartWorkoutFutureDraftV1',C='meuTreinoLastWriteAt';
  const check=(v,msg)=>{if(!v)throw Error(msg);};
  const rejects=async(fn,name)=>{try{await fn();}catch(e){if(name)check(e.name===name,'Esperado '+name+' recebido '+e.name);return;}throw Error('Esperava falha');};
  day='Segunda';check(futureCommit(x=>{const e={id:'persist-test-a',name:'Supino teste',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];}),'Preparação');
  startWorkout();toggleSet(0,0,true);
  const started=structuredClone(state);check(isWorkoutOpenStatus(started.sessions.Segunda.status),'Treino iniciado');
  finishWorkout({automatic:true});const finished=structuredClone(state);check(finished.sessions.Segunda.status==='finished'&&finished.completedWorkouts.length===1,'Treino finalizado na versão base');
  const legacy=localStorage.getItem(K);
  const repository=await MeuTreinoIndexedDB.open({name:'adapter-test'});
  try{
   const first=await repository.migrate({[K]:JSON.stringify(started),[C]:'0'});
   const options={repository,snapshot:first.snapshot,validateWorkout:x=>isValidWorkoutData(x)&&!auditIntegrity138(x).length,validateDraft:(x,d)=>auditDraftValid138(x,d),newGeneration:()=>newExerciseId('draft-base')};
   // Validate the actual production rule against deeply frozen data and
   // compare its contents before and after, including rejection of bad data.
   const actualRules=MeuTreinoAppRules.create();
   check(actualRules.validateWorkoutReadOnly===true,'Real rules opt into read-only validation');
   const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
   const immutable=deepFreeze(structuredClone(finished)),immutableRaw=JSON.stringify(immutable);
   check(actualRules.validateWorkout(immutable)===true&&JSON.stringify(immutable)===immutableRaw,'Valid state unchanged');
   const invalid=structuredClone(finished);invalid.completedWorkouts.push(structuredClone(invalid.completedWorkouts[0]));
   const invalidRaw=JSON.stringify(invalid);check(actualRules.validateWorkout(deepFreeze(invalid))===false&&JSON.stringify(invalid)===invalidRaw,'Invalid state rejected unchanged');
   // A generic validator is allowed to mutate its input, but that mutation
   // must not leak into the candidate or the confirmed state.
   const generic=new MeuTreinoWorkoutStorage.WorkoutStorage({...options,validateWorkout:x=>{x.__validationMarker=true;return true;}});
   const genericCandidate=structuredClone(finished);generic.checkWorkout(genericCandidate);
   check(!Object.hasOwn(genericCandidate,'__validationMarker'),'Generic validator isolated');
   const adapter=new MeuTreinoWorkoutStorage.WorkoutStorage({...options,validateWorkout:actualRules.validateWorkout,validateWorkoutReadOnly:actualRules.validateWorkoutReadOnly});
   // Both object layers must remain isolated: callers may mutate returned
   // values or the repository input without changing confirmed storage.
   const initial=adapter.snapshot();initial.revision=999;initial.values[K]='corrupt';initial.values.extra='extra';
   check(adapter.revision===1&&adapter.readValue(K)===first.snapshot.values[K]&&!Object.hasOwn(adapter.snapshot().values,'extra'),'Snapshot textual isolado');
   const sourceCopy=structuredClone(first.snapshot),other=new MeuTreinoWorkoutStorage.WorkoutStorage({...options,snapshot:sourceCopy});sourceCopy.values[K]='corrupt';check(other.readValue(K)===first.snapshot.values[K],'Entrada do adaptador isolada');
   const genericShape={...structuredClone(first.snapshot),extra:{nested:1}},genericAdapter=new MeuTreinoWorkoutStorage.WorkoutStorage({...options,snapshot:genericShape});genericShape.extra.nested=2;const genericRead=genericAdapter.snapshot();genericRead.extra.nested=3;check(genericAdapter.snapshot().extra.nested===1,'Fallback genérico mantém cópia profunda');
   const actualCommit=repository.commit.bind(repository);
   let release;repository.commit=(...args)=>new Promise((resolve,reject)=>{release=()=>actualCommit(...args).then(resolve,reject);});
   const writing=adapter.commitWorkout(finished,{clock:Date.now()});
   check(adapter.busy&&adapter.revision===1&&JSON.parse(adapter.snapshot().values[K]).sessions.Segunda.status!=='finished','Não confirmar antes da transação');
   await rejects(()=>adapter.commitWorkout(finished),'StoragePendingError');
   release();const saved=await writing;repository.commit=actualCommit;
   check(saved.revision===2&&JSON.parse(saved.values[K]).completedWorkouts.length===1&&JSON.parse(saved.values[R]).sessions.Segunda.status===started.sessions.Segunda.status,'Treino confirmado');
   check(finished.auditDraftGeneration138!==JSON.parse(saved.values[K]).auditDraftGeneration138,'Candidato não alterado');
   const savedRaw=saved.values[K];saved.values[K]='corrupt';saved.revision=999;check(adapter.revision===2&&adapter.readValue(K)===savedRaw,'Retorno de commit isolado');
   const draft={ficha:finished.trainingLibrary.current.id,exerciseId:null,day:'Segunda',id:null,text:'Rascunho protegido'};
   const d=await adapter.commitDraft(draft);check(d.revision===3&&JSON.parse(d.values[D]).draft.text===draft.text,'Rascunho');
   const next=JSON.parse(d.values[K]);next.futureDraft=draft;
   const originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=originalPut.apply(this,args);this.transaction.abort();return request;};
   try{await rejects(()=>adapter.commitWorkout(next));}finally{IDBObjectStore.prototype.put=originalPut;}
   check(adapter.revision===3&&adapter.pendingSnapshot()?.kind==='workout'&&(await repository.read()).revision===3,'Falha mantém revisão e pendência');
   await rejects(()=>adapter.commitDraft(null),'StorageUnresolvedError');
   const pending=adapter.pendingSnapshot();const retried=await adapter.retry();
   check(retried.revision===4&&retried.values[K]===pending.patch[K]&&JSON.parse(retried.values[K]).futureDraft.text===draft.text&&retried.values[D]==null,'Retry preserva candidato e rascunho');
   check(JSON.parse(retried.values[K]).completedWorkouts.length===1,'Sem duplicar treino');
   repository.commit=async()=>{throw Error('falha simulada');};await rejects(()=>adapter.commitDraft(null));repository.commit=actualCommit;
   const discarded=await adapter.discard();check(discarded.revision===4&&adapter.pendingSnapshot()===null,'Descartar pendência sem alteração');
   await repository.commit(4,{meuTreinoLastExport:'2026-12-03T15:00:00Z'});
   await rejects(()=>adapter.commitDraft(null),'StorageConflictError');check(adapter.blocked&&adapter.pendingSnapshot()!==null,'Conflito bloqueado');
   await rejects(()=>adapter.retry(),'StorageUnresolvedError');
   check((await repository.read()).revision===5&&localStorage.getItem(K)===legacy,'Outra revisão e legado preservados');
   return {revision:5,confirmedFinish:true,rollback:true,retry:true,draft:true,conflict:true,legacyPreserved:true};
  }finally{repository.close();}
 });
 assert.equal(result.confirmedFinish,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
