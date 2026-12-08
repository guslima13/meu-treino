
/* Independent, read-only page. All summaries use the confirmed history API. */
const performance114={period:'month',year:0,month:0,ficha:null,metric:'sessions',scroll:0,background:[]};
const performanceMonths114=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const performanceShort114=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const performanceStatus114={complete:'Completo',partial:'Parcial',missed:'Previsto e não realizado',rest:'Sem treino previsto',running:'Em andamento',unknown:'Sem registro suficiente',future:'Data futura',pending:'Previsto para hoje'};
const performanceGlyph114={complete:'✓',partial:'−',missed:'×',rest:'○',running:'◷',unknown:'·',future:'',pending:'·'};
const performanceEl114=id=>document.getElementById(id);
const performanceDate114=d=>d?d.split('-').reverse().join('/'):'Data original não registrada';
function performanceDuration114(ms){if(ms===null||!Number.isFinite(ms))return '—';const n=Math.round(ms/60000);return (n>=60?Math.floor(n/60)+'h ':'')+(n%60)+'min';}
function performancePercent114(n){return n===null?'—':Math.round(n)+'%';}
function performanceRatio114(n,d){return n===null||d===null?'—':n+'/'+d;}
function performanceDateKey114(y,m,d){return String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');}
function historicalDisplayDate151(w){const original=MeuTreinoTrainingHistory.recordedDate(w);if(original)return original;const raw=w?.finishedAt;if(typeof raw!=='string'||!raw.trim()||!Number.isFinite(Date.parse(raw)))return null;return MeuTreinoTrainingHistory.civilDate(weeklyDateKey(new Date(raw)));}
function performanceSnapshot114(){return state;}
function performanceQuery114(snapshot,year=null,month=null){return MeuTreinoTrainingHistory.query(snapshot,{trainingId:performance114.ficha,year,month,dateFor:historicalDisplayDate151,summaryFor:weeklyPerformanceSummarizer152(snapshot)});}
function performanceDayStatus152(snapshot,date,records){
 const today=localDateKey(),d=MeuTreinoTrainingHistory.dayStatus(snapshot,date,records,performance114.ficha,Date.now(),today,historicalDisplayDate151);
 const civil=new Date(date+'T12:00:00'),key=weeklyDateKey(weeklyStart(civil)),weekday=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][civil.getDay()];
 const plan=(snapshot.weeklyPlans?.[key]||[]).filter(p=>p.day===weekday&&(performance114.ficha===null||p.trainingId===performance114.ficha));
 const planned=plan.length>0;
 if(date===today&&!d.finalized.length&&!d.running.length&&key===weekKey()){
  const ficha=futureCurrent(snapshot)?.meta?.id,known=Object.hasOwn(snapshot.weeklyPlans||{},key),currentPlan=plan.some(p=>(p.trainingId===undefined||p.trainingId===ficha)&&planningCycle122(p)===planningCycle122(futureCurrent(snapshot)?.meta));
  if(known&&(performance114.ficha===null||performance114.ficha===ficha))d.status=currentPlan?'pending':d.status==='pending'?'unknown':d.status;
 }
 return {...d,weeklyPlanned:planned};
}
function performancePicker114(id,options,value){
 const select=performanceEl114(id),markup=options.map(([v,t])=>'<option value="'+esc(String(v))+'">'+esc(t)+'</option>').join('');
 if(select.dataset.optionSignature!==markup){select.innerHTML=markup;select.dataset.optionSignature=markup;}
 if(select.value!==String(value))select.value=String(value);
 refreshStyledSelect(select);
 const trigger=select.closest('.styled-select')?.querySelector('.styled-select-trigger');
 if(trigger){trigger.setAttribute('aria-label',select.getAttribute('aria-label')+': '+(select.selectedOptions[0]?.textContent||''));}
}
function performanceSummaryMarkup114(r){
 const label=r.status==='complete'?'Treino completo':r.status==='partial'?'Treino parcial':'Realização não comprovada';
 const rows=[['Duração',performanceDuration114(r.durationMs)],['Exercícios concluídos',performanceRatio114(r.exercisesDone,r.exercisesPlanned)],['Séries realizadas',performanceRatio114(r.done,r.planned)],['Realização',performancePercent114(r.percent)]];
 return '<div class="performance-session"><strong>'+esc(r.trainingName||'Ficha não registrada')+'</strong><span class="performance-session-status '+r.status+'">'+label+'</span>'+rows.map(([k,v])=>'<div class="performance-field"><span>'+k+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
}
// Balance uses the same summary markup and metric definitions as day details.
function showWorkoutBalance114(receipt){
 if(!globalThis.MeuTreinoLocalSettings.safe(localStorage).balance)return;
 if(globalThis.MeuTreinoStartupPending||tabConflict||workoutStorageReadBlocked||document.getElementById('workoutBalance114'))return;
 const r=MeuTreinoTrainingHistory.manualFinishSummary(state,receipt);
 if(!r)return;
 const previous=document.activeElement,overlay=document.createElement('div');
 overlay.id='workoutBalance114';overlay.className='confirm-backdrop';
 const percent=r.percent,bar=percent===null?'':'<div class="summary-bar-track balance-progress114" role="progressbar" aria-label="Séries realizadas" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(percent)+'"><i style="width:'+Math.max(0,Math.min(100,percent))+'%"></i></div>';
 overlay.innerHTML='<section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="workoutBalanceTitle114"><h2 id="workoutBalanceTitle114">TREINO FINALIZADO</h2><p class="performance-detail-date">'+esc(performanceDate114(r.date))+'</p><div class="performance-session-list">'+performanceSummaryMarkup114(r)+bar+'</div><div class="confirm-actions"><button type="button" class="btn primary">Fechar</button></div></section>';
 const close=overlay.querySelector('.confirm-actions .btn');
 function dismiss(){
  if(!overlay.isConnected)return;
  overlay.remove();
  // Re-evaluate the original deadline even if the interval was suspended.
  // This only updates the controls; never reopens or extends a session.
  renderWorkoutButtons();
  const available=el=>el?.isConnected&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  const currentModal=[...document.querySelectorAll('.confirm-backdrop:not([hidden])')].filter(available).sort((a,b)=>(Number(getComputedStyle(b).zIndex)||0)-(Number(getComputedStyle(a).zIndex)||0))[0];
  const visiblePage=[...document.querySelectorAll('.summary-page:not([hidden]),.catalog-page:not([hidden])')].filter(available).at(-1);
  // Finalizar is hidden after success. Return focus to an existing safe control,
  // never to a disabled button and never trigger Retomar/Reiniciar.
  const candidates=currentModal?[...currentModal.querySelectorAll('button')]:visiblePage?[...visiblePage.querySelectorAll('.summary-back-btn,button')]:[previous?.matches('button,a[href],input,select,textarea,[tabindex]')?previous:null,document.getElementById('pauseWorkoutBtn'),document.getElementById('headerMenuTrigger')];
  candidates.find(available)?.focus({preventScroll:true});
 }
 close.onclick=dismiss;
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}else if(e.key==='Tab'){e.preventDefault();close.focus();}});
 let start=null;
 overlay.addEventListener('pointerdown',e=>{start=e.target===overlay?[e.pointerId,e.clientX,e.clientY]:null;});
 overlay.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[1],e.clientY-start[2])>=8)start=null;});
 overlay.addEventListener('pointercancel',()=>{start=null;});
 overlay.addEventListener('pointerup',e=>{const tap=start&&start[0]===e.pointerId&&e.target===overlay&&Math.hypot(e.clientX-start[1],e.clientY-start[2])<8;start=null;if(tap){e.preventDefault();setTimeout(()=>{if(overlay.isConnected)dismiss();},0);}});
 document.body.append(overlay);close.focus({preventScroll:true});
}
function closePerformanceDetails114(){
 const overlay=performanceEl114('performanceDetails114');if(!overlay)return;
 const key=overlay.dataset.date;overlay.remove();
 renderPerformance114();
 const button=key==='undated'?performanceEl114('performanceUndatedButton114'):performanceEl114('performanceContent114').querySelector('[data-performance-date="'+key+'"]');
 if(button&&!button.disabled)button.focus({preventScroll:true});
}
function openPerformanceDetails114(date){
 if(performanceEl114('performanceDetails114')||performanceEl114('performancePage114').hidden||!MeuTreinoTrainingHistory.civilDate(date))return;
 const snap=performanceSnapshot114(),s=performanceQuery114(snap,performance114.year,performance114.month);
 const d=performanceDayStatus152(snap,date,s.records);
 if(!d.finalized.length&&!d.running.length&&!['missed','rest'].includes(d.status))return;
 showPerformanceDetails114(date,performanceDate114(date),d);
}
function openPerformanceUndated114(){
 if(performanceEl114('performanceDetails114')||performanceEl114('performancePage114').hidden)return;
 const records=performanceQuery114(performanceSnapshot114()).undatedRecords;
 if(records.length)showPerformanceDetails114('undated','Data civil original não registrada · horários registrados em UTC',{finalized:records,running:[],evidence:null,status:'unknown'});
}
function showPerformanceDetails114(date,caption,d){
 const overlay=document.createElement('div');overlay.id='performanceDetails114';overlay.className='confirm-backdrop';overlay.dataset.date=date;
 const extra=d.running.map(r=>'<div class="performance-session"><strong>'+esc(r.trainingName||'Ficha não registrada')+'</strong><span class="performance-session-status running">Treino em andamento · ainda não contabilizado</span></div>').join('');
 const evidence=!d.finalized.length&&!d.running.length&&d.evidence?'<div class="performance-session"><strong>'+esc(d.evidence.trainingName)+'</strong><span class="performance-session-status '+d.status+'">'+performanceStatus114[d.status]+'</span></div>':'';
 overlay.innerHTML='<section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="performanceDetailsTitle114"><h2 id="performanceDetailsTitle114">DETALHES DO TREINO</h2><p class="performance-detail-date">'+esc(caption)+'</p><div class="performance-session-list">'+d.finalized.map(r=>performanceSummaryMarkup114(r)+(r.dateDerived?'<p class="performance-reference-time">Data da finalização registrada, no fuso deste dispositivo.</p>':date==='undated'&&Number.isFinite(Date.parse(r.finishedAt))?'<p class="performance-reference-time">Finalização registrada: '+esc(new Date(r.finishedAt).toISOString().replace('T',' ').replace('Z',' UTC'))+'</p>':'')).join('')+extra+evidence+'</div><div class="confirm-actions"><button type="button" class="btn primary">Fechar</button></div></section>';
 const close=overlay.querySelector('.confirm-actions .btn');close.onclick=closePerformanceDetails114;
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePerformanceDetails114();}else if(e.key==='Tab'){e.preventDefault();close.focus();}});
 let start=null;
 overlay.addEventListener('pointerdown',e=>{start=e.target===overlay?[e.pointerId,e.clientX,e.clientY]:null;});
 overlay.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[1],e.clientY-start[2])>=8)start=null;});
 overlay.addEventListener('pointercancel',()=>{start=null;});
 overlay.addEventListener('pointerup',e=>{const tap=start&&start[0]===e.pointerId&&e.target===overlay&&Math.hypot(e.clientX-start[1],e.clientY-start[2])<8;start=null;if(tap){e.preventDefault();setTimeout(()=>{if(overlay.isConnected)closePerformanceDetails114();},0);}});
 document.body.append(overlay);close.focus({preventScroll:true});
}
function performanceCalendar114(snapshot,records){
 const y=performance114.year,m=performance114.month,today=localDateKey(),now=Date.now();
 const first=new Date(performanceDateKey114(y,m,1)+'T00:00:00Z').getUTCDay(),next=m===12?performanceDateKey114(y+1,1,1):performanceDateKey114(y,m+1,1);
 const length=y===9999&&m===12?31:Math.round((Date.parse(next+'T00:00:00Z')-Date.parse(performanceDateKey114(y,m,1)+'T00:00:00Z'))/86400000);
 let markup='<div class="performance-calendar" aria-label="Calendário mensal">'+['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x=>'<span class="performance-weekday">'+x+'</span>').join('')+'<span aria-hidden="true"></span>'.repeat(first);
 for(let i=1;i<=length;i++){
  const date=performanceDateKey114(y,m,i),d=performanceDayStatus152(snapshot,date,records);
  const enabled=d.finalized.length||d.running.length||['missed','rest'].includes(d.status);
  const count=d.finalized.length,extra=d.running.length&&d.status!=='running'?' · Em andamento também':'';
  const glyph=performanceGlyph114[d.status]+(count>1?' '+count:'')+(extra?' ◷':'');
  const label=i+(glyph?' '+glyph:'')+' · '+performanceMonths114[m-1]+' de '+y+' · '+performanceStatus114[d.status]+(d.status==='unknown'&&d.weeklyPlanned?' · Previsto no plano semanal; sem confirmação nesta data':'')+(count?' · '+count+' treino(s)':'')+extra;
  markup+='<button type="button" class="performance-day '+d.status+(date===today?' today':'')+'" data-performance-date="'+date+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(date===today?'aria-current="date" ':'')+(enabled?'':'disabled')+'><span>'+i+'</span> <small aria-hidden="true">'+glyph+'</small></button>';
 }
 markup+='</div><div class="performance-legend">'+['complete','partial','missed','rest','running','unknown'].map(k=>'<span class="'+k+'"><b aria-hidden="true">'+performanceGlyph114[k]+'</b> '+performanceStatus114[k]+'</span>').join('')+'</div>';
 return markup;
}
function performanceGraph114(snapshot){
 const metric=performance114.metric,annual=performance114.period==='year';
 const points=annual?performanceShort114.map((label,i)=>({key:i+1,label,s:performanceQuery114(snapshot,performance114.year,i+1)})):MeuTreinoTrainingHistory.years(snapshot,performance114.ficha,historicalDisplayDate151).map(y=>({key:y,label:String(y),s:performanceQuery114(snapshot,y,null)}));
 if(!points.length)return '<p class="summary-empty-state">Nenhum período com data comprovada disponível.</p>';
 const max=metric==='percent'?100:Math.max(1,...points.map(p=>p.s[metric]??0));
 const label=(v)=>v===null?'—':metric==='percent'?performancePercent114(v):metric==='durationMs'?performanceDuration114(v):String(v);
 const short=(v)=>v===null?'—':metric==='durationMs'?(Math.round(v/360000)/10).toLocaleString('pt-BR')+'h':label(v);
 return '<div class="performance-chart-scroll"><div class="performance-chart '+(annual?'annual':'total')+'" style="--performance-bars:'+points.length+'" aria-label="Gráfico de '+esc(performanceEl114('performanceMetric114').selectedOptions[0].textContent)+'">'+points.map(p=>{const v=p.s[metric],height=v===null?0:Math.min(100,Math.max(0,100*v/max));return '<button type="button" class="performance-bar'+(v===null?' unknown':'')+'" data-performance-bar="'+p.key+'" title="'+esc(p.label+': '+label(v))+'" aria-label="'+esc(short(v)+' '+p.label+'; '+label(v)+'; abrir '+(annual?'mês':'ano'))+'"><span class="performance-bar-track"><span class="performance-bar-value">'+esc(short(v))+'</span> <span class="performance-bar-fill" style="height:'+height*1.32+'px"></span></span> <span class="performance-bar-label">'+p.label+'</span></button>';}).join('')+'</div></div>'+(metric==='percent'?'<p class="performance-chart-note">Escala: 0–100%. — Sem denominador registrado.</p>':'<p class="performance-chart-note">Escala relativa ao maior valor do período.</p>');
}
function renderPerformance114(){
 const page=performanceEl114('performancePage114');if(!page||page.hidden||performanceEl114('performanceDetails114'))return;
 const snapshot=performanceSnapshot114(),opts=MeuTreinoTrainingHistory.fichaOptions(snapshot);
 if(performance114.ficha!==null&&!opts.some(t=>t.id===performance114.ficha))performance114.ficha=null;
 performancePicker114('performanceFicha114',[['','Todas as fichas'],...opts.map(t=>[t.id,(t.name||'Ficha '+t.id)+' · '+({current:'Atual',archived:'Arquivada',deleted:'Excluída'})[t.kind]])],performance114.ficha??'');
 const p=performance114.period,y=p==='all'?null:performance114.year,m=p==='month'?performance114.month:null,s=performanceQuery114(snapshot,y,m);
 const stats=[['Treinos realizados',s.sessions],['Dias treinados',s.days??'—'],['Tempo total',performanceDuration114(s.durationMs)],['Duração média',performanceDuration114(s.averageDurationMs)],['Séries realizadas',performanceRatio114(s.done,s.planned)],['Realização',performancePercent114(s.percent)]];
 performanceEl114('performanceMetrics114').innerHTML=stats.map(([k,v])=>'<div class="summary-overview-card"><strong>'+esc(String(v))+'</strong><span>'+k+'</span></div>').join('');
 page.querySelectorAll('[data-performance-period]').forEach(b=>{const a=b.dataset.performancePeriod===p;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a));});
 page.querySelectorAll('[data-performance-step]').forEach(b=>{b.hidden=p==='all';b.disabled=p!=='all'&&(b.dataset.performanceStep==='-1'?performance114.year<=1&&(p==='year'||performance114.month===1):performance114.year>=9999&&(p==='year'||performance114.month===12));});
 performanceEl114('performancePeriodTitle114').textContent=p==='month'?performanceMonths114[performance114.month-1]+' de '+performance114.year:p==='year'?String(performance114.year):'Todo o histórico disponível';
 performanceEl114('performanceGraphFilter114').hidden=p==='month';
 if(p!=='month')performancePicker114('performanceMetric114',[['sessions','Treinos realizados'],['days','Dias treinados'],['durationMs','Tempo de treino'],['percent','Percentual de realização']],performance114.metric);
 performanceEl114('performanceContent114').innerHTML=p==='month'?performanceCalendar114(snapshot,s.records):performanceGraph114(snapshot);
 const notes=['Indicadores calculados sobre sessões finalizadas e registros disponíveis. Ausência de registro não comprova falta. Percentual: séries concluídas ÷ séries previstas nessas sessões.'];
 if(s.records.some(r=>r.dateDerived))notes.push('Registros antigos sem data civil usam a data da finalização registrada no fuso deste dispositivo, sem modificar o histórico.');
 if(s.firstDate)notes.push('Treinos registrados neste período: '+performanceDate114(s.firstDate)+' a '+performanceDate114(s.lastDate)+'.');
 if(s.undated)notes.push(s.undated+' sessão(ões) sem data original comprovada'+(s.excludedUndated?' fora deste recorte.':'; dias únicos podem estar incompletos.'));
 if(s.missingDuration||s.missingSets)notes.push('— indica informação insuficiente; valores desconhecidos não foram tratados como zero.');
 if(p==='month')notes.push('Faltas e descansos dependem de planejamento observado na própria data; o plano semanal indica previsão, não comprova sozinho a data de execução. Datas futuras são neutras.');
 performanceEl114('performanceCoverage114').textContent=notes.join(' ');
 const legacy=performanceEl114('performanceUndated114');legacy.hidden=!s.undated;
 performanceEl114('performanceUndatedNote114').textContent=s.undated?s.undated+' treino(s) sem data civil original comprovada. Consulte os registros abaixo; não foram atribuídas datas presumidas ao calendário.':'';
 performanceEl114('performanceUndatedButton114').textContent='Consultar '+s.undated+' treino(s) sem data original';
}
function openPerformance114(){
 const page=performanceEl114('performancePage114');if(!page||!page.hidden||globalThis.MeuTreinoStartupPending||tabConflict||workoutStorageReadBlocked||unsaved110)return;
 const now=new Date();Object.assign(performance114,{period:'month',year:now.getFullYear(),month:now.getMonth()+1,ficha:null,metric:'sessions',scroll:window.scrollY,background:[]});
 const main=document.querySelector('main');
 // The fixed page itself lives inside main. Disable only sibling branches,
 // not an ancestor of the interactive page or a newly appended modal.
 const block=el=>{if(el.hidden||el.matches('.confirm-backdrop,.modal,.replace-modal-backdrop'))return;performance114.background.push([el,el.inert]);el.inert=true;};
 if(main?.contains(page)){for(let node=page;node&&node!==main;node=node.parentElement)for(const sibling of node.parentElement.children)if(sibling!==node)block(sibling);}else if(main)block(main);
 page.hidden=false;document.body.classList.add('summary-page-open');
 renderPerformance114();page.scrollTop=0;performanceEl114('performanceBack114').focus({preventScroll:true});
}
function closePerformance114(){
 const page=performanceEl114('performancePage114');if(!page||page.hidden)return;
 if(performanceEl114('performanceDetails114')){closePerformanceDetails114();return;}
 page.querySelectorAll('.styled-select-menu').forEach(m=>closeStyledSelectMenu(m));
 page.hidden=true;document.body.classList.remove('summary-page-open');
 for(const [el,prior] of performance114.background)if(el.isConnected)el.inert=prior;performance114.background=[];
 performanceEl114('headerMenuTrigger')?.focus({preventScroll:true});window.scrollTo(0,performance114.scroll);
}
(function(){
 const page=performanceEl114('performancePage114');
 performanceEl114('performanceBack114').onclick=closePerformance114;
 performanceEl114('performanceFicha114').addEventListener('change',e=>{performance114.ficha=e.target.value===''?null:Number(e.target.value);renderPerformance114();});
 performanceEl114('performanceMetric114').addEventListener('change',e=>{performance114.metric=e.target.value;renderPerformance114();});
 page.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button||button.disabled)return;
  if(button.dataset.performancePeriod){performance114.period=button.dataset.performancePeriod;renderPerformance114();}
  else if(button.dataset.performanceStep){const n=Number(button.dataset.performanceStep);if(performance114.period==='year')performance114.year+=n;else{const index=(performance114.year-1)*12+performance114.month-1+n;performance114.year=Math.floor(index/12)+1;performance114.month=index%12+1;}renderPerformance114();}
  else if(button.hasAttribute('data-performance-undated'))openPerformanceUndated114();
  else if(button.dataset.performanceDate)openPerformanceDetails114(button.dataset.performanceDate);
  else if(button.dataset.performanceBar){const n=Number(button.dataset.performanceBar);if(performance114.period==='all'){performance114.year=n;performance114.period='year';}else{performance114.month=n;performance114.period='month';}renderPerformance114();performanceEl114('performancePeriodTitle114').focus({preventScroll:true});}
 });
 page.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.querySelector('.styled-select-menu:not([hidden])')){e.preventDefault();closePerformance114();}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderPerformance114();});
})();
