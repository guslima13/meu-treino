// ========================================
// RENDERIZAÇÃO
// ========================================

function syncProgressOverviewToggle(expanded){
  const content=document.getElementById('progressOverviewContent');
  const button=document.getElementById('progressOverviewToggle');
  if(!content || !button) return;

  content.hidden=!expanded;
  const isExpanded=!content.hidden;
  button.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

  const label=isExpanded?'Recolher barras de progresso':'Expandir barras de progresso';
  button.setAttribute('aria-label',label);
  button.title=label;
}

function toggleProgressOverview(){
  const content=document.getElementById('progressOverviewContent');
  if(!content) return;
  syncProgressOverviewToggle(content.hidden);
}


(function initializeProgressOverviewCollapsed(){
  const init=()=>syncProgressOverviewToggle(MeuTreinoLocalSettings.safe(localStorage).progress==='open');
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

function toggleAllExerciseDetails(){
  const motionBefore=motionCapture128();
  allExercisesCollapsed=[...document.querySelectorAll("#exerciseList .exercise")].some(card=>card.classList.contains("is-collapsed"));
  // Atua somente sobre os cards do treino/dia atualmente exibido.
  allExercisesCollapsed=!allExercisesCollapsed;
  allExercisesCollapsedByDay[day]=allExercisesCollapsed;

  // Remove apenas as exceções individuais deste dia; os demais dias preservam seu estado.
  for(const key of exerciseCollapseOverrides.keys()){
    if(key.startsWith(day+'_')) exerciseCollapseOverrides.delete(key);
  }

  document.querySelectorAll('#exerciseList .exercise').forEach(card=>{
    card.classList.toggle('is-collapsed',allExercisesCollapsed);
    const button=card.querySelector('.exercise-collapse-btn:not(.exercise-collapse-all-btn)');
    if(button) updateExerciseCollapseButton(button,allExercisesCollapsed);
  });
  updateExerciseListToggle();
  alignExerciseDragHandles();
  motionCards128(motionBefore);
}

function updateExerciseCollapseButton(button,collapsed){
  const arrowPath=collapsed?'m6 9 6 6 6-6':'m6 15 6-6 6 6';
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrowPath}"/></svg>`;
  button.setAttribute('aria-expanded',String(!collapsed));
  button.title=collapsed?'Expandir este exercício':'Recolher este exercício';
  button.setAttribute('aria-label',button.title);
}

function toggleExerciseDetails(index,button){
  const card=button.closest('.exercise');
  if(!card) return;
  const motionBefore=motionCapture128();
  const collapsed=!card.classList.contains('is-collapsed');
  card.classList.toggle('is-collapsed',collapsed);
  exerciseCollapseOverrides.set(`${day}_${index}`,collapsed);
  updateExerciseCollapseButton(button,collapsed);
  if(!collapsed) alignExerciseDragHandles();
  motionCards128(motionBefore);
}

function updateExerciseListToggle(){
  const button=document.querySelector('#exerciseList .exercise-collapse-all-btn');
  if(!button) return;

  // Seta para baixo = cards recolhidos (ação: expandir).
  // Seta para cima = cards expandidos (ação: recolher).
  const anyCollapsed=[...document.querySelectorAll('#exerciseList .exercise')].some(card=>card.classList.contains('is-collapsed'));
  const arrowPath=anyCollapsed?'M6 6l6 5 6-5 M6 13l6 5 6-5':'M6 11l6-5 6 5 M6 18l6-5 6 5';
  const label=anyCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino';
  button.setAttribute('aria-expanded',String(!anyCollapsed));
  button.setAttribute('aria-label',label);
  button.title=label;
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrowPath}"/></svg>`;
}

