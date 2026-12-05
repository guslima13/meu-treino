// ========================================
// RESUMO GERAL DOS TREINOS ATIVOS
// ========================================
let activeSummaryFilter='days';
let summaryLoadGroupIndex='0';
// Persistência da navegação: independe do ciclo de vida da página.
const UI_STATE_KEY='smartWorkoutUiState_v1';
function readUiState(){
  try { return JSON.parse((globalThis.MeuTreinoWorkoutUI?.active?MeuTreinoWorkoutUI.readSetting(UI_STATE_KEY):localStorage.getItem(UI_STATE_KEY))||'{}')||{}; }
  catch(_){ return {}; }
}
function persistUiState(){
  if(globalThis.MeuTreinoStartupPending||tabConflict||workoutStorageReadBlocked)return;
  try {
    const summary=document.getElementById('summaryPage');
    const value={
      screen:document.getElementById('weeklyEvolutionPage')?.hidden===false?'weekly':summary && !summary.hidden?'summary':'workout',
      filter:activeSummaryFilter,
      selectedDay:day,
      draftMode:state.buildMode?'build':state.editRollback?'edit':null,
      draftId:state.trainingLibrary?.current?.id??null,
      scrollY:window.scrollY||0,
      summaryScroll:summary?.scrollTop||0,
      savedAt:Date.now()
    };
    if(globalThis.MeuTreinoWorkoutUI?.active){
      // Scroll restoration is temporary within the current session only.
      value.scrollY=0;value.summaryScroll=0;
      MeuTreinoWorkoutUI.saveNavigation(value);return;
    }
    localStorage.setItem(UI_STATE_KEY,JSON.stringify(value));
  }catch(_){}
}
function restoreUiState(){
  const ui=readUiState();
  if(days.includes(ui.selectedDay) && ui.selectedDay!==day){
    day=ui.selectedDay;
    state.selectedDay=day;
    render();
  }
  const allowed=['days','muscle','muscleSets','equipment','execution','grip'];
  if(allowed.includes(ui.filter)) activeSummaryFilter=ui.filter;
  if(ui.screen==='weekly'){
    openWeeklyEvolution(true);
  } else if(ui.screen==='summary'){
    openSummaryPage(true);
    requestAnimationFrame(()=>{
      const page=document.getElementById('summaryPage');
      if(page) page.scrollTop=Math.max(0,Number(ui.summaryScroll)||0);
      window.scrollTo(0,Math.max(0,Number(ui.scrollY)||0));
    });
  } else {
    requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,Number(ui.scrollY)||0)));
  }
}


function summaryExerciseSignature(ex){
  return [ex?.name,ex?.muscle,ex?.equipment,ex?.execution,ex?.grip]
    .map(value=>comparisonKey(value)).join('|');
}

function getActiveSummaryExercises(){
  const groups=new Map();
  days.forEach(dayName=>{
    (consultationWorkouts120()[dayName]||[]).forEach(ex=>{
      const signature=summaryExerciseSignature(ex);
      if(!groups.has(signature)) groups.set(signature,{signature,name:ex.name||'Exercício',muscle:ex.muscle||'-',equipment:ex.equipment||'-',execution:ex.execution||'-',grip:ex.grip||'-',ids:[],entries:[]});
      const group=groups.get(signature);
      if(ex.id && !group.ids.includes(ex.id)) group.ids.push(ex.id);
      group.entries.push({day:dayName,exercise:ex});
    });
  });
  return [...groups.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'pt-BR'));
}

function summaryMetricCards(activeEntries){
  const total=activeEntries.length;
  const activeDays=days.filter(dayName=>(consultationWorkouts120()[dayName]||[]).length>0).length;
  const totalSets=activeEntries.reduce((sum,item)=>sum+(Number(item.exercise.sets)||1),0);
  return `<div class="summary-overview-card"><strong>${totalSets}</strong><span>Séries planejadas</span></div>
    <div class="summary-overview-card"><strong>${total}</strong><span>Exercícios ativos</span></div>
    <div class="summary-overview-card"><strong>${activeDays}/${days.length}</strong><span>Dias com treino</span></div>`;
}

