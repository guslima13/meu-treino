const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
(async()=>{
 const server=http.createServer((req,res)=>{
  const p=path.join(process.cwd(),req.url==='/'?'index.html':req.url.split('?')[0]);
  fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'application/octet-stream');res.end(data)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:360,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
   const page=await browser.newPage({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.waitForTimeout(1100);
   assert.match(await page.locator('.menu-version').textContent(),/1\.1\.27/);
   const ids=await page.locator('.confirm-backdrop[id]').evaluateAll(ns=>ns.map(n=>n.id));
   for(const id of ids){
    const overlay=page.locator('#'+id);
    await page.evaluate(id=>{document.querySelectorAll('.confirm-backdrop').forEach(x=>x.hidden=true);document.getElementById(id).hidden=false;},id);
    const panel=overlay.locator(':scope > .confirm-dialog');
    if(!await panel.count())continue;
    const b=await panel.boundingBox();assert.ok(b,id+' invisible');
    assert.ok(b.x>=-1&&b.x+b.width<=viewport.width+1,id+' horizontal overflow '+JSON.stringify(b));
    assert.ok(b.y>=-1&&b.y+b.height<=viewport.height+1,id+' vertical overflow '+JSON.stringify(b));
    assert.equal(await panel.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 36, 32)',id+' background');
    if(['deleteConfirm','catalogDeleteConfirm','importBackupConfirm'].includes(id)){
     assert.equal(await panel.locator('.confirm-actions .primary').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(185, 54, 54)',id+' destructive button');
    }
    await overlay.evaluate(e=>e.hidden=true);
   }
   await page.evaluate(()=>{window.__dialogTest=0;ruleConfirm('Excluir ajuste','Teste',()=>window.__dialogTest++,()=>{});});
   await page.locator('#ruleConfirmation .confirm-actions button').first().click();
   assert.equal(await page.evaluate(()=>window.__dialogTest),0);
   await page.evaluate(()=>ruleConfirm('Excluir ajuste','Teste',()=>window.__dialogTest++,()=>{}));
   await page.locator('#ruleConfirmation .confirm-actions .primary').click();
   assert.equal(await page.evaluate(()=>window.__dialogTest),1);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({viewport,staticDialogs:ids.length,confirmCancel:'passed',pageErrors:errors.length}));
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
