// ========================================
// CONTROLE DE INÍCIO E FINALIZAÇÃO
// ========================================

function getWorkoutStatus(){

state.sessions=state.sessions||{};

const currentWeek=weekKey();
let session=state.sessions[day];

// Cada sessão pertence a um ciclo semanal.
// Quando a semana muda (domingo), o status volta automaticamente
// para "idle", mesmo que o treino tenha sido finalizado ou ficado pendente.
if(!session || (session.week!==currentWeek && !isWorkoutOpenStatus(session.status) && actionDeadline(session)<=Date.now())){

session={

status:'idle',
startedAt:null,
finishedAt:null,
resetExpiresAt:null,
restartCount:0,
week:currentWeek,
cancelOpportunityConsumed:false,
cancelAvailableUntil:null,
preStartSnapshot:null

};

state.sessions[day]=session;
if(!auditNavigationOnly)save();

}

if(!Number.isFinite(Number(session.resetExpiresAt))) session.resetExpiresAt=null;
if(!Number.isFinite(Number(session.restartCount))) session.restartCount=0;
if(typeof session.cancelOpportunityConsumed!=='boolean') session.cancelOpportunityConsumed=false;
if(!Object.prototype.hasOwnProperty.call(session,'cancelAvailableUntil')) session.cancelAvailableUntil=null;
if(!Object.prototype.hasOwnProperty.call(session,'preStartSnapshot')) session.preStartSnapshot=null;
return session;

}