function summaryDayMarkup(){
  return `<div class="summary-day-list">${days.map(dayName=>{
    const list=consultationWorkouts120()[dayName]||[];
    const totalDaySets=list.reduce((sum,ex)=>sum+(Number(ex.sets)||1),0);
    return `<details class="summary-day-card"><summary class="summary-day-heading"><div class="summary-day-caption"><h3>${esc(dayName)}</h3><span>(${list.length} ${list.length===1?'exercício':'exercícios'} · ${totalDaySets} ${totalDaySets===1?'série':'séries'})</span></div><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      ${list.length?`<div class="summary-exercise-list">${list.map(ex=>`<div class="summary-exercise-row"><div><strong>${esc(ex.name||'Exercício')}</strong><small>${esc(ex.muscle||'Grupo muscular não informado')} · ${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}</small></div><span>${esc(ex.equipment||'-')}${isAerobicExercise(ex)&&(ex.loads||[]).some(v=>String(v??'').trim())?' · '+esc((ex.loads||[]).map(formatTimeValue).filter(Boolean).join(' / ')):''}</span></div>`).join('')}</div>`:`<p class="summary-empty-day">Nenhum exercício ativo neste dia.</p>`}
    </details>`;
  }).join('')}</div>`;
}

function summaryDistributionMarkup(field,title,description){
  const counts=new Map();
  days.forEach(dayName=>(consultationWorkouts120()[dayName]||[]).forEach(ex=>{
    const label=String(ex[field]||'Não informado').trim()||'Não informado';
    counts.set(label,(counts.get(label)||0)+1);
  }));
  const rows=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
  if(!rows.length) return `<div class="summary-empty-state">Ainda não há exercícios ativos para analisar.</div>`;
  const max=Math.max(...rows.map(item=>item[1]),1);
  return `<div class="summary-distribution-list">${rows.map(([label,count])=>`<div class="summary-distribution-row"><div class="summary-distribution-label"><strong>${esc(label)}</strong><b>${count}</b></div><div class="summary-bar-track"><i style="width:${(count/max*100).toFixed(1)}%"></i></div></div>`).join('')}</div>`;
}

function summaryMuscleSetsMarkup(){
  const totals=new Map();
  days.forEach(dayName=>(consultationWorkouts120()[dayName]||[]).forEach(ex=>{
    const label=String(ex.muscle||'Não informado').trim()||'Não informado';
    const sets=Math.max(0,Number(ex.sets)||1);
    const current=totals.get(label)||{sets:0,exercises:0};
    current.sets+=sets;
    current.exercises+=1;
    totals.set(label,current);
  }));
  const rows=[...totals.entries()].sort((a,b)=>b[1].sets-a[1].sets||a[0].localeCompare(b[0],'pt-BR'));
  if(!rows.length) return `<div class="summary-empty-state">Ainda não há exercícios ativos para analisar.</div>`;
  const max=Math.max(...rows.map(([,value])=>value.sets),1);
  const total=rows.reduce((sum,[,value])=>sum+value.sets,0);
  return `<div class="summary-distribution-list">${rows.map(([label,value])=>`<div class="summary-distribution-row"><div class="summary-distribution-label"><strong>${esc(label)} <small style="color:var(--muted);font-size:10px;font-weight:500">· ${value.exercises} ${value.exercises===1?'exercício':'exercícios'}</small></strong><b>${value.sets} ${value.sets===1?'série':'séries'}</b></div><div class="summary-bar-track"><i style="width:${(value.sets/max*100).toFixed(1)}%"></i></div></div>`).join('')}</div>`;
}

function summaryLoadValue(value,aerobic=false){
  const text=String(value??'').trim();
  if(!text) return 'Não informada';
  if(aerobic)return formatTimeValue(text);
  return /^[-+]?\d+(?:[,.]\d+)?$/.test(text)?text+' kg':text;
}

