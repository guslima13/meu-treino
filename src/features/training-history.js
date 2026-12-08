/* Stage 1: pure, read-only queries and planned-value contract.
 * Not wired into the published build. Callers must supply the confirmed snapshot,
 * the existing unit validator and, for new historical records, the actual unit.
 * Never mutate performed loads, recover missing legacy values or copy deleted history.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MeuTreinoTrainingHistory=Object.freeze(api);
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const units=new Set(['kg','time','mixed']);
  const fields=['muscle','equipment','execution','grip'];
  const key=v=>typeof v==='string'?v.trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'):'';
  const stamp=v=>typeof v==='string'&&v.trim()?Date.parse(v):NaN;
  function civilDate(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
    const d=new Date(value+'T00:00:00Z');
    return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value?value:null;
  }
  // The scheduled weekday is not the actual date of training. Never infer the
  // original civil date from the current device's timezone or a plan's weekday.
  function recordedDate(w){return civilDate(w?.calendar?.date);}
  function signature(ex,historical,unit){
    if(!ex||!units.has(unit))return null;
    const name=key(historical?ex.exerciseName:ex.name);
    const attrs=fields.map(f=>typeof ex[f]==='string'?(key(ex[f])||'-'):'');
    if(!name||attrs.some(a=>!a))return null;
    return JSON.stringify([name,...attrs,unit]);
  }
  function finishedTime(w){
    const end=stamp(w?.finishedAt),start=stamp(w?.startedAt);
    return Number.isFinite(end)&&(!Number.isFinite(start)||end>=start)?end:null;
  }
  function rows(e){
    if(!Array.isArray(e?.completedSets)||!e.completedSets.length||!e.completedSets.every(v=>typeof v==='boolean'))return null;
    if(!Array.isArray(e.loads)||e.loads.length>e.completedSets.length)return null;
    return e.completedSets.map((done,i)=>{
      const raw=done?e.loads[i]:e.plannedLoads?.[i];
      const value=raw===undefined||raw===null||String(raw).trim()===''?null:String(raw).trim();
      return {number:i+1,done,value,kind:done?'performed':'planned'};
    });
  }
  // Contract for future finalization: null in performed slots, null for an
  // unrecorded planned value, and explicit zero/Corpo/tempo preserved as strings.
  // The official validUnitValue123 must be injected; do not create a new parser.
  function capturePlannedLoads(ex,completedSets,unit,validate){
    if(!units.has(unit)||typeof validate!=='function'||!Array.isArray(completedSets)||
       !completedSets.length||completedSets.length!==Number(ex?.sets)||!completedSets.every(v=>typeof v==='boolean'))throw Error('Plano histórico inválido');
    return completedSets.map((done,i)=>{
      if(done)return null;
      const raw=ex.loads?.[i];
      if(raw==null||String(raw).trim()==='')return null;
      const value=String(raw).trim();
      if(!validate(value,unit))throw Error('Carga planejada inválida');
      return value;
    });
  }
  function validPlannedLoads(e,validate){
    if(!e||!Object.hasOwn(e,'plannedLoads'))return true; // Legacy, no invention.
    return typeof validate==='function'&&units.has(e.measureUnit123)&&Array.isArray(e.completedSets)&&
      e.completedSets.length>0&&Array.isArray(e.plannedLoads)&&e.plannedLoads.length===e.completedSets.length&&
      e.completedSets.every((done,i)=>{
        const v=e.plannedLoads[i];
        return typeof done==='boolean'&&(v===null||(done===false&&typeof v==='string'&&v.length>0&&v===v.trim()&&validate(v,e.measureUnit123)));
      });
  }
  function historicalRecords(snapshot){
    const result=[...(snapshot?.completedWorkouts||[])],ids=new Set(result.map(w=>w.id).filter(Boolean));
    for(const s of Object.values(snapshot?.sessions||{})){
      const w=s?.actionRecovery?.record;
      if(['active','paused'].includes(s?.status)&&w&&(!w.id||!ids.has(w.id))){result.push(w);if(w.id)ids.add(w.id);}
    }
    return result;
  }
  function markUnknownHistoricalUnits(snapshot){
    const snaps=[snapshot,...(Array.isArray(snapshot.trainingLibrary?.archived)?snapshot.trainingLibrary.archived.map(t=>t?.snapshot):[]),snapshot.editRollback?.snapshot,snapshot.buildRollback?.snapshot];
    const records=[...(snapshot.completedWorkouts||[])];
    for(const s of snaps)for(const v of Object.values(s?.sessions||{}))for(const w of [v?.actionRecovery?.record,v?.preStartSnapshot?.sessionBefore?.actionRecovery?.record])if(w)records.push(w);
    for(const w of records)for(const e of w?.exercises||[])if(!units.has(e.measureUnit123))e.referenceUnitUncertain=true;
  }
  function compatibleHistorical(e,w,target){
    if(e.referenceUnitUncertain===true||signature(e,true,e.measureUnit123)!==target)return null;
    if(w.calendar||Object.hasOwn(e,'plannedLoads'))return {unitVerified:true};
    const values=(e.loads||[]).map(v=>String(v??'').trim());
    if(e.measureUnit123==='mixed'&&values.some(v=>key(v)==='corpo'))return {unitVerified:true};
    if(e.measureUnit123==='time'&&values.some(v=>/\d\s*(?::|h|m)/i.test(v)))return {unitVerified:true};
    // The legacy writer recorded the variation signature and a unit. Do not
    // accept missing/mismatched evidence or reinterpret an ambiguous value.
    // Its recorded numeric values may be consulted verbatim, clearly labelled.
    const variant=JSON.stringify(JSON.parse(target).slice(0,5));
    return e.variationSignature===variant?{unitVerified:false}:null;
  }
  function reference(snapshot,exercise,unit,policy=null){
    const target=signature(exercise,false,unit);
    if(!target)return null;
    let latest=null,latestTime=-Infinity,ambiguous=false;
    for(const w of historicalRecords(snapshot)){
      const time=finishedTime(w);
      if(time===null||time<latestTime)continue;
      const matches=(w.exercises||[]).map(e=>({e,compat:policy?policy.identity(e,snapshot)===policy.identity(exercise,snapshot)&&rows(e)?.some(s=>s.done)?{unitVerified:true,unit:policy.unitFor(e,snapshot)}:null:compatibleHistorical(e,w,target)})).filter(m=>m.compat);
      if(!matches.length)continue;
      // No arbitrary choice between distinct sessions with equal timestamps
      // or multiple matching rows within the same session.
      if(time>latestTime){latestTime=time;latest=null;ambiguous=false;}
      else if(latest!==null||ambiguous){ambiguous=true;continue;}
      if(matches.length!==1){ambiguous=true;continue;}
      const series=rows(matches[0].e);
      if(!series){ambiguous=true;continue;}
      const done=series.filter(s=>s.done).length;
      latest={workoutId:w.id??null,trainingId:w.trainingId??null,trainingName:w.trainingName??null,
        exerciseName:matches[0].e.exerciseName,date:policy?.dateFor?policy.dateFor(w):recordedDate(w),day:w.day??null,finishedAt:w.finishedAt,unit:matches[0].compat.unit??unit,unitVerified:matches[0].compat.unitVerified,
        status:done===series.length?'complete':done?'partial':'missed',done,planned:series.length,series};
    }
    return ambiguous?null:latest;
  }
  function recordedSeriesCount(loads,done,planned=0){
    return Math.max(Array.isArray(loads)?loads.length:0,Array.isArray(done)?done.length:0,Number.isSafeInteger(planned)&&planned>0?planned:0);
  }
  function summarize(w,planning=null){
    if(finishedTime(w)===null||!Array.isArray(w.exercises)||!w.exercises.length)return null;
    let done=0,planned=0,exercisesDone=0,unknownSets=0;
    for(const e of w.exercises){
      const marks=e?.completedSets,loads=e?.loads;
      if(!Array.isArray(marks)||!marks.length||!marks.every(v=>typeof v==='boolean')||!Array.isArray(loads)){unknownSets++;continue;}
      const count=recordedSeriesCount(loads,marks,planning?.counts?.get(e));
      const n=marks.filter(v=>v===true).length;
      done+=n;planned+=count;if(n===count)exercisesDone++;
    }
    const missed=planning?.missed||[];
    for(const count of missed)if(Number.isSafeInteger(count)&&count>0)planned+=count;
    if(!done&&!unknownSets)return null; // a canceled empty session isn't a workout
    const duration=Number.isFinite(w.durationMs)&&w.durationMs>=0&&
      (!Number.isFinite(stamp(w.startedAt))||w.durationMs<=finishedTime(w)-stamp(w.startedAt))?w.durationMs:null;
    return {id:w.id??null,trainingId:w.trainingId??null,trainingName:w.trainingName??null,date:recordedDate(w),durationMs:duration,
      exercisesDone:unknownSets?null:exercisesDone,exercisesPlanned:w.exercises.length+missed.length,done:unknownSets?null:done,
      planned:unknownSets?null:planned,percent:!unknownSets&&planned?100*done/planned:null,
      status:unknownSets?'unknown':done===planned?'complete':'partial'};
  }
  // A transient receipt is computed only for the accepted manual command's
  // confirmed result. No persisted flag, historical duplicate or startup popup.
  function manualFinishSummary(snapshot,receipt){
    if(!receipt||receipt.automatic||receipt.cancellation||typeof receipt.startedAt!=='string')return null;
    const s=snapshot?.sessions?.[receipt.day],end=stamp(s?.finishedAt);
    if(s?.status!=='finished'||s.startedAt!==receipt.startedAt||s.week!==receipt.week||
      !Number.isFinite(end)||s.returnExpiresAt!==end+600000||
      (Number.isFinite(receipt.cutoffAt)&&end>=receipt.cutoffAt)||
      snapshot.trainingLibrary?.current?.id!==receipt.trainingId)return null;
    const records=(snapshot.completedWorkouts||[]).filter(w=>w.day===receipt.day&&w.week===receipt.week&&
      w.trainingId===receipt.trainingId&&w.startedAt===receipt.startedAt&&w.finishedAt===s.finishedAt&&
      (!receipt.replacementId||w.id===receipt.replacementId));
    if(records.length!==1)return null;
    return summarize(records[0]);
  }
  function query(snapshot,{trainingId=null,year=null,month=null,dateFor=recordedDate,summaryFor=summarize}={}){
    if(year!==null&&(!Number.isSafeInteger(year)||year<1||year>9999))throw Error('Ano inválido');
    if(month!==null&&(year===null||!Number.isSafeInteger(month)||month<1||month>12))throw Error('Mês inválido');
    const raw=historicalRecords(snapshot).filter(w=>trainingId===null||w.trainingId===trainingId);
    const all=raw.map(w=>{const r=summaryFor(w);if(!r)return null;const date=dateFor(w);return dateFor===recordedDate?r:{...r,date,dateDerived:!!date&&!recordedDate(w)};}).filter(Boolean);
    const undatedRecords=raw.filter(w=>!dateFor(w)).map(w=>{const r=summaryFor(w);return r?{...r,finishedAt:w.finishedAt}:null;}).filter(Boolean).sort((a,b)=>stamp(b.finishedAt)-stamp(a.finishedAt));
    const prefix=year===null?null:String(year).padStart(4,'0')+(month===null?'':'-'+String(month).padStart(2,'0'));
    const selected=prefix===null?all:all.filter(w=>w.date&&w.date.startsWith(prefix));
    const dates=[...new Set(selected.map(w=>w.date).filter(Boolean))].sort();
    const undated=all.filter(w=>!w.date).length;
    const missingDuration=selected.filter(w=>w.durationMs===null).length;
    const missingSets=selected.filter(w=>w.planned===null).length;
    const sum=(k)=>selected.reduce((n,w)=>n+(w[k]??0),0);
    const knownDurationMs=sum('durationMs'),knownDone=sum('done'),knownPlanned=sum('planned');
    return {sessions:selected.length,days:selected.some(w=>!w.date)?null:dates.length,knownDays:dates.length,
      durationMs:missingDuration?null:knownDurationMs,knownDurationMs,averageDurationMs:selected.length&&!missingDuration?knownDurationMs/selected.length:null,
      done:missingSets?null:knownDone,planned:missingSets?null:knownPlanned,
      percent:!missingSets&&knownPlanned?100*knownDone/knownPlanned:null,
      undated,missingDuration,missingSets,excludedUndated:prefix===null?0:undated,
      firstDate:dates[0]??null,lastDate:dates.at(-1)??null,records:selected,undatedRecords};
  }
  // Only direct, committed observation of a civil day, never backfill weekly plans.
  function validEvidence(map,validateCalendar){
    if(map===undefined)return true;
    if(!map||typeof map!=='object'||Array.isArray(map)||typeof validateCalendar!=='function')return false;
    return Object.entries(map).every(([date,v])=>civilDate(date)===date&&v&&typeof v==='object'&&!Array.isArray(v)&&
      Object.keys(v).sort().join(',')==='calendar,planned,trainingId,trainingName'&&
      Number.isSafeInteger(v.trainingId)&&v.trainingId>=1&&typeof v.trainingName==='string'&&v.trainingName.trim().length>0&&
      typeof v.planned==='boolean'&&v.calendar?.date===date&&validateCalendar(v.calendar,v.calendar.week));
  }
  function observeDay(snapshot,meta,workouts,calendar,now){
    if(!civilDate(calendar?.date)||!Number.isFinite(now)||now<calendar.dayStartAt||now>=calendar.cutoffAt)return false;
    const date=calendar.date,previous=snapshot.performanceDays114?.[date];
    if(!Number.isSafeInteger(meta?.id)||typeof meta?.name!=='string'||!meta.name.trim()||!workouts||!Object.values(workouts).some(a=>Array.isArray(a)&&a.length)){
      if(previous){delete snapshot.performanceDays114[date];return true;}return false;
    }
    const weekday=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][new Date(date+'T00:00:00Z').getUTCDay()];
    const next={trainingId:meta.id,trainingName:meta.name,planned:!!workouts[weekday]?.length,calendar:{...calendar}};
    if(JSON.stringify(previous)===JSON.stringify(next))return false;
    (snapshot.performanceDays114||={})[date]=next;return true;
  }
  function activeDays(snapshot,trainingId=null){
    const result=[];
    for(const s of Object.values(snapshot?.sessions||{})){
      if(!['active','paused'].includes(s?.status))continue;
      const date=recordedDate(s),id=snapshot.trainingLibrary?.current?.id;
      if(date&&(trainingId===null||trainingId===id))result.push({date,trainingId:id,trainingName:snapshot.trainingLibrary?.current?.name??null});
    }
    return result;
  }
  function dayStatus(snapshot,date,records,trainingId,now,today,dateFor=recordedDate){
    const finalized=records.filter(r=>r.date===date),running=activeDays(snapshot,trainingId).filter(r=>r.date===date);
    const e=snapshot.performanceDays114?.[date],evidence=e&&(trainingId===null||e.trainingId===trainingId)?e:null;
    let status='unknown';
    if(finalized.length)status=finalized.some(r=>r.status==='unknown')?'unknown':finalized.some(r=>r.status==='partial')?'partial':running.length?'running':'complete';
    else if(running.length)status='running';
    else if(date<today&&evidence&&now>=evidence.calendar.cutoffAt){
      const undatedPossible=historicalRecords(snapshot).some(w=>{
        if(recordedDate(w)||(trainingId!==null&&w.trainingId!==trainingId))return false;
        const t=finishedTime(w),start=stamp(w.startedAt),d=Date.parse(date+'T00:00:00Z');
        if(t===null)return !w.week||w.week===evidence.calendar.week;
        if(!dateFor(w)&&w.week===evidence.calendar.week)return true;
        return t>=d-14*3600000&&(Number.isFinite(start)?start:t)<d+38*3600000;
      });
      status=undatedPossible?'unknown':evidence.planned?'missed':'rest';
    }
    else if(date>today)status='future';
    else if(date===today&&evidence)status=evidence.planned?'pending':'rest';
    return {date,status,finalized,running,evidence};
  }
  function fichaOptions(snapshot){
    const byId=new Map();
    for(const w of historicalRecords(snapshot).sort((a,b)=>(finishedTime(a)??0)-(finishedTime(b)??0))){
      if(Number.isSafeInteger(w.trainingId)&&w.trainingId>=1)byId.set(w.trainingId,{id:w.trainingId,name:w.trainingName||'Ficha '+w.trainingId,kind:'deleted'});
    }
    for(const e of Object.values(snapshot.performanceDays114||{}))if(!byId.has(e.trainingId))byId.set(e.trainingId,{id:e.trainingId,name:e.trainingName,kind:'deleted'});
    for(const t of snapshot.trainingLibrary?.archived||[])byId.set(t.id,{id:t.id,name:t.name,kind:'archived'});
    const c=snapshot.trainingLibrary?.current;if(c)byId.set(c.id,{id:c.id,name:c.name,kind:'current'});
    return [...byId.values()].sort((a,b)=>['current','archived','deleted'].indexOf(a.kind)-['current','archived','deleted'].indexOf(b.kind)||String(a.name).localeCompare(String(b.name),'pt-BR')||a.id-b.id);
  }
  function years(snapshot,trainingId=null,dateFor=recordedDate){
    const dates=[...historicalRecords(snapshot).filter(w=>trainingId===null||w.trainingId===trainingId).map(dateFor),...Object.entries(snapshot.performanceDays114||{}).filter(([,e])=>trainingId===null||e.trainingId===trainingId).map(([d])=>d),...activeDays(snapshot,trainingId).map(r=>r.date)];
    return [...new Set(dates.filter(Boolean).map(d=>Number(d.slice(0,4))))].sort((a,b)=>a-b);
  }
  return {civilDate,recordedDate,historicalRecords,recordedSeriesCount,capturePlannedLoads,validPlannedLoads,markUnknownHistoricalUnits,reference,summarize,manualFinishSummary,query,validEvidence,observeDay,activeDays,dayStatus,fichaOptions,years};
});
