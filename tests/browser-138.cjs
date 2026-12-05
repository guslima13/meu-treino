const {firefox,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=process.cwd();
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1';let failed=0;
try{for(const [name,engine] of [['Firefox',firefox],['WebKit',webkit]]){let browser;try{browser=await engine.launch({headless:true});const c=await browser.newContext({viewport:{width:390,height:844}});const a=await c.newPage();const errors=[];a.on('pageerror',e=>errors.push(String(e)));await a.goto(url);const locks=await a.evaluate(()=>!!navigator.locks?.request);if(!locks){await a.getByText('Este navegador não oferece a proteção necessária',{exact:false}).waitFor({state:'visible'});assert.equal(await a.evaluate(()=>localStorage.getItem('smartWorkoutData')),null);throw Error('Web Locks indisponível: bloqueio seguro confirmado, navegador não homologado');}
await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'cross-browser',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Teste entre navegadores',done:false}];})),true);
assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
const b=await c.newPage();await b.goto(url);await b.locator('#mtSessionRetry').waitFor({state:'visible'});assert.match(await b.locator('#mtSessionMessage').textContent(),/já está aberto/);assert.equal(await b.evaluate(()=>typeof state),'undefined');assert.equal(await b.evaluate(async()=>{const locks=await navigator.locks.query();return locks.held.filter(l=>l.name==='meu-treino-exclusive-session-v1').length;}),1);
// Uma tentativa manual enquanto o titular está aberto deve expirar sem inicializar, sem gravação e sem solicitação pendente.
const durable=await a.evaluate(()=>localStorage.getItem('smartWorkoutData'));
await b.locator('#mtSessionRetry').click();await b.waitForFunction(()=>!document.getElementById('mtSessionRetry').disabled,{},{timeout:10000});
assert.equal(await b.evaluate(()=>typeof state),'undefined');assert.equal(await b.evaluate(()=>document.getElementById('mtSessionGate').hidden),false);
assert.equal(await a.evaluate(()=>localStorage.getItem('smartWorkoutData')),durable);
assert.equal(await b.evaluate(async()=>{const locks=await navigator.locks.query();return locks.pending.filter(l=>l.name==='meu-treino-exclusive-session-v1').length;}),0);
assert.equal(await b.evaluate(async()=>{const locks=await navigator.locks.query();return locks.held.filter(l=>l.name==='meu-treino-exclusive-session-v1').length;}),1);
await a.close();
// Closing a page and releasing its native Web Lock need not finish in the same event turn.
// Verify actual release before the user's single retry; never bypass or forcibly steal the lock.
try{
 await b.waitForFunction(async()=>{const snapshot=await navigator.locks.query();return !snapshot.held.some(l=>l.name==='meu-treino-exclusive-session-v1');},{},{timeout:15000});
 await b.locator('#mtSessionRetry').click();
 await b.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
}catch(error){
 const diagnostic=await b.evaluate(async()=>({message:document.getElementById('mtSessionMessage').textContent,locks:await navigator.locks.query(),stateType:typeof state,visibility:document.visibilityState}));
 throw new Error('Recuperação da segunda aba falhou: '+JSON.stringify(diagnostic),{cause:error});
}assert.equal(await b.evaluate(()=>state.futureAdjustments[0].text),'Teste entre navegadores');
await b.evaluate(()=>{openFuturePage();futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda'});});await b.locator('#futureEditorText').fill('Rascunho entre navegadores');await b.reload();await b.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});await b.evaluate(()=>openFuturePage());assert.equal(await b.locator('#futureEditorText').inputValue(),'Rascunho entre navegadores');assert.deepEqual(errors,[]);console.log('PASS '+name+' inicialização, exclusividade, persistência, rascunho e largura móvel');await c.close();}catch(e){failed++;console.error('FAIL '+name+' '+e.stack);}finally{await browser?.close();}}}finally{server.close();}if(failed)process.exitCode=1;})().catch(e=>{console.error(e);server.close();process.exitCode=1;});