function summaryChartMarkup(workouts,aerobic=false){
  const points=workouts.map((item,index)=>({
    label:item.day+' '+new Date(item.finishedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),
    value:item.average
  })).filter(point=>Number.isFinite(point.value));
  if(!points.length) return '';
  const width=700,height=220,left=58,right=24,top=22,bottom=48;
  const min=Math.min(...points.map(point=>point.value)),max=Math.max(...points.map(point=>point.value));
  const range=max-min||Math.max(Math.abs(max)*.08,1);
  const x=index=>points.length===1?(left+width-right)/2:left+index*(width-left-right)/Math.max(points.length-1,1);
  const y=value=>top+(max-value)/range*(height-top-bottom);
  const coords=points.map((point,index)=>`${x(index).toFixed(1)},${y(point.value).toFixed(1)}`);
  const yLabels=[0,.5,1].map(r=>{
    const value=max-r*range,yy=top+r*(height-top-bottom);
    return `<text x="${left-9}" y="${yy+4}" text-anchor="end">${esc(aerobic?formatDurationLabel(value):Number(value.toFixed(2)).toLocaleString('pt-BR')+' kg')}</text><line x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}" />`;
  }).join('');
  const xLabels=points.map((point,index)=>`<text x="${x(index)}" y="${height-10}" text-anchor="middle">${esc(point.label)}</text>`).join('');
  const dots=points.map((point,index)=>`<circle cx="${x(index)}" cy="${y(point.value)}" r="5"><title>${esc(point.label)} · média ${(aerobic?formatDurationLabel(point.value):summaryLoadValue(point.value))}</title></circle>`).join('');
  return `<div class="summary-chart-wrap"><h3>Comparações</h3><svg class="summary-load-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Comparação da média ${aerobic?'dos tempos':'das cargas'} nos últimos três treinos concluídos"><g class="summary-chart-grid">${yLabels}</g>${points.length>1?`<polyline points="${coords.join(' ')}" />`:''}${dots}<g class="summary-chart-labels">${xLabels}</g></svg></div>`;
}

function summaryLoadsMarkup(){
  const groups=getActiveSummaryExercises();
  if(!groups.length) return `<div class="summary-section-heading"><div><h2>Evolução de carga</h2></div></div><div class="summary-empty-state">Adicione exercícios aos treinos para consultar a evolução das cargas.</div>`;
  const selectedIndex=Math.min(Math.max(Number(summaryLoadGroupIndex)||0,0),groups.length-1);
  summaryLoadGroupIndex=String(selectedIndex);
  const options=groups.map((group,index)=>`<option value="${index}" ${index===selectedIndex?'selected':''}>${esc(group.name)} · ${esc(group.muscle)} · ${esc(group.equipment)}</option>`).join('');
  const group=groups[selectedIndex];
  const ids=new Set(group.ids);
  const units=new Set([isAerobicExercise(group)]);
  for(const w of state.completedWorkouts||[])for(const e of w.exercises||[])if(ids.has(e.exerciseId))units.add(historicalUnit123(e,state)==='time');
  const renderUnit=aerobic=>{
  const recentWorkouts=(state.completedWorkouts||[])
    .map(workout=>{
      const exercise=(workout.exercises||[]).find(item=>ids.has(item.exerciseId));
      if(!exercise||(historicalUnit123(exercise,state)==='time')!==aerobic) return null;
      const numericLoads=(exercise.loads||[]).filter((value,setIndex)=>Array.isArray(exercise.completedSets)?exercise.completedSets[setIndex]===true:true).map(value=>String(value??'').trim()).filter(value=>value!=='').map(value=>aerobic?parseTimeMinutes(value):Number(value.replace(',','.'))).filter(Number.isFinite);
      if(!numericLoads.length) return null;
      return {...workout,exercise,average:numericLoads.reduce((sum,value)=>sum+value,0)/numericLoads.length};
    })
    .filter(Boolean)
    .sort((a,b)=>new Date(a.finishedAt).getTime()-new Date(b.finishedAt).getTime())
    .slice(-3);
  const historyMarkup=recentWorkouts.length?`<section class="summary-history-table-wrap"><h3>${recentWorkouts.length===1?'Último treino finalizado':`Últimos ${recentWorkouts.length} treinos finalizados`}</h3><div class="summary-history-list">${[...recentWorkouts].reverse().map((workout,index)=>{
    const date=new Date(workout.finishedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
    const chips=(workout.exercise.loads||[]).map((load,setIndex)=>({load,setIndex})).filter(item=>Array.isArray(workout.exercise.completedSets)?workout.exercise.completedSets[item.setIndex]===true:true).map(({load,setIndex})=>`<span>${setIndex+1}: ${esc(summaryLoadValue(load,aerobic))}</span>`).join('');
    return `<article class="summary-history-session"><div class="summary-history-session-heading"><strong>${esc(workout.day)} · ${esc(date)}</strong><b>Média: ${esc(aerobic?formatDurationLabel(workout.average):summaryLoadValue(workout.average))}</b></div><div class="summary-load-chips">${chips}</div></article>`;
  }).join('')}</div></section>`:`<div class="summary-empty-state">Ainda não há treinos finalizados com todas as séries deste exercício confirmadas. Finalize um treino após marcar as séries como feitas para registrar as cargas aqui.</div>`;
  return `${units.size>1?'<h3>'+(aerobic?'Tempo':'Carga (kg)')+'</h3>':''}${recentWorkouts.length?summaryChartMarkup(recentWorkouts,aerobic):''}${historyMarkup}`;
  };
  return `<div class="summary-section-heading"><div><h2>Evolução de carga</h2></div></div>
    <div class="summary-load-filters"><label>Exercício<select id="summaryLoadExercise">${options}</select></label></div>
    ${[...units].map(renderUnit).join('')}`;
}

