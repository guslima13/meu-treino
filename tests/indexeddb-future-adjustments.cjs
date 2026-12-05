// Future adjustments: durable draft protection, atomic notes, retry and legacy parity.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,futureAction:prepareFutureAction,currentFutureTarget:(x,t)=>futureCurrent(x)?.meta.id===t.ficha&&futureTargetValid(x,t),prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{
   const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};
   x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];
  }),'Preparação da ficha');
  const ficha=state.trainingLibrary.current.id;
  const exercise={ficha,exerciseId:'integration-a',day:null,id:null};
  const general={ficha,exerciseId:null,day:'Segunda',id:null};
  const raw=localStorage.getItem(K),name='integrated-future-test';
  let repository=await MeuTreinoIndexedDB.open({name});
  let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const openAgain=async()=>{session.close();repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));};
  const notes=()=>session.confirmed().futureAdjustments;
  const op=operation=>session.futureAction(operation);
  const originalPut=IDBObjectStore.prototype.put;
  const abort=async fn=>{IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);this.transaction.abort();return req;};try{await rejects(fn);}finally{IDBObjectStore.prototype.put=originalPut;}};
  await rejects(()=>session.protectFutureDraft({...exercise,exerciseId:'unknown',text:'Inválido'}));
  await session.protectFutureDraft({...exercise,text:'Rever carga'});
  await openAgain();
  check(session.confirmed().futureDraft.text==='Rever carga'&&notes().length===0,'Rascunho recuperado sem confirmar anotação');
  await abort(()=>session.protectFutureDraft({...exercise,text:'Rever carga e descanso'}));
  check(session.confirmed().futureDraft.text==='Rever carga','Falha preserva último rascunho confirmado');
  await session.retry();
  check(session.confirmed().futureDraft.text==='Rever carga e descanso','Nova tentativa recupera texto');
  await abort(()=>op({action:'save',target:exercise,text:'Rever carga e descanso'}));
  check(notes().length===0&&session.confirmed().futureDraft.text==='Rever carga e descanso','Falha preserva rascunho e não cria anotação');
  await session.retry();
  const id=notes()[0].id;
  check(notes().length===1&&!session.confirmed().futureDraft,'Confirmação única e limpeza atômica');
  await openAgain();check(notes().length===1&&notes()[0].id===id&&!session.confirmed().futureDraft,'Reabrir sem duplicação ou rascunho antigo');
  const target={...exercise,id};
  await session.protectFutureDraft({...target,text:'Editar carga'});
  await rejects(()=>op({action:'discard-draft'}));
  await op({action:'discard-draft',confirmed:true});
  check(notes()[0].text==='Rever carga e descanso'&&!session.confirmed().futureDraft,'Descartar preserva texto definitivo');
  await session.protectFutureDraft({...target,text:'Editar carga'});
  await op({action:'save',target,text:'Editar carga'});
  await op({action:'toggle',id,done:true});
  await op({action:'save',target:general,text:'Alongamento'});
  const generalId=notes().find(n=>n.exerciseId===null).id;
  await op({action:'save',target:general,text:'Excluir individualmente'});
  const deleteId=notes().find(n=>n.text==='Excluir individualmente').id;
  await rejects(()=>op({action:'delete',id:deleteId}));
  await op({action:'delete',id:deleteId,confirmed:true});
  await rejects(()=>op({action:'delete-completed',ficha}));
  await op({action:'delete-completed',ficha,confirmed:true});
  check(notes().length===1&&notes()[0].id===generalId&&!notes()[0].done,'Exclusão seletiva preserva pendente');
  // A regular workout save must carry forward the protected draft.
  await session.protectFutureDraft({...general,id:generalId,text:'Alongamento e mobilidade'});
  await session.start({targetDay:'Segunda'});
  await openAgain();check(session.confirmed().futureDraft.text==='Alongamento e mobilidade','Gravação do treino não apaga rascunho');
  await session.protectFutureDraft(null);await openAgain();
  check(!session.confirmed().futureDraft&&notes()[0].text==='Alongamento','Rascunho descartado não ressurge');
  const actual=session.confirmed();
  session.close();check(localStorage.getItem(K)===raw,'Fonte legada intacta');
  // Match the actual legacy transaction and draft-write behavior.
  const legacy=operation=>check(futureCommit(x=>prepareFutureAction(x,operation)),'Persistência legada');
  check(auditDraftWrite138({...exercise,text:'Rever carga'}),'Rascunho legado');
  check(auditDraftWrite138({...exercise,text:'Rever carga e descanso'}),'Editar rascunho legado');
  legacy({action:'save',target:exercise,text:'Rever carga e descanso'});
  const legacyId=state.futureAdjustments[0].id;
  const legacyTarget={...exercise,id:legacyId};
  check(auditDraftWrite138({...legacyTarget,text:'Editar carga'}),'Rascunho da edição');
  legacy({action:'discard-draft',confirmed:true});
  legacy({action:'save',target:legacyTarget,text:'Editar carga'});
  legacy({action:'toggle',id:legacyId,done:true});
  legacy({action:'save',target:general,text:'Alongamento'});
  legacy({action:'save',target:general,text:'Excluir individualmente'});
  legacy({action:'delete',id:state.futureAdjustments.find(n=>n.text==='Excluir individualmente').id,confirmed:true});
  legacy({action:'delete-completed',ficha,confirmed:true});
  check(auditDraftWrite138({...general,id:state.futureAdjustments[0].id,text:'Alongamento e mobilidade'}),'Rascunho antes de treino');
  startWorkout();check(auditDraftWrite138(null),'Descartar rascunho legado');
  const withoutIds=a=>a.map(({id,...rest})=>rest);
  check(auditCanonical138(withoutIds(state.futureAdjustments))===auditCanonical138(withoutIds(actual.futureAdjustments)),'Paridade ajustes');
  check(auditCanonical138(state.workouts)===auditCanonical138(actual.workouts),'Paridade ficha');
  check(!state.futureDraft&&!actual.futureDraft,'Paridade descarte');
  return {draft:true,create:true,edit:true,toggle:true,delete:true,deleteCompleted:true,rollback:true,reopen:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