function getNextOpenWorkoutMidnight(fromDate=new Date(),source=state){
  // Procura a próxima data de treino ainda em aberto (segunda a sábado).
  const weekdayNames={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'};
  for(let offset=1;offset<=21;offset++){
    const candidate=new Date(fromDate.getFullYear(),fromDate.getMonth(),fromDate.getDate()+offset,0,0,0,0);
    const workoutDay=weekdayNames[candidate.getDay()];
    if(!workoutDay) continue;
    if(!(source.workouts[workoutDay]||[]).length) continue;
    const candidateWeekStart=new Date(candidate.getFullYear(),candidate.getMonth(),candidate.getDate());
    candidateWeekStart.setDate(candidateWeekStart.getDate()-candidateWeekStart.getDay());
    const candidateWeekKey=candidateWeekStart.getFullYear()+'-'+String(candidateWeekStart.getMonth()+1).padStart(2,'0')+'-'+String(candidateWeekStart.getDate()).padStart(2,'0');
    const session=source.sessions?.[workoutDay];
    const status=session?.week===candidateWeekKey?session.status:'idle';
    if(status==='idle' && !isDayWorkoutCompleted(workoutDay,source,candidateWeekKey)) return candidate.getTime();
  }
  // Fallback seguro: próxima meia-noite, caso não haja treino aberto na janela.
  return new Date(fromDate.getFullYear(),fromDate.getMonth(),fromDate.getDate()+1,0,0,0,0).getTime();
}

function localDateKey(date=new Date()){
  return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}

function captureWorkoutCalendar(start=new Date()){
 const dayStart=new Date(start),notice=new Date(start),cutoff=new Date(start);dayStart.setHours(0,0,0,0);notice.setHours(23,30,0,0);cutoff.setHours(23,59,0,0);
 return {date:localDateKey(start),week:weeklyDateKey(weeklyStart(start)),zone:Intl.DateTimeFormat().resolvedOptions().timeZone,dayStartAt:+dayStart,noticeAt:+notice,cutoffAt:+cutoff};
}
function workoutDeadline(session,hour=23,minute=59){
 const stored=minute===30?session?.calendar?.noticeAt:session?.calendar?.cutoffAt;
 if(Number.isFinite(stored))return new Date(stored);
 // Legacy open sessions have no recorded timezone; use the available local reference.
 const d=new Date(session?.startedAt);d.setHours(hour,minute,0,0);return d;
}
function actionDeadline(session){
 if(session?.status!=='finished'||(!session.calendar&&session.week!==weekKey()))return 0;
 const t=Date.parse(session.finishedAt||'');if(!Number.isFinite(t))return 0;
 const d=session.calendar?workoutDeadline(session):new Date(t);if(!session.calendar)d.setHours(23,59,0,0);
 return Math.min(Number(session.returnExpiresAt??session.resetExpiresAt)||0,t+600000,d.getTime());
}
function protectedWorkoutDay(){return days.find(d=>actionDeadline(state.sessions?.[d])>Date.now())||null;}
function workoutEditProtected(){return hasWorkoutInProgress()||!!protectedWorkoutDay();}
function linkedAttribute(category,value){return Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===comparisonKey(value));}
function linkedSignature(sig){return Object.values(state.workouts).flat().some(e=>exerciseVariationSignature(e)===sig);}
function finalWeekVisual(session){return session.status==='finished'&&actionDeadline(session)<=Date.now();}
function workoutActionSafe(){return !clockUnsafe110()&&!tabConflict&&!workoutStorageReadBlocked&&!unsaved110&&!state.buildMode&&!editingWorkout;}
function startWorkout(){
if(protectedWorkoutDay()||!workoutActionSafe())return;
 const todayCutoff=new Date();todayCutoff.setHours(23,59,0,0);if(Date.now()>=todayCutoff.getTime())return;
if(clockUnsafe110()){if(clockHeldWeek110!=null)showClock110();return;}
  if(!(state.workouts[day]||[]).length){showCatalogNotice("Iniciar treino","Nenhum exercício foi adicionado a este dia.");return;}
if(state.buildMode||editingWorkout)return;
  if(duplicateLinks(state.workouts).length){showCatalogNotice("Exercícios vinculados mais de uma vez","A ficha contém vínculos duplicados de uma versão anterior. Retire os vínculos repetidos antes de iniciar.");return;}
  if((state.workouts[day]||[]).some(e=>libraryMissing(e).length)){showCatalogNotice('Treino indisponível','Substitua os exercícios ou atributos excluídos antes de iniciar o treino.');return;}
  const session=getWorkoutStatus();
  if(session.status!=='idle') return;

  // Apenas um treino pode permanecer em andamento por vez, independentemente do dia.
  const otherActiveDay=days.find(workoutDay=>
    workoutDay!==day && isWorkoutOpenStatus(getWorkoutStatusForDay(workoutDay))
  );
  if(otherActiveDay){
    const toast=document.getElementById('undoToast');
    const message=document.getElementById('undoMessage');
    const undoButton=document.getElementById('undoBtn');
    if(toast && message){
      hideUndo();
      message.textContent=`O treino de ${otherActiveDay} já está em andamento. Finalize ou reinicie esse treino antes de iniciar outro.`;
      if(undoButton) undoButton.hidden=true;
      toast.classList.add('show');
      undoTimer=setTimeout(hideUndo,4000);
    }
    return;
  }

  if(globalThis.MeuTreinoWorkoutUI?.route('start',{targetDay:day}))return;
  prepareStartedWorkout(state,day);
  save();
  render();
}

// Shared domain mutation: start without publishing a state or writing storage.
function prepareStartedWorkout(state,day){
  if(!days.includes(day)||state.buildMode||state.editRollback||days.some(d=>actionDeadline(state.sessions?.[d])>Date.now()))throw Error('Treino indisponível');
  const started=new Date(),calendar=captureWorkoutCalendar(started);
  if(+started>=calendar.cutoffAt||clockUnsafe110()||!(state.workouts[day]||[]).length||duplicateLinks(state.workouts).length||(state.workouts[day]||[]).some(e=>libraryMissing(e,state).length))throw Error('Treino indisponível');
  if(getWorkoutStatusForDay(day,state)!=='idle'||days.some(d=>d!==day&&isWorkoutOpenStatus(getWorkoutStatusForDay(d,state))))throw Error('Já existe treino em andamento ou concluído');
  const session=state.sessions[day];
  const weeklyProgress=(state.weeklyChecks||={})[calendar.week]||={};
  const dayProgressSnapshot={};
  Object.keys(weeklyProgress).filter(key=>key.startsWith(day+'_')).forEach(key=>{
    dayProgressSnapshot[key]=structuredClone(weeklyProgress[key]);
  });
  session.preStartSnapshot={
    sessionBefore:structuredClone({...session,preStartSnapshot:null}),
    progress:dayProgressSnapshot,
    todayNoticeDismissedDate:state.todayNoticeDismissedDate??null,
    todayNoticeResumeAt:state.todayNoticeResumeAt??null
  };
  session.cancelOpportunityConsumed=true;
  session.cancelAvailableUntil=null;
  session.status='active';
  session.performedLoads={};
  session.startedAt=started.toISOString();
  session.calendar=calendar;
  session.week=session.calendar.week;
  session.finishedAt=null;
  session.resetExpiresAt=null;
  const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
  // Iniciar o treino de hoje mantém o aviso durante toda a sessão.
  // Iniciar outro dia adia o próximo aviso até a meia-noite do próximo treino em aberto.
  if(day!==todayName) state.todayNoticeResumeAt=getNextOpenWorkoutMidnight(new Date(),state);
  return state;
}

