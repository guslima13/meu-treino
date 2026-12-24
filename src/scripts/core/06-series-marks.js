// ========================================
// MARCAÇÃO DE SÉRIES
// ========================================

function validLoad110(e,j,x=state){return !!e&&validUnitValue123(e.loads?.[j],exerciseUnit123(e,x));}
function allowWorkoutMarks122(){
 const session=getWorkoutStatus();
 if(!isWorkoutOpenStatus(session.status))return false;
 const cutoff=workoutDeadline(session);
 if(Number.isFinite(cutoff.getTime())){
  if(Date.now()>=cutoff.getTime()){
   finishWorkout({targetDay:day,finishedAt:cutoff.toISOString(),automatic:true});
   return false;
  }
 }
 return true;
}
// Shared set mutation, retaining the session's original week and performed load.
function prepareSetMark(source,targetDay,i,j,v){
 const e=source.workouts[targetDay]?.[i],session=source.sessions?.[targetDay];
 if(!e||!Number.isInteger(i)||!Number.isInteger(j)||j<0||j>=Number(e.sets||1)||typeof v!=='boolean'||!isWorkoutOpenStatus(session?.status)||source.buildMode||source.editRollback)throw Error('Série indisponível');
 const cutoff=workoutDeadline(session);
 if(!Number.isFinite(+cutoff)||Date.now()>=+cutoff||clockUnsafe110()||(v&&!validLoad110(e,j,source)))throw Error('Série indisponível');
 const weeks=source.weeklyChecks||={},current=weekKey(),data=weeks[current]||={};
 const target=session.week!==current?(weeks[session.week]||={}):data;
 const key=targetDay+'_'+i;if(!Array.isArray(target[key]))target[key]=[];
 const a=target[key],wasDone=a[j]===true;a[j]=v;
 if(wasDone!==v){session.performedLoads||={};const values=session.performedLoads[e.id]||={};if(v)values[j]=String(e.loads?.[j]??'');else delete values[j];}
 return wasDone;
}
function prepareLoadChange(source,targetDay,i,j,v){
 const e=source.workouts[targetDay]?.[i];
 if(!e||!Number.isInteger(i)||!Number.isInteger(j)||j<0||j>=Number(e.sets||1)||typeof v!=='string')throw Error('Carga indisponível');
 if((e.loads||[])[j]===v)return false;
 e.loads||=[];e.loads[j]=v;return true;
}