function updateSummaryScrollIndicator(){
  const nav=document.getElementById('summaryTabs');
  const track=document.getElementById('summaryScrollIndicator');
  const thumb=document.getElementById('summaryScrollThumb');
  if(!nav || !track || !thumb) return;
  const total=nav.scrollWidth;
  const visible=nav.clientWidth;
  const ratio=total>0?Math.min(1,visible/total):1;
  const width=track.clientWidth;
  const thumbWidth=Math.max(24,width*ratio);
  const maxScroll=Math.max(0,total-visible);
  const position=maxScroll>0?Math.min(1,nav.scrollLeft/maxScroll):0;
  thumb.style.width=thumbWidth+'px';
  thumb.style.transform='translateX('+((width-thumbWidth)*position)+'px)';
  track.style.opacity=maxScroll>1?'1':'0.35';
}
document.getElementById('summaryTabs')?.addEventListener('scroll',updateSummaryScrollIndicator,{passive:true});
window.addEventListener('resize',updateSummaryScrollIndicator);

function renderSummaryPage(){
  const page=document.getElementById('summaryPage');
  if(!page || page.hidden) return;
  const activeEntries=days.flatMap(dayName=>(consultationWorkouts120()[dayName]||[]).map(ex=>({day:dayName,exercise:ex})));
  document.getElementById('summaryOverviewCards').innerHTML=summaryMetricCards(activeEntries);
  const filterSelect=document.getElementById('summaryFilterSelect');
  filterSelect.value=activeSummaryFilter;
  if(filterSelect.closest('.styled-select')) refreshStyledSelect(filterSelect);
  const content=document.getElementById('summaryContent');
  if(activeSummaryFilter==='days') content.innerHTML=summaryDayMarkup();
  else if(activeSummaryFilter==='muscle') content.innerHTML=summaryDistributionMarkup('muscle','Exercícios por grupo muscular','Quantidade de exercícios ativos em cada grupo muscular.');
  else if(activeSummaryFilter==='muscleSets') content.innerHTML=summaryMuscleSetsMarkup();
  else if(activeSummaryFilter==='equipment') content.innerHTML=summaryDistributionMarkup('equipment','Uso de equipamentos','Quantidade de exercícios ativos por equipamento.');
  else if(activeSummaryFilter==='execution') content.innerHTML=summaryDistributionMarkup('execution','Estilos de execução','Quantidade de exercícios ativos por tipo de execução.');
  else if(activeSummaryFilter==='grip') content.innerHTML=summaryDistributionMarkup('grip','Distribuição de pegadas','Quantidade de exercícios ativos por estilo de pegada.');
  else content.innerHTML=summaryLoadsMarkup();
  setupStyledSelects();
  requestAnimationFrame(updateSummaryScrollIndicator);
}

function openSummaryPage(restoring=false){
  if(!document.getElementById('weeklyEvolutionPage').hidden)closeWeeklyEvolution();
  const page=document.getElementById('summaryPage');
  if(!page) return;
  page.hidden=false;
  if(!restoring){activeSummaryFilter='days';summaryLoadGroupIndex='0';}
  renderSummaryPage();
  if(!restoring) page.scrollTop=0;
  document.body.classList.add('summary-page-open');
  if(!restoring) persistUiState();
}

function closeSummaryPage(){
  const page=document.getElementById('summaryPage');
  if(page) page.hidden=true;
  document.body.classList.remove('summary-page-open');
  persistUiState();
}