const ACTION_DIALOG_MAX_MS=60000;

// Read the exact persisted set marks (not the rounded UI percentage).
function workoutFullyMarked(targetDay,source=state){
 const session=source.sessions?.[targetDay];
 const list=source.workouts?.[targetDay]||[];
 if(!isWorkoutOpenStatus(session?.status)||!list.length)return false;
 const marks=source.weeklyChecks?.[session.week||weekKey()]||{};
 return list.every((exercise,i)=>Array.from({length:Number(exercise.sets)||1},(_,j)=>marks[targetDay+'_'+i]?.[j]===true).every(Boolean));
}
function requestCompletedWorkoutFinish(targetDay){
 if(tabConflict||workoutStorageReadBlocked||storageRollbackPending||unsaved110||clockUnsafe110()||!workoutFullyMarked(targetDay))return;
 const session=state.sessions[targetDay];
 if(Date.now()>=+workoutDeadline(session)||document.getElementById('ruleConfirmation'))return;
 const identity={startedAt:session.startedAt,week:session.week,trainingId:state.trainingLibrary.current.id};
 ruleConfirm('Deseja encerrar o treino?','Todas as séries e exercícios foram concluídos.',()=>{
  const current=state.sessions?.[targetDay];
  if(current?.startedAt!==identity.startedAt||current?.week!==identity.week||state.trainingLibrary.current.id!==identity.trainingId||!workoutFullyMarked(targetDay))return;
  finishWorkout({targetDay,confirmedCompletion:true});
 });
 const overlay=document.getElementById('ruleConfirmation');
 if(overlay){
  overlay.dataset.workoutCompletion=targetDay;
  overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();overlay.querySelector('.confirm-actions .btn:not(.primary)')?.click();}});
 }
}

function finishWorkout(options={}){
if(clockUnsafe110()){if(!options.automatic&&clockHeldWeek110!=null)showClock110();return;}
if(state.buildMode)return;
  const targetDay=options.targetDay||day;
  let forcedFinishedAt=options.finishedAt||null;
  const session=options.targetDay ? state.sessions?.[targetDay] : getWorkoutStatus();
  if(!session) return;
  if(!isWorkoutOpenStatus(session.status)) return;
  const cutoff=workoutDeadline(session);if(!options.automatic&&Number.isFinite(cutoff.getTime())&&Date.now()>=cutoff.getTime()){options={...options,automatic:true};forcedFinishedAt=cutoff.toISOString();}
  if(!options.automatic&&workoutFullyMarked(targetDay)&&!options.confirmedCompletion){requestCompletedWorkoutFinish(targetDay);return;}
  if(options.automatic){
   const prompt=document.getElementById('ruleConfirmation');
   if(prompt?.dataset.workoutCompletion===targetDay)prompt.remove();
  }
  const wk=session.week||weekKey();
  const marks=(state.weeklyChecks[wk]||={});
  if(!(state.workouts[targetDay]||[]).some((e,i)=>(marks[targetDay+'_'+i]||[]).slice(0,Number(e.sets)||1).some(v=>v===true))){
    const cancel=()=>{
      if(!isWorkoutOpenStatus(session.status))return;
      if(globalThis.MeuTreinoWorkoutUI?.route('finish',{targetDay,automatic:!!options.automatic,finishedAt:forcedFinishedAt,confirmedCancellation:true,selectedDay:day}))return;
      prepareCancelledWorkout(state,targetDay,options);
      save();render();
    };if(options.automatic)cancel();else ruleConfirm('Cancelar treino',session.actionRecovery?'Nenhuma série foi realizada. Ao cancelar, o registro da última finalização será restaurado.':'Nenhuma série foi concluída. Deseja cancelar o treino sem registrar a realização?',cancel);return;
  }
  const receipt={day:targetDay,week:session.week||wk,startedAt:session.startedAt,trainingId:state.trainingLibrary.current.id,
    replacementId:session.actionRecovery?.record?.id||session.replacesCompletedWorkoutId||null,
    cutoffAt:+cutoff,automatic:!!options.automatic};
  // Only an accepted manual command receives this callback. It survives a
  // recoverable write failure and is consumed after confirmation, not on discard.
  const onCommit=options.automatic?null:()=>showWorkoutBalance114(receipt);
  if(globalThis.MeuTreinoWorkoutUI?.route('finish',{targetDay,automatic:!!options.automatic,finishedAt:forcedFinishedAt,selectedDay:day},onCommit))return;
  prepareFinishedWorkout(state,targetDay,options,forcedFinishedAt);
  if(!save())return;
  if(document.getElementById('forgottenWorkoutConfirm')) document.getElementById('forgottenWorkoutConfirm').hidden=true;
  render();
}