// Shared bulk mutation: invalid loads remain unmarked, as in the legacy UI.
function prepareExerciseMarks(source,targetDay,i){
 const exercise=source.workouts[targetDay]?.[i],session=source.sessions?.[targetDay];
 if(!exercise||!Number.isInteger(i)||!isWorkoutOpenStatus(session?.status)||source.buildMode||source.editRollback)throw Error('Exercício indisponível');
 const checks=checksFor(targetDay,i,source),count=+exercise.sets||1;
 const alreadyDone=Array.from({length:count},(_,j)=>checks[j]===true).every(Boolean);
 for(let j=0;j<count;j++){
  if(alreadyDone)prepareSetMark(source,targetDay,i,j,false);
  else if(checks[j]!==true&&validLoad110(exercise,j,source))prepareSetMark(source,targetDay,i,j,true);
 }
 return alreadyDone;
}
function toggleSet(i,j,v){
if(clockUnsafe110()||tabConflict||workoutStorageReadBlocked||unsaved110)return;
if(!allowWorkoutMarks122())return;
if(v&&!validLoad110(state.workouts[day]?.[i],j))return;
if(state.buildMode)return;

if(!isWorkoutOpenStatus(getWorkoutStatus().status)) return;


const targetDay=day;
const wasFullyMarked=workoutFullyMarked(targetDay);
const restSession=globalThis.MeuTreinoRestUI?.sessionKey(day);
const restWasDone=checksFor(day,i)[j]===true;
const restConfirmed=()=>globalThis.MeuTreinoRestUI?.marked(restSession,v,restWasDone);
const promptAfterMark=()=>{if(!wasFullyMarked&&workoutFullyMarked(targetDay))requestCompletedWorkoutFinish(targetDay);};
if(globalThis.MeuTreinoWorkoutUI?.route('mark',{targetDay:day,index:i,set:j,done:v},()=>{restConfirmed();promptAfterMark();}))return;
const a=checksFor(day,i);
const wasDone=a[j]===true;
const motionProgress=motionProgressCapture128();
const motionBefore=motionCapture128();
prepareSetMark(state,day,i,j,v);
// A marcação é provisória; a carga só entra no histórico ao finalizar o treino.

if(!save())return;
restConfirmed();

// Atualização pontual: não reconstrói os cartões nem a barra lateral de ícones.
// Reconstruir exerciseList com innerHTML a cada OK causava o salto/piscada.
const card=document.querySelector(`#exerciseList .exercise[data-exercise-index="${i}"]`);
const row=card?.querySelectorAll('.set-row')[j];
if(row){
  row.classList.toggle('completed',!!v);
  const btn=row.querySelector('.set-done-btn');
  if(btn){
    btn.classList.toggle('done',!!v);
    btn.setAttribute('aria-label',`${v?'Desmarcar':'Marcar'} série ${j+1} como feita`);
    btn.innerHTML=v?'<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>':'OK';
    btn.setAttribute('onclick',`toggleSet(${i},${j},${!v})`);
    if(v&&!wasDone)motionCheck128(btn.querySelector('.check-mark'));
  }
}
const exercises=state.workouts[day]||[];
let finishedExercises=0, finishedSets=0;
for(let k=0;k<exercises.length;k++){
  const c=checksFor(day,k), n=+exercises[k].sets||1;
  finishedSets+=Array.from({length:n},(_,t)=>c[t]===true).filter(Boolean).length;
  const complete=Array.from({length:n},(_,t)=>c[t]===true).every(Boolean);
  if(complete) finishedExercises++;
  if(k===i && card){
    const exerciseButton=card.querySelector('.exercise-done-btn');
    if(exerciseButton){
      card.classList.toggle('exercise-finished-active',complete && (isWorkoutOpenStatus(getWorkoutStatus().status)||getWorkoutStatus().status==='finished'));
      const wasComplete=exerciseButton.classList.contains('done');
      if(complete&&!wasComplete){exerciseCollapseOverrides.set(day+'_'+i,true);card.classList.add('is-collapsed');updateExerciseListToggle();motionCheck128(exerciseButton.querySelector('.check-mark'));}
      exerciseButton.classList.toggle('done',complete);
      exerciseButton.title=complete?'Desmarcar exercício':'Concluir todas as séries';
      exerciseButton.setAttribute('aria-label',complete?'Desmarcar exercício':'Concluir todas as séries do exercício');
    }
  }
}
const totalSets=plannedSets(exercises);
const dailyPercent=totalSets?Math.min(100,finishedSets/totalSets*100):0;
document.getElementById('exerciseProgress').textContent=finishedExercises+'/'+exercises.length;
document.getElementById('setProgress').textContent=finishedSets+'/'+totalSets;
document.getElementById('progressBar').style.width=dailyPercent+'%';
document.getElementById('dailyPercent').textContent=Math.round(dailyPercent)+'%';
const weekly=weeklyTotals();
const weeklyPercent=weekly.total?Math.min(100,weekly.done/weekly.total*100):0;
document.getElementById('weeklyProgressBar').style.width=weeklyPercent+'%';
document.getElementById('weeklyPercent').textContent=Math.round(weeklyPercent)+'%';
document.getElementById('weeklyDescription').textContent=weekly.done+' de '+weekly.total+(weekly.total===1?' série concluída nesta semana.':' séries concluídas nesta semana.');
// Os botões de início/fim continuam sincronizados sem substituir os exercícios.
renderWorkoutButtons();
motionProgress128(motionProgress);motionCards128(motionBefore);
promptAfterMark();

}

