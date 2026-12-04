// Catalog attributes, rename, dependency replacement and history parity.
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
   start:prepareStartedWorkout,mark:prepareSetMark,changeLoad:prepareLoadChange,finish:prepareFinishedWorkout,registerExercise:prepareCatalogRegistration,libraryAction:prepareLibraryAction,libraryCommit:prepareLibraryCommit,beginEdit:prepareBeginEditing,finishEdit:prepareConcludeEditing,cancelEdit:prepareRestoreEditing,finishBuild:prepareConcludeBuild,cancelBuild:prepareCancelBuild,fichaCard:prepareFichaCard,addAttribute:prepareCatalogAttributeAdd,editAttribute:prepareCatalogAttributeEdit,deleteAttribute:prepareCatalogAttributeDelete,renameExercise:prepareCatalogExerciseRename,prepare:prepareWorkoutForSave,clockUnsafe:clockUnsafe110,now:()=>Date.now()
  };
  day='Segunda';check(futureCommit(x=>{
   const e={id:'integration-a',name:'Supino integração',muscle:'Peitoral',equipment:'Barra integração',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};
   x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.catalogs.equipment.push(e.equipment);x.equipmentPrepositions[e.equipment]='com';x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];
  }),'Preparação da ficha');
  startWorkout();toggleSet(0,0,true);finishWorkout();
  const history=state.completedWorkouts[0].id;
  state.sessions.Segunda.returnExpiresAt=null;state.sessions.Segunda.resetExpiresAt=null;check(save(),'Expirar janela da fixture');
  const raw=localStorage.getItem(K),name='integrated-catalog-attributes-test';
  let repository=await MeuTreinoIndexedDB.open({name});let {session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules});
  const attr=(action,category,value,extra={})=>session.catalogAttribute({action,category,value,confirmed:true,...extra});
  const getExercise=()=>session.confirmed().exerciseCatalog.find(e=>e.id==='integration-a');
  const historical=x=>x.completedWorkouts.find(w=>w.id===history).exercises[0];
  await attr('add','equipment','Máquina integração',{preposition:'na'});
  await rejects(()=>attr('add','equipment','Máquina integração'));
  await attr('add','muscle','Grupo integração',{unit:'kg'});
  await attr('edit','muscle','Grupo integração',{newValue:'Grupo integração',unit:'time'});
  check(categoryUnit123('Grupo integração',session.confirmed())==='time','Alteração de tipo');
  await attr('delete','muscle','Grupo integração');
  const oldSig=exerciseVariationSignature(getExercise());
  await rejects(()=>session.renameCatalogExercise({signature:oldSig,newName:'Supino revisado',confirmed:false}));
  await session.renameCatalogExercise({signature:oldSig,newName:'Supino revisado',confirmed:true});
  check(getExercise().name==='Supino revisado'&&session.confirmed().workouts.Segunda[0].id==='integration-a','Renomeação preserva identidade');
  const originalPut=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){const req=originalPut.apply(this,args);this.transaction.abort();return req;};
  try{await rejects(()=>attr('edit','equipment','Barra integração',{newValue:'Barra revisada'}));}finally{IDBObjectStore.prototype.put=originalPut;}
  check(getExercise().equipment==='Barra integração'&&historical(session.confirmed()).equipment==='Barra integração','Falha mantém atributo e histórico');
  const renamed=await session.retry();
  check(getExercise().equipment==='Barra revisada'&&historical(renamed).equipment==='Barra revisada'&&renamed.equipmentPrepositions['Barra revisada']==='com','Renomeação consistente');
  await rejects(()=>attr('delete','equipment','Barra revisada'));
  const replacements={[exerciseVariationSignature(getExercise())]:'Máquina integração'};
  await attr('delete','equipment','Barra revisada',{replacements});
  const final=session.confirmed();check(getExercise().equipment==='Máquina integração'&&final.workouts.Segunda[0].equipment==='Máquina integração','Substituição dependente');
  check(historical(final).equipment==='Barra revisada'&&historical(final).loads[0]==='20'&&final.completedWorkouts.length===1,'Histórico e carga preservados');
  const revision=session.revision;session.close();
  repository=await MeuTreinoIndexedDB.open({name});({session}=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules}));const actual=session.confirmed();
  check(session.revision===revision,'Reabertura');session.close();check(localStorage.getItem(K)===raw,'Fonte preservada');
  // Compare against shared rules on the actual legacy state and original save path.
  const legacy=fn=>{fn(state);check(save(),'Persistência legada');};
  legacy(x=>prepareCatalogAttributeAdd(x,'equipment','Máquina integração',null,'na'));
  legacy(x=>prepareCatalogAttributeAdd(x,'muscle','Grupo integração','kg'));
  legacy(x=>prepareCatalogAttributeEdit(x,'muscle','Grupo integração','Grupo integração','time'));
  legacy(x=>prepareCatalogAttributeDelete(x,'muscle','Grupo integração'));
  legacy(x=>prepareCatalogExerciseRename(x,oldSig,'Supino revisado'));
  legacy(x=>prepareCatalogAttributeEdit(x,'equipment','Barra integração','Barra revisada'));
  legacy(x=>prepareCatalogAttributeDelete(x,'equipment','Barra revisada',replacements));
  const expected=normalizeState(JSON.parse(localStorage.getItem(K)));
  const eqFull=(a,b,label)=>check(auditCanonical138(a)===auditCanonical138(b),label+' esperado='+JSON.stringify(a)+' obtido='+JSON.stringify(b));
  eqFull(expected.workouts,actual.workouts,'Paridade ficha');eqFull(expected.exerciseCatalog,actual.exerciseCatalog,'Paridade catálogo');
  eqFull(expected.catalogs,actual.catalogs,'Paridade atributos');eqFull(expected.equipmentPrepositions,actual.equipmentPrepositions,'Paridade preposições');
  eqFull(expected.completedWorkouts,actual.completedWorkouts,'Paridade histórico');eqFull(expected.exerciseIdentity,actual.exerciseIdentity,'Paridade identidade');
  return {add:true,rename:true,unit:true,delete:true,dependencies:true,history:true,rollback:true,parity:true};
 });
 assert.equal(result.parity,true);console.log(JSON.stringify({engine,...result}));
 }finally{await ctx.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