// Cancellation mutates only the candidate, restoring the exact prior record when present.
function prepareCancelledWorkout(state,targetDay,options={}){
  const session=state.sessions?.[targetDay];
  if(!session||!isWorkoutOpenStatus(session.status)||state.buildMode||state.editRollback)throw Error('Treino indisponível para cancelamento');
  const marks=(state.weeklyChecks||={})[session.week||weekKey()]||={};
  if((state.workouts[targetDay]||[]).some((e,i)=>(marks[targetDay+'_'+i]||[]).slice(0,Number(e.sets)||1).some(v=>v===true)))throw Error('Há séries realizadas');
      const protectedRecord=session.actionRecovery;
      if(protectedRecord){
        Object.keys(marks).filter(k=>k.startsWith(targetDay+'_')).forEach(k=>delete marks[k]);
        Object.assign(marks,structuredClone(protectedRecord.progress));
        const prior=structuredClone(protectedRecord.session);
        prior.restartCount=Math.max(Number(prior.restartCount)||0,Number(session.restartCount)||0);
        if(options.automatic){prior.resetExpiresAt=null;prior.returnExpiresAt=null;}
        state.sessions[targetDay]=prior;
        state.workouts[targetDay]=structuredClone(protectedRecord.workouts);
        state.todayNoticeDismissedDate=protectedRecord.todayNoticeDismissedDate;state.todayNoticeResumeAt=protectedRecord.todayNoticeResumeAt;
        if(!state.completedWorkouts.some(w=>w.id===protectedRecord.record.id))state.completedWorkouts.push(structuredClone(protectedRecord.record));
        return state;
      }
      const snapshot=session.preStartSnapshot;
      Object.keys(marks).filter(k=>k.startsWith(targetDay+'_')).forEach(k=>delete marks[k]);
      if(snapshot){Object.assign(marks,structuredClone(snapshot.progress||{}));state.todayNoticeDismissedDate=snapshot.todayNoticeDismissedDate;state.todayNoticeResumeAt=snapshot.todayNoticeResumeAt;}
      if(snapshot?.sessionBefore){state.sessions[targetDay]=structuredClone(snapshot.sessionBefore);}else Object.assign(session,{status:'idle',startedAt:null,finishedAt:null,resetExpiresAt:null,cancelAvailableUntil:null,preStartSnapshot:null,performedLoads:{}});
      // Cancelar o treino de hoje sem séries deve reativar o aviso, sem afetar a recuperação de um treino já registrado.
      const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
      if(targetDay===todayName&&state.sessions[targetDay]?.status==='idle'&&!isDayWorkoutCompleted(targetDay,state)){state.todayNoticeDismissedDate=null;state.todayNoticeResumeAt=null;}
      return state;
}

