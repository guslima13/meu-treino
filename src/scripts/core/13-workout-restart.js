// ========================================
// REINICIAR TREINO
// ========================================

let resetDialogTimer=null,resetDialogDeadline=0,resetDialogDay=null,resetDialogKind=null,resetDialogFinishedAt=null;
function closeResetDialog(){
 if(resetDialogTimer!==null)clearTimeout(resetDialogTimer);
 resetDialogTimer=null;resetDialogDeadline=0;resetDialogDay=null;resetDialogKind=null;resetDialogFinishedAt=null;
 document.getElementById('resetConfirm').hidden=true;document.getElementById('returnConfirm').hidden=true;
}
function expireResetDialog(){closeResetDialog();renderWorkoutButtons();}
function resetDay(){openWorkoutAction('restart');}
function returnDay(){openWorkoutAction('return');}
function openWorkoutAction(kind){
 if(!workoutActionSafe()||hasWorkoutInProgress())return;
 const session=getWorkoutStatus(),deadline=actionDeadline(session);
 if(deadline<=Date.now()||(kind==='restart'&&Number(session.restartCount)>0))return;
 closeResetDialog();resetDialogDay=day;resetDialogKind=kind;resetDialogFinishedAt=session.finishedAt;
 document.getElementById(kind==='restart'?'resetConfirm':'returnConfirm').hidden=false;
 resetDialogDeadline=Math.min(deadline,Date.now()+ACTION_DIALOG_MAX_MS);
 resetDialogTimer=setTimeout(expireResetDialog,Math.max(0,resetDialogDeadline-Date.now()));
}
function confirmResetDay(){
 const target=resetDialogDay,kind=resetDialogKind,session=state.sessions?.[target];
 if(!workoutActionSafe()||hasWorkoutInProgress()||!target||target!==day||!kind||session?.finishedAt!==resetDialogFinishedAt||Date.now()>=resetDialogDeadline||actionDeadline(session)<=Date.now()||(kind==='restart'&&Number(session.restartCount)>0)){expireResetDialog();return;}
 closeResetDialog();
 if(globalThis.MeuTreinoWorkoutUI?.route('reopen',{targetDay:target,kind,expectedFinishedAt:session.finishedAt,confirmed:true,selectedDay:day}))return;
 try{prepareReopenedWorkout(state,target,kind,session.finishedAt);}catch(e){showCatalogNotice('Registro indisponível','Não foi possível localizar ou reabrir a última finalização. Nenhum dado foi alterado.');return;}
 hideUndo();
 if(save())render();else if(tabConflict&&!unsaved110&&durableState){state=auditDurableSnapshot138();render();}
}
// Reopen a finished workout using the same deadline and recovery snapshot.
function prepareReopenedWorkout(state,target,kind,expectedFinishedAt){
 const session=state.sessions?.[target];
 if(!days.includes(target)||!['restart','return'].includes(kind)||state.buildMode||state.editRollback||Object.values(state.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status))||!session||session.finishedAt!==expectedFinishedAt||actionDeadline(session)<=Date.now()||(kind==='restart'&&Number(session.restartCount)>0))throw Error('Reabertura indisponível');
 const previousRecord=(state.completedWorkouts||[]).find(w=>w.day===target&&w.week===session.week&&w.finishedAt===session.finishedAt&&(w.trainingId===undefined||w.trainingId===state.trainingLibrary.current.id)&&planningCycle122(w)===planningCycle122(state.trainingLibrary.current));
 if(!previousRecord)throw Error('Registro indisponível');
 const marks=state.weeklyChecks[session.week]||={};
 const progress=Object.fromEntries(Object.entries(marks).filter(([k])=>k.startsWith(target+'_')));
 const snapshot=structuredClone({session,progress,workouts:state.workouts[target],record:previousRecord,todayNoticeDismissedDate:state.todayNoticeDismissedDate??null,todayNoticeResumeAt:state.todayNoticeResumeAt??null});
 const oldFinished=Date.parse(session.finishedAt);
 session.actionRecovery=snapshot;
 session.replacesCompletedWorkoutId=previousRecord.id;
 state.completedWorkouts=state.completedWorkouts.filter(w=>w!==previousRecord);
 if(kind==='restart'){
   Object.keys(progress).forEach(k=>delete marks[k]);session.performedLoads={};session.startedAt=new Date().toISOString();session.excludedMs=0;
   session.restartCount=(Number(session.restartCount)||0)+1;
 }else{
   session.excludedMs=(Number(session.excludedMs)||0)+Math.max(0,Date.now()-oldFinished);
   session.performedLoads||={};
   for(const ex of previousRecord.exercises||[]){const values=session.performedLoads[ex.exerciseId]||={};ex.completedSets.forEach((done,i)=>{if(done)values[i]=String(ex.loads[i]??'');});}
 }
 session.status='active';session.finishedAt=null;session.resetExpiresAt=null;session.returnExpiresAt=null;session.preStartSnapshot=null;
 session.cancelAvailableUntil=null;session.cancelOpportunityConsumed=true;
 const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
 if(target===todayName){state.todayNoticeDismissedDate=null;state.todayNoticeResumeAt=null;}
 return state;
}

