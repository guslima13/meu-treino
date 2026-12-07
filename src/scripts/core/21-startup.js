// ========================================
// INICIALIZAÇÃO
// ========================================

setupStyledSelects();
setupEquipmentPicker();
state.newExercisePickerSignatures=[...newExercisePickerSignatures];
installVariationRules();
allExercisesCollapsed=allExercisesCollapsedByDay[day]??true;
exerciseCollapseOverrides.clear();
if(recordWeeklyPlan(state))save();
render();
// A navegação do rascunho é recuperada somente enquanto há trabalho pendente.
function calendarWorkoutDay(){const index=new Date().getDay();return days[index===0?0:index-1];}
function pendingFichaNavigation(){return state.buildMode?fichaHasExercises():!!state.editRollback&&fichaEditingChanged();}
function setResumeWorkoutDay(target){
  if(!days.includes(target)||target===day)return;
  day=target;allExercisesCollapsed=allExercisesCollapsedByDay[day]??true;
  exerciseCollapseOverrides.clear();
  const previous=auditNavigationOnly;auditNavigationOnly=true;
  try{render();}finally{auditNavigationOnly=previous;}
}
function openTodayWorkoutOnStartup(){
  const ui=readUiState(),mode=state.buildMode?'build':state.editRollback?'edit':null;
  const savedDraftDay=ui.draftMode===mode&&ui.draftId===state.trainingLibrary?.current?.id&&days.includes(ui.selectedDay)?ui.selectedDay:state.selectedDay;
  const prefs=MeuTreinoLocalSettings.safe(localStorage),last=MeuTreinoSettingsNavigation.last(),protectedNav=hasWorkoutInProgress()||pendingFichaNavigation();
  const initialDay=prefs.start==='monday'?days[0]:prefs.start==='last'&&days.includes(last?.day)?last.day:calendarWorkoutDay();
  setResumeWorkoutDay(hasWorkoutInProgress()&&days.includes(state.selectedDay)?state.selectedDay:pendingFichaNavigation()&&days.includes(savedDraftDay)?savedDraftDay:initialDay);
  window.scrollTo(0,0);
  persistUiState();
  if(!protectedNav&&prefs.start==='last')setTimeout(()=>MeuTreinoSettingsNavigation.restore(last),0);
  MeuTreinoSettingsNavigation.enable();
}
if(!globalThis.MeuTreinoStartupPending)openTodayWorkoutOnStartup();
// Ao voltar de segundo plano, mantém o dia em edição/construção; nos demais casos, dia do calendário.
function resumeCalendarOnReturn139(){
  if(globalThis.MeuTreinoStartupPending)return;
  if(!hasWorkoutInProgress()&&!state.buildMode&&!state.editRollback&&!unsaved110&&!tabConflict&&!workoutStorageReadBlocked){
    if(MeuTreinoLocalSettings.safe(localStorage).start==='today')setResumeWorkoutDay(calendarWorkoutDay());
    persistUiState();
  }
}
let workoutWasHidden=document.hidden;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){workoutWasHidden=true;closeHeaderMenu();return;}
  if(!workoutWasHidden)return;workoutWasHidden=false;
  resumeCalendarOnReturn139();
});
window.addEventListener('pageshow',event=>{
  if(event.persisted)resumeCalendarOnReturn139();
});
bindExerciseDrag();
window.addEventListener('pageshow',()=>{
  if(typeof renderWorkoutButtons==='function') renderWorkoutButtons();
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && typeof renderWorkoutButtons==='function') renderWorkoutButtons();
});

