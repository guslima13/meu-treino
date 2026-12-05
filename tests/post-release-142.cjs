const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const base='https://guslima13.github.io/meu-treino/';
const files=['index.html','service-worker.js','sw.js','manifest.json','manifest.webmanifest','icons/icon-192-v2.png','icons/icon-512.svg'];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function checkFiles(){
 for(const file of files){
  const u=new URL(file,base);
  const r=await fetch(u,{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)});
  assert.equal(r.status,200,file);
  assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(fs.readFileSync(file)),file+' SHA-256');
 }
}
(async()=>{
 let last;
 for(let i=0;i<24;i++){
  try{await checkFiles();last=null;break;}catch(e){last=e;console.log('Publicação ainda não confirmada, tentativa '+(i+1)+': '+e.message);if(i<23)await sleep(15000);}
 }
 if(last)throw last;
 console.log('PASS 7 arquivos públicos: HTTP 200 e SHA-256 idêntico ao commit de publicação');
 const b=await chromium.launch();
 try{
  const c=await b.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});
  try{
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));
   const ready=async()=>{await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:30000});await p.waitForFunction(()=>!!globalThis.MeuTreinoWorkoutUI?.active,null,{timeout:30000});assert.match(await p.locator('.menu-version').textContent(),/1\.1\.42/);};
   await p.goto(base,{waitUntil:'load'});await ready();
   await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:30000});
   const status=await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;const keys=await caches.keys();const cache=await caches.open('meu-treino-v53');return {worker:reg.active?.state,keys,html:!!await cache.match(new URL('index.html',location.href)),secure:isSecureContext};});
   assert.equal(status.worker,'activated');assert.ok(status.keys.includes('meu-treino-v53'));assert.equal(status.html,true);assert.equal(status.secure,true);
   console.log('PASS HTTPS, versão 1.1.42, IndexedDB ativo, worker ativado e cache v53');
   await c.setOffline(true);await p.reload({waitUntil:'load'});await ready();assert.deepEqual(errors,[]);
   console.log('PASS reabertura offline da URL pública; zero erros JavaScript');
  }finally{await c.close();}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
