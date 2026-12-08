// Real browser captures of the actual committed HTML, with isolated synthetic data.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const playwright=require('playwright'),engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const baseline='0d85b1d9efb846543fd5ca8f96fc31b150212341';
const out=path.join(root,'audit-visual-evidence',engine);fs.mkdirSync(out,{recursive:true});
const manifest=[];
function serve(dir){return http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(dir,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(dir+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'})[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));}catch{return res.writeHead(404).end();}});}
(async()=>{let browser,beforeDir;try{
 browser=await playwright[engine].launch();
 const versions=[{name:'depois',dir:root,sha:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),strict:true}];
 if(engine==='chromium'){beforeDir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mt-baseline-'));execFileSync('git',['worktree','add','--detach',beforeDir,baseline],{cwd:root});versions.unshift({name:'antes',dir:beforeDir,sha:baseline,strict:false});}
 for(const v of versions){
 const server=serve(v.dir);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 try{
 for(const viewport of [{width:390,height:844},...(v.strict?[{width:320,height:640}]:[])]){
 for(const mode of ['ativo','edicao','construcao']){
 const ctx=await browser.newContext({viewport,timezoneId:'UTC',reducedMotion:'reduce',serviceWorkers:'block',deviceScaleFactor:1});try{
 const page=await ctx.newPage(),errors=[],warnings=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')warnings.push(m.text());});page.setDefaultTimeout(15000);
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
 const ready=async()=>{await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await page.waitForFunction(()=>MeuTreinoWorkoutUI.active&&!MeuTreinoWorkoutUI.busy);};
 const settled=()=>page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy);
 const capture=async label=>{if(engine!=='chromium'||viewport.width!==390)return;const filename=v.name+'-'+label+'.png';await page.screenshot({path:path.join(out,filename),animations:'disabled'});manifest.push({filename,commit:v.sha,viewport,mode});};
 await page.goto(url+'?auditoria-legado=1');await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
 await page.evaluate(strict=>{
  const e={id:'audit-reference-a',name:'Supino reto',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:3,loads:['20','25','30']};
  const b={...e,id:'audit-reference-b',name:'Supino inclinado'};
  day='Quinta';
  if(!futureCommit(x=>{
   const cal=d=>captureWorkoutCalendar(new Date(d+'T12:00:00Z'));
   x.exerciseCatalog=[e,b];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Quinta=[structuredClone(e),structuredClone(b)];delete x.emptyNewLibrary;x.trainingLibrary.current.name='Ficha atual';x.selectedDay=day;
   const make=(id,date)=>({id,trainingId:x.trainingLibrary.current.id,trainingName:'Ficha histórica',day:'Quinta',week:cal(date).week,calendar:cal(date),startedAt:date+'T10:00:00Z',finishedAt:date+'T11:00:00Z',durationMs:3600000,exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,equipment:e.equipment,execution:e.execution,grip:e.grip,measureUnit123:'kg',completedSets:[true,true,false],loads:['20','25',''],plannedLoads:[null,null,'30'],average:22.5}]});
   const legacy=make('audit-legacy','2026-11-16');delete legacy.calendar;
   x.completedWorkouts=[make('audit-dated',strict?'2026-11-26':'2026-12-01'),legacy];if(strict){const current=make('audit-current','2026-12-01');current.exercises[0].loads=['99','99',''];x.completedWorkouts.push(current);x.weeklyPlans||={};x.weeklyPlans['2026-11-22']=[{...e,trainingId:x.trainingLibrary.current.id,planningCycle:planningCycle122(x.trainingLibrary.current),day:'Quinta',finalized:true,measureUnit123:'kg',version:evolutionVersion(e,x)}];delete x.weeklyPlans['2026-11-22'][0].loads;delete x.weeklyPlans['2026-11-22'][0].note;}x.performanceDays114={'2026-12-02':{trainingId:x.trainingLibrary.current.id,trainingName:'Ficha atual',planned:true,calendar:cal('2026-12-02')}};
  }))throw Error('Fixture inválida');
 },v.strict);
 await page.goto(url);await ready();
 const cards=page.locator('#exerciseList .exercise'),ref=cards.first().locator('.history-reference-btn'),modal=page.locator('#lastWorkoutDialog114');
 const expand=async()=>{if(await cards.first().evaluate(e=>e.classList.contains('is-collapsed')))await page.locator('#exerciseList .exercise-collapse-all-btn').click();await cards.first().waitFor({state:'visible'});};
 const collapse=async()=>{if(!await cards.first().evaluate(e=>e.classList.contains('is-collapsed')))await page.locator('#exerciseList .exercise-collapse-all-btn').click();};
 const check=async (label,latest=false)=>{
  await expand();await ref.scrollIntoViewIfNeeded();
  const available=await ref.isEnabled(),visible=await ref.isVisible();
  if(v.strict){assert.ok(visible&&available,label+' botão indisponível');if(await cards.count()>1){const second=cards.nth(1).locator('.history-reference-btn');const expected=label==='ativo';assert.equal(await second.isEnabled(),expected,'Decisão 51: habilitar com histórico confirmado de qualquer semana');if(expected){const before=await page.evaluate(()=>JSON.stringify(state));await second.click();await modal.waitFor({state:'visible'});assert.match(await modal.innerText(),/Não há registros de treino na semana anterior/);assert.equal(await modal.locator('.history-reference-series-item').count(),0);await modal.getByRole('button',{name:'Fechar',exact:true}).click();await modal.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>JSON.stringify(state)),before);}}}
  await capture(label+'-card');
  if(visible&&available){
   const before=await page.evaluate(()=>JSON.stringify(state));
   await ref.click();await modal.waitFor({state:'visible'});
   const dialogText=await modal.innerText();assert.match(dialogText,/Ficha histórica/);assert.match(dialogText,/20 kg/);assert.match(dialogText,/25 kg/);assert.match(dialogText,/30 kg/);assert.equal(await modal.locator('.history-reference-series-item').count(),3);if(v.strict){assert.equal(await modal.locator('.history-series-caption.missed').innerText(),'Não realizada');assert.match(dialogText,/26\/11\/2026/);assert.doesNotMatch(dialogText,/99 kg|Valor histórico não registrado/);}
   await capture(label+'-dialogo');
   await modal.getByRole('button',{name:'Fechar',exact:true}).click();await modal.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>JSON.stringify(state)),before,'Consulta não pode alterar dados');assert.equal(await ref.evaluate(e=>document.activeElement===e),true,'Foco restaurado');
  }
  await collapse();if(v.strict){assert.equal(await ref.isVisible(),false,label+' recolhido');const gap=await cards.first().evaluate(e=>{const c=e.getBoundingClientRect(),a=e.querySelector('.exnum').getBoundingClientRect(),b=e.querySelector('.exercise-meta > span:last-child').getBoundingClientRect();return {top:a.top-c.top,bottom:c.bottom-b.bottom,height:c.height};});assert.ok(Math.abs(gap.top-gap.bottom)<=1&&gap.height<142,'Collapsed spacing: '+JSON.stringify(gap));}await capture(label+'-recolhido');await expand();
  manifest.push({commit:v.sha,viewport,mode,label,available,visible,readOnly:available&&visible});
 };
 if(mode==='ativo'){
  if(v.strict){await page.evaluate(()=>openSummaryPage());await page.locator('#summaryPage').waitFor({state:'visible'});const dayCard=page.locator('.summary-day-card').filter({has:page.locator('h3',{hasText:'Quinta'})});await dayCard.locator('summary').click();const equipment=dayCard.locator('.summary-exercise-row .summary-equipment');assert.equal(await equipment.count(),2);assert.deepEqual(await equipment.allTextContents(),['Barra','Barra']);assert.deepEqual(await equipment.evaluateAll(es=>es.map(e=>getComputedStyle(e).color)),['rgb(215, 255, 0)','rgb(215, 255, 0)']);await capture('resumo-equipamentos');await page.evaluate(()=>closeSummaryPage());}
  await check('normal');
  if(v.strict){
   const cross=await page.evaluate(()=>{
    const x=structuredClone(state),a=x.workouts.Quinta[0],b=x.workouts.Quinta[1],before=JSON.stringify(x),period=weeklyPeriods()[1];
    const direct=weeklyHistoryReference152(a,x),evolution=weeklyRecords({...a,ids:[weeklyEvolutionIdentity(a,x)]},period,null,x);
    const old=x.completedWorkouts.find(w=>w.id==='audit-dated'),legacy=x.completedWorkouts.find(w=>w.id==='audit-legacy');
    const baseline={week:direct.week,values:direct.sections[0].series.map(s=>s.value),evolution:evolution.records[0].loads,readOnly:JSON.stringify(x)===before};
    const added=structuredClone(old);added.id='audit-second-prior';added.trainingId=99;added.trainingName='Ficha B histórica';added.finishedAt='2026-11-27T11:00:00Z';added.startedAt='2026-11-27T10:00:00Z';added.calendar=captureWorkoutCalendar(new Date('2026-11-27T11:00:00Z'));added.exercises[0].completedSets=[true,true,false];added.exercises[0].loads=['0','Corpo',''];added.exercises[0].measureUnit123='mixed';delete added.exercises[0].plannedLoads;
    x.completedWorkouts.push(added);x.weeklyPlans['2026-11-22'].push({id:b.id,name:b.name,muscle:b.muscle,equipment:b.equipment,execution:b.execution,grip:b.grip,trainingId:old.trainingId,planningCycle:planningCycle122(old),day:old.day,sets:2,finalized:true,measureUnit123:'kg',version:evolutionVersion(b,x)});
    const persisted=JSON.stringify(x),missed=weeklyHistoryReference152(b,x),multi=weeklyHistoryReference152(a,x),daily=weeklyPerformanceSummarizer152(x)(old);
    const legacyOnly=structuredClone(x);legacyOnly.completedWorkouts=[legacy];delete legacyOnly.weeklyPlans['2026-11-22'];const noPrior=weeklyHistoryReference152(a,legacyOnly);
    const currentOnly=structuredClone(x);currentOnly.completedWorkouts=[currentOnly.completedWorkouts.find(w=>w.id==='audit-current')];delete currentOnly.weeklyPlans['2026-11-22'];const currentRef=weeklyHistoryReference152(a,currentOnly);if(!currentRef||currentRef.sections.length!==0||currentRef.done!==0||currentRef.planned!==0)throw Error('Decision 51: current-week-only history enables empty previous-week reference');const none=structuredClone(currentOnly);none.completedWorkouts=[];if(weeklyHistoryReference152(a,none)!==null)throw Error('No history or previous-week plan must remain disabled');
    const timed=structuredClone(x);const rec=timed.completedWorkouts.find(w=>w.id==='audit-second-prior');rec.exercises[0].measureUnit123='time';rec.exercises[0].loads=['00:30','01:20',''];const time=weeklyHistoryReference152(a,timed);
    return {baseline,missed:{status:missed.status,planned:missed.planned,done:missed.done},multi:{dates:multi.sections.map(s=>s.date),values:multi.sections.map(s=>s.series.map(v=>v.value)),status:multi.status},daily:{done:daily.done,planned:daily.planned,status:daily.status},noPrior:{sections:noPrior.sections.length,done:noPrior.done},time:time.sections.at(-1).unit,readOnly:JSON.stringify(x)===persisted};
   });
   assert.deepEqual(cross.baseline,{week:'2026-11-22',values:['20','25','30'],evolution:['20','25',''],readOnly:true});
   assert.deepEqual(cross.missed,{status:'not-done',planned:2,done:0});
   assert.deepEqual(cross.multi,{dates:['2026-11-26','2026-11-27'],values:[['20','25','30'],['0','Corpo',null]],status:'partial'});
   assert.deepEqual(cross.daily,{done:2,planned:5,status:'partial'});assert.deepEqual(cross.noPrior,{sections:0,done:0});assert.equal(cross.time,'time');assert.equal(cross.readOnly,true);
   console.log(JSON.stringify({engine,viewport,sharedWeeklySelection:true,legacyValues:true,missedPlan:true,multipleSheets:true,calendarDenominator:true,readOnly:true}));

   await page.evaluate(()=>{const form=document.getElementById('exerciseForm');let submissions=0;const intercept=e=>{if(e.target===form){submissions++;e.preventDefault();e.stopImmediatePropagation();}};document.addEventListener('submit',intercept,true);try{const submit=()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));auditRememberForm(form.id);submit();submit();if(submissions!==1)throw Error('Duplicate submission in same opening not blocked');auditRememberForm(form.id);submit();if(submissions!==2)throw Error('New opening incorrectly blocked');}finally{document.removeEventListener('submit',intercept,true);}});
   const before=await page.evaluate(()=>structuredClone(state));
   await page.evaluate(()=>editExercise(0));await page.locator('#modal').waitFor({state:'visible'});
   assert.equal(await page.locator('#fSets').isDisabled(),false);assert.equal(await page.locator('#fNote').isDisabled(),true);
   await page.locator('#increaseSetsBtn').click();assert.equal(await page.locator('#fSets').inputValue(),'4');await page.locator('#editLoad0').fill('27');await page.locator('#editLoad3').fill('35');await page.locator('#exerciseForm button[type=submit]').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('modal').classList.contains('open')&&state.workouts.Quinta[0].loads[0]==='27');
   const after=await page.evaluate(()=>structuredClone(state));assert.deepEqual(after.completedWorkouts,before.completedWorkouts);assert.deepEqual(after.exerciseCatalog,before.exerciseCatalog);assert.deepEqual(after.workouts.Quinta[0],{...before.workouts.Quinta[0],sets:4,loads:['27',...before.workouts.Quinta[0].loads.slice(1),'35']});
   await page.evaluate(()=>{openFuturePage();futureGoDay('Quinta');});assert.equal(await page.locator('#futureCards .future-card').first().locator('.history-meta-icon').count(),3);await capture('ajustes-futuros');await page.evaluate(()=>closeFuturePage());
  }
  await page.evaluate(()=>openPerformance114());await page.locator('#performancePage114').waitFor({state:'visible'});await capture('desempenho');
  const perf=page.locator('#performancePage114');const legacy=perf.locator('#performanceUndatedButton114');
  if(await legacy.isVisible()){await legacy.scrollIntoViewIfNeeded();await legacy.click();await page.locator('#performanceDetails114').waitFor({state:'visible'});await capture('historico-sem-data');await page.locator('#performanceDetails114').getByRole('button',{name:'Fechar',exact:true}).click();}
  const details=perf.locator('.evolution-info summary');if(await details.isVisible()){await details.scrollIntoViewIfNeeded();await capture('rodape-recolhido');await details.click();await capture('rodape-expandido');}
  await page.evaluate(()=>closePerformance114());
  await page.evaluate(()=>openSettings());await page.locator('#settingsPage').waitFor({state:'visible'});await capture('configuracoes');
  if(v.strict){for(const [id,val] of [['settingsCards','open'],['settingsProgress','open']])await page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},val);}
  await page.locator('#restTimerMode').evaluate(e=>{e.value='auto';e.dispatchEvent(new Event('change',{bubbles:true}));});await page.locator('#settingsSave').click();if(v.strict){await page.locator('#settingsPage').waitFor({state:'hidden'});assert.equal(await cards.first().evaluate(e=>e.classList.contains('is-collapsed')),false);assert.equal(await page.locator('#progressOverviewContent').isVisible(),true);}else await page.evaluate(()=>{cancelSettings();closeHeaderMenu();});
  await page.evaluate(()=>MeuTreinoWorkoutUI.route('start',{targetDay:'Quinta',selectedDay:'Quinta'}));await page.waitForFunction(()=>state.sessions.Quinta?.status==='active'&&!MeuTreinoWorkoutUI.busy);
  await page.evaluate(()=>toggleSet(0,0,true));await page.waitForFunction(()=>state.weeklyChecks[state.sessions.Quinta.week].Quinta_0?.[0]===true&&!MeuTreinoWorkoutUI.busy);
  await page.clock.setFixedTime(new Date('2026-12-03T15:00:15Z'));await page.waitForFunction(()=>document.querySelector('#restTimerButton b').textContent==='00:45');
  await page.evaluate(()=>window.scrollTo(0,0));await capture('cronometro');
  if(v.strict){const before=await page.evaluate(()=>structuredClone(state));await page.evaluate(()=>editExercise(0));assert.equal(await page.locator('#fSets').isDisabled(),false);assert.equal(await page.locator('#fNote').isDisabled(),true);await page.locator('#decreaseSetsBtn').click();await page.locator('#editLoad0').fill('28');await page.locator('#exerciseForm button[type=submit]').click();await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&!document.getElementById('modal').classList.contains('open')&&state.workouts.Quinta[0].sets===3);const after=await page.evaluate(()=>structuredClone(state));assert.deepEqual(after.sessions.Quinta.performedLoads,before.sessions.Quinta.performedLoads);assert.deepEqual(after.completedWorkouts,before.completedWorkouts);assert.equal(after.weeklyChecks[after.sessions.Quinta.week].Quinta_0[0],true);assert.equal(after.workouts.Quinta[0].loads[0],'28');
   await page.evaluate(()=>toggleSet(0,2,true));await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.weeklyChecks[state.sessions.Quinta.week].Quinta_0[2]===true);
   await page.evaluate(()=>editExercise(0));assert.equal(await page.locator('#fSets').getAttribute('min'),'3');assert.equal(await page.locator('#decreaseSetsBtn').isDisabled(),true);await page.evaluate(()=>closeModal());
   await page.evaluate(()=>finishWorkout());await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.sessions.Quinta.status==='finished');const balance=page.locator('#workoutBalance114');if(await balance.isVisible())await balance.getByRole('button',{name:'Fechar',exact:true}).click();
   const deadline=await page.evaluate(()=>actionDeadline(state.sessions.Quinta));assert.ok(deadline>0,'Retomada precisa ter prazo válido');await page.clock.setFixedTime(new Date(deadline+1000));const historic=await page.evaluate(()=>JSON.stringify(state.completedWorkouts));
   await page.evaluate(()=>editExercise(0));await page.locator('#modal').waitFor({state:'visible'});assert.equal(await page.locator('#fSets').isDisabled(),false);assert.equal(await page.locator('#fSets').getAttribute('min'),'1','Prazo de retomada expirado');assert.equal(await page.locator('#decreaseSetsBtn').isDisabled(),false);await page.locator('#decreaseSetsBtn').click();assert.equal(await page.locator('#fSets').inputValue(),'2');await page.locator('#exerciseForm button[type=submit]').click();try{await page.waitForFunction(()=>!MeuTreinoWorkoutUI.busy&&state.workouts.Quinta[0].sets===2);}catch(error){console.error(JSON.stringify({engine,viewport,phase:'finished-edit',warnings,diagnostic:await page.evaluate(()=>{const s=state.sessions.Quinta,x=structuredClone(state);let candidate;try{prepareFichaLoads151(x,'Quinta',0,{id:x.workouts.Quinta[0].id,sets:2,loads:x.workouts.Quinta[0].loads.slice(0,2)});prepareWorkoutForSave(x,'Quinta');candidate={shape:isValidWorkoutData(x),integrity:auditIntegrity138(x)};}catch(e){candidate={error:e.message};}return {now:Date.now(),deadline:actionDeadline(s),clockUnsafe:clockUnsafe110(),busy:MeuTreinoWorkoutUI.busy,sets:state.workouts.Quinta[0].sets,formSets:fSets.value,modal:modal.classList.contains('open'),notice:document.getElementById('catalogNoticeMessage')?.textContent,candidate};})}));throw error;}assert.equal(await page.evaluate(()=>JSON.stringify(state.completedWorkouts)),historic);await page.evaluate(()=>{const saved=state.sessions.Quinta,marks=state.weeklyChecks[saved.week].Quinta_0;if(marks[2]!==true||state.workouts.Quinta[0].sets!==2||auditIntegrity138(state).length)throw Error('Finalized marks or integrity not preserved');const invalid=structuredClone(state);invalid.weeklyChecks[saved.week].Quinta_0[3]=true;if(!auditIntegrity138(invalid).some(x=>x.includes('Marcação sem exercício ou série')))throw Error('Unrecorded mark must be rejected');});
   console.log(JSON.stringify({engine,viewport,markedSeriesProtected:true,finishedHistoryUnchanged:true}));
  }
 }else if(mode==='edicao'){
  await page.evaluate(()=>beginWorkoutEditing());await page.waitForFunction(()=>!!state.editRollback&&editingWorkout&&!MeuTreinoWorkoutUI.busy);
 }else{
  await page.evaluate(()=>{requestLibrary('new');confirmLibraryAction();});await page.waitForFunction(()=>!!state.buildMode&&!MeuTreinoWorkoutUI.busy);
  await page.evaluate(()=>{const e=structuredClone(state.exerciseCatalog.find(e=>e.id==='audit-reference-a'));MeuTreinoWorkoutUI.route('editCard',{targetDay:'Quinta',destination:'Quinta',exercise:e,adding:true,index:null,confirmed:true,selectedDay:'Quinta'},()=>auditRenderNavigation());});
  await page.waitForFunction(()=>state.workouts.Quinta?.length===1&&!MeuTreinoWorkoutUI.busy);
 }
 await check(mode);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({version:v.name,sha:v.sha,engine,viewport,mode,consultation:'checked',errors:errors.length}));
 }finally{await ctx.close();fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));}
 }
 }
 }finally{await new Promise(r=>server.close(r));}
 }
 }finally{await browser?.close();if(beforeDir){execFileSync('git',['worktree','remove','--force',beforeDir],{cwd:root});}}
})().catch(e=>{console.error(e);process.exitCode=1;});
