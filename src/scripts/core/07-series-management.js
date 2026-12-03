// ========================================
// GERENCIAMENTO DE SÉRIES
// ========================================

function currentWeekData(){

const session=state.sessions?.[day];return isWorkoutOpenStatus(session?.status)&&session.week!==weekKey()?(state.weeklyChecks[session.week]||={}):weekData();

}

function clearChecks(i){

delete currentWeekData()[day+'_'+i];

}

function shiftChecksAfterDelete(i){

const data=currentWeekData();

const next={};

Object.keys(data).forEach(k=>{

if(!k.startsWith(day+'_')){

next[k]=data[k];

return;

}

const n=Number(k.slice(day.length+1));

if(!Number.isInteger(n)||n<i)
next[k]=data[k];

else if(n>i)
next[day+'_'+(n-1)]=data[k];

});

state.weeklyChecks[weekKey()]=next;

}

function swapChecks(i,j){

const data=currentWeekData();

const a=day+'_'+i;

const b=day+'_'+j;

const temp=data[a];

if(data[b]===undefined)
delete data[a];

else
data[a]=data[b];

if(temp===undefined)
delete data[b];

else
data[b]=temp;

}