function alignExerciseDragHandles(){
  const cards=[...document.querySelectorAll('#exerciseList .exercise')];

  // Todos os cabeçalhos passam a reservar a altura do maior cabeçalho visível.
  // Assim, a seta Expandir e a alça Mover ocupam a mesma coordenada vertical
  // em todos os cards, mesmo quando algum exercício tem menos informações.
  cards.forEach(card=>{
    const head=card.querySelector('.exhead');
    if(head) head.style.minHeight='';
  });
  const maxHeadHeight=cards.reduce((max,card)=>{
    const head=card.querySelector('.exhead');
    return head ? Math.max(max,head.getBoundingClientRect().height) : max;
  },0);
  cards.forEach(card=>{
    const head=card.querySelector('.exhead');
    if(head && maxHeadHeight) head.style.minHeight=`${maxHeadHeight}px`;
  });

  cards.forEach(card=>{
    const check=card.querySelector('.exercise-head-controls .exercise-done-btn');
    const collapse=card.querySelector('.exercise-collapse-btn');
    if(!check) return;
    const checkRect=check.getBoundingClientRect();
    const checkCenterX=checkRect.left+checkRect.width/2;
    const collapseRow=card.querySelector('.exercise-collapse-row');
    if(collapseRow && collapse){
      collapseRow.style.removeProperty('translate');
      const lastButton=collapseRow.lastElementChild;
      if(lastButton){
        const r=lastButton.getBoundingClientRect();
        collapseRow.style.setProperty('translate',`${checkCenterX-(r.left+r.width/2)}px 0px`,'important');
      }
    }

    // Centraliza horizontalmente a coluna de ações sob o botão de check.
    // Usa a propriedade translate para não alterar dimensões, fluxo, padding,
    // gaps ou o transform vertical já existente.
    const actions=card.querySelector('.actions');
    if(actions && !card.closest('#exerciseList') && getComputedStyle(actions).display!=='none'){
      actions.style.removeProperty('translate');
      const actionsRect=actions.getBoundingClientRect();
      const actionsCenterX=actionsRect.left + actionsRect.width/2;
      const corridaExtraLeft = 0;
      actions.style.setProperty(
        'translate',
        `${checkCenterX-actionsCenterX-corridaExtraLeft}px -13px`,
        'important'
      );
    }
  });
  if(typeof window.alignLoadIconsNow==='function') window.alignLoadIconsNow();
}

window.addEventListener('resize',alignExerciseDragHandles);

function closeDayWorkoutPreview(){
  document.getElementById('dayWorkoutPreview')?.remove();
}
function showDayWorkoutPreview(targetDay,anchor){
  closeDayWorkoutPreview();
  const exercises=state.workouts[targetDay]||[];
  const panel=document.createElement('div');
  panel.id='dayWorkoutPreview';
  panel.className='day-workout-preview';
  panel.innerHTML=exercises.length?exercises.map(ex=>`
    <div class="day-preview-row">
      <div class="day-preview-main">
        <strong>${esc(ex.name||'Exercício')}</strong>
        <small>${esc(ex.muscle||'Grupo muscular não informado')}</small>
      </div>
      <div class="day-preview-side">
        <span>${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}</span>
        <small>${esc(ex.equipment||'Sem equipamento informado')}</small>
      </div>
    </div>`).join(''):'<div class="day-preview-empty">Nenhum exercício cadastrado</div>';
  document.body.appendChild(panel);
  const rect=anchor.getBoundingClientRect();
  const width=Math.min(290,window.innerWidth-24);
  panel.style.width=width+'px';
  const left=Math.max(10,Math.min(window.innerWidth-width-10,rect.left+rect.width/2-width/2));
  panel.style.left=left+'px';
  panel.style.top=Math.min(window.innerHeight-12,rect.bottom+17)+'px';
  panel.style.setProperty('--preview-pointer-x',Math.max(14,Math.min(width-14,rect.left+rect.width/2-left))+'px');
  const maxHeight=Math.max(120,window.innerHeight-rect.bottom-30);
  panel.style.maxHeight=Math.min(390,maxHeight)+'px';
}
window.addEventListener('scroll',closeDayWorkoutPreview,{passive:true});
window.addEventListener('resize',closeDayWorkoutPreview);
window.addEventListener('blur',closeDayWorkoutPreview);



