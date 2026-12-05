/* Meu Treino — camada IndexedDB em auditoria. Ainda não ligada à aplicação.
 * O chamador deve manter Web Locks e validar o domínio antes de gravar.
 * Nenhuma operação escreve ou remove localStorage.
 */
(function(root){
 'use strict';
 const STORE='snapshots', SLOT='current', FORMAT=1;
 class Conflict extends Error{constructor(){super('Revisão desatualizada; nenhuma alteração gravada.');this.name='StorageConflictError';}}
 const validKey=k=>typeof k==='string'&&/^(smartWorkout|meuTreino)[A-Za-z0-9_-]+$/.test(k);
 function copyValues(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw TypeError('Dados de armazenamento inválidos');
  const values={};
  for(const [k,v] of Object.entries(input)){
   if(!validKey(k)||!(v===null||typeof v==='string'))throw TypeError('Chave ou valor inválido: '+k);
   values[k]=v;
  }
  return values;
 }
 function validateEnvelope(x){
  if(!x||x.format!==FORMAT||!Number.isSafeInteger(x.revision)||x.revision<1||x.migrated!==true)throw Error('Metadados IndexedDB inconsistentes');
  copyValues(x.values);
  return x;
 }
 function open({name='meu-treino-storage-v1',factory=root.indexedDB}={}){
  return new Promise((resolve,reject)=>{
   if(!factory){reject(Error('IndexedDB indisponível'));return;}
   let rejected=false;
   const req=factory.open(name,1);
   req.onupgradeneeded=()=>{req.result.createObjectStore(STORE);};
   req.onerror=()=>reject(req.error||Error('Não foi possível abrir IndexedDB'));
   req.onblocked=()=>{rejected=true;reject(Error('Abertura do IndexedDB bloqueada'));};
   req.onsuccess=()=>{
    const db=req.result;
    if(rejected){db.close();return;}
    db.onversionchange=()=>db.close();
    resolve(new Repository(db));
   };
  });
 }
 class Repository{
  constructor(db){this.db=db;}
  close(){this.db.close();}
  read(){return this.readRaw().then(x=>x===null?null:validateEnvelope(x));}
  // Read-only rescue access even if envelope metadata cannot be validated.
  readRaw(){
   return new Promise((resolve,reject)=>{
    const tx=this.db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).get(SLOT);
    tx.onabort=()=>reject(tx.error||Error('Leitura abortada'));
    tx.oncomplete=()=>{try{resolve(req.result===undefined?null:req.result);}catch(e){reject(e);}};
   });
  }
  // source is a validated snapshot gathered under the app lock. Keep the
  // legacy source until integration and downgrade policy are approved.
  migrate(source){
   const values=copyValues(source);
   return this.change(current=>{
    if(current!==null)return {next:null,result:{created:false,snapshot:current}};
    const next={format:FORMAT,revision:1,migrated:true,values};
    return {next,result:{created:true,snapshot:next}};
   });
  }
  // Atomic compare-and-swap. null values remove the corresponding logical
  // key; absent patch keys preserve prior values. No success before complete.
  commit(expectedRevision,patch){
   if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1)throw TypeError('Revisão inválida');
   const values=copyValues(patch);
   return this.change(current=>{
    if(current===null||current.revision!==expectedRevision)throw new Conflict();
    if(current.revision===Number.MAX_SAFE_INTEGER)throw Error('Limite de revisão');
    const merged={...current.values};
    for(const [k,v] of Object.entries(values)){if(v===null)delete merged[k];else merged[k]=v;}
    const next={...current,revision:current.revision+1,values:merged};
    return {next,result:next};
   });
  }
  change(transform){
   return new Promise((resolve,reject)=>{
    const tx=this.db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),req=store.get(SLOT);
    let result,reason;
    tx.onabort=()=>reject(reason||tx.error||Error('Transação abortada'));
    tx.oncomplete=()=>resolve(result);
    req.onsuccess=()=>{
     try{
      const current=req.result===undefined?null:validateEnvelope(req.result);
      const change=transform(current);result=change.result;
      if(change.next!==null)store.put(validateEnvelope(change.next),SLOT);
     }catch(e){reason=e;tx.abort();}
    };
   });
  }
 }
 root.MeuTreinoIndexedDB=Object.freeze({open,Conflict});
})(globalThis);