function closeHeaderMenu(){
  const menu=document.getElementById('headerMenu');
  const trigger=document.getElementById('headerMenuTrigger');
  if(menu) menu.hidden=true;
  document.documentElement.classList.remove('header-menu-scroll-locked');
  if(trigger){
    trigger.classList.remove('menu-open');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label','Abrir menu');
  }
}
function toggleHeaderMenu(){
  const menu=document.getElementById('headerMenu');
  const trigger=document.getElementById('headerMenuTrigger');
  if(!menu || !trigger) return;
  const opening=menu.hidden;
  if(opening)futureRefreshMenu();
  menu.hidden=!opening;
  document.documentElement.classList.toggle('header-menu-scroll-locked',opening);
  trigger.classList.toggle('menu-open',opening);
  trigger.setAttribute('aria-expanded',String(opening));
  trigger.setAttribute('aria-label',opening?'Fechar menu':'Abrir menu');
}
document.getElementById('headerMenuTrigger')?.addEventListener('click',toggleHeaderMenu);
// Preferência visual independente da ficha e do histórico.
(function(){
  const menu=document.getElementById('headerMenu');
  const toggle=document.getElementById('menuDescriptionsToggle');
  if(!menu||!toggle)return;
  const key='meuTreinoMenuDescriptionsExpanded';
  let expanded=false;
  try{expanded=localStorage.getItem(key)==='1';}catch(_){}
  function apply(){
    menu.classList.toggle('menu-descriptions-expanded',expanded);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.setAttribute('aria-label',expanded?'Recolher descrições':'Expandir descrições');
    toggle.title=expanded?'Recolher descrições':'Expandir descrições';
    menu.querySelectorAll('.menu-item-description').forEach(el=>{el.hidden=!expanded;});
  }
  function fit(){
    if(menu.hidden)return;
    const viewport=window.visualViewport;
    const bottom=viewport?viewport.offsetTop+viewport.height:window.innerHeight;
    const available=Math.max(0,Math.floor(bottom-menu.getBoundingClientRect().top-8));
    menu.style.setProperty('--menu-available-height',available+'px');
  }
  globalThis.auditApplyMenuPreference=()=>{try{expanded=(globalThis.MeuTreinoWorkoutUI?.active?MeuTreinoWorkoutUI.readSetting(key):localStorage.getItem(key))==='1';}catch(_){}apply();fit();};
  toggle.addEventListener('click',()=>{const next=!expanded;if(globalThis.MeuTreinoWorkoutUI?.route('savePreference',{key,value:next?'1':'0'},auditApplyMenuPreference))return;expanded=next;apply();try{localStorage.setItem(key,expanded?'1':'0');}catch(_){}fit();});
  document.getElementById('headerMenuTrigger')?.addEventListener('click',fit);
  window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  apply();
})();
// O menu é uma camada de interação: o conteúdo atrás não recebe gestos.
function headerMenuOutside(event){
  const menu=document.getElementById('headerMenu'),trigger=document.getElementById('headerMenuTrigger');
  return !!menu&&!menu.hidden&&!menu.contains(event.target)&&!trigger?.contains(event.target);
}
function blockHeaderMenuBackground(event){
  if(!headerMenuOutside(event))return;
  if(event.cancelable&&['touchmove','wheel'].includes(event.type))event.preventDefault();
  event.stopImmediatePropagation();
}
for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','wheel']){
  document.addEventListener(type,blockHeaderMenuBackground,{capture:true,passive:false});
}
document.addEventListener('click',event=>{
  if(headerMenuOutside(event)){event.preventDefault();event.stopImmediatePropagation();closeHeaderMenu();}
},true);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape') closeHeaderMenu();
});
window.addEventListener('beforeunload',()=>{
  if(globalThis.MeuTreinoWorkoutUI?.active)return;try{state.selectedDay=day;save();persistUiState();}catch(_){}
});
window.addEventListener('pagehide',()=>{if(globalThis.MeuTreinoWorkoutUI?.active)return;try{save();persistUiState();}catch(_){}});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!globalThis.MeuTreinoWorkoutUI?.active){try{save();persistUiState();}catch(_){}}
});
let uiScrollSavePending=false;
window.addEventListener('scroll',()=>{
  if(globalThis.MeuTreinoWorkoutUI?.active||uiScrollSavePending)return;
  uiScrollSavePending=true;
  requestAnimationFrame(()=>{uiScrollSavePending=false;persistUiState();});
},{passive:true});
document.getElementById('summaryPage')?.addEventListener('scroll',()=>{if(!globalThis.MeuTreinoWorkoutUI?.active)persistUiState();},{passive:true});