// Regra compartilhada de finalização: altera apenas o candidato recebido.
// A confirmação de persistência e a interface são responsabilidade do chamador.
function prepareFinishedWorkout(state,targetDay,options={},forcedFinishedAt=null){
  const session=state.sessions?.[targetDay];
  if(!session||!isWorkoutOpenStatus(session.status))throw Error('Não há treino em andamento');
  const marks=state.weeklyChecks?.[session.week||weekKey()]||{};
  if(!(state.workouts[targetDay]||[]).some((e,i)=>(marks[targetDay+'_'+i]||[]).slice(0,Number(e.sets)||1).some(v=>v===true)))throw Error('Nenhuma série realizada');
  const end=forcedFinishedAt?Date.parse(forcedFinishedAt):Date.now(),limit=+workoutDeadline(session);
  if(!Number.isFinite(end)||end<Date.parse(session.startedAt)||!Number.isFinite(limit))throw Error('Data de finalização inválida');
  if(end>=limit){forcedFinishedAt=new Date(limit).toISOString();options={...options,automatic:true};}
  session.status='finished';
  session.cancelAvailableUntil=null;
  session.preStartSnapshot=null;
  session.finishedAt=forcedFinishedAt||new Date(end).toISOString();
  // Guarda um retrato de todos os exercícios previstos nesta sessão finalizada.
  // Preserva também as séries não realizadas, sem incluí-las nas médias de carga.
  state.completedWorkouts=Array.isArray(state.completedWorkouts)?state.completedWorkouts:[];
  const completedExercises=(state.workouts[targetDay]||[]).flatMap((exercise,index)=>{
    const count=Number(exercise.sets)||1;
    const historicalWeek=session.week||weekKey();
    const historicalChecks=state.weeklyChecks?.[historicalWeek]||{};
    const checks=Array.isArray(historicalChecks[targetDay+'_'+index])?historicalChecks[targetDay+'_'+index]:[];
    const completed=Array.from({length:count},(_,setIndex)=>checks[setIndex]===true);
    // Registra cada série confirmada individualmente; séries não realizadas ficam vazias.
    const loads=Array.from({length:count},(_,setIndex)=>completed[setIndex]?String(session.performedLoads?.[exercise.id]?.[setIndex]??(exercise.loads||[])[setIndex]??'').trim():'');
    const measureUnit123=exerciseUnit123(exercise,state);
    if(completed.some((done,j)=>done&&!validUnitValue123(loads[j],measureUnit123)))throw Error('Série realizada sem carga ou tempo válido');
    const numericLoads=loads.filter(value=>value!=='').map(value=>measureUnit123==='time'?parseTimeMinutes(value):weeklyNumber(value)).filter(Number.isFinite);
    return [{
      exerciseId:exercise.id||(exercise.id='exercise_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9)),
      exerciseName:String(exercise.name||'Exercício'),
      muscle:String(exercise.muscle||''),measureUnit123,
      equipment:String(exercise.equipment||''),
      execution:String(exercise.execution||'-'),grip:String(exercise.grip||'-'),variationSignature:exerciseVariationSignature(exercise),evolutionVersion:evolutionVersion(exercise,state),
      loads,
      // Keep planned values separate from confirmed performed loads and means.
      plannedLoads:MeuTreinoTrainingHistory.capturePlannedLoads(exercise,completed,measureUnit123,validUnitValue123),
      completedSets:completed,
      average:numericLoads.length?numericLoads.reduce((sum,value)=>sum+value,0)/numericLoads.length:null
    }];
  });
  // Uma sessão reiniciada substitui o seu próprio registro anterior SOMENTE
  // quando a nova finalização é confirmada. Outros treinos não são afetados.
  const replacementId=session.replacesCompletedWorkoutId||null;
  const replacementIndex=replacementId
    ?state.completedWorkouts.findIndex(item=>item.id===replacementId && item.day===targetDay && item.week===(session.week||weekKey()))
    :-1;
  const finishedRecord={
    id:replacementIndex>=0?state.completedWorkouts[replacementIndex].id:session.actionRecovery?.record?.id||'workout_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8),
    day:targetDay,
    trainingId:state.trainingLibrary.current.id,
    planningCycle:planningCycle122(state.trainingLibrary.current),
    trainingName:state.trainingLibrary.current.name,
    week:session.week||weekKey(),
    ...(session.calendar?{calendar:structuredClone(session.calendar)}:{}),
    startedAt:session.startedAt,
    finishedAt:session.finishedAt,
    durationMs:Math.max(0,Date.parse(session.finishedAt)-Date.parse(session.startedAt)-(Number(session.excludedMs)||0)),
    exercises:completedExercises
  };
  if(replacementIndex>=0) state.completedWorkouts.splice(replacementIndex,1,finishedRecord);
  else state.completedWorkouts.push(finishedRecord);
  session.replacesCompletedWorkoutId=null;
  // O primeiro encerramento válido do ciclo libera Reiniciar por até 10 minutos.
  // Depois de usar Reiniciar uma vez, o segundo encerramento não libera outro reinício.
  delete session.actionRecovery;
  session.returnExpiresAt=options.automatic?null:Date.parse(session.finishedAt)+600000;
  session.resetExpiresAt=options.automatic||Number(session.restartCount)>0?null:session.returnExpiresAt;
  const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
  if(!options.automatic && targetDay===todayName) state.todayNoticeDismissedDate=localDateKey();
  return state;
}

function isDayWorkoutCompleted(targetDay, source=state, targetWeek=weekKey()){
  const exercises=source.workouts[targetDay]||[];
  if(source.sessions?.[targetDay]?.week===targetWeek&&source.sessions[targetDay].status==='finished')return true;
  if(!exercises.length) return false;
  const checks=source.weeklyChecks?.[targetWeek]||{};
  return exercises.every((exercise,index)=>{
    const setCount=+exercise.sets||1;
    const completed=checks[targetDay+'_'+index];
    for(let setIndex=0;setIndex<setCount;setIndex++){
      if(completed?.[setIndex]!==true) return false;
    }
    return true;
  });
}

function getWorkoutStatusForDay(targetDay,source=state){
source.sessions=source.sessions||{};
const currentWeek=weekKey();
let session=source.sessions[targetDay];
if(!session || (session.week!==currentWeek && !isWorkoutOpenStatus(session.status) && actionDeadline(session)<=Date.now())){
session={status:'idle',startedAt:null,finishedAt:null,resetExpiresAt:null,restartCount:0,week:currentWeek,cancelOpportunityConsumed:false,cancelAvailableUntil:null,preStartSnapshot:null};
source.sessions[targetDay]=session;
}
return session.status;
}

let resetButtonExpiryTimer=null;
function renderWorkoutButtons(){
const building=!!state.buildMode;document.body.classList.toggle("building-workout",building);document.getElementById("buildControls").hidden=!building;document.getElementById("buildFinishBtn").hidden=!building;document.getElementById("buildCancelBtn").hidden=!building;
  syncMoveDayLock();

const session=getWorkoutStatus();

const startBtn=document.getElementById(
'startWorkoutBtn'
);

const finishBtn=document.getElementById(
'finishWorkoutBtn'
);
const resetIcon=document.getElementById('resetBtn');
const remaining=actionDeadline(session)-Date.now();
const canReturn=remaining>0&&workoutActionSafe()&&!hasWorkoutInProgress();
const canReset=canReturn&&(Number(session.restartCount)||0)===0;
const actions=document.getElementById('workoutQuickActions');
const pauseButton=document.getElementById('pauseWorkoutBtn');
const open=isWorkoutOpenStatus(session.status);
const visible=open||remaining>0;
if(actions)actions.hidden=!visible;
resetIcon.hidden=!visible;resetIcon.disabled=!canReset;
pauseButton.hidden=!visible;pauseButton.disabled=!canReturn;
const countdown=document.getElementById('workoutActionCountdown');
countdown.hidden=remaining<=0;
if(remaining>0){const sec=Math.ceil(remaining/1000);countdown.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}

if(session.status==='idle'){
startBtn.classList.remove('paused');

const activeWorkoutDay=days.find(workoutDay=>workoutDay!==day && isWorkoutOpenStatus(getWorkoutStatusForDay(workoutDay)));
const todayCutoff=new Date();todayCutoff.setHours(23,59,0,0);
const startBlocked=Boolean(activeWorkoutDay)||!!protectedWorkoutDay()||editingWorkout||Date.now()>=todayCutoff.getTime();

const wasRestarted=(Number(session.restartCount)||0)>0;
if(wasRestarted){
  startBtn.innerHTML='<span class="workout-indicator restart-start-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.7-2L20 12M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.7 2L4 12"/></svg></span><span class="workout-label">REINICIAR TREINO</span>';
}else{
  startBtn.innerHTML='<span class="workout-indicator" aria-hidden="true"><svg viewBox="0 0 32 24" focusable="false"><path d="M2 8h3V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h10V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h3v8h-3v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4H11v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4H2z"/></svg></span><span class="workout-label">INICIAR TREINO</span>';
}

// Quando outro dia estiver ativo, preserve a bolinha do indicador, mas deixe-a vazia.
const startIndicator=startBtn.querySelector('.workout-indicator');
if(startBlocked && startIndicator) startIndicator.innerHTML='';
startBtn.disabled=startBlocked;
startBtn.title=editingWorkout?'Conclua a edição antes de iniciar o treino.':startBlocked?'Aguarde a conclusão do treino ou do prazo de retomada.':'';

startBtn.classList.remove('active');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">FINALIZAR TREINO</span>';

finishBtn.disabled=true;

}

else if(isWorkoutOpenStatus(session.status)){

startBtn.innerHTML='<span class="workout-indicator" aria-hidden="true">'+(session.status==='paused'?'<svg viewBox="0 0 24 24" focusable="false"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 32 24" focusable="false"><path d="M2 8h3V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h10V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h3v8h-3v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4H11v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4H2z"/></svg>')+'</span><span class="workout-label">'+(Number(session.restartCount)>0?'TREINO REINICIADO':'TREINO EM ANDAMENTO')+'</span>';

startBtn.disabled=true;

startBtn.classList.add('active');
startBtn.classList.toggle('paused',session.status==='paused');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">FINALIZAR TREINO</span>';

finishBtn.disabled=false;

}

else if(session.status==='finished'){
startBtn.classList.remove('paused');

startBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">TREINO FINALIZADO</span>';

startBtn.disabled=true;

startBtn.classList.remove('active');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">TREINO FINALIZADO</span>';

finishBtn.disabled=true;

}

const anyOpen=hasWorkoutInProgress();
if(anyOpen||building) editingWorkout=false;
const toolbar=addBtn.closest('.toolbar');
toolbar.hidden=anyOpen||!!protectedWorkoutDay();
startBtn.hidden=editingWorkout;
finishBtn.hidden=!open||building||editingWorkout;
finishBtn.parentElement.hidden=!building&&!open&&!editingWorkout;
document.getElementById('editWorkoutControls').hidden=!editingWorkout;
document.getElementById('editWorkoutFinishBtn').hidden=!editingWorkout;
document.getElementById('editWorkoutCancelBtn').hidden=!editingWorkout;
finishBtn.parentElement.classList.toggle('paired-mode',building||editingWorkout);
syncFichaModeButtons();
const normalShortcuts=!anyOpen&&!protectedWorkoutDay();
toolbar.classList.toggle('normal-shortcuts',normalShortcuts);
for(const id of ['quickEditBtn','quickBuildBtn']){const b=document.getElementById(id);b.hidden=!normalShortcuts;b.disabled=!normalShortcuts||building||editingWorkout||workoutStorageReadBlocked||!!protectedWorkoutDay();}
if(editingWorkout&&actions)actions.hidden=true;
addBtn.hidden=true;
addBtn.disabled=anyOpen;
 syncProtectedControls();
 globalThis.MeuTreinoRestUI?.sync();
// Só permite marcar séries e exercícios enquanto o treino estiver ativo.
const canMarkProgress=isWorkoutOpenStatus(session.status);
 syncFinalExerciseVisual(session);
document.querySelectorAll('.set-done-btn,.exercise-done-btn').forEach(button=>{
const card=button.closest("[data-exercise-index]");const e=state.workouts[day]?.[Number(card?.dataset.exerciseIndex)];const j=button.classList.contains("set-done-btn")?Array.from(card?.querySelectorAll(".set-done-btn")||[]).indexOf(button):-1;button.disabled=!canMarkProgress||(j>=0&&!validLoad110(e,j)&&!button.classList.contains("done"));
});

}