/* Read-only reference from the confirmed UI snapshot; never writes history. */
function historyReference114(e){
 if(!e||workoutStorageReadBlocked||tabConflict||unsaved110||globalThis.MeuTreinoStartupPending)return null;
 return weeklyHistoryReference152(e,state);
}
function refreshHistoryReferences114(){
 for(const card of document.querySelectorAll('#exerciseList .exercise[data-exercise-index]')){
  const button=card.querySelector('.history-reference-btn');if(!button)continue;
  const available=!!historyReference114(state.workouts[day]?.[Number(card.dataset.exerciseIndex)]);
  button.disabled=!available;button.setAttribute('aria-disabled',String(!available));
 }
}
function historyMeta114(label,value,path){
 return '<span title="'+esc(label+': '+String(value??''))+'"><b class="history-meta-label">'+esc(label)+': </b><svg class="history-meta-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+esc(String(value??''))+'</span>';
}
function closeLastWorkout114(){
 const overlay=document.getElementById('lastWorkoutDialog114');if(!overlay)return;
 const previous=overlay._referenceAnchor;overlay.remove();
 if(previous?.isConnected&&!previous.disabled)previous.focus({preventScroll:true});
}
function openLastWorkout114(index,anchor){
 if(document.getElementById('lastWorkoutDialog114')||!anchor?.isConnected||anchor.disabled)return;
 const e=state.workouts[day]?.[index],r=historyReference114(e);if(!r)return;
 const overlay=document.createElement('div');overlay.id='lastWorkoutDialog114';overlay.className='confirm-backdrop';overlay._referenceAnchor=anchor;
 const status={done:'Realizado',partial:'Parcialmente realizado','not-done':'Não realizado','not-planned':'Exercício não previsto nesta semana',unknown:'Sem registro do planejamento desta semana',pending:'Pendente'}[r.status];
 const tone={done:'complete',partial:'partial','not-done':'missed'}[r.status]||'';
 const date=v=>v?v.split('-').reverse().join('/'):'Data original não registrada';
 const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>';
 const cross='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
 const sections=r.sections.map((s,i)=>{
  const values=s.series.map(v=>'<div class="history-reference-series-item"><small>Série '+v.number+'</small><b>'+(v.value===null?'—':weeklyFormatLoad(v.value,s.unit==='time'))+'</b><span class="history-series-mark '+(v.done?'complete':'missed')+'">'+(v.done?check:cross)+'</span><span class="history-series-caption '+(v.done?'complete':'missed')+'">'+(v.done?'Realizada':'Não realizada')+'</span></div>').join('');
  return '<section class="history-reference-session"><div class="history-reference-context">'+(r.sections.length>1?'<strong>Sessão '+(i+1)+'</strong>':'')+(s.plannedOnly?'<span>Treino não realizado</span>':'<span>'+esc(date(s.date))+'</span>')+(s.trainingName?'<span>Ficha: '+esc(s.trainingName)+'</span>':'')+(s.day?'<span>Dia da ficha: '+esc(s.day)+'</span>':'')+'</div>'+(s.series.length?'<div class="history-reference-series" style="--history-columns:'+Math.min(5,s.series.length)+'">'+values+'</div>':'')+'</section>';
 }).join('');
 overlay.innerHTML='<section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="lastWorkoutTitle114"><h2 id="lastWorkoutTitle114">ÚLTIMO TREINO</h2><div class="history-reference-context"><strong>'+esc(r.exerciseName)+'</strong><span>Semana anterior: '+esc(date(r.week))+' a '+esc(date(r.weekEnd))+'</span></div><div class="history-reference-status '+tone+'"><span>'+esc(status)+'</span>'+(r.planned?'<span>'+r.done+'/'+r.planned+' séries</span>':'')+'</div>'+sections+(!r.sections.length?'<p class="history-reference-note">Não há registros de treino na semana anterior.</p>':'')+(r.sections.some(s=>s.series.some(v=>v.done&&v.value===null))?'<p class="history-reference-note">— Valor histórico não registrado.</p>':'')+'<div class="confirm-actions"><button type="button" class="btn primary">Fechar</button></div></section>';
 const close=overlay.querySelector('.confirm-actions button');close.onclick=closeLastWorkout114;
 overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeLastWorkout114();}else if(event.key==='Tab'){event.preventDefault();close.focus();}});
 // Shared modal guard suppresses backdrop clicks; only close after a stationary
 // pointer down/up, never on down or drag. Keep the backdrop through the click.
 let start=null;
 overlay.addEventListener('pointerdown',event=>{start=event.target===overlay?[event.pointerId,event.clientX,event.clientY]:null;});
 overlay.addEventListener('pointermove',event=>{if(start&&Math.hypot(event.clientX-start[1],event.clientY-start[2])>=8)start=null;});
 overlay.addEventListener('pointercancel',()=>{start=null;});
 overlay.addEventListener('pointerup',event=>{const tap=start&&start[0]===event.pointerId&&event.target===overlay&&Math.hypot(event.clientX-start[1],event.clientY-start[2])<8;start=null;if(tap){event.preventDefault();setTimeout(()=>{if(overlay.isConnected)closeLastWorkout114();},0);}});
 document.body.append(overlay);close.focus({preventScroll:true});
}

