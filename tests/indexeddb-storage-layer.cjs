// Exercita a camada real, sem acessar a aplicação publicada.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const playwright=require('playwright'),engine=process.argv[2]||'chromium';
const source=path.resolve(__dirname,'../src/storage/indexeddb.js');
const server=http.createServer((req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>IndexedDB isolated test</title>'));
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await playwright[engine].launch();
 const context=await browser.newContext();
 try{
 const page=await context.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await page.addScriptTag({path:source});
 const result=await page.evaluate(async()=>{
  const api=MeuTreinoIndexedDB, name='storage-layer-test';
  const check=(condition,label)=>{if(!condition)throw Error(label);};
  const rejects=async(fn,label)=>{try{await fn();}catch(e){return e.name;}throw Error('Deveria rejeitar: '+label);};
  const legacy={smartWorkoutData:'{"version":1}',smartWorkoutRecoveryV2:'{"version":0}',smartWorkoutProfileV1:'{"profileName":"Teste"}'};
  for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,v);
  localStorage.setItem('otherAppKey','preservar');
  const unchanged=()=>Object.entries(legacy).every(([k,v])=>localStorage.getItem(k)===v)&&localStorage.getItem('otherAppKey')==='preservar';
  const a=await api.open({name}),b=await api.open({name});
  try{
   check(await a.read()===null,'base vazia');
   await rejects(()=>a.migrate({...legacy,otherAppKey:'não permitido'}),'chave de outro app');
   // Abort the actual native transaction after the put has been queued.
   const original=IDBObjectStore.prototype.put;
   const failNext=async fn=>{
    IDBObjectStore.prototype.put=function(...args){const r=original.apply(this,args);this.transaction.abort();return r;};
    try{await rejects(fn,'falha de transação');}finally{IDBObjectStore.prototype.put=original;}
   };
   await failNext(()=>a.migrate(legacy));
   check(await a.read()===null&&unchanged(),'migração abortada');
   const first=await a.migrate(legacy);check(first.created&&first.snapshot.revision===1,'migração inicial');
   check(JSON.stringify((await a.read()).values)===JSON.stringify(legacy),'leitura após migração');
   const second=await b.migrate({smartWorkoutData:'velho'});check(!second.created&&second.snapshot.values.smartWorkoutData===legacy.smartWorkoutData,'migração idempotente');
   const next=await a.commit(1,{smartWorkoutData:'{"version":2}',smartWorkoutRecoveryV2:legacy.smartWorkoutData,smartWorkoutFutureDraftV1:'rascunho'});
   check(next.revision===2,'revisão confirmada');
   check(await rejects(()=>b.commit(1,{smartWorkoutData:'obsoleto'}),'revisão antiga')==='StorageConflictError','conflito');
   await failNext(()=>a.commit(2,{smartWorkoutData:'incompleto',smartWorkoutRecoveryV2:'incompleto'}));
   check((await a.read()).revision===2&&(await a.read()).values.smartWorkoutData==='{"version":2}','rollback de atualização');
   const concurrent=await Promise.allSettled([a.commit(2,{smartWorkoutData:'A'}),b.commit(2,{smartWorkoutData:'B'})]);
   check(concurrent.filter(x=>x.status==='fulfilled').length===1&&concurrent.filter(x=>x.status==='rejected'&&x.reason.name==='StorageConflictError').length===1,'concorrência');
   const before=await a.read();check(before.revision===3,'uma revisão concorrente');
   const after=await a.commit(3,{smartWorkoutFutureDraftV1:null});
   check(!Object.hasOwn(after.values,'smartWorkoutFutureDraftV1')&&after.values.smartWorkoutProfileV1===legacy.smartWorkoutProfileV1&&after.values.smartWorkoutData===before.values.smartWorkoutData,'remoção lógica');
   check(unchanged(),'localStorage intacto');
  }finally{a.close();b.close();}
  const c=await api.open({name});
  try{
   const final=await c.read();check(final.revision===4&&unchanged(),'reabertura');
   const repeated=await c.migrate(legacy);check(!repeated.created&&repeated.snapshot.revision===4,'não restaurar legado antigo');
   return {revision:final.revision,checks:12,legacyPreserved:true,rollback:true,concurrentConflict:true};
  }finally{c.close();}
 });
 await context.setOffline(true);
 const offline=await page.evaluate(async()=>{const db=await MeuTreinoIndexedDB.open({name:'storage-layer-test'});try{return (await db.read()).revision===4;}finally{db.close();}});
 assert.equal(offline,true);console.log(JSON.stringify({engine,...result,offline}));
 }finally{await context.close();}
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
