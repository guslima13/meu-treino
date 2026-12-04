// Comparação descritiva, sem limiar de velocidade arbitrário. Perfis descartáveis.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),zlib=require('node:zlib');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const base='2b6dfef7d0893007189aec784cf2f6b4e7ac6ebe';
const current=fs.readFileSync('index.html'),stable=execFileSync('git',['show',base+':index.html'],{maxBuffer:4*1024*1024});
const bodies={stable,candidate:current};
const assets=new Set(['manifest.json','manifest.webmanifest','icons/icon-192-v2.png','icons/icon-512.svg']);
const mime={'.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const m=pathname.match(/^\/(stable|candidate)\/(.*)$/);
 if(!m){res.writeHead(404).end();return;}
 const name=m[2];
 try{
  const body=!name||name==='index.html'?bodies[m[1]]:assets.has(name)?fs.readFileSync(name):null;
  if(!body){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':!name||name==='index.html'?'text/html; charset=utf-8':mime[path.extname(name)],'Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404).end();}
});
const stats=values=>{const s=[...values].sort((a,b)=>a-b);return {samples:s.length,medianMs:+((s[(s.length-1)>>1]+s[s.length>>1])/2).toFixed(2),minMs:+s[0].toFixed(2),maxMs:+s.at(-1).toFixed(2)};};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const samples={stable:[],candidate:[]};
  async function measure(version){
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   try{
    await context.addInitScript(()=>{
     const observe=()=>{
      const gate=document.getElementById('mtSessionGate');
      if(gate&&gate.hidden&&!document.documentElement.classList.contains('mt-session-pending')&&typeof state==='object'){
       window.__benchmarkReady=performance.now();observer.disconnect();
      }
     };
     const observer=new MutationObserver(observe);
     observer.observe(document,{subtree:true,attributes:true,childList:true,attributeFilter:['hidden','class']});
    });
    const page=await context.newPage();
    await page.goto(url+'/'+version+'/',{waitUntil:'load'});
    await page.waitForFunction(()=>Number.isFinite(window.__benchmarkReady),null,{timeout:15000});
    const result=await page.evaluate(()=>({ready:window.__benchmarkReady,visible:!!document.querySelector('main')?.getClientRects().length}));
    assert.ok(result.visible);assert.ok(result.ready>=0);return result.ready;
   }finally{await context.close();}
  }
  // Aquecimento descartado; ordem alternada reduz viés de execução.
  await measure('stable');await measure('candidate');
  for(let i=0;i<10;i++)for(const version of i%2?['candidate','stable']:['stable','candidate'])samples[version].push(await measure(version));
  const result={method:'Chromium headless, fresh mobile-sized context, local HTTP, no service worker; elapsed from navigation to app initialized, not native splash or real-device network speed. Descriptive only.',versions:Object.fromEntries(Object.entries(bodies).map(([name,body])=>[name,{bytes:body.length,gzipBytes:zlib.gzipSync(body).length,...stats(samples[name])}]))};
  fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/startup-benchmark.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