function render(){

allExercisesCollapsed=allExercisesCollapsedByDay[day]??true;

const dayLabel={

Segunda:'SEGUNDA-FEIRA',
Terça:'TERÇA-FEIRA',
Quarta:'QUARTA-FEIRA',
Quinta:'QUINTA-FEIRA',
Sexta:'SEXTA-FEIRA',
Sábado:'SÁBADO'

}[day]||day.toUpperCase();

const dayExercises=state.workouts[day]||[];

const muscleGroups=[
...new Set(
dayExercises
.map(e=>(e.muscle||'').trim())
.filter(Boolean)
)
];

document.getElementById('dayTitle').textContent=
dayLabel;

document.getElementById('dayMuscles').textContent=
muscleGroups.length
?muscleGroups.map(m=>m.toUpperCase()).join(' | ')
:'Grupos musculares não informados';



const todayWeekday={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
const todayNoticeSuppressed=!!state.todayNoticeResumeAt && Date.now()<Number(state.todayNoticeResumeAt);
const todayAlreadyDismissed=state.todayNoticeDismissedDate===localDateKey();
const neutralDayNav=!!state.buildMode||editingWorkout;
document.getElementById('daynav').innerHTML=
days.map(d=>{
  const workoutStatus=getWorkoutStatusForDay(d);
  const inProgress=!neutralDayNav&&workoutStatus==='active';
  // Durante a edição, preserva a conclusão visual da ficha antes das alterações.
  const completionSource=editingWorkout?(state.editRollback?.snapshot||state):state;
  const finished=!state.buildMode&&(editingWorkout
    ?completionSource.sessions?.[d]?.week===weekKey()&&completionSource.sessions[d].status==='finished'
    :workoutStatus==='finished');
  const completed=!state.buildMode&&(finished||isDayWorkoutCompleted(d,completionSource));
  const showTodayNotice=!neutralDayNav&&d===todayWeekday && !todayNoticeSuppressed && !todayAlreadyDismissed && workoutStatus!=='finished' && (isWorkoutOpenStatus(workoutStatus)||!isDayWorkoutCompleted(d)) && (state.workouts[d]||[]).length>0;
  const dayText=d.slice(0,3).toUpperCase();
  const selected=d===day;
  const statusText=completed?'Treino concluído':inProgress?'Treino em andamento':'';
  const statusIcon=completed?'<span class="day-completed-check" aria-hidden="true">✓</span>':inProgress?'<svg class="day134-clock" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>':'';
  const dayLabel=[dayText+(showTodayNotice?' É HOJE!':''),weekdayFull(d),d===todayWeekday?'Hoje':'',statusText,selected?'Selecionado':''].filter(Boolean).join(', ');
  return `<div class="day-item ${selected?'active':''} ${completed?'completed':''} ${finished?'finished':''} ${inProgress?'workout-in-progress':''}" data-day-item="${d}">
    <button type="button" class="daybtn ${selected?'active':''} ${completed?'completed':''} ${inProgress?'workout-in-progress':''} ${showTodayNotice?'today-notice':''}" data-day="${d}" aria-pressed="${selected}" aria-label="${dayLabel}" ${d===todayWeekday?'aria-current="date"':''}><span class="day134-name"><span class="daybtn-label">${dayText}</span>${showTodayNotice?statusIcon:''}</span> <span class="day134-status">${showTodayNotice?'<span class="day134-today" aria-hidden="true">É HOJE!</span>':statusIcon||'<span class="day134-dot" aria-hidden="true"></span>'}</span></button>
  </div>`;
}).join('');


document.querySelectorAll('.day-item .daybtn').forEach(b=>{
  let holdTimer=null;
  let longPressTriggered=false;
  let suppressClick=false;
  let activePointerId=null;
  const clearHold=()=>{if(holdTimer){clearTimeout(holdTimer);holdTimer=null;}};
  const releasePreview=()=>{
    clearHold();
    if(longPressTriggered){
      closeDayWorkoutPreview();
      // O clique sintético que alguns navegadores disparam após pointerup
      // não deve trocar o dia depois de um gesto de pressionar e segurar.
      suppressClick=true;
      setTimeout(()=>{suppressClick=false;longPressTriggered=false;},450);
    }
    activePointerId=null;
  };
  b.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse' && event.button!==0) return;
    longPressTriggered=false;
    suppressClick=false;
    clearHold();
    activePointerId=event.pointerId;
    try{b.setPointerCapture(event.pointerId);}catch(_){ }
    holdTimer=setTimeout(()=>{
      holdTimer=null;
      longPressTriggered=true;
      showDayWorkoutPreview(b.dataset.day,b);
    },360);
  });
  b.addEventListener('pointerup',releasePreview);
  b.addEventListener('pointercancel',releasePreview);
  b.addEventListener('lostpointercapture',()=>{
    // O pointer capture pode ser perdido após o pointerup; só fecha se
    // ainda houver um gesto ativo, evitando fechamento prematuro.
    if(activePointerId!==null) releasePreview();
  });
  b.addEventListener('contextmenu',event=>event.preventDefault());
  b.addEventListener('click',event=>{
    if(longPressTriggered || suppressClick){event.preventDefault();event.stopPropagation();return;}
    closeDayWorkoutPreview();
    closeResetDialog();
    day=b.dataset.day;
    persistUiState();
    auditRenderNavigation();
  });
});