function exerciseCompletion124(checks,count){
 const done=Array.from({length:count},(_,i)=>checks[i]===true).filter(Boolean).length;
 return done===count?'done':done>0?'partial':'none';
}
function syncFinalExerciseVisual(session=getWorkoutStatus()){
 const final=finalWeekVisual(session);
 const openOrGrace=isWorkoutOpenStatus(session.status)||(session.status==='finished'&&!final);
 document.querySelectorAll('#exerciseList .exercise[data-exercise-index]').forEach(card=>{
   const e=state.workouts[day]?.[Number(card.dataset.exerciseIndex)];if(!e)return;
   const checks=checksFor(day,Number(card.dataset.exerciseIndex));
   const count=Number(e.sets)||1,done=Array.from({length:count},(_,i)=>checks[i]===true).filter(Boolean).length;
   card.classList.toggle('exercise-finished-active',openOrGrace&&done===count);
   card.classList.toggle('exercise-week-closed',final);
   const check=card.querySelector('.exercise-done-btn');
   if(check){
    const completion=exerciseCompletion124(checks,count);
    check.classList.toggle('done',completion==='done');
    check.classList.toggle('partial',completion==='partial');
    check.classList.toggle('none',completion==='none');
    check.classList.toggle('finished-none',session.status==='finished'&&completion==='none');
    check.classList.toggle('finished-partial',session.status==='finished'&&completion==='partial');
    check.setAttribute('aria-pressed',completion==='done'?'true':completion==='partial'?'mixed':'false');
    const status=done+' de '+count+' séries realizadas';
    const action=session.status==='finished'?'Exercício finalizado':completion==='done'?'Desmarcar exercício':'Concluir todas as séries do exercício';
    check.title=action+' — '+status;
    check.setAttribute('aria-label',action+' — '+status);
   }
 });
}
function syncProtectedControls(){
 const locked=!!protectedWorkoutDay();
 document.body.classList.toggle('workout-grace',locked);
 const variants=getAllExerciseVariants();
 document.querySelectorAll('#infoCatalogModal [data-catalog-edit],#infoCatalogModal [data-catalog-delete],#infoCatalogModal [data-exercise-catalog-edit],#infoCatalogModal [data-exercise-catalog-delete]').forEach(el=>{
   const category=el.dataset.catalogEdit||el.dataset.catalogDelete;
   const index=Number(el.dataset.exerciseCatalogEdit??el.dataset.exerciseCatalogDelete);
   const blocked=locked&&(category?linkedAttribute(category,el.dataset.catalogValue):!el.hasAttribute('data-exercise-catalog-edit')&&!!variants[index]&&findExerciseWorkoutDay(variants[index])!=='-');
   if(blocked){if(!el.disabled){el.dataset.graceDisabled='1';el.disabled=true;}}else if(el.dataset.graceDisabled){delete el.dataset.graceDisabled;el.disabled=false;}
 });
 const imp=document.getElementById('chooseImportBtn');if(imp)imp.disabled=locked||!!unsaved110||hasWorkoutInProgress()||!!state.buildMode||editingWorkout;
}
let lastProtectedWorkout=null;
function updateWorkoutActionClock(){
 const protectedDay=protectedWorkoutDay();
 if(resetDialogDay&&(Date.now()>=resetDialogDeadline||actionDeadline(state.sessions?.[resetDialogDay])<=Date.now()))closeResetDialog();
 if(lastProtectedWorkout!==protectedDay){lastProtectedWorkout=protectedDay;renderWorkoutButtons();if(!document.getElementById('backupMenuConfirm').hidden)renderTrainingLibrary();syncProtectedControls();}
 else if(protectedDay===day){const remaining=actionDeadline(state.sessions[day])-Date.now(),sec=Math.max(0,Math.ceil(remaining/1000));document.getElementById('workoutActionCountdown').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
}
setInterval(updateWorkoutActionClock,250);
window.addEventListener('pageshow',updateWorkoutActionClock);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateWorkoutActionClock();});

