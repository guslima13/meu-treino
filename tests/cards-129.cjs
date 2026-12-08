const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
(async()=>{
 const server=http.createServer((req,res)=>{
  const p=path.join(process.cwd(),new URL(req.url,'http://localhost').pathname==='/'?'index.html':req.url.split('?')[0]);
  fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'application/octet-stream');res.end(data)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:360,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
   const page=await browser.newPage({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   assert.match(await page.locator('.menu-version').textContent(),/1\.1\.52/);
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
   // Verifica as exceções aprovadas de alinhamento, ordem e geometria.
   const specs=[
    ['libraryConfirm',['Voltar','Confirmar'],true,2],
    ['storageReadErrorDialog',['Importar backup','Tentar novamente','Voltar'],true,3],
    ['historyReviewPrompt',['Exportar backup','Agora não','Manter históricos','Apagar históricos antigos'],false,4],
    ['importBackupConfirm',['Voltar','Confirmar','Exportar backup atual'],false,3],
   ];
   const verifyLayout=async(id,labels,center,layout)=>{
    const panel=page.locator('#'+id+' > .confirm-dialog');
    const buttons=panel.locator('.confirm-actions > .btn');
    assert.deepEqual(await buttons.allTextContents(),labels,id+' labels');
    const geom=await buttons.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth};}));
    assert.ok(geom.every(b=>b.h>=40&&b.sw<=b.cw+1),id+' button clipping '+JSON.stringify(geom));
    if(center)assert.equal(await panel.locator(':scope > p').first().evaluate(e=>getComputedStyle(e).textAlign),'center',id+' text');
    if(layout===1){const rowBox=await panel.locator('.confirm-actions').boundingBox();assert.ok(Math.abs(geom[0].x+geom[0].w/2-rowBox.x-rowBox.width/2)<=2,id+' centered single button');}
    if(layout>=2){
     assert.ok(Math.abs(geom[0].y-geom[1].y)<=1,id+' first row '+JSON.stringify(geom));
     const rowBox=await panel.locator('.confirm-actions').boundingBox();const cx=rowBox.x+rowBox.width/2;
     assert.ok(Math.abs(geom[0].w-geom[1].w)<=1&&Math.abs(geom[0].x-rowBox.x)<=2&&Math.abs(geom[1].x+geom[1].w-rowBox.x-rowBox.width)<=2,id+' equal widths, full row '+JSON.stringify(geom));
     assert.ok(Math.abs((geom[0].x+geom[1].x+geom[1].w)/2-cx)<=2,id+' center first row');
     if(layout===3)assert.ok(geom[2].y>geom[0].y&&Math.abs(geom[2].x+geom[2].w/2-cx)<=2,id+' center lower row');
     if(layout===4)assert.ok(geom[2].y>geom[0].y&&Math.abs(geom[2].y-geom[3].y)<=1&&Math.abs(geom[2].w-geom[3].w)<=1&&Math.abs(geom[2].x-rowBox.x)<=2&&Math.abs(geom[3].x+geom[3].w-rowBox.x-rowBox.width)<=2,id+' second row');
    }
   };
   for(const [id,labels,center,layout] of specs){
    await page.evaluate(id=>{const el=document.getElementById(id);el.hidden=false;if(id==='libraryConfirm'){el.dataset.restore='false';el.querySelector('h2').textContent='Novo treino';el.querySelector('p').textContent='Ao salvar um novo treino, a ficha atual será arquivada e poderá ser reativada posteriormente.';}},id);
    await verifyLayout(id,labels,center,layout);
    await page.locator('#'+id).evaluate(e=>e.hidden=true);
   }
   await page.evaluate(()=>{const el=document.getElementById('libraryConfirm');el.dataset.restore='true';el.querySelector('h2').textContent='Reativar ficha de treino';el.querySelector('p').textContent='Esta ficha contém informações que foram excluídas do cadastro geral.';const details=document.getElementById('libraryRestoreDetails');details.innerHTML='<div class="restore-heading">INFORMAÇÕES A RESTAURAR</div><div class="restore-group"><strong>Exercícios (1)</strong><div>Supino reto</div></div>';details.hidden=false;document.getElementById('libraryRestoreAfter').hidden=false;el.hidden=false;});
   await verifyLayout('libraryConfirm',['Voltar','Confirmar'],true,2);
   assert.equal(await page.locator('#libraryRestoreDetails').evaluate(e=>getComputedStyle(e).textAlign),'left');
   await page.locator('#libraryConfirm').evaluate(e=>e.hidden=true);
   for(const [id,title,labels,center,layout] of [
    ['auditResume','Edição não concluída',['Cancelar','Continuar'],true,2],
    ['auditBackupReminder','Backup de segurança',['Agora não','Exportar backup'],false,2],
    ['auditSaveFailure','Falha ao salvar',['Exportar backup','Tentar novamente','Descartar alterações'],true,3],
    ['tabConflictDialog','Sessão simultânea',['Atualizar sessão'],true,1],
    ['tabConflictDialog','Sessão simultânea',['Exportar backup','Atualizar sessão'],true,2],
   ]){
    await page.evaluate(({id,title,labels})=>auditDialog(id,title,'Mensagem de teste',labels.map((label,i)=>[label,()=>{},label==='Descartar alterações'?'danger':i===labels.length-1?'primary':''])),{id,title,labels});
    await verifyLayout(id,labels,center,layout);
    await page.locator('#'+id).evaluate(e=>e.remove());
   }
   console.log(JSON.stringify({viewport,adjustedDialogLayouts:'passed',cases:10}));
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
  for(const reducedMotion of ['no-preference','reduce']){
   const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   assert.equal(await page.evaluate(()=>motionAllowed128()),false,'No motion on initial load');
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>motionAllowed128()),reducedMotion==='no-preference');
   await page.evaluate(()=>ruleConfirm('Excluir ajuste','Teste de movimento',()=>{}));
   const panel=page.locator('#ruleConfirmation .confirm-dialog');
   assert.equal(await panel.evaluate(e=>getComputedStyle(e).animationName),reducedMotion==='reduce'?'none':'motion-dialog-in-128');
   await page.locator('#ruleConfirmation .confirm-actions button').first().click();
   assert.equal(await page.locator('#ruleConfirmation').count(),0);
   const result=await page.evaluate(()=>{
    const root=document.createElement('div');root.style.cssText='position:fixed;top:100px;left:10px;z-index:20000;width:200px;height:100px';document.body.append(root);
    const check=document.createElement('span');check.textContent='✓';root.append(check);
    motionCheck128(check);const active=check.getAnimations().length;
    root.remove();return active;
   });
   assert.equal(result,reducedMotion==='reduce'?0:1,'Check feedback obeys preference');
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({reducedMotion,initialLoad:'no animation',dialog:'passed',check:'passed',pageErrors:errors.length}));
   await page.close();
  }
  for(const viewport of [{width:320,height:640},{width:360,height:640},{width:390,height:844},{width:844,height:390},{width:1280,height:800}]){
    const page=await browser.newPage({viewport,serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
    await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
    await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
    // Usa a própria função render() para criar os cards de teste, sem tocar em dados reais.
    await page.evaluate(()=>{
      window.__testState129=JSON.stringify(state);
      day='Segunda';
      const exercises=[1,3,5].map((sets,i)=>({id:'visual-card-'+i,name:i===2?'Exercício com nome muito longo para validar espaço':'Supino reto '+i,muscle:'Peitoral',equipment:'Barra',grip:'Pronada',execution:'Bilateral',note:'',sets,loads:Array(sets).fill('20')}));
      const e=exercises[0];
      if(!futureCommit(x=>{x.workouts[day]=structuredClone(exercises);x.exerciseCatalog=structuredClone(exercises);delete x.emptyNewLibrary;x.completedWorkouts=[{id:'visual-reference',day,week:'2026-11-22',trainingId:x.trainingLibrary.current.id,trainingName:'Ficha histórica',finishedAt:'2026-11-23T11:00:00Z',startedAt:'2026-11-23T10:00:00Z',durationMs:3600000,calendar:{date:'2026-11-23',week:'2026-11-22',zone:'UTC',dayStartAt:Date.parse('2026-11-23T00:00:00Z'),noticeAt:Date.parse('2026-11-23T23:30:00Z'),cutoffAt:Date.parse('2026-11-23T23:59:00Z')},exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,equipment:e.equipment,grip:e.grip,execution:e.execution,measureUnit123:'kg',loads:['20','',''],completedSets:[true,false,false],plannedLoads:[null,'0','25'],average:20}]}];}))throw Error('Preparação da base visual inválida');
      allExercisesCollapsedByDay[day]=true;
      exerciseCollapseOverrides.clear();
      render();
    });
    const cards=page.locator('#exerciseList .exercise');
    assert.equal(await cards.count(),3);
    const checkCollapsedSpacing=async card=>{
      const g=await card.evaluate(e=>{
        const box=e.getBoundingClientRect(),first=e.querySelector('.exnum').getBoundingClientRect(),last=e.querySelector('.exercise-meta > span:last-child').getBoundingClientRect();
        const head=e.querySelector('.exhead').getBoundingClientRect(),style=getComputedStyle(e);
        return {top:first.top-box.top,bottom:box.bottom-last.bottom,height:box.height,content:last.bottom-first.top,paddingTop:parseFloat(style.paddingTop),paddingBottom:parseFloat(style.paddingBottom),headBottom:head.bottom-last.bottom};
      });
      assert.equal(g.paddingTop,12,'Preserve upper padding');assert.equal(g.paddingBottom,g.paddingTop,'Equal vertical padding');
      assert.ok(Math.abs(g.top-g.bottom)<=1,'Equal measured gaps: '+JSON.stringify(g));
      assert.ok(g.height<142,'Collapsed card reduced: '+JSON.stringify(g));
      return g;
    };
    const collapsedGeometry=[];
    for(const card of await cards.all())collapsedGeometry.push(await checkCollapsedSpacing(card));
    assert.ok(collapsedGeometry.every(g=>Math.abs(g.height-collapsedGeometry[0].height)<=1),'Equal card heights for equal content');
    const reference=cards.first().locator('.history-reference-btn');
    assert.equal(await reference.isVisible(),false,'Reference hidden with the other actions in a collapsed card');
    await page.evaluate(()=>toggleAllExerciseDetails());
    assert.equal(await reference.isEnabled(),true,'Compatible history available expanded');
    assert.equal(await cards.nth(1).locator('.history-reference-btn').isDisabled(),true,'No history disabled');
    const before=await page.evaluate(()=>JSON.stringify(state));
    await reference.click();
    const modal=page.locator('#lastWorkoutDialog114');
    assert.equal(await modal.locator('h2').textContent(),'ÚLTIMO TREINO');
    assert.equal(await modal.locator('.history-reference-series-item').count(),3,'Historical count');
    assert.match(await modal.innerText(),/0 kg/);assert.match(await modal.innerText(),/25 kg/);
    assert.match(await modal.innerText(),/Ficha histórica/);
    assert.equal(await modal.locator('h2').evaluate(e=>getComputedStyle(e).fontSize),'20px');
    await modal.getByRole('button',{name:'Fechar',exact:true}).click();
    assert.equal(await modal.count(),0);
    assert.equal(await page.evaluate(()=>JSON.stringify(state)),before,'Consultation read-only');
    assert.equal(await reference.evaluate(e=>document.activeElement===e),true,'Focus restored');
    await reference.click();await modal.locator('h2').waitFor();
    const scrollBefore=await page.evaluate(()=>scrollY);
    await page.mouse.move(3,3);await page.mouse.wheel(0,500);
    assert.equal(await page.evaluate(()=>scrollY),scrollBefore,'Background remains locked');
    await page.mouse.click(3,3);await modal.waitFor({state:'detached'});
    assert.equal(await reference.evaluate(e=>document.activeElement===e),true,'Outside tap restores focus');
    for(const card of await cards.all()){
      assert.equal(Math.round((await card.boundingBox()).height),262,'Expanded height');
      assert.equal(await card.locator('h3').evaluate(e=>getComputedStyle(e).fontWeight),'800');
      assert.equal(await card.locator('.load-unit-129').first().textContent(),'kg');
      assert.equal(await card.locator('.saved-load-value').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(18, 23, 20)');
      assert.equal(await card.locator('.saved-load-value').first().evaluate(e=>getComputedStyle(e).fontWeight),'800');
      const boxes=await card.locator('.saved-load-value').evaluateAll(es=>es.map(e=>({w:e.clientWidth,s:e.scrollWidth})));
      assert.ok(boxes.every(b=>b.s<=b.w+1),'Load text fits');
      assert.ok(await card.locator('.actions').isVisible(),'Action controls visible');
      const actions=card.locator('.actions .iconbtn');
      assert.equal(await actions.count(),4);
      assert.equal(await actions.nth(2).getAttribute('aria-label'),'Consultar último treino');
      const box=await card.locator('.exhead').boundingBox(),rects=await actions.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
      assert.ok(rects.every(r=>Math.abs(r.w-30)<1&&Math.abs(r.h-30)<1&&r.x>=box.x-1&&r.x+r.w<=box.x+box.width+1),'Four actions fit the unchanged header');
      assert.equal(await card.locator('.history-meta-icon').count(),3);
    }
    await cards.first().evaluate(e=>{e.classList.add('exercise-finished-active');e.querySelector('.set-row').classList.add('completed')});
    assert.equal(await cards.first().locator('.exhead>div').first().evaluate(e=>getComputedStyle(e).opacity),'0.88');
    assert.equal(await cards.first().locator('.saved-load-value').first().evaluate(e=>getComputedStyle(e).opacity),'1');
    await page.evaluate(()=>toggleAllExerciseDetails());
    await checkCollapsedSpacing(cards.first());
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({viewport,cards:3,seriesCounts:[1,3,5],dimensions:'collapsed balanced; expanded unchanged',hierarchy:'passed',completedContrast:'passed',pageErrors:errors.length}));
    await page.close();
  }
  // Exercita o mesmo gerador usado pelas duas visões de Minha Evolução.
  for(const width of [320,360,390,450,844,1280]){
   const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   await page.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');
   await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
   const bar=page.locator('#progressOverview > .progress-summary');
   const inspectBar=()=>bar.evaluate(e=>{const r=e.getBoundingClientRect(),cs=[...e.querySelectorAll('.stat, .stat b, .stat small, .summary-stat-icon, #progressOverviewToggle, #progressOverviewToggle svg, .progress-summary-divider')];return {height:r.height,scroll:e.scrollWidth,client:e.clientWidth,inside:cs.every(c=>{const b=c.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1}),fit:cs.filter(c=>c.matches('.stat b,.stat small,.stat')).every(c=>c.scrollWidth<=c.clientWidth+1),icon:getComputedStyle(e.querySelector('.summary-stat-icon')).width,number:getComputedStyle(e.querySelector('.stat b')).fontSize,label:getComputedStyle(e.querySelector('.stat small')).fontSize,arrow:getComputedStyle(e.querySelector('#progressOverviewToggle svg')).width};});
   const collapsed=await inspectBar();assert.ok(collapsed.height>=52&&collapsed.height<=64&&collapsed.inside&&collapsed.fit&&collapsed.scroll<=collapsed.client+1&&collapsed.icon==='14px'&&collapsed.arrow==='18px',JSON.stringify({width,collapsed}));
   if(width<=390){assert.equal(collapsed.number,'13px');assert.equal(collapsed.label,'10px');}
   await page.locator('#progressOverviewToggle').click();assert.equal(await page.locator('#progressOverviewToggle').getAttribute('aria-expanded'),'true');
   const expanded=await inspectBar();assert.deepEqual(expanded,collapsed,'Barra mantém geometria quando expandida');
   await page.locator('#progressOverviewToggle').click();assert.equal(await page.locator('#progressOverviewToggle').getAttribute('aria-expanded'),'false');
   await page.evaluate(()=>openWeeklyEvolution());
   for(const scenario of [{first:null,last:null,fromZero:null,evolution:null},{first:14.17,last:14.63,fromZero:null,evolution:3.24},{first:12.5,last:25,fromZero:null,evolution:100},{first:30,last:10,fromZero:null,evolution:-66.67},{first:0,last:1234.56,fromZero:1234.56,evolution:null},{first:12,last:123.5,fromZero:null,evolution:929.17,aerobic:true}]){
    await page.evaluate(m=>{document.getElementById('weeklyEvolutionContent').innerHTML=weeklyPeriodSummary139(m,!!m.aerobic);},scenario);
    const boxes=await page.locator('.weekly131-overview .weekly-period-summary>div').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),children=[...e.children];return {width:r.width,height:r.height,scroll:e.scrollWidth,client:e.clientWidth,children:children.map(ch=>{const b=ch.getBoundingClientRect();return {center:Math.abs((b.left+b.right-r.left-r.right)/2),inside:b.top>=r.top-1&&b.bottom<=r.bottom+1,fit:ch.scrollWidth<=ch.clientWidth+1&&ch.scrollHeight<=ch.clientHeight+1}})}}));
    assert.equal(boxes.length,3);assert.ok(boxes.every(b=>b.height>=84&&b.height<=106&&Math.abs(b.height-boxes[0].height)<=1&&Math.abs(b.width-boxes[0].width)<=1&&b.scroll<=b.client+1&&b.children.every(c=>c.center<=2&&c.inside&&c.fit)),JSON.stringify({width,scenario,boxes}));
    assert.equal(await page.locator('.weekly139-metric-icon[aria-hidden="true"]').count(),3);
    if(width===390&&scenario.evolution===3.24)assert.ok(boxes.every(b=>Math.abs(b.height-84)<=1),'84px para valores usuais em 390px '+JSON.stringify(boxes));
    if(width>390&&scenario.evolution===3.24)assert.ok(boxes.every(b=>b.height<=90),'Altura compacta com expansão natural de texto '+JSON.stringify(boxes));
    if(scenario.first===null)assert.equal(await page.locator('.weekly-period-summary strong[aria-label="Sem dados suficientes"]').textContent(),'—');
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   console.log(JSON.stringify({width,weeklyMetricCards:'passed',progressBar:'passed',scenarios:6}));await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