const list=state.workouts[day]||[];

const total=plannedSets(list);

let done=0;
let completedExercises=0;

list.forEach((e,i)=>{

const checks=checksFor(day,i);
const exerciseSets=+e.sets||1;

done+=checks.filter(Boolean).length;

if(Array.from(
{length:exerciseSets},
(_,j)=>checks[j]===true
).every(Boolean)){
completedExercises++;
}

});

const dailyPct=total
?Math.min(100,done/total*100)
:0;

document.getElementById('exerciseProgress').textContent=
completedExercises+'/'+list.length;

document.getElementById('setProgress').textContent=
done+'/'+total;

document.getElementById('progressBar').style.width=
dailyPct+'%';

document.getElementById('dailyPercent').textContent=
Math.round(dailyPct)+'%';

// PROGRESSO SEMANAL

const weekly=weeklyTotals();

const weeklyPct=weekly.total
?Math.min(100,weekly.done/weekly.total*100)
:0;

document.getElementById(
'weeklyProgressBar'
).style.width=weeklyPct+'%';

document.getElementById(
'weeklyPercent'
).textContent=Math.round(weeklyPct)+'%';

document.getElementById(
'weeklyDescription'
).textContent=
weekly.done+' de '+weekly.total+(weekly.total===1?' série concluída nesta semana.':' séries concluídas nesta semana.');