function toggleExercise(i){
if(clockUnsafe110()||tabConflict||workoutStorageReadBlocked||unsaved110)return;
if(!allowWorkoutMarks122())return;

if(!isWorkoutOpenStatus(getWorkoutStatus().status)) return;

const exercise=state.workouts[day][i];
if(!exercise) return;


const targetDay=day,wasFullyMarked=workoutFullyMarked(targetDay);
const promptAfterMark=()=>{if(!wasFullyMarked&&workoutFullyMarked(targetDay))requestCompletedWorkoutFinish(targetDay);};
if(globalThis.MeuTreinoWorkoutUI?.route('markExercise',{targetDay,index:i},promptAfterMark))return;
const alreadyDone=prepareExerciseMarks(state,day,i);

// O check geral não altera a abertura/recolhimento do card.
const motionProgress=motionProgressCapture128();
if(!save())return;
render();
motionProgress128(motionProgress);
if(!alreadyDone)motionCheck128(document.querySelector('#exerciseList .exercise[data-exercise-index="'+i+'"] .exercise-done-btn.done .check-mark'));
promptAfterMark();

}

function adjustTimeStep(i,j,direction,button){
  const e=state.workouts[day][i];
  if(!e) return;
  e.loads=e.loads||[];
  const control=button ? button.closest('.load-control') : null;
  const input=control ? control.querySelector('.set-input') : null;
  const current=String(input?.value ?? e.loads[j] ?? '').trim();
  const parsed=current===''?0:parseTimeMinutes(current);
  if(parsed===null) return;
  const next=Math.max(0,parsed+direction*10);
  const formatted=formatTimeMinutes(next);
  e.loads[j]=formatted;
  if(input) input.value=formatTimeValue(formatted);

  if(control){
    control.classList.remove('adjusting');
    void control.offsetWidth;
    control.classList.add('adjusting');
    clearTimeout(control._adjustingTimer);
    control._adjustingTimer=setTimeout(()=>control.classList.remove('adjusting'),350);
  }
  save();
}

function toggleDisplayLoadStepper(input){
  const control=input?.closest('.load-control');
  if(!control) return;
  const value=String(input.value||'').trim();
  const numeric=value==='' || /^[-+]?\d+(?:[,.]\d+)?$/.test(value);
  control.querySelectorAll('.load-stepper button').forEach(button=>button.disabled=!numeric);
}

function adjustLoadStep(i,j,direction,button){
  const e=state.workouts[day][i];
  if(!e) return;
  e.loads=e.loads||[];
  const control=button ? button.closest('.load-control') : null;
  const input=control ? control.querySelector('.set-input') : null;
  const current=String(input?.value ?? e.loads[j] ?? '').trim();

  // Não tenta somar valores descritivos, como "Corpo" ou "1h".
  if(current!=='' && !/^[-+]?\d+(?:[,.]\d+)?$/.test(current)) return;

  const numeric=current===''?0:Number(current.replace(',','.'));
  const next=Math.max(0,Math.round((numeric+direction*1.25)*100)/100);
  const formatted=Number.isInteger(next)
    ?String(next)
    :String(next).replace('.',',');

  e.loads[j]=formatted;

  // Atualiza o próprio campo da série clicada, sem depender de seletor
  // baseado na posição do exercício na página.
  if(input) input.value=formatted;

  // Realce breve ao usar as setas, sem focar o campo nem abrir o teclado.
  if(control){
    control.classList.remove('adjusting');
    void control.offsetWidth;
    control.classList.add('adjusting');
    clearTimeout(control._adjustingTimer);
    control._adjustingTimer=setTimeout(()=>{
      control.classList.remove('adjusting');
    },350);
  }

  save();
}

function changeLoad(i,j,v){
if(globalThis.MeuTreinoWorkoutUI?.route('changeLoad',{targetDay:day,index:i,set:j,value:v}))return;
if(!prepareLoadChange(state,day,i,j,v))return;

save();

}

function changeReps(i,j,v){if(protectedWorkoutDay())return;
if(!/^\d+$/.test(String(v))||Number(v)<=0||!Number.isSafeInteger(Number(v)))return;

const e=state.workouts[day][i];
if((Array.isArray(e.reps)?e.reps:[e.reps])[j]===v) return;
// Versões anteriores armazenavam a duração em texto (por exemplo, 1h).
if(!Array.isArray(e.reps))e.reps=e.reps===undefined?[]:[e.reps];

e.reps[j]=v;

save();

}

