// ========================================
// CONTROLE DE PROGRESSO SEMANAL
// ========================================

function weekData(){

state.weeklyChecks=state.weeklyChecks||{};

const k=weekKey();

if(!state.weeklyChecks[k])
state.weeklyChecks[k]={};

return state.weeklyChecks[k];

}

function checksFor(dayName,i){

const data=weekData();
const session=state.sessions?.[dayName];
const targetData=isWorkoutOpenStatus(session?.status)&&session.week!==weekKey()?(state.weeklyChecks[session.week]||={}):data;
const k=dayName+'_'+i;

if(!Array.isArray(targetData[k]))
targetData[k]=[];

return targetData[k];

}

function esc(s){

return String(s??'').replace(/[&<>"']/g,c=>({
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[c]));

}

function plannedSets(list){

return (list||[]).reduce(
(a,e)=>a+(+e.sets||1),0
);

}

function dayProgressTotals(dayName){
  const list=state.workouts[dayName]||[];
  let total=plannedSets(list),done=0;
  list.forEach((exercise,index)=>{
    done+=checksFor(dayName,index).filter(Boolean).length;
  });
  return {total,done};
}

function weeklyTotals(){

let total=0,done=0;

days.forEach(d=>{

const list=state.workouts[d]||[];

total+=plannedSets(list);

list.forEach((e,i)=>{

done+=checksFor(d,i).filter(Boolean).length;

});

});

return {total,done};

}

