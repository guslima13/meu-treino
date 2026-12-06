// Diagnostic only: compare the original synthetic fixture with a strongly
// retained StorageManager wrapper + prototype mock. Never run on user data.
// Original production code and storage-guard-144.cjs are not modified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),original=fs.readFileSync(path.join(__dirname,'storage-guard-144.cjs'),'utf8');
const reportDir=path.join(root,'reports','storage-guard-diagnostic');
fs.mkdirSync(reportDir,{recursive:true});
function once(source,from,to){assert.equal(source.split(from).length,2,'Unexpected diagnostic anchor: '+from);return source.replace(from,()=>to);}
const helper=" const waitQuery=async(p,phase)=>{try{await p.waitForFunction(()=>window.calls.check===1);}catch(error){console.error('GUARD_DIAGNOSTIC',JSON.stringify({phase,state:await p.evaluate(key=>({calls:window.calls??null,guard:localStorage.getItem(key),persistedType:typeof navigator.storage?.persisted,persistType:typeof navigator.storage?.persist,ownPersisted:Object.hasOwn(navigator.storage,'persisted'),ownPersist:Object.hasOwn(navigator.storage,'persist'),gate:document.getElementById('mtSessionGate')?.hidden,blocked:document.getElementById('mtSessionGate')?.dataset.blocked,navigation:performance.getEntriesByType('navigation').map(n=>n.type)}),GUARD).catch(e=>({diagnosticError:String(e)}))}));throw error;}};\n";
let baseline=once(original,' const checks=[];',helper+' const checks=[];');
baseline=once(baseline,"else if(mode==='query-error')await p.waitForFunction(()=>window.calls.check===1);","else if(mode==='query-error')await waitQuery(p,'initial');");
baseline=once(baseline,"\n   if(mode==='query-error')await p.waitForFunction(()=>window.calls.check===1);\n","\n   if(mode==='query-error')await waitQuery(p,'reopen');\n");
// The existing integrated UI suite uses the same retention/prototype approach.
const mockAnchor='const manager=navigator.storage;';
assert.equal(baseline.split("Object.defineProperty(manager,").length-1,3);
let retained=baseline.replaceAll("Object.defineProperty(manager,","defineStorageMock(");
retained=once(retained,mockAnchor,mockAnchor+"window.__diagnosticStorageManager=manager;const defineStorageMock=(key,descriptor)=>{Object.defineProperty(Object.getPrototypeOf(manager),key,{...descriptor,writable:true});Object.defineProperty(manager,key,descriptor);};");
const generated=path.join(__dirname,'.storage-guard-diagnostic-generated.cjs');
const cases={original:baseline,retained};
const attempts=[];
try{
 for(let round=1;round<=4;round++){
  for(const variant of round%2?['original','retained']:['retained','original']){
   fs.writeFileSync(generated,cases[variant]);
   const run=spawnSync(process.execPath,[generated,'webkit'],{cwd:root,encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024});
   const log=(run.stdout||'')+'\n'+(run.stderr||'')+(run.error?'\n'+String(run.error):'');
   const logName=round+'-'+variant+'.log';fs.writeFileSync(path.join(reportDir,logName),log);
   const result={round,variant,status:run.status,signal:run.signal,error:run.error?String(run.error):null,log:logName};
   attempts.push(result);console.log(JSON.stringify(result));console.log(log);
   fs.writeFileSync(path.join(reportDir,'attempts.json'),JSON.stringify(attempts,null,2)+'\n');
  }
 }
}finally{fs.rmSync(generated,{force:true});}
const summary=Object.fromEntries(Object.keys(cases).map(v=>[v,{passed:attempts.filter(a=>a.variant===v&&a.status===0).length,failed:attempts.filter(a=>a.variant===v&&a.status!==0).length}]));
console.log('DIAGNOSTIC_SUMMARY '+JSON.stringify(summary));
fs.writeFileSync(path.join(reportDir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
// Preserve failed attempts. Even if the retained mock passes, this is not proof
// of the cause of the earlier timeout or physical browser persistence.
if(attempts.length!==8||attempts.some(a=>a.status!==0))process.exitCode=1;
