
// Encerramento de segurança de sessões esquecidas, sem modificar o histórico anterior.
(function(){
  const modal=document.getElementById('forgottenWorkoutConfirm');
  const keep=document.getElementById('keepForgottenWorkout');
  const finish=document.getElementById('finishForgottenWorkout');
  const dayMillis=24*60*60*1000;
  let pendingDay=null;
  function startDate(session){
    const d=new Date(session?.startedAt);
    return Number.isFinite(d.getTime())?d:null;
  }
  function cutoff(start,hour,minute){
    return new Date(start.getFullYear(),start.getMonth(),start.getDate(),hour,minute,0,0);
  }
  function pendingSessions(){
    return days.map(name=>({name,session:state.sessions?.[name]}))
      .filter(item=>isWorkoutOpenStatus(item.session?.status) && startDate(item.session))
      .sort((a,b)=>startDate(a.session)-startDate(b.session));
  }
  function checkForgottenWorkouts(){
    if(globalThis.MeuTreinoStartupPending||typeof state==='undefined'||typeof finishWorkout!=='function'||clockUnsafe110())return;
    const now=new Date();
    for(const item of pendingSessions()){
      const started=startDate(item.session);
      const deadline=cutoff(started,23,59);
      if(now>=deadline){
        // O encerramento pertence à data original, mesmo se o app reabrir dias depois.
        finishWorkout({targetDay:item.name,finishedAt:deadline.toISOString(),automatic:true});
      }
    }
    const candidate=pendingSessions().find(item=>{
      const started=startDate(item.session);
      return now>=cutoff(started,23,30) && now<cutoff(started,23,59)
        && item.session.forgottenNoticeDismissedFor!==item.session.startedAt;
    });
    if(candidate){
      pendingDay=candidate.name;
      modal.hidden=false;
    }else{
      pendingDay=null;
      modal.hidden=true;
    }
  }
  keep.addEventListener('click',()=>{
    const session=state.sessions?.[pendingDay];
    if(isWorkoutOpenStatus(session?.status)){
      if(globalThis.MeuTreinoWorkoutUI?.route('dismissForgottenNotice',{targetDay:pendingDay,expectedStartedAt:session.startedAt,selectedDay:day},()=>{pendingDay=null;modal.hidden=true;checkForgottenWorkouts();}))return;
      session.forgottenNoticeDismissedFor=session.startedAt;
      save();
    }
    pendingDay=null;
    modal.hidden=true;
    checkForgottenWorkouts();
  });
  finish.addEventListener('click',()=>{
    const target=pendingDay;
    pendingDay=null;
    modal.hidden=true;
    if(target && isWorkoutOpenStatus(state.sessions?.[target]?.status))finishWorkout({targetDay:target});
    checkForgottenWorkouts();
  });
  globalThis.auditCheckForgottenWorkouts=checkForgottenWorkouts;
  setInterval(checkForgottenWorkouts,10000);
  window.addEventListener('pageshow',checkForgottenWorkouts);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForgottenWorkouts()});
  checkForgottenWorkouts();
})();