// EXERCÍCIOS
// Determina o estado visual antes de inserir os cards e antes de qualquer medida de layout.
const renderedSession126=getWorkoutStatus();
const renderedFinal126=finalWeekVisual(renderedSession126);
const renderedOpen126=isWorkoutOpenStatus(renderedSession126.status)||(renderedSession126.status==='finished'&&!renderedFinal126);

document.getElementById('exerciseList').innerHTML=
list.length

?list.map((e,i)=>{

const historyAvailable114=!!historyReference114(e);
const checks=checksFor(day,i);
const completion126=exerciseCompletion124(checks,+e.sets||1);
const collapseKey=`${day}_${i}`;
const exerciseCollapsed=exerciseCollapseOverrides.has(collapseKey)
  ?exerciseCollapseOverrides.get(collapseKey)
  :allExercisesCollapsed;

return `

<article class="exercise ${(+e.sets||1)<=3?'compact-actions':'single-row-actions'} ${String(e.name||'').trim().toLocaleLowerCase('pt-BR')==='corrida'?'exercise-running':''} ${exerciseCollapsed?'is-collapsed':''} ${renderedFinal126?'exercise-week-closed':renderedOpen126&&completion126==='done'?'exercise-finished-active':''}" data-exercise-index="${i}" ${canReorderExercises()?'data-reorder="true"':''}>

<div class="exercise-main">

<div class="exhead">

<div>

<div class="exnum">
Exerc. ${String(i+1).padStart(2,'0')} · ${esc(e.muscle)}
</div>

<h3 title="${esc(e.name)}">${esc(e.name)}</h3>${libraryExerciseWarning(e,i)}

<div class="meta exercise-meta"
title="Equipamento: ${esc(e.equipment)} · Pegada: ${esc(e.grip)} · Execução: ${esc(e.execution)}${e.note?' · '+esc(e.note):''}">
  ${historyMeta114('Equipamento',e.equipment,'M6 3v18 M3 7v10 M18 3v18 M21 7v10 M6 12h12')}
  ${historyMeta114('Pegada',e.grip,'M8 12V5a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9c0 5-3 7-7 7h-2c-2 0-4-1-5-3l-3-6a2 2 0 0 1 3-2l2 3')}
  ${historyMeta114('Execução',e.execution,'M3 12h18 M7 8l-4 4 4 4 M17 8l4 4-4 4')}
  ${e.note?`<span><b>Observação:</b> ${esc(e.note)}</span>`:''}
</div>

</div>
<div class="actions">

<button type="button" class="iconbtn" onclick="editExercise(${i})" title="Editar" aria-label="Editar">✎</button>
<button type="button" class="iconbtn replace-exercise-icon" onclick="replaceExercise(${i})" ${!structuralEditAllowed()?'disabled aria-disabled="true"':''} title="Substituir exercício" aria-label="Substituir exercício"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7h-9a4 4 0 0 0-4 4v2"/><path d="m4 10 3 3 3-3"/><path d="M4 17h9a4 4 0 0 0 4-4v-2"/><path d="m20 14-3-3-3 3"/></svg></button>
<button type="button" class="iconbtn history-reference-btn" onclick="openLastWorkout114(${i},this)" ${historyAvailable114?'':'disabled aria-disabled="true"'} title="Último treino" aria-label="Consultar último treino" aria-haspopup="dialog" aria-controls="lastWorkoutDialog114"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2v10 M2 4v6 M19 2v10 M22 4v6 M5 7h14 M7 18l-3 3 3 3 M4 21h11a4 4 0 0 0 0-8h-2"/></svg></button>
<button type="button" class="iconbtn" onclick="deleteExercise(${i})" ${(!structuralEditAllowed()||lastExerciseProtected())?'disabled aria-disabled="true"':''} title="Excluir exercício" aria-label="Excluir exercício"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>

</div>

<div class="exercise-head-controls">
<button
type="button"
class="exercise-done-btn ${completion126} ${renderedSession126.status==='finished'&&completion126!=='done'?'finished-'+completion126:''}"
${!isWorkoutOpenStatus(renderedSession126.status)?'disabled':''}
onclick="toggleExercise(${i})"
title="${Array.from({length:+e.sets||1},(_,j)=>checks[j]===true).every(Boolean)?'Desmarcar exercício':'Concluir todas as séries'}"
aria-label="${Array.from({length:+e.sets||1},(_,j)=>checks[j]===true).every(Boolean)?'Desmarcar exercício':'Concluir todas as séries do exercício'}">
<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>
</button>

</div>
${i===0?`<button type="button" class="exercise-collapse-btn exercise-collapse-all-btn" onclick="toggleAllExerciseDetails()" aria-expanded="${!allExercisesCollapsed}" aria-label="${allExercisesCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino'}" title="${allExercisesCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${allExercisesCollapsed?'M6 6l6 5 6-5 M6 13l6 5 6-5':'M6 11l6-5 6 5 M6 18l6-5 6 5'}"/></svg></button>`:''}

</div>

<div class="exercise-sets-area">



<div class="sets-table${+e.sets>5?' legacy-extra-sets':''}" style="--set-columns:${Math.min(5,+e.sets||1)}">

<div class="sets-head">
<span>Série</span>
<span>${isAerobicExercise(e)?'Tempo':'Carga (kg)'}</span>
<span>FEITO?</span>
</div>

${Array.from(
{length:+e.sets||1},
(_,j)=>`

<div class="set-row ${checks[j]?'completed':''}">

<span class="set-number">
Série ${j+1}
</span>

<div class="saved-load-value${isAerobicExercise(e)?' duration-value':''}" aria-label="${isAerobicExercise(e)?'Tempo':'Carga'} salva da série ${j+1}">
${esc(isAerobicExercise(e)?formatTimeValue((e.loads||[])[j]):String((e.loads||[])[j]??'')) || '—'}${!isAerobicExercise(e)&&String((e.loads||[])[j]??'').trim()!==''&&Number.isFinite(Number(String((e.loads||[])[j]).replace(',','.')))?'<span class="load-unit-129">kg</span>':''}
</div>

<button
type="button"
class="set-done-btn ${checks[j]?'done':''}"
aria-label="${checks[j]?'Desmarcar':'Marcar'} série ${j+1} como feita"
onclick="toggleSet(${i},${j},${!checks[j]})">

${checks[j]?`<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>`:'OK'}

</button>

</div>

`
).join('')}

</div>

</div>

</div>




</article>

`;

}).join('')

