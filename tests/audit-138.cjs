// Regression suite: disposable browser data; never point at the published app.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const {execFileSync}=require('node:child_process');
const base='cc2dfed72c01c4b6a97be413d5b40d251b8b1625';
let legacyFiles=null;
const root = process.cwd();
const html=fs.readFileSync('index.html','utf8');
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
new Function(fs.readFileSync('service-worker.js','utf8'));
const server=http.createServer((req,res)=>{
 const requestPath=new URL(req.url,'http://localhost').pathname;
 // Reproduz o escopo de um projeto publicado em subdiretório no GitHub Pages.
 const pathname=requestPath.startsWith('/meu-treino/')?requestPath.slice('/meu-treino'.length):requestPath;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
 try{const name=path.relative(root,file);const body=legacyFiles?.[name]||fs.readFileSync(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1';
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let failed=0,passed=0;
 async function check(name,fn){try{await fn();console.log('PASS '+name);passed++;}catch(e){console.error('FAIL '+name+' '+e.stack);failed++;}}
 try{
  let p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);
  await check('inicialização real sem exceções',async()=>{await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>typeof state),'object');});
  await check('abertura silenciosa enquanto aguarda a trava e aviso real preservado',async()=>{
    const c=await browser.newContext();try{
      // Retém a solicitação inicial de forma determinística, sem liberar ou simular uma trava.
      await c.addInitScript(()=>{
        const request=LockManager.prototype.request;
        let release;
        const pending=new Promise(resolve=>{release=resolve;});
        window.releaseStartupTest=release;
        LockManager.prototype.request=function(name,...args){
          if(name==='meu-treino-exclusive-session-v1')return pending.then(()=>request.call(this,name,...args));
          return request.call(this,name,...args);
        };
      });
      const a=await c.newPage();await a.goto(url);
      await a.locator('#mtSessionGate').waitFor({state:'visible'});
      assert.equal(await a.locator('#mtSessionGate section').isVisible(),false);
      assert.equal(await a.locator('main').isVisible(),false);
      assert.equal(await a.evaluate(()=>getComputedStyle(document.getElementById('mtSessionGate')).backgroundColor),'rgb(12, 13, 13)');
      assert.equal(await a.evaluate(()=>typeof state),'undefined');
      await a.evaluate(()=>{window.releaseStartupTest();});
      await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      assert.equal(await a.locator('main').isVisible(),true);
      assert.equal(await a.evaluate(()=>typeof state),'object');
      const b=await c.newPage();await b.goto(url);
      assert.equal(await b.locator('#mtSessionGate section').isVisible(),false);
      await b.evaluate(()=>{window.releaseStartupTest();});
      await b.locator('#mtSessionRetry').waitFor({state:'visible'});
      assert.equal(await b.locator('#mtSessionGate section').isVisible(),true);
      assert.match(await b.locator('#mtSessionMessage').textContent(),/já está aberto/);
      assert.equal(await b.evaluate(()=>typeof state),'undefined');
    }finally{await c.close();}
  });
  await check('quantidade de séries: limites compartilhados e preservação de campos',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);
      await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      const result=await a.evaluate(()=>{
        const reference=[undefined,null,'',0,1,4,5,6,9,'7',-1];
        const values=[undefined,null,'',0,1,2,4.9,5,6,8,100,'3','abc',-2];
        const equivalent=reference.every(r=>values.every(v=>boundedExerciseSetCount139(v,r)===Math.max(1,Math.min(Math.max(5,Number(r)||1),Math.trunc(Number(v)||1)))));
        const before=localStorage.getItem('smartWorkoutData');
        const fieldValues=()=>[...document.querySelectorAll('#loadsBySet .edit-load-input')].map(i=>i.value);
        const flags=()=>[document.getElementById('decreaseSetsBtn').disabled,document.getElementById('increaseSetsBtn').disabled];
        applyExerciseSetFields139(['12','15'],3);
        const grow={value:fSets.value,loads:fieldValues(),flags:flags()};
        applyExerciseSetFields139(readLoadFields(),1);
        const shrink={value:fSets.value,loads:fieldValues(),flags:flags()};
        fSets.value='';applyExerciseSetFields139(readLoadFields(),1,false);
        const blank={value:fSets.value,loads:fieldValues(),flags:flags()};
        applyExerciseSetFields139(['12'],7);
        const legacy={value:fSets.value,count:fieldValues().length,flags:flags()};
        return {equivalent,grow,shrink,blank,legacy,unchanged:before===localStorage.getItem('smartWorkoutData')};
      });
      assert.deepEqual(result,{equivalent:true,grow:{value:'3',loads:['12','15',''],flags:[false,false]},shrink:{value:'1',loads:['12'],flags:[true,false]},blank:{value:'',loads:['12'],flags:[true,false]},legacy:{value:'7',count:7,flags:[false,true]},unchanged:true});
    }finally{await c.close();}
  });
  await check('calendário e data impossível',async()=>assert.equal(await p.evaluate(()=>auditWeekKey138('2026-11-29')&&!auditWeekKey138('2026-11-30')&&!auditWeekKey138('2026-02-30')&&!auditWeekKey138('2026-99-99')),true));
  await check('sessões duplicadas iguais e distintas',async()=>assert.equal(await p.evaluate(()=>{const a={id:'1',week:'2026-11-29',exercises:[]};const x={completedWorkouts:[a,{exercises:[],week:a.week,id:a.id},{...a,id:'2'}]};auditDeduplicate138(x);return x.completedWorkouts.length;}),2));
  await check('sessões conflitantes rejeitadas',async()=>assert.equal(await p.evaluate(()=>{try{auditDeduplicate138({completedWorkouts:[{id:'1',a:1},{id:'1',a:2}]});return false;}catch{return true;}}),true));
  await check('carga, tempo, Corpo e médias',async()=>assert.equal(await p.evaluate(()=>validUnitValue123('0','kg')&&validUnitValue123('12,5','kg')&&!validUnitValue123('-10','kg')&&!validUnitValue123('1:99','time')&&validUnitValue123('Corpo','mixed')&&weeklyMean120([{aerobic:false,loads:['Corpo','10','20'],done:[true,true,true]}],false)===15),true));
  await check('vínculos inválidos e alias circular',async()=>assert.equal(await p.evaluate(()=>{const x=structuredClone(state);x.futureAdjustments=[{id:'a',ficha:9999,exerciseId:'missing',day:null,text:'teste',done:false}];x.exerciseIdentity.aliases={A:'B',B:'A'};x.weeklyChecks[weekKey()]={Segunda_999:[true]};const a=auditIntegrity138(x);return a.some(v=>v.includes('Ajuste sem vínculo'))&&a.some(v=>v.includes('Marcação sem exercício'))&&a.some(v=>v.includes('Identidade circular'));}),true));
  await check('semana atual protegida',async()=>assert.equal(await p.evaluate(()=>weeklyDateKey(weeklyPeriods()[0])===weekKey()),true));
  await check('limpeza preserva semana de transição',async()=>assert.equal(await p.evaluate(()=>{const cutoff=new Date(2026,5,1);return auditKeepWeek138('2026-05-31',cutoff)&&!auditKeepWeek138('2026-05-24',cutoff)&&auditKeepWeek138('2026-06-07',cutoff);}),true));
  await check('médias separadas por unidade e séries Corpo',async()=>assert.equal(await p.evaluate(()=>{const week={records:[{aerobic:true,loads:['00:10','00:20'],done:[true,true]},{aerobic:false,loads:['Corpo','20'],done:[true,true]}],planned:[],pendingPlans:[],missedPlans:[],current:false};const kg=weeklyRecordsForUnit123(week,false),time=weeklyRecordsForUnit123(week,true);return kg.average===20&&time.records.length===1&&weeklyPeriodMetrics([kg]).sets===2&&weeklyPeriodMetrics([week]).sets===4;}),true));
  await check('backup emergencial restaura rascunho compatível',async()=>assert.equal(await p.evaluate(()=>{const x=structuredClone(state),ficha=x.trainingLibrary.current.id;x.futureAdjustments=[];x.futureDraft={ficha,exerciseId:null,day:'Segunda',id:null,text:'rascunho teste'};const y=structuredClone(x);futureImportNotes(x,state,true);futureImportNotes(y,state,false);return x.futureDraft?.text==='rascunho teste'&&!y.futureDraft;}),true));
  await check('gravação rejeita vínculo inválido sem alterar o original',async()=>assert.equal(await p.evaluate(()=>{const before=localStorage.getItem('smartWorkoutData'),candidate=structuredClone(state);candidate.futureAdjustments=[{id:'test',ficha:9999,exerciseId:'missing',day:null,text:'teste',done:false}];try{persistWorkoutTransaction(candidate);return false;}catch{return localStorage.getItem('smartWorkoutData')===before;}}),true));
  await check('segunda aba não grava, recupera após fechamento',async()=>{
    const snapshot=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
    const before=await snapshot();const q=await context.newPage();await q.goto(url);
    await q.locator('#mtSessionRetry').waitFor({state:'visible'});
    assert.match(await q.locator('#mtSessionMessage').innerText(),/já está aberto/);
    assert.equal(await q.evaluate(()=>typeof state),'undefined');
    assert.deepEqual(await snapshot(),before);
    await p.close();await q.locator('#mtSessionRetry').click();await q.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
    assert.equal(await q.evaluate(()=>typeof state),'object');p=q;
  });
  await check('offline: reabre aplicação em cache e conserva ajuste salvo',async()=>{
    const c=await browser.newContext({viewport:{width:390,height:844}});try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      await a.evaluate(async()=>{await navigator.serviceWorker.ready;});
      await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
      assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'offline-note',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Ajuste offline',done:false}];})),true);
      await a.close();await c.setOffline(true);
      const b=await c.newPage();await b.goto(url);await b.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await b.evaluate(()=>state.futureAdjustments.some(n=>n.id==='offline-note')),true);
      assert.equal(await b.evaluate(()=>futureCommit(x=>{x.futureAdjustments[0].text='Salvo sem internet';})),true);
      assert.equal(await b.evaluate(()=>JSON.parse(localStorage.getItem('smartWorkoutData')).futureAdjustments[0].text),'Salvo sem internet');
    }finally{await c.close();}
  });
  await check('falha de quota mantém dados e cópia anterior',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'quota-note',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Original',done:false}];})),true);
      const outcome=await a.evaluate(()=>{const before=localStorage.getItem('smartWorkoutData'),old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='smartWorkoutRecoveryV2')throw new DOMException('Quota simulada','QuotaExceededError');return old.call(this,k,v);};try{const saved=futureCommit(x=>{x.futureAdjustments[0].text='Alterado';},true);return !saved&&localStorage.getItem('smartWorkoutData')===before&&state.futureAdjustments[0].text==='Original';}finally{Storage.prototype.setItem=old;}});
      assert.equal(outcome,true);
    }finally{await c.close();}
  });
  await check('recuperação de importação interrompida após fechar sessão',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'journal-note',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Antes da importação',done:false}];})),true);
      const original=await a.evaluate(()=>{const raw=localStorage.getItem('smartWorkoutData');const next=JSON.parse(raw);next.futureAdjustments[0].text='Importação incompleta';localStorage.setItem('smartWorkoutImportJournalV2',JSON.stringify({smartWorkoutData:raw,smartWorkoutProfileV1:null}));localStorage.setItem('smartWorkoutData',JSON.stringify(next));return raw;});
      const b=await c.newPage();await b.goto(url);await b.locator('#mtSessionRetry').waitFor({state:'visible'});assert.equal(await b.evaluate(()=>!!localStorage.getItem('smartWorkoutImportJournalV2')),true);
      await a.close();await b.locator('#mtSessionRetry').click();await b.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await b.evaluate(()=>localStorage.getItem('smartWorkoutImportJournalV2')),null);
      assert.equal(await b.evaluate(()=>state.futureAdjustments[0].text),'Antes da importação');
      assert.equal(JSON.parse(original).futureAdjustments[0].text,'Antes da importação');
    }finally{await c.close();}
  });
  await check('diálogo: foco inicial, Tab circular e retorno ao acionador',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      await a.evaluate(()=>{document.getElementById('headerMenuTrigger').focus();ruleConfirm('Teste acessível','Teste com dados descartáveis',()=>{});});
      const dialog=a.locator('#ruleConfirmation');await dialog.waitFor({state:'visible'});
      assert.equal(await a.evaluate(()=>document.activeElement.textContent),'Voltar');
      assert.equal(await dialog.locator('[role=dialog]').getAttribute('aria-labelledby'),'ruleConfirmation-heading');
      await a.keyboard.press('Shift+Tab');assert.equal(await a.evaluate(()=>document.activeElement.textContent),'Confirmar');
      await a.keyboard.press('Tab');assert.equal(await a.evaluate(()=>document.activeElement.textContent),'Voltar');
      await a.keyboard.press('Enter');await dialog.waitFor({state:'detached'});
      assert.equal(await a.evaluate(()=>document.activeElement.id),'headerMenuTrigger');
    }finally{await c.close();}
  });
  await check('layout móvel sem rolagem horizontal na tela inicial',async()=>{
    const c=await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true});try{const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);}finally{await c.close();}
  });
  await check('exportação real distingue backup comum de emergencial e importa rascunho',async()=>{
    const c=await browser.newContext({acceptDownloads:true});try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>futureCommit(x=>{const ficha=x.trainingLibrary.current.id;x.futureAdjustments=[{id:'saved',ficha,exerciseId:null,day:'Segunda',text:'Salvo',done:false}];x.futureDraft={ficha,exerciseId:null,day:'Segunda',id:null,text:'Pendente'};})),true);
      const readDownload=async fn=>{const promise=a.waitForEvent('download');await a.evaluate(fn);const d=await promise;return JSON.parse(fs.readFileSync(await d.path(),'utf8'));};
      const normal=await readDownload(()=>exportData());assert.equal(normal.futureAdjustments[0].text,'Salvo');assert.equal(normal.futureDraft,undefined);
      const emergency=await readDownload(()=>auditExportPending());assert.equal(emergency.futureDraft.text,'Pendente');
      assert.equal(await a.evaluate(()=>futureCommit(x=>{delete x.futureDraft;x.futureAdjustments[0].text='Outro ajuste';})),true);
      await a.locator('#importFile').setInputFiles({name:'emergencial.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(emergency))});
      await a.locator('#importBackupConfirm').waitFor({state:'visible'});await a.locator('#confirmImportBackupBtn').click();
      await a.locator('#importBackupConfirm').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>state.futureDraft?.text),'Pendente');
      assert.equal(await a.evaluate(()=>state.futureAdjustments[0].text),'Salvo');
    }finally{await c.close();}
  });
  await check('importação de arquivo inválido não altera base',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      const bad=await a.evaluate(()=>{const x=structuredClone(state);x.weeklyPlans={'2026-99-99':[]};return JSON.stringify(x);});
      const before=await a.evaluate(()=>localStorage.getItem('smartWorkoutData'));
      await a.locator('#importFile').setInputFiles({name:'invalido.json',mimeType:'application/json',buffer:Buffer.from(bad)});
      await a.locator('#catalogNotice').waitFor({state:'visible'});
      assert.equal(await a.locator('#importBackupConfirm').isVisible(),false);
      assert.equal(await a.evaluate(()=>localStorage.getItem('smartWorkoutData')),before);
    }finally{await c.close();}
  });
  await check('rascunho: digitação grava apenas registro leve e recupera última letra após fechamento',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      await a.evaluate(()=>{if(!futureCommit(()=>{}))throw Error('Base indisponível');openFuturePage();futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda'});});
      const before=await a.evaluate(()=>({base:localStorage.getItem('smartWorkoutData'),recovery:localStorage.getItem('smartWorkoutRecoveryV2')}));
      await a.locator('#futureEditorText').fill('Primeiro texto');await a.locator('#futureEditorText').fill('Último texto completo');
      const after=await a.evaluate(()=>({base:localStorage.getItem('smartWorkoutData'),recovery:localStorage.getItem('smartWorkoutRecoveryV2'),draft:JSON.parse(localStorage.getItem('smartWorkoutFutureDraftV1')),error:document.getElementById('futureEditorError').textContent}));
      assert.equal(after.base,before.base);assert.equal(after.recovery,before.recovery);assert.equal(after.draft.draft.text,'Último texto completo');assert.equal(after.error,'');
      await a.close();const b=await c.newPage();await b.goto(url);await b.locator('#mtSessionGate').waitFor({state:'hidden'});await b.evaluate(()=>openFuturePage());
      assert.equal(await b.locator('#futureEditorText').inputValue(),'Último texto completo');
      await b.evaluate(()=>futureCloseEditor());await b.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
      assert.equal(await b.evaluate(()=>state.futureDraft),undefined);
      await b.reload();await b.locator('#mtSessionGate').waitFor({state:'hidden'});assert.equal(await b.evaluate(()=>state.futureDraft),undefined);
    }finally{await c.close();}
  });
  await check('rascunho: falha de quota preserva texto anterior e base',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>{if(!futureCommit(()=>{}))return false;const d={ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda',id:null,text:'Anterior'};if(!auditDraftWrite138(d))return false;const before=localStorage.getItem('smartWorkoutData'),draft=localStorage.getItem('smartWorkoutFutureDraftV1'),set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='smartWorkoutFutureDraftV1')throw new DOMException('Quota simulada','QuotaExceededError');return set.call(this,k,v);};try{return !auditDraftWrite138({...d,text:'Novo'})&&state.futureDraft.text==='Anterior'&&localStorage.getItem('smartWorkoutData')===before&&localStorage.getItem('smartWorkoutFutureDraftV1')===draft;}finally{Storage.prototype.setItem=set;}}),true);
    }finally{await c.close();}
  });
  await check('rascunho: importação invalida registro antigo mesmo se permanecer no armazenamento',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      const data=await a.evaluate(()=>{if(!futureCommit(()=>{}))throw Error('Base indisponível');const x=structuredClone(state);delete x.futureDraft;const d={ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda',id:null,text:'Rascunho antigo'};if(!auditDraftWrite138(d))throw Error('Rascunho não protegido');return {backup:JSON.stringify(x),sidecar:localStorage.getItem('smartWorkoutFutureDraftV1')};});
      await a.locator('#importFile').setInputFiles({name:'outro-backup.json',mimeType:'application/json',buffer:Buffer.from(data.backup)});
      await a.locator('#importBackupConfirm').waitFor({state:'visible'});await a.locator('#confirmImportBackupBtn').click();await a.locator('#importBackupConfirm').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>state.futureDraft),undefined);
      await a.evaluate(raw=>localStorage.setItem('smartWorkoutFutureDraftV1',raw),data.sidecar);await a.reload();await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await a.evaluate(()=>state.futureDraft),undefined);
    }finally{await c.close();}
  });
  // Casos de negócio usam perfis descartáveis, sem acesso a dados reais.
  const seed138=async a=>a.evaluate(()=>{
    day='Segunda';
    return futureCommit(x=>{const e=(id,name)=>({id,name,muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']});const first=e('audit-a','Supino A'),second=e('audit-b','Supino B');x.exerciseCatalog=[first,second];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(first),structuredClone(second)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[{id:'audit-note',ficha:x.trainingLibrary.current.id,exerciseId:'audit-a',day:null,text:'Preservar ajuste',done:false}];});
  });
  await check('retorno ao aplicativo: calendário somente sem treino, edição ou bloqueio',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);
      await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      assert.equal(await seed138(a),true);
      const result=await a.evaluate(()=>{
        const today=calendarWorkoutDay(),other=days.find(d=>d!==today);
        // A navegação permitida atualiza a seleção, não as cargas ou exercícios.
        day=other;const workouts=JSON.stringify(state.workouts);
        resumeCalendarOnReturn139();
        const normal={day,stored:readUiState().selectedDay,unchanged:workouts===JSON.stringify(state.workouts)};
        const guards=[];
        const check=(name,set,restore)=>{
          day=other;const ui=localStorage.getItem(UI_STATE_KEY),data=localStorage.getItem('smartWorkoutData');
          try{set();resumeCalendarOnReturn139();guards.push({name,kept:day===other,ui:ui===localStorage.getItem(UI_STATE_KEY),data:data===localStorage.getItem('smartWorkoutData')});}
          finally{restore();}
        };
        const build=state.buildMode,edit=state.editRollback,unsaved=unsaved110,conflict=tabConflict,blocked=workoutStorageReadBlocked;
        check('build',()=>{state.buildMode=true;},()=>{state.buildMode=build;});
        check('edit',()=>{state.editRollback={};},()=>{state.editRollback=edit;});
        check('unsaved',()=>{unsaved110={};},()=>{unsaved110=unsaved;});
        check('conflict',()=>{tabConflict=true;},()=>{tabConflict=conflict;});
        check('storage',()=>{workoutStorageReadBlocked=true;},()=>{workoutStorageReadBlocked=blocked;});
        return {today,normal,guards};
      });
      assert.deepEqual(result.normal,{day:result.today,stored:result.today,unchanged:true});
      assert.equal(result.guards.length,5);assert.ok(result.guards.every(g=>g.kept&&g.ui&&g.data),JSON.stringify(result.guards));
      await a.evaluate(()=>{day='Segunda';startWorkout();});
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'active');
      assert.equal(await a.evaluate(()=>{const before=localStorage.getItem('smartWorkoutData'),ui=localStorage.getItem(UI_STATE_KEY);resumeCalendarOnReturn139();return day==='Segunda'&&state.sessions.Segunda.status==='active'&&before===localStorage.getItem('smartWorkoutData')&&ui===localStorage.getItem(UI_STATE_KEY);}),true);
    }finally{await c.close();}
  });
  await check('ficha: cancelar construção restaura exercícios, planejamento e ajustes',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      const original=await a.evaluate(()=>{recordWeeklyPlan(state);save();return {id:state.trainingLibrary.current.id,workouts:structuredClone(state.workouts),notes:structuredClone(state.futureAdjustments)};});
      await a.evaluate(()=>{requestLibrary('new');confirmLibraryAction();});
      assert.equal(await a.evaluate(()=>state.buildMode),true);
      assert.equal(await a.evaluate(()=>consultationWorkouts120().Segunda.length),2);
      await a.evaluate(()=>cancelBuild());
      const restored=await a.evaluate(()=>({id:state.trainingLibrary.current.id,workouts:state.workouts,notes:state.futureAdjustments}));
      assert.deepEqual(restored,original);
    }finally{await c.close();}
  });
  await check('treino: exercício inteiramente não realizado permanece no histórico sem cargas',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      await a.evaluate(()=>{startWorkout();});
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'active');
      const result=await a.evaluate(()=>{state.weeklyChecks[weekKey()]||={};state.weeklyChecks[weekKey()].Segunda_0=[true,false];state.weeklyChecks[weekKey()].Segunda_1=[false,false];if(!save())throw Error('Gravação falhou');finishWorkout();const w=state.completedWorkouts.at(-1);return {status:state.sessions.Segunda.status,records:w.exercises.map(e=>({id:e.exerciseId,done:e.completedSets,loads:e.loads,average:e.average})),cycle:w.planningCycle};});
      assert.equal(result.status,'finished');assert.equal(result.records.length,2);assert.deepEqual(result.records[0].done,[true,false]);assert.deepEqual(result.records[1].done,[false,false]);assert.deepEqual(result.records[1].loads,['','']);assert.equal(result.records[1].average,null);assert.ok(Number.isInteger(result.cycle));
    }finally{await c.close();}
  });
  await check('evolução: diferencia pendente, não realizado, parcial e sem planejamento',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.deepEqual(await a.evaluate(()=>{const p={sets:2},base={records:[],planned:[],pendingPlans:[],missedPlans:[],known:true};return [weeklyExerciseStatus({...base,planned:[p],pendingPlans:[p]}),weeklyExerciseStatus({...base,planned:[p],missedPlans:[p]}),weeklyExerciseStatus({...base,planned:[p],records:[{done:[true,false],loads:['20',''],plannedSets:2}]}),weeklyExerciseStatus(base),weeklyExerciseStatus({...base,known:false})];}),['pending','not-done','partial','not-planned','unknown']);
    }finally{await c.close();}
  });
  await check('acessibilidade: erro de carga anunciado e foco circular do editor de ajustes',async()=>{
    const c=await browser.newContext({viewport:{width:390,height:844}});try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.deepEqual(await a.evaluate(()=>{const i=document.createElement('input');i.value='-1';const error=auditLoadMessage(i);const invalid=i.getAttribute('aria-invalid');i.value='20';auditLoadMessage(i);return [!!error,invalid,i.getAttribute('aria-invalid')];}),[true,'true','false']);
      await a.evaluate(()=>{openFuturePage();futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda'});});
      const editor=a.locator('#futureEditorText');assert.equal(await editor.getAttribute('aria-describedby'),'futureEditorContext futureEditorError');
      assert.equal(await a.evaluate(()=>document.activeElement.id),'futureEditorText');
      await editor.fill('Teste de foco');await a.keyboard.press('Shift+Tab');assert.equal(await a.evaluate(()=>document.activeElement.id),'futureEditorSave');
      await a.keyboard.press('Tab');assert.equal(await a.evaluate(()=>document.activeElement.id),'futureEditorText');
      await a.evaluate(()=>futureCloseEditor());await a.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
      await a.locator('#futureEditor').waitFor({state:'hidden'});
    }finally{await c.close();}
  });
  await check('acessibilidade: contraste da paleta principal e tamanho mínimo do comando de recuperação',async()=>{
    const c=await browser.newContext({viewport:{width:320,height:640}});try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      const contrast=await a.evaluate(()=>{const css=getComputedStyle(document.documentElement);const rgb=v=>{const s=v.trim().replace('#','');if(!/^[0-9a-f]{6}$/i.test(s))throw Error('Cor inválida '+v);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);};const lum=c=>rgb(c).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};return ['--text','--muted','--accent'].map(k=>ratio(css.getPropertyValue(k),css.getPropertyValue('--panel')));});
      assert.ok(contrast.every(x=>x>=4.5),'Contraste da paleta: '+contrast.join(', '));
      const b=await c.newPage();await b.goto(url);await b.locator('#mtSessionRetry').waitFor({state:'visible'});const box=await b.locator('#mtSessionRetry').boundingBox();assert.ok(box.width>=44&&box.height>=44);
    }finally{await c.close();}
  });
  await check('treino: voltar e reiniciar substituem o registro e cancelar recupera a finalização',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      const id=await a.evaluate(()=>{startWorkout();toggleSet(0,0,true);finishWorkout();return state.completedWorkouts.at(-1).id;});
      await a.evaluate(()=>{returnDay();confirmResetDay();});
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'active');
      assert.equal(await a.evaluate(()=>checksFor('Segunda',0)[0]),true);
      await a.evaluate(()=>toggleSet(0,1,true));
      await a.evaluate(()=>finishWorkout());
      if(await a.locator('#ruleConfirmation[data-workout-completion]').count())await a.locator('#ruleConfirmation .primary').click();
      assert.deepEqual(await a.evaluate(()=>state.completedWorkouts.map(w=>w.id)),[id]);
      await a.evaluate(()=>{resetDay();confirmResetDay();});
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'active');
      assert.ok((await a.evaluate(()=>checksFor('Segunda',0))).every(v=>!v));
      await a.evaluate(()=>finishWorkout());
      await a.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'finished');
      assert.deepEqual(await a.evaluate(()=>state.completedWorkouts.map(w=>w.id)),[id]);
      assert.deepEqual(await a.evaluate(()=>state.completedWorkouts[0].exercises[0].completedSets),[true,true]);
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.restartCount),1);
    }finally{await c.close();}
  });
  await check('ficha: arquivar e reativar preserva ajustes e identidade; exclusão definitiva remove ajustes',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      const id=await a.evaluate(()=>state.trainingLibrary.current.id);
      await a.evaluate(()=>{requestLibrary('new');confirmLibraryAction();state.workouts.Segunda=[structuredClone(state.exerciseCatalog[0])];if(!save())throw Error('Falha ao salvar construção');concludeBuild();});
      assert.equal(await a.evaluate(id=>state.trainingLibrary.archived.some(t=>t.id===id),id),true);
      assert.equal(await a.evaluate(()=>state.futureAdjustments.length),1);
      const second=await a.evaluate(()=>state.trainingLibrary.current.id);
      await a.evaluate(id=>{requestLibrary('activate',id);confirmLibraryAction();},id);
      assert.equal(await a.evaluate(()=>state.trainingLibrary.current.id),id);
      assert.deepEqual(await a.evaluate(()=>state.workouts.Segunda.map(e=>e.id)),['audit-a','audit-b']);
      assert.equal(await a.evaluate(()=>state.futureAdjustments[0].id),'audit-note');
      await a.evaluate(id=>{requestLibrary('activate',id);confirmLibraryAction();},second);
      await a.evaluate(id=>{requestLibrary('delete',id);confirmLibraryAction();},id);
      assert.equal(await a.evaluate(id=>state.trainingLibrary.archived.some(t=>t.id===id),id),false);
      assert.equal(await a.evaluate(()=>state.futureAdjustments.length),0);
    }finally{await c.close();}
  });
  await check('edição: cancelar mantém ajuste, salvar retirada exclui somente o vínculo retirado',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      await a.evaluate(()=>{beginWorkoutEditing();deleteExercise(0);confirmDeleteExercise();if(unsaved110||!editingWorkout)throw Error('Falha ao gravar edição');});
      assert.equal(await a.evaluate(()=>state.futureAdjustments.length),1);
      await a.evaluate(()=>cancelWorkoutEditing());await a.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
      assert.equal(await a.evaluate(()=>state.workouts.Segunda.length),2);
      await a.evaluate(()=>{beginWorkoutEditing();deleteExercise(0);confirmDeleteExercise();if(unsaved110||!editingWorkout)throw Error('Falha ao gravar edição');concludeWorkoutEditing();});
      assert.equal(await a.locator('#ruleConfirmation h2').textContent(),'Excluir ajustes futuros');
      await a.locator('#ruleConfirmation').getByRole('button',{name:'Confirmar',exact:true}).click();
      await a.locator('#ruleConfirmation').waitFor({state:'detached'});
      const result=await a.evaluate(()=>({editing:editingWorkout,rollback:!!state.editRollback,unsaved:!!unsaved110,blocked:workoutStorageReadBlocked,conflict:tabConflict,ids:state.workouts.Segunda.map(e=>e.id),notes:state.futureAdjustments,storedNotes:JSON.parse(localStorage.getItem('smartWorkoutData')).futureAdjustments,issues:auditIntegrity138(state),pendingIssues:unsaved110?auditIntegrity138(unsaved110):[]}));
      assert.deepEqual(result.ids,['audit-b']);
      assert.equal(result.editing,false,JSON.stringify(result));
      assert.equal(result.rollback,false,JSON.stringify(result));
      assert.equal(result.unsaved,false,JSON.stringify(result));
      assert.deepEqual(result.notes,[],JSON.stringify(result));
      assert.deepEqual(result.storedNotes,[],JSON.stringify(result));
      assert.equal(await a.evaluate(()=>state.exerciseCatalog.length),2);
    }finally{await c.close();}
  });
  await check('planejamento: recupera semanas sem acesso somente com ficha e ciclo contínuos',async()=>{
    assert.deepEqual(await p.evaluate(()=>{const meta={id:1,planningCycle:1,periods:[{start:'01/11/2026',end:null}]};const item={trainingId:1,planningCycle:1,id:'gap',name:'Teste',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',day:'Segunda',version:'v',sets:2,measureUnit123:'kg',finalized:false};const x={weeklyPlans:{'2026-11-01':[item]},completedWorkouts:[]};const ok=recoverWeeklyPlanGaps122(x,'2026-11-29',meta,[item]);const y={weeklyPlans:{'2026-11-01':[item]},completedWorkouts:[]};const blocked=recoverWeeklyPlanGaps122(y,'2026-11-29',{...meta,planningCycle:2},[item]);return [ok,Object.keys(x.weeklyPlans).sort(),blocked,Object.keys(y.weeklyPlans)];}),[true,['2026-11-01','2026-11-08','2026-11-15','2026-11-22'],false,['2026-11-01']]);
  });
  await check('calendário: domingo, virada do mês e do ano mantêm referência semanal',async()=>{
    assert.deepEqual(await p.evaluate(()=>[new Date(2026,11,26,12),new Date(2026,11,27,12),new Date(2027,0,1,12),new Date(2027,0,3,12),new Date(2028,1,29,12)].map(d=>rawWeek110(+d))),['2026-12-20','2026-12-27','2026-12-27','2027-01-03','2028-02-27']);
  });
  await check('treino: fechamento automático impede novas marcações',async()=>{
    const c=await browser.newContext({timezoneId:'UTC'});try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T23:58:30Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);await a.evaluate(()=>{startWorkout();toggleSet(0,0,true);});
      await a.clock.setFixedTime(new Date('2026-12-03T23:59:10Z'));await a.evaluate(()=>toggleSet(0,1,true));
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'finished');
      assert.deepEqual(await a.evaluate(()=>state.completedWorkouts.at(-1).exercises[0].completedSets),[true,false]);
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.returnExpiresAt),null);
    }finally{await c.close();}
  });
  await check('treino: segunda sessão simultânea em outro dia não inicia',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      await a.evaluate(()=>{state.workouts['Terça']=[state.workouts.Segunda.pop()];save();startWorkout();toggleSet(0,0,true);day='Terça';startWorkout();});
      assert.equal(await a.evaluate(()=>state.sessions.Segunda.status),'active');
      assert.equal(await a.evaluate(()=>state.sessions['Terça'].status),'idle');
      assert.equal(await a.evaluate(()=>checksFor('Terça',0).some(Boolean)),false);
    }finally{await c.close();}
  });
  await check('ficha: mover exercício não transfere marcações entre dias',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      await a.evaluate(()=>{state.weeklyChecks[weekKey()]={Segunda_0:[true,false],Segunda_1:[false,true]};save();beginWorkoutEditing();openMoveDayDialog(0);moveExerciseToDay('Terça');});
      assert.deepEqual(await a.evaluate(()=>state.workouts['Terça'].map(e=>e.id)),['audit-a']);
      assert.deepEqual(await a.evaluate(()=>checksFor('Segunda',0)),[false,true]);
      assert.equal(await a.evaluate(()=>checksFor('Terça',0).some(Boolean)),false);
      assert.equal(await a.evaluate(()=>state.futureAdjustments[0].exerciseId),'audit-a');
    }finally{await c.close();}
  });
  await check('histórico: alteração de unidade não converte registros históricos',async()=>{
    assert.deepEqual(await p.evaluate(()=>{const x=structuredClone(state),e={id:'unit',name:'Teste',muscle:'Peitoral',sets:2,loads:['0','12,5']};x.exerciseCatalog=[structuredClone(e)];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[e];setCategoryUnit123(x,'Peitoral','kg');x.completedWorkouts=[{exercises:[{exerciseId:'unit',exerciseName:'Teste',muscle:'Peitoral',loads:['0','12,5'],completedSets:[true,true]}]}];changeMuscleUnit123(x,'Peitoral','time');return [exerciseUnit123(e,x),e.loads,x.completedWorkouts[0].exercises[0].measureUnit123,x.completedWorkouts[0].exercises[0].loads];}),['time',['',''],'kg',['0','12,5']]);
  });
  await check('evolução: retirar exercício não apaga histórico e religar recupera identidade',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      assert.equal(await seed138(a),true);
      await a.evaluate(()=>{startWorkout();toggleSet(0,0,true);finishWorkout({automatic:true});});
      const prior=await a.evaluate(()=>structuredClone(state.completedWorkouts));
      await a.evaluate(()=>{state.workouts.Segunda.shift();save();});
      assert.deepEqual(await a.evaluate(()=>weeklyGroups().map(g=>g.group.name)),['Supino B']);
      assert.deepEqual(await a.evaluate(()=>state.completedWorkouts),prior);
      await a.evaluate(()=>{state.workouts.Segunda.unshift(structuredClone(state.exerciseCatalog.find(e=>e.id==='audit-a')));save();});
      assert.equal(await a.evaluate(()=>{const g=weeklyGroups().find(g=>g.group.name==='Supino A');return weeklyRecords(g.group,weeklyPeriods()[0]).records.length;}),1);
    }finally{await c.close();}
  });
  await check('catálogo: identidade de exercício retirado é reutilizada sem colisão',async()=>{
    assert.equal(await p.evaluate(()=>{const e={name:'Teste de identidade',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada'};const x={exerciseIdentity:{retired:{[exerciseVariationSignature(e)]:'identidade-anterior'},aliases:{}},exerciseCatalog:[]};const id=identityForNew(e,x);return id==='identidade-anterior'&&!Object.hasOwn(x.exerciseIdentity.retired,exerciseVariationSignature(e));}),true);
  });
  await check('relógio: alteração retroativa mantém semana protegida e bloqueia operação',async()=>{
    const c=await browser.newContext({timezoneId:'UTC'});try{
      const a=await c.newPage();await a.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});assert.equal(await seed138(a),true);
      const before=await a.evaluate(()=>weekKey());await a.clock.setFixedTime(new Date('2026-11-25T15:00:00Z'));
      assert.equal(await a.evaluate(()=>clockUnsafe110()),true);assert.equal(await a.evaluate(()=>weekKey()),before);
      await a.evaluate(()=>startWorkout());assert.notEqual(await a.evaluate(()=>state.sessions.Segunda?.status),'active');
    }finally{await c.close();}
  });
  await check('confirmações distintas e consecutivas não são confundidas com clique duplo',async()=>{
    const c=await browser.newContext();try{
      const a=await c.newPage();await a.goto(url);await a.locator('#mtSessionGate').waitFor({state:'hidden'});
      const result=await a.evaluate(()=>{let first=0,second=0;ruleConfirm('Primeira ação','Teste',()=>{first++;ruleConfirm('Segunda ação','Teste',()=>second++);});const one=document.querySelector('#ruleConfirmation .primary');one.click();const two=document.querySelector('#ruleConfirmation .primary');two?.click();return {first,second,dialog:!!document.getElementById('ruleConfirmation')};});
      assert.deepEqual(result,{first:1,second:1,dialog:false});
    }finally{await c.close();}
  });
  await check('ajustes futuros: não exibe repetições legadas, preserva duração e dados',async()=>{
    const result=await p.evaluate(()=>{
      const cardio={name:'CORRIDA',muscle:'Aeróbico',measureUnit123:'time',sets:1,reps:['1h'],loads:['1h']};
      const strength={name:'Supino',muscle:'Peitoral',sets:1,reps:'12',loads:['20']};
      const before=JSON.stringify([cardio,strength]);
      const a=futureAttrs(cardio),b=futureAttrs(strength);
      return {a,b,preserved:before===JSON.stringify([cardio,strength])};
    });
    assert.ok(!result.a.includes('Repetições')&&!result.b.includes('Repetições'));
    assert.match(result.a,/<b>Série:<\/b> 1 \(60 min\.\)/);assert.match(result.b,/<b>Série:<\/b> 1<\/div>/);assert.ok(!result.a.includes('Duração')&&!result.b.includes('Duração'));assert.equal(result.preserved,true);
  });
  const upgradeUrl=new URL('/',url).href;
  await check('atualização v47 para v65 preserva dados e recusa outra aba',async()=>{
    const c=await browser.newContext();try{
      legacyFiles=Object.fromEntries(['index.html','service-worker.js'].map(f=>[f,execFileSync('git',['show',base+':'+f],{maxBuffer:4*1024*1024})]));
      const a=await c.newPage();await a.goto(upgradeUrl);
      await a.waitForFunction(()=>typeof state==='object');
      assert.match(await a.locator('.menu-version').textContent(),/1\.1\.37/);
      await a.evaluate(async()=>{await navigator.serviceWorker.ready;});
      await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
      assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'legacy-note',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Ajuste da versão anterior',done:false}];})),true);
      const b=await c.newPage();await b.goto(upgradeUrl);await b.waitForFunction(()=>typeof state==='object');
      legacyFiles=null;
      await a.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
      await a.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting,{},{timeout:20000});
      const denied=await a.evaluate(async()=>{let worker=null;const deadline=Date.now()+15000;while(!worker&&Date.now()<deadline){const r=await navigator.serviceWorker.getRegistration();worker=r?.waiting;if(!worker)await new Promise(resolve=>setTimeout(resolve,100));}if(!worker)throw new Error('Service Worker v65 não permaneceu em espera antes da solicitação de ativação');return new Promise(resolve=>{const fn=e=>{if(e.data?.type==='MEU_TREINO_ACTIVATION_DENIED'){navigator.serviceWorker.removeEventListener('message',fn);resolve(true);}};navigator.serviceWorker.addEventListener('message',fn);setTimeout(()=>{navigator.serviceWorker.removeEventListener('message',fn);resolve(false);},5000);worker.postMessage({type:'MEU_TREINO_ACTIVATE'});});});
      assert.equal(denied,true);assert.match(await a.locator('.menu-version').textContent(),/1\.1\.37/);
      await b.close();await a.reload();await a.waitForFunction(()=>typeof state==='object');
      await a.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
      await a.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
      await a.waitForFunction(()=>document.querySelector('.menu-version')?.textContent.includes('1.1.54')&&typeof state==='object'&&globalThis.MeuTreinoWorkoutUI?.active&&document.getElementById('mtSessionGate').hidden,{},{timeout:20000});
      assert.equal(await a.evaluate(()=>state.futureAdjustments.some(n=>n.id==='legacy-note'&&n.text==='Ajuste da versão anterior')),true);
      assert.equal(await a.evaluate(async()=>{const keys=await caches.keys();return keys.includes('meu-treino-v65')&&!keys.includes('meu-treino-v47');}),true);
    }finally{legacyFiles=null;await c.close();}
  });
  // Testa versões anteriores, incluindo a versão estável imediatamente anterior e a URL antiga.
  for(const {legacyAlias,stable,oldVersion,oldCache} of [{legacyAlias:false,stable:'9549014e3995a783f6d035ce549b382cfa9a4e43',oldVersion:'1.1.38',oldCache:'meu-treino-v48'},{legacyAlias:true,stable:'9549014e3995a783f6d035ce549b382cfa9a4e43',oldVersion:'1.1.38',oldCache:'meu-treino-cache-v6'},{legacyAlias:false,stable:'2b6dfef7d0893007189aec784cf2f6b4e7ac6ebe',oldVersion:'1.1.39',oldCache:'meu-treino-v49'},{legacyAlias:false,stable:'fbc9d0f1ae838e60a1f5e7d7dfc521585273623a',oldVersion:'1.1.40',oldCache:'meu-treino-v50'},{legacyAlias:false,stable:'788094383aa3eabc700fd42a5bf956b435bc7d84',oldVersion:'1.1.41',oldCache:'meu-treino-v51'}])await check('migração '+oldCache+' para v65 conserva dados, trava e caches alheios',async()=>{
    const c=await browser.newContext();try{
      const prior=f=>execFileSync('git',['show',stable+':'+f],{maxBuffer:4*1024*1024});
      const priorHtml=prior('index.html').toString('utf8');
      legacyFiles={'index.html':legacyAlias?priorHtml.replace("register('./service-worker.js'","register('./sw.js'"):priorHtml,'service-worker.js':prior('service-worker.js'),'sw.js':prior('sw.js')};
      const a=await c.newPage();
      // Capture the exact source at document entry, after the previous version's
      // pagehide/visibilitychange saves but before the candidate runs any code.
      await a.addInitScript(()=>{window.upgradeEntrySource=Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='meuTreinoMigrationGuardV1').sort().map(k=>[k,localStorage.getItem(k)]));});
      await a.goto(upgradeUrl);
      await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      assert.ok((await a.locator('.menu-version').textContent()).includes(oldVersion));
      await a.evaluate(async()=>{await navigator.serviceWorker.ready;});
      await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
      assert.equal(await a.evaluate(()=>navigator.serviceWorker.controller.scriptURL.endsWith('/sw.js')),legacyAlias);
      assert.equal(await a.evaluate(()=>futureCommit(x=>{x.futureAdjustments=[{id:'upgrade139',ficha:x.trainingLibrary.current.id,exerciseId:null,day:'Segunda',text:'Preservar na atualização',done:false}];})),true);
      await a.evaluate(async()=>{const c=await caches.open('outro-app-cache');await c.put(new URL('other',location.href),new Response('preservar'));});
      const raw=await a.evaluate(()=>localStorage.getItem('smartWorkoutData'));
      legacyFiles=null;
      await a.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
      await a.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting,{},{timeout:20000});
      assert.ok((await a.locator('.menu-version').textContent()).includes(oldVersion));
      await a.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
      await a.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
      await a.waitForFunction(()=>document.querySelector('.menu-version')?.textContent.includes('1.1.54')&&typeof state==='object'&&globalThis.MeuTreinoWorkoutUI?.active&&document.getElementById('mtSessionGate').hidden,{},{timeout:20000});
      assert.equal(await a.evaluate(()=>state.futureAdjustments.some(n=>n.id==='upgrade139'&&n.text==='Preservar na atualização')),true);
      const previous=JSON.parse(raw);
      assert.deepEqual(await a.evaluate(()=>state.futureAdjustments),previous.futureAdjustments);
      const migration=await a.evaluate(async()=>{
        const repo=await MeuTreinoIndexedDB.open();try{return {entry:window.upgradeEntrySource,after:Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='meuTreinoMigrationGuardV1').sort().map(k=>[k,localStorage.getItem(k)])),db:await repo.read()};}finally{repo.close();}
      });
      // No legacy writes after entering the candidate, and the exact final
      // source is what was copied into IndexedDB, including all internal fields.
      assert.deepEqual(migration.after,migration.entry);
      assert.equal(migration.db.values.smartWorkoutData,migration.entry.smartWorkoutData);
      assert.ok(migration.db.values.meuTreinoMigrationSourceFingerprintV1);
      // The old runtime saves the calendar selection and may refresh the draft
      // generation on pagehide. Compare all other fields without exception.
      const finalLegacy=JSON.parse(migration.entry.smartWorkoutData);
      assert.ok(['Segunda','Terça','Quarta','Quinta','Sexta','Sábado'].includes(finalLegacy.selectedDay));
      assert.equal(typeof finalLegacy.auditDraftGeneration138,'string');
      assert.ok(finalLegacy.auditDraftGeneration138.length);
      assert.deepEqual(finalLegacy,{...previous,selectedDay:finalLegacy.selectedDay,auditDraftGeneration138:finalLegacy.auditDraftGeneration138});
      assert.equal(await a.evaluate(async oldCache=>{const keys=await caches.keys();return keys.includes('meu-treino-v65')&&keys.includes('outro-app-cache')&&!keys.includes(oldCache)&&!keys.includes('meu-treino-v48')&&!keys.includes('meu-treino-cache-v6');},oldCache),true);
      assert.equal(await a.evaluate(()=>navigator.serviceWorker.controller.scriptURL.endsWith('/sw.js')),legacyAlias);
      const second=await c.newPage();await second.goto(upgradeUrl);await second.locator('#mtSessionRetry').waitFor({state:'visible'});assert.equal(await second.evaluate(()=>typeof state),'undefined');await second.close();
      await a.close();await c.setOffline(true);
      const offline=await c.newPage();await offline.goto(upgradeUrl);await offline.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});assert.equal(await offline.evaluate(()=>state.futureAdjustments[0].text),'Preservar na atualização');
    }finally{legacyFiles=null;await c.close();}
  });
  await check('migração em subdiretório preserva recursos externos em caches mistos',async()=>{
    const c=await browser.newContext();try{
      const stable='9549014e3995a783f6d035ce549b382cfa9a4e43';
      legacyFiles=Object.fromEntries(['index.html','service-worker.js'].map(f=>[f,execFileSync('git',['show',stable+':'+f],{maxBuffer:4*1024*1024})]));
      const a=await c.newPage();const scopedUrl=new URL('meu-treino/',upgradeUrl).href;await a.goto(scopedUrl);
      await a.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      await a.evaluate(async()=>{await navigator.serviceWorker.ready;});
      await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
      assert.match(await a.locator('.menu-version').textContent(),/1\.1\.38/);
      assert.equal(await a.evaluate(()=>navigator.serviceWorker.controller.scriptURL.endsWith('/meu-treino/service-worker.js')),true);
      await a.evaluate(async()=>{
        const owned=new URL('legacy-resource',location.href).href;
        const outside=new URL('/outro-app/resource',location.href).href;
        for(const [name,entries] of [
          ['meu-treino-cache-v46',[[owned,'interno'],[outside,'externo']]],
          ['meu-treino-pwa-v45',[[outside,'somente externo']]],
          ['meu-treino-v44',[[owned,'somente interno']]],
          ['meu-treino-v43-outro',[[owned,'nome desconhecido']]],
          ['outro-app-cache',[[outside,'outro app']]]
        ]){
          const cache=await caches.open(name);
          for(const [key,value] of entries)await cache.put(key,new Response(value));
        }
      });
      legacyFiles=null;
      await a.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update();});
      await a.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting,{},{timeout:20000});
      await a.locator('#safeUpdateDialog').waitFor({state:'visible',timeout:20000});
      await a.locator('#safeUpdateDialog').getByRole('button',{name:'Atualizar',exact:true}).click();
      await a.waitForFunction(()=>document.querySelector('.menu-version')?.textContent.includes('1.1.54')&&typeof state==='object'&&globalThis.MeuTreinoWorkoutUI?.active&&document.getElementById('mtSessionGate').hidden,{},{timeout:20000});
      const result=await a.evaluate(async()=>{
        const owned=new URL('legacy-resource',location.href).href;
        const outside=new URL('/outro-app/resource',location.href).href;
        const keys=await caches.keys();
        const read=async(name,key)=>keys.includes(name)?(await (await caches.open(name)).match(key))?.text():undefined;
        return {current:keys.includes('meu-treino-v65'),old:keys.includes('meu-treino-v48'),
          mixedInside:await read('meu-treino-cache-v46',owned),mixedOutside:await read('meu-treino-cache-v46',outside),
          outsideOnly:await read('meu-treino-pwa-v45',outside),ownedOnly:keys.includes('meu-treino-v44'),
          unknown:await read('meu-treino-v43-outro',owned),otherApp:await read('outro-app-cache',outside)};
      });
      assert.deepEqual(result,{current:true,old:false,mixedInside:undefined,mixedOutside:'externo',outsideOnly:'somente externo',ownedOnly:false,unknown:'nome desconhecido',otherApp:'outro app'});
      await a.close();await c.setOffline(true);
      const offline=await c.newPage();await offline.goto(scopedUrl);await offline.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
      assert.match(await offline.locator('.menu-version').textContent(),/1\.1\.54/);
    }finally{legacyFiles=null;await c.close();}
  });
 }finally{await browser.close();server.close();}
 console.log(JSON.stringify({passed,failed}));if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