:'<div class="empty">Nenhum exercício cadastrado neste treino. Acesse “Meus treinos” e selecione “Editar treino” para começar.</div>';

if(hasWorkoutInProgress()||state.buildMode)editingWorkout=false;
if((state.buildMode||editingWorkout)&&!hasWorkoutInProgress()){const list=document.getElementById("exerciseList");list.querySelector(".empty")?.remove();if(lastExerciseProtected()&&dayExercises.length===1)list.insertAdjacentHTML("beforeend",'<p class="ficha-minimum-hint">Mantenha pelo menos um exercício neste dia.</p>');list.insertAdjacentHTML("beforeend",`<button type="button" class="build-add-card" onclick="openBuildAdd()" aria-label="Adicionar exercício em ${esc(day)}">+</button>`);}
// Alinha a alça com as medidas reais dos botões após montar os cartões.
alignExerciseDragHandles();

// Desativa as setas apenas quando a carga abdominal salva é texto.
updateExerciseListToggle();

// Os valores dos cards são somente leitura; a edição ocorre na janela Editar.

// ATUALIZA OS BOTÕES DE CONTROLE

renderWorkoutButtons();

if(!auditNavigationOnly)save();

}

// Histórico definitivo de cargas: criado exclusivamente por finishWorkout().
// Registros legados loadHistory permanecem armazenados, sem serem consultados.

