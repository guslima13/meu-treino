// Evolução semanal: leitura dos registros existentes, sem modificar os dados dos treinos.
let weeklySelectedExercise='';
let weeklyView='numbers';
let weeklyEvolutionSort='default';
let weeklyLastFichaId=undefined;
let weeklyPopup=null;
function resetWeeklyFichaSelection(){weeklySelectedExercise='';}
function weeklyCurrentFichaId(){return futureCurrent()?.meta.id??null;}
function weeklyHasFicha(){return weeklyCurrentFichaId()!==null&&days.some(d=>(consultationWorkouts120()[d]||[]).length>0);}
function selectWeeklyExercise(value){
  if(value===weeklySelectedExercise)return;
  const groups=weeklyGroups();if(!groups.length||!groups.some(entry=>entry.key===value))return;
  weeklySelectedExercise=value;
  renderWeeklyEvolution();
  document.getElementById('weeklyEvolutionPage').scrollTop=0;
}
function setWeeklyView(view){
  if(!weeklyHasFicha()||!['numbers','chart'].includes(view)||view===weeklyView)return;
  weeklyView=view;
  renderWeeklyEvolution('content');
  document.getElementById('weeklyEvolutionPage').scrollTop=0;
}
function setWeeklyEvolutionSort(sort){
  if(!['default','gain','loss','most','least'].includes(sort)||weeklyGroups().length<2)return;
  closeWeeklyPopup(false);
  weeklyEvolutionSort=sort;
  renderWeeklyEvolution('picker');
  openWeeklyPopup('exercises',true);
}
function weeklyPeriodMetrics(records){
  const valid=records.slice().reverse().map(w=>w.average).filter(v=>Number.isFinite(v));
  const first=valid[0]??null,last=valid[valid.length-1]??null;
  const fromZero=valid.length>=2&&first===0&&last>0?last:null;
  const evolution=valid.length>=2?(first>0?(last-first)/first*100:first===0&&last===0?0:null):null;
  const sets=records.reduce((sum,w)=>sum+w.records.reduce((total,r)=>total+r.done.filter(v=>v===true).length,0),0);
  return {first,last,evolution,fromZero,sets,validCount:valid.length};
}
function weeklyPercentLabel(value){
  if(!Number.isFinite(value))return 'Sem dados suficientes';
  const rounded=Math.round(value*100)/100;
  return (rounded>0?'+':'')+rounded.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
}
function weeklyMetricTone(value){
  const rounded=Math.round(value*100)/100;
  return Number.isFinite(value)&&rounded>0?'positive':Number.isFinite(value)&&rounded<0?'negative':'neutral';
}
function weeklyZeroLabel(value,aerobic){return '+'+value.toLocaleString('pt-BR',{maximumFractionDigits:2})+(aerobic?' min':' kg');}
// Indicadores exclusivos de Minha Evolução: ícones decorativos, valores e semântica originais.
function weeklyPeriodSummary139(metrics,aerobic){
 const tone=metrics.fromZero!==null?'positive':weeklyMetricTone(metrics.evolution);
 const metricValue=v=>v===null?'—':esc(weeklyFmtAvg(v,aerobic));
 const icon=kind=>`<svg class="weekly139-metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${kind==='trend'?'<path d="m3 18 6-6 4 4 8-10M15 6h6v6"/>':'<rect x="3" y="14" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="12" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>'}</svg>`;
 return `<div class="weekly131-overview"><div class="weekly-period-summary"><div>${icon('bars')}<small>Primeira média válida</small><strong>${metricValue(metrics.first)}</strong></div><div>${icon('bars')}<small>Última média válida</small><strong>${metricValue(metrics.last)}</strong></div><div>${icon('trend')}<small>Evolução no período</small><strong class="${tone}"${metrics.fromZero===null&&metrics.evolution===null?' aria-label="Sem dados suficientes"':''}>${esc(metrics.fromZero!==null?weeklyZeroLabel(metrics.fromZero,aerobic):metrics.evolution===null?'—':weeklyPercentLabel(metrics.evolution))}</strong></div></div></div>`;
}
function weeklyRankingMetrics138(group,periods,sort,buckets=null){
 const weeks=periods.map(d=>weeklyRecords(group,d,buckets?.get(weeklyDateKey(d))));
 return weeklyPeriodMetrics(sort==='gain'||sort==='loss'?weeks.map(w=>weeklyRecordsForUnit123(w,isAerobicExercise(group))):weeks);
}
function weeklyRankBucket(m,sort){
  if(sort==='most'||sort==='least')return m.sets===0?1:0;
  return m.evolution!==null?0:m.fromZero!==null?1:2;
}
function sortWeeklyEntries(entries,metrics){
  if(weeklyEvolutionSort==='default')return entries;
  const sort=weeklyEvolutionSort,descending=sort==='most'||sort==='gain';
  const ranked=entries.map(entry=>({entry,...metrics.get(entry.key)}));
  return ranked.sort((a,b)=>{
    const bucket=weeklyRankBucket(a,sort)-weeklyRankBucket(b,sort);
    if(bucket)return bucket;
    const av=sort==='most'||sort==='least'?a.sets:a.evolution??a.fromZero;
    const bv=sort==='most'||sort==='least'?b.sets:b.evolution??b.fromZero;
    const diff=av!==null&&bv!==null?(descending?bv-av:av-bv):0;
    return diff||a.entry.group.name.localeCompare(b.entry.group.name,'pt-BR',{sensitivity:'base'})||
      weeklyDisplayName(a.entry.group,entries).localeCompare(weeklyDisplayName(b.entry.group,entries),'pt-BR',{sensitivity:'base'});
  }).map(r=>r.entry);
}
// Apenas as listas da evolução usam esta camada; os outros seletores continuam inalterados.
function layoutWeeklyPopup(){
  const p=weeklyPopup;if(!p)return;
  const vv=window.visualViewport, vw=vv?.width||innerWidth,vh=vv?.height||innerHeight;
  const ox=vv?.offsetLeft||0,oy=vv?.offsetTop||0, margin=10,gap=6;
  const rect=p.anchor.getBoundingClientRect(), panel=p.panel;
  const width=Math.max(0,Math.min(p.kind==='filter'?265:rect.width,vw-2*margin));
  const left=Math.max(ox+margin,Math.min(p.kind==='filter'?rect.right-width:rect.left,ox+vw-margin-width));
  const below=Math.max(0,oy+vh-margin-rect.bottom-gap),above=Math.max(0,rect.top-oy-margin-gap);
  const maxHeight=Math.max(0,Math.max(below,above));
  const scroll=panel.scrollTop;
  Object.assign(panel.style,{position:'fixed',left:left+'px',right:'auto',top:oy+margin+'px',width:width+'px',maxHeight:maxHeight+'px'});
  const h=panel.getBoundingClientRect().height;
  const top=below>=h||below>=above?Math.min(rect.bottom+gap,oy+vh-margin-h):Math.max(oy+margin,rect.top-gap-h);
  panel.style.top=Math.max(oy+margin,top)+'px';
  panel.scrollTop=scroll;
}
function openWeeklyPopup(kind,fromFilter=false){
  const page=document.getElementById('weeklyEvolutionPage');
  if(!page||page.hidden)return;
  const select=document.getElementById('weeklyEvolutionExercise'),root=select.closest('.styled-select');
  const filter=document.getElementById('weeklyEvolutionFilter'),summary=filter.querySelector('summary');
  if(!root||select.disabled||(kind==='filter'&&summary.getAttribute('aria-disabled')==='true'))return;
  if(weeklyPopup){closeWeeklyPopup();return;}
  const anchor=kind==='filter'?summary:root.querySelector('.styled-select-trigger');
  const panel=kind==='filter'?filter.querySelector('.weekly-filter-menu'):root.querySelector('.styled-select-menu');
  if(!panel)return;
  if(kind==='exercises')refreshStyledSelect(select);
  const layer=document.createElement('div');layer.className='weekly-popup-layer';
  layer.setAttribute('role','presentation');
  weeklyPopup={kind,page,anchor,panel,layer,parent:panel.parentNode,style:panel.getAttribute('style'),scroll:page.scrollTop,oldInert:page.inert};
  if(kind==='exercises'){root._weeklyMenu=panel;panel.hidden=false;}
  else filter.open=true;
  anchor.setAttribute('aria-expanded','true');
  panel.classList.add('weekly-popup-panel');
  panel.tabIndex=-1;
  layer.appendChild(panel);document.body.appendChild(layer);
  page.classList.add('weekly-popup-locked');page.inert=true;
  layoutWeeklyPopup();
  layer.addEventListener('click',event=>{event.stopPropagation();if(event.target===layer)closeWeeklyPopup();});
  layer.addEventListener('wheel',event=>{if(!panel.contains(event.target))event.preventDefault();},{passive:false});
  layer.addEventListener('touchmove',event=>{if(!panel.contains(event.target))event.preventDefault();},{passive:false});
  layer.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeWeeklyPopup();}
    if(event.key==='Tab'){const items=[...panel.querySelectorAll('button:not(:disabled)')];if(!items.length){event.preventDefault();return;}const i=items.indexOf(document.activeElement);if(i<0||(!event.shiftKey&&i===items.length-1)||(event.shiftKey&&i===0)){event.preventDefault();items[event.shiftKey?items.length-1:0].focus({preventScroll:true});}}
  });
  panel.focus({preventScroll:true});
  if(kind==='exercises'){
    const p=weeklyPopup;
    requestAnimationFrame(()=>{if(weeklyPopup!==p)return;const selected=panel.querySelector('[aria-selected="true"]');panel.scrollTop=fromFilter?0:selected?Math.max(0,selected.offsetTop-(panel.clientHeight-selected.offsetHeight)/2):0;});
  }
}
function closeWeeklyPopup(restoreFocus=true){
  const p=weeklyPopup;if(!p)return;
  weeklyPopup=null;
  p.panel.classList.remove('weekly-popup-panel');p.panel.removeAttribute('tabindex');
  if(p.style===null)p.panel.removeAttribute('style');else p.panel.setAttribute('style',p.style);
  p.parent.appendChild(p.panel);
  if(p.kind==='exercises'){p.panel.hidden=true;p.parent._weeklyMenu=null;}
  else p.parent.open=false;
  p.layer.remove();p.anchor.setAttribute('aria-expanded','false');
  p.page.inert=p.oldInert;p.page.classList.remove('weekly-popup-locked');p.page.scrollTop=p.scroll;
  if(restoreFocus)p.anchor.focus({preventScroll:true});
}
window.addEventListener('resize',layoutWeeklyPopup);
window.visualViewport?.addEventListener('resize',layoutWeeklyPopup);
window.visualViewport?.addEventListener('scroll',layoutWeeklyPopup);
function weeklyStart(date){const d=new Date(date);d.setHours(0,0,0,0);d.setDate(d.getDate()-d.getDay());return d;}
function weeklyDateKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function weeklyNumber(v){const str=String(v??'').trim();return /^\d+(?:[,.]\d+)?$/.test(str)?Number(str.replace(',','.')):null;}
function evolutionAttributes(e){return ['muscle','equipment','execution'].map(k=>comparisonKey(e[k]||'-'));}
function evolutionVersion(e,x=state){return JSON.stringify([historyIdentity(e,x),...evolutionAttributes(e)]);}
// O identificador permanente liga a evolução ao cadastro, não aos atributos editáveis.
// Mantém o formato antigo de version/evolutionVersion e os instantâneos históricos intactos.
function weeklyEvolutionIdentity(e,x=state){
 if(e.exerciseId||e.id)return JSON.stringify([historyIdentity(e,x)]);
 const stored=e.evolutionVersion||e.version;
 if(typeof stored==='string'){
  try{const parts=JSON.parse(stored);if(Array.isArray(parts)&&typeof parts[0]==='string'&&parts[0])return JSON.stringify([historyIdentity({id:parts[0]},x)]);}catch(_){}
 }
 return JSON.stringify([historyIdentity(e,x)]);
}
function recordEvolutionVersions(x){
 // Scope the cache to a single normalization; raw string keys only.
 // Keep the same comparisonKey, fallback, identity and serialization.
 const attributeKeys=new Map();
 const keyOf=v=>{if(typeof v!=='string')return comparisonKey(v);if(attributeKeys.has(v))return attributeKeys.get(v);const k=comparisonKey(v);if(attributeKeys.size<1024)attributeKeys.set(v,k);return k;};
 const versionOf=(id,e)=>JSON.stringify([id,...['muscle','equipment','execution'].map(k=>keyOf(e[k]||'-'))]);
 for(const w of x.completedWorkouts||[])for(const e of w.exercises||[]){
  const id=historyIdentity(e,x),snap=e.evolutionAttributesSnapshot||{};
  let execution=e.execution??snap.execution;
  // 1.0.0 stored equipment/execution/grip in the key. Use only recorded attributes.
  if(execution===undefined&&typeof e.evolutionVersion==='string'){try{const old=JSON.parse(e.evolutionVersion);if(Array.isArray(old)&&old.length===4)execution=old[2];}catch(_){}}
  if(execution===undefined){const candidates=(x.exerciseCatalog||[]).filter(a=>a.id===id&&comparisonKey(a.muscle||'-')===comparisonKey(e.muscle||'-')&&comparisonKey(a.equipment||'-')===comparisonKey(e.equipment||'-')&&(e.grip===undefined||comparisonKey(a.grip||'-')===comparisonKey(e.grip||'-')));if(candidates.length===1)execution=candidates[0].execution;}
  const attrs={muscle:e.muscle??snap.muscle??'-',equipment:e.equipment??snap.equipment??'-',execution:execution??'-'};
  e.evolutionVersion=versionOf(id,attrs);
  e.evolutionAttributesSnapshot=Object.fromEntries(Object.entries(attrs).map(([k,v])=>[k,String(v)]));
 }
 for(const [week,plan] of Object.entries(x.weeklyPlans||{})){
  const merged=new Map();for(const e of plan){const version=versionOf(historyIdentity(e,x),e),key=JSON.stringify([e.trainingId??null,planningCycle122(e),e.day,version]);const old=merged.get(key);if(!old||Number(e.sets)>Number(old.sets))merged.set(key,{...e,version});}x.weeklyPlans[week]=[...merged.values()];
 }
}
// A planning cycle survives an exceptional same-day return, but a normal activation starts a new one.
function planningCycle122(t){return t?.planningCycle??0;}
// Recover only a trailing gap supported by the same saved plan and uninterrupted usage period.
function recoverWeeklyPlanGaps122(x,k,meta,template){
 const plans=x.weeklyPlans;
 if(Object.hasOwn(plans,k)||!template.length||!meta)return false;
 const keys=Object.keys(plans).sort();
 if(keys.some(w=>w>=k))return false;
 const anchor=keys[keys.length-1];if(!anchor)return false;
 const a=new Date(anchor+'T12:00:00'),today=new Date(k+'T12:00:00');
 if(!Number.isFinite(+a)||!Number.isFinite(+today)||weeklyDateKey(a)!==anchor||weeklyDateKey(today)!==k||a.getDay()!==0||today.getDay()!==0)return false;
 const period=meta.periods?.[meta.periods.length-1];
 const start=libraryDayNumber(period?.start),anchorEnd=Date.parse(anchor+'T00:00:00Z')/86400000+6;
 if(!period||period.end!=null||!Number.isFinite(start)||start>anchorEnd)return false;
 const fingerprint=items=>JSON.stringify(items.map(p=>JSON.stringify([p.id,p.name,p.muscle||'-',p.equipment||'-',p.execution||'-',p.grip||'-',p.day,p.version,p.measureUnit123||categoryUnit123(p.muscle,x),Number(p.sets)])).sort());
 const previous=plans[anchor].filter(p=>p.trainingId===meta.id&&planningCycle122(p)===planningCycle122(meta));
 if(!previous.length||fingerprint(previous)!==fingerprint(template))return false;
 // Do not infer plans when the gap contains evidence of other persisted workout activity.
 if((x.completedWorkouts||[]).some(w=>{const wk=w.week||rawWeek110(Date.parse(w.finishedAt||w.startedAt));return wk>anchor&&wk<k;}))return false;
 let changed=false;
 for(let n=4;n>=1;n--){
  const d=new Date(today);d.setDate(d.getDate()-7*n);const key=weeklyDateKey(d);
  if(key<=anchor||Object.hasOwn(plans,key))continue;
  plans[key]=template.map(p=>({...p,finalized:false}));changed=true;
 }
 return changed;
}
function recordWeeklyPlan(x){
 if(clockUnsafe110())return false;
 // Drafts are not committed plans: consult only the saved snapshot until confirmation.
 const saved=futureCurrent(x),workouts=consultationWorkouts120(x),sessions=consultationSessions120(x);
 if(!saved||((x.buildMode||x.editRollback)&&!days.some(d=>(workouts[d]||[]).length)))return false;
 const k=weekKey();x.weeklyPlans||={};const plan=[],seen=new Set(),meta=saved.meta,ficha=meta?.id,cycle=planningCycle122(meta),prior=x.weeklyPlans[k]||[];
 const sameCycle=p=>(p.trainingId===undefined||p.trainingId===ficha)&&planningCycle122(p)===cycle;
 const finished=d=>sessions?.[d]?.week===k&&sessions[d].status==='finished';
 const keyFor=p=>JSON.stringify([p.trainingId??null,planningCycle122(p),p.day,p.version]);
 for(const p of prior){
  if(!sameCycle(p)&&p.finalized){plan.push(p);seen.add(keyFor(p));}
  else if(sameCycle(p)&&finished(p.day)){const item={...p,trainingId:ficha,planningCycle:cycle,finalized:true};plan.push(item);seen.add(keyFor(item));}
 }
 for(const d of days)for(const e of workouts[d]||[]){
  if(finished(d)&&prior.some(p=>p.day===d&&sameCycle(p)))continue;
  const item={trainingId:ficha,planningCycle:cycle,finalized:finished(d),id:e.id,name:e.name,muscle:e.muscle||'-',equipment:e.equipment||'-',execution:e.execution||'-',grip:e.grip||'-',sets:Number(e.sets)||1,day:d,measureUnit123:categoryUnit123(e.muscle,x),version:evolutionVersion(e,x)};
  const key=keyFor(item);if(seen.has(key))continue;seen.add(key);plan.push(item);
 }
 const skipRecovery=x.skipWeeklyGapRecovery===true;
 const template=days.flatMap(d=>(workouts[d]||[]).map(e=>({trainingId:ficha,planningCycle:cycle,finalized:false,id:e.id,name:e.name,muscle:e.muscle||'-',equipment:e.equipment||'-',execution:e.execution||'-',grip:e.grip||'-',sets:Number(e.sets)||1,day:d,measureUnit123:categoryUnit123(e.muscle,x),version:evolutionVersion(e,x)})));
 const recovered=!skipRecovery&&recoverWeeklyPlanGaps122(x,k,meta,template);
 if(skipRecovery)delete x.skipWeeklyGapRecovery;
 const changed=!eq(x.weeklyPlans[k],plan);if(changed)x.weeklyPlans[k]=plan;return changed||recovered||skipRecovery;
}
function weeklyDisplayName(group,groups){const base=group.name+' ('+group.muscle+')',same=groups.map(e=>e.group).filter(g=>comparisonKey(g.name)===comparisonKey(group.name)&&comparisonKey(g.muscle)===comparisonKey(group.muscle));if(same.length<2)return base;const attrs=['equipment','execution','grip'];const choices=[[0],[1],[2],[0,1],[0,2],[1,2],[0,1,2]];for(const choice of choices){const text=g=>choice.map(i=>g[attrs[i]]||'-').join(' · ');if(same.filter(g=>comparisonKey(text(g))===comparisonKey(text(group))).length===1)return base+' – '+text(group);}return base+' – '+attrs.map(k=>group[k]||'-').join(' · ');}
function weeklyGroups(){
 if(!weeklyHasFicha())return [];
 const groups=new Map();
 const saved=consultationWorkouts120();for(const d of days)for(const ex of saved[d]||[]){
  const key=weeklyEvolutionIdentity(ex);
  if(!groups.has(key))groups.set(key,{key,day:d,group:{name:ex.name,muscle:ex.muscle||'-',equipment:ex.equipment||'-',execution:ex.execution||'-',grip:ex.grip||'-',ids:[key],day:d,priority:3}});
 }
 return [...groups.values()];
}
function weeklyMean120(records,aerobic){
 const values=[];for(const r of records){if(r.aerobic!==aerobic)continue;for(let j=0;j<r.loads.length;j++){if(r.done[j]!==true)continue;const v=(aerobic?parseTimeMinutes:weeklyNumber)(r.loads[j]);if(v!==null&&Number.isFinite(v))values.push(v);}}
 return values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
}
// Ephemeral query scope: no persistent index, no stale state after edits,
// migration or week rollover. Preserve original order and legacy date fallback.
function weeklyQueryWorkouts(periods,x=state){
 const ranges=periods.map(d=>{const end=new Date(d);end.setDate(end.getDate()+7);return {key:weeklyDateKey(d),start:d,end};});
 const buckets=new Map(ranges.map(r=>[r.key,[]]));
 for(const w of MeuTreinoTrainingHistory.historicalRecords(x)){
  if(w.week){buckets.get(w.week)?.push(w);continue;}
  const t=new Date(w.finishedAt||w.startedAt||'');
  for(const r of ranges)if(t>=r.start&&t<r.end)buckets.get(r.key).push(w);
 }
 return buckets;
}
function weeklyRecords(group,weekDate,candidates=null,x=state){
 const key=weeklyDateKey(weekDate),end=new Date(weekDate);end.setDate(end.getDate()+7);const records=[];
 (candidates??MeuTreinoTrainingHistory.historicalRecords(x)).forEach(workout=>{const t=new Date(workout.finishedAt||workout.startedAt||'');if(workout.week?workout.week!==key:!(t>=weekDate&&t<end))return;(workout.exercises||[]).filter(ex=>group.ids.includes(weeklyEvolutionIdentity(ex,x))).forEach(ex=>records.push({date:t,displayDate:historicalDisplayDate151(workout),workout,exercise:ex,identity:weeklyEvolutionIdentity(ex,x),loads:ex.loads||[],done:ex.completedSets||[],day:workout.day,trainingId:workout.trainingId,planningCycle:planningCycle122(workout),trainingName:workout.trainingName,aerobic:historicalUnit123(ex,x)==='time'}));});
 records.sort((a,b)=>a.date-b.date);const aerobic=isAerobicExercise(group,x),sessions=consultationSessions120(x),ficha=futureCurrent(x)?.meta?.id??null;
 const planned=(x.weeklyPlans?.[key]||[]).filter(e=>group.ids.includes(weeklyEvolutionIdentity(e,x)));const known=Object.hasOwn(x.weeklyPlans||{},key);const current=key===weekKey();
 const cycle=planningCycle122(futureCurrent(x)?.meta);
 const pendingPlans=current?planned.filter(p=>!(p.finalized===true||((p.trainingId===undefined||p.trainingId===ficha)&&planningCycle122(p)===cycle&&sessions?.[p.day]?.week===key&&sessions[p.day].status==='finished'))):[];
 // A finalized plan without an exercise record can be recovered from legacy planning, even this week.
 // Pending plans must never consume a record from a previous completed session.
 const resumedRecords=new Set(Object.values(sessions).filter(s=>['active','paused'].includes(s?.status)).map(s=>s.actionRecovery?.record).filter(Boolean));
 const isResumed=r=>resumedRecords.has(r.workout)||[...resumedRecords].some(w=>w.id&&w.id===r.workout.id);
 const resumedPlans=pendingPlans.filter(p=>records.some(r=>isResumed(r)&&r.identity===weeklyEvolutionIdentity(p,x)&&r.day===p.day&&r.trainingId===p.trainingId&&planningCycle122(r)===planningCycle122(p)));
 const eligiblePlans=current?planned.filter(p=>!pendingPlans.includes(p)||resumedPlans.includes(p)):planned;
 const coveredPlans=new Set(),usedRecords=new Set();
 for(const exact of [true,false])for(const p of eligiblePlans){if(coveredPlans.has(p))continue;const i=records.findIndex((r,i)=>!usedRecords.has(i)&&(!resumedPlans.includes(p)||isResumed(r))&&r.identity===weeklyEvolutionIdentity(p,x)&&r.day===p.day&&planningCycle122(r)===planningCycle122(p)&&(exact?r.trainingId===p.trainingId:r.trainingId===undefined||p.trainingId===undefined));if(i>=0){coveredPlans.add(p);usedRecords.add(i);const count=Number(p.sets);if(Number.isSafeInteger(count)&&count>0)records[i].plannedSets=count;}}
 const missedPlans=eligiblePlans.filter(p=>!coveredPlans.has(p));
 const unmatchedPending=pendingPlans.filter(p=>!coveredPlans.has(p));
 const finished=current&&planned.length>0&&unmatchedPending.length===0;
 return {key,records,finished,average:weeklyMean120(records,aerobic),planned,pendingPlans:unmatchedPending,missedPlans,known,current};
}
// Partition after matching records to plans, so a legacy plan cannot create duplicate sessions.
function weeklyUnitKinds123(group,weeks,x=state){
 const units=new Set([isAerobicExercise(group,x)]);
 for(const w of weeks){for(const r of w.records)units.add(r.aerobic);for(const p of w.planned)units.add(isAerobicExercise(p,x));}
 return [...units];
}
function weeklyRecordsForUnit123(w,aerobic,x=state){
 const records=w.records.filter(r=>r.aerobic===aerobic),same=p=>isAerobicExercise(p,x)===aerobic;
 const planned=w.planned.filter(same),pendingPlans=w.pendingPlans.filter(same),missedPlans=w.missedPlans.filter(same);
 return {...w,records,planned,pendingPlans,missedPlans,finished:w.current&&planned.length>0&&pendingPlans.length===0,average:weeklyMean120(records,aerobic)};
}
function weeklyFormatLoad(v,aerobic=false){const str=String(v??'').trim();return str?(aerobic?esc(formatTimeValue(str)):esc(str)+(weeklyNumber(str)!==null?' kg':'')):(aerobic?'tempo não informado':'carga não informada');}
function weeklyMissingIcon(pending){return `<svg class="weekly-series-status${pending?'':' not-done'}" viewBox="0 0 24 24" role="img" aria-label="${pending?'Pendente':'Não realizada'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${pending?'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>':'<path d="M5 5l14 14M19 5 5 19"/>'}</svg>`;}
function weeklyFmtAvg(v,aerobic=false){return v===null?'Sem média':aerobic?formatDurationLabel(v):v.toLocaleString('pt-BR',{maximumFractionDigits:2})+' kg';}
// A quantidade planejada pertence à sessão pareada, não a outras sessões da semana.
function weeklyRecordedSeriesCount135(r){
  return MeuTreinoTrainingHistory.recordedSeriesCount(r.loads,r.done,r.plannedSets);
}
function weeklyRecordIncomplete135(r){
  const count=weeklyRecordedSeriesCount135(r);
  for(let j=0;j<count;j++)if(r.done[j]!==true)return true;
  return false;
}
function weeklyExerciseStatus(w){
  const done=w.records.some(r=>r.done.some(v=>v===true));
  const incomplete=w.pendingPlans.length>0||w.missedPlans.length>0||w.records.some(weeklyRecordIncomplete135);
  if(done)return incomplete?'partial':'done';
  if(w.planned.length||w.records.length)return w.pendingPlans.length?'pending':'not-done';
  return w.known?'not-planned':'unknown';
}
// Read-only previous-week reference, built from exactly the same paired sessions as Evolução.
function weeklyHistoryReference152(ex,x=state){
 const period=weeklyPeriods()[1],key=weeklyDateKey(period),end=new Date(period);end.setDate(end.getDate()+6);
 const identity=weeklyEvolutionIdentity(ex,x),group={...ex,ids:[identity]};
 const history=MeuTreinoTrainingHistory.historicalRecords(x);
 const w=weeklyRecords(group,period,history,x);
 // A session in the current week must not enable a previous-week reference.
 // Older history can only explain an empty reference; its loads are never displayed.
 const hasEarlierHistory=()=>history.some(r=>{
  const older=r.week?!!MeuTreinoTrainingHistory.civilDate(r.week)&&r.week<key:new Date(r.finishedAt||r.startedAt||'')<period;
  return older&&(r.exercises||[]).some(e=>weeklyEvolutionIdentity(e,x)===identity);
 });
 if(!w.records.length&&!w.planned.length&&!hasEarlierHistory())return null;
 const value=v=>v==null||String(v).trim()===''?null:String(v).trim();
 const sections=w.records.map(r=>({trainingName:r.trainingName,day:r.day,date:r.displayDate,unit:r.aerobic?'time':'kg',
  series:Array.from({length:weeklyRecordedSeriesCount135(r)},(_,i)=>{const done=r.done[i]===true;return {number:i+1,done,value:value(done?r.loads[i]:r.exercise.plannedLoads?.[i])};})}));
 for(const p of w.missedPlans){
  const name=p.trainingId===undefined?null:futurePlans(x).find(t=>t.meta.id===p.trainingId)?.meta.name;
  sections.push({trainingName:name,day:p.day,date:null,plannedOnly:true,unit:isAerobicExercise(p,x)?'time':'kg',series:Array.from({length:Number(p.sets)||0},(_,i)=>({number:i+1,done:false,value:null}))});
 }
 const status=weeklyExerciseStatus(w),done=sections.reduce((n,s)=>n+s.series.filter(v=>v.done).length,0),planned=sections.reduce((n,s)=>n+s.series.length,0);
 return {exerciseName:ex.name,week:key,weekEnd:weeklyDateKey(end),sections,status,done,planned};
}
// Reuse the identical identity/day/ficha/cycle matching for daily session totals.
// Only a uniquely attributable omitted exercise can increase a session's denominator.
function weeklyPerformanceSummarizer152(x){
 const history=MeuTreinoTrainingHistory.historicalRecords(x),buckets=new Map(),planning=new Map();
 for(const w of history){
  const stamp=new Date(w.finishedAt||w.startedAt||'');
  const key=w.week||(Number.isFinite(+stamp)?weeklyDateKey(weeklyStart(stamp)):null);
  if(!key||!MeuTreinoTrainingHistory.civilDate(key))continue;
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(w);
 }
 for(const [key,records] of buckets){
  const date=new Date(key+'T00:00:00');
  const ids=[...new Set([...records.flatMap(w=>(w.exercises||[]).map(e=>weeklyEvolutionIdentity(e,x))),...(x.weeklyPlans?.[key]||[]).map(p=>weeklyEvolutionIdentity(p,x))])];
  const w=weeklyRecords({ids,muscle:''},date,records,x);
  for(const r of w.records){
   if(!planning.has(r.workout))planning.set(r.workout,{counts:new Map(),missed:[]});
   if(r.plannedSets)planning.get(r.workout).counts.set(r.exercise,r.plannedSets);
  }
  for(const p of w.missedPlans){
   // Unknown ficha or multiple sessions cannot establish which day/session omitted the exercise.
   if(!Number.isSafeInteger(p.trainingId)||!Number.isSafeInteger(Number(p.sets))||Number(p.sets)<1)continue;
   const matches=records.filter(r=>r.trainingId===p.trainingId&&r.day===p.day&&planningCycle122(r)===planningCycle122(p));
   if(matches.length!==1)continue;
   const record=matches[0];if(!planning.has(record))planning.set(record,{counts:new Map(),missed:[]});
   planning.get(record).missed.push(Number(p.sets));
  }
 }
 return w=>MeuTreinoTrainingHistory.summarize(w,planning.get(w));
}
function weeklyExerciseStatusLabel(status){
  if(status==='partial')return 'Exercício parcialmente concluído.';
  if(status==='pending')return weeklyMissingIcon(true);
  if(status==='not-done')return weeklyMissingIcon(false);
  if(status==='not-planned')return 'Exercício não previsto nesta semana';
  if(status==='unknown')return 'Sem registro do planejamento desta semana';
  return '';
}
function weeklyPlanningIcon(status){
  const label=weeklyExerciseStatusLabel(status);
  const shape=status==='not-planned'?'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9.1 11a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4M12 19h.01"/>';
  return `<svg class="weekly-series-status" viewBox="0 0 24 24" role="img" aria-label="${esc(label)}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>${esc(label)}</title>${shape}</svg>`;
}
function weeklyChartAverageLabel(w,aerobic=false){
  if(w.average!==null){const value=esc(weeklyFmtAvg(w.average,aerobic));return ' — '+(aerobic?value:`<span style="font-weight:700">${value}</span>`);}
  if(w.current&&!w.finished&&w.planned.length>0)return ' — '+weeklyMissingIcon(true);
  const status=weeklyExerciseStatus(w);
  if(status==='pending'||status==='not-done')return ' — '+weeklyExerciseStatusLabel(status);
  if(status==='not-planned'||status==='unknown')return ' — '+weeklyPlanningIcon(status);
  return ' — Sem média numérica registrada';
}
function weekly133DoneIcon(){
  return '<svg class="weekly-series-status weekly132-done" viewBox="0 0 24 24" role="img" aria-label="Concluído" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4 10-10"/></svg>';
}
function weekly133PartialIcon(){
  return '<svg class="weekly-series-status weekly133-partial" viewBox="0 0 24 24" role="img" aria-label="Parcialmente concluído" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>';
}
function weekly133StatusItems(){
  return [
    ['done',weekly133DoneIcon(),'Concluído','Todas as séries previstas realizadas, quando há planejamento registrado.'],
    ['partial',weekly133PartialIcon(),'Parcialmente concluído','Algumas séries realizadas e outras pendentes ou não realizadas.'],
    ['pending',weeklyMissingIcon(true),'Pendente / em andamento','Exercício ou série aguardando realização.'],
    ['not-done',weeklyMissingIcon(false),'Não realizado','Exercício ou série previstos e não realizados.'],
    ['not-planned',weeklyPlanningIcon('not-planned'),'Não previsto','Exercício não planejado naquela semana.'],
    ['unknown',weeklyPlanningIcon('unknown'),'Sem registro','Ausência de informações sobre o planejamento.']
  ];
}
function weeklyChartStatuses132(w){
  const item=weekly133StatusItems().find(row=>row[0]===weeklyExerciseStatus(w));
  return item?'<span class="weekly132-status" title="'+esc(item[2])+'">'+item[1]+'</span>':'';
}
function weeklyChartKey132(){
  return '<div class="weekly132-key" role="group" aria-label="Legenda dos símbolos">'+weekly133StatusItems().map(row=>'<span>'+row[1]+esc(row[2])+'</span>').join('')+'</div>';
}
function weekly133Info(){
  const target=document.getElementById('weekly133InfoKey');
  if(target)target.innerHTML=weekly133StatusItems().map(row=>'<div>'+row[1]+'<span><strong>'+esc(row[2])+'</strong><br>'+esc(row[3])+'</span></div>').join('');
}
function weeklyPeriods(){const start=new Date(weekKey()+'T00:00:00');return [0,1,2,3].map(n=>{const d=new Date(start);d.setDate(d.getDate()-7*n);return d;});}
function weeklyChartSvg(chartWeeks,aerobic=false){
    const available=chartWeeks.map((w,i)=>({...w,i})).filter(w=>w.average!==null);
    if(!available.length)return '';
    const compact=window.matchMedia('(max-width: 600px)').matches;
    const height=compact?328:398,top=40,bottom=76,axisFont=compact?11:12,font=compact?11:14;
    const vals=available.map(w=>w.average), min=Math.min(...vals),max=Math.max(...vals),pad=Math.max((max-min)*.15,1),low=Math.max(0,min-pad),high=max+pad;
    const measure=document.createElement('canvas').getContext('2d'),family=getComputedStyle(document.body).fontFamily;
    const textWidth=(value,size,weight=400)=>{if(!measure)return value.length*size;measure.font=weight+' '+size+'px '+family;return measure.measureText(value).width;};
    const ticks=[0,.25,.5,.75,1].map(f=>({f,label:aerobic?formatDurationLabel(high-f*(high-low)):(high-f*(high-low)).toLocaleString('pt-BR',{maximumFractionDigits:1})+' kg'}));
    const weekLabels=chartWeeks.map((w,i)=>'Sem. '+(chartWeeks.length-i));
    // Reserve measured axis gutters, plus an explicit exclusion zone for data labels.
    const left=Math.max(compact?55:75,Math.ceil(Math.max(...ticks.map(t=>textWidth(t.label,axisFont)))+19));
    const right=Math.max(compact?38:48,Math.ceil(textWidth(weekLabels.at(-1),axisFont,700)/2+10));
    const width=Math.max(compact?360:680,left+right+180);
    const x=i=>left+i*(width-left-right)/Math.max(1,chartWeeks.length-1),y=v=>top+(high-v)/(high-low)*(height-top-bottom);
    const grid=ticks.map(({f,label})=>{const yy=top+f*(height-top-bottom);return `<line class="gridline" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text class="weekly-axis-y" x="${left-9}" y="${yy+4}" text-anchor="end">${esc(label)}</text>`}).join('');
    // Interrompe a linha em semanas sem dados, sem sugerir uma evolução inexistente.
    let paths='';for(let i=1;i<chartWeeks.length;i++){const a=chartWeeks[i-1],b=chartWeeks[i];if(a.average!==null&&b.average!==null)paths+=`<line class="trend${b.current?' current-trend':''}" x1="${x(i-1)}" y1="${y(a.average)}" x2="${x(i)}" y2="${y(b.average)}"/>`;}
    // Fill only adjacent valid weeks; no implied continuity across missing records.
    let area='';for(let i=1;i<chartWeeks.length;i++){const a=chartWeeks[i-1],b=chartWeeks[i];if(a.average!==null&&b.average!==null)area+=`<path class="weekly-chart-area" aria-hidden="true" d="M ${x(i-1)} ${y(a.average)} L ${x(i)} ${y(b.average)} L ${x(i)} ${height-bottom} L ${x(i-1)} ${height-bottom} Z" fill="url(#weeklyEvolutionArea)"/>`;}
    // Reserve two horizontal bands outside the trend, with collision-checked local labels.
    const segments=[];for(let i=1;i<chartWeeks.length;i++){const a=chartWeeks[i-1],b=chartWeeks[i];if(a.average!==null&&b.average!==null)segments.push({x1:x(i-1),y1:y(a.average),x2:x(i),y2:y(b.average)});}
    const boxes=[],safeLeft=left+8,safeRight=width-8,safeBottom=height-31-axisFont-10;
    const overlap=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
    const hits=(b,seg)=>{const l=Math.max(b.l-4,seg.x1),r=Math.min(b.r+4,seg.x2);if(l>r)return false;const at=xx=>seg.y1+(seg.y2-seg.y1)*(xx-seg.x1)/(seg.x2-seg.x1);return Math.min(at(l),at(r))<=b.b+4&&Math.max(at(l),at(r))>=b.t-4;};
    const dots=available.map(w=>{
      const px=x(w.i),py=y(w.average),value=weeklyFmtAvg(w.average,aerobic),latest=w.i===available.at(-1).i;
      const bw=Math.max(24,textWidth(value,font,700)+(latest?14:8));
      const clampX=n=>Math.max(safeLeft+bw/2,Math.min(safeRight-bw/2,n));
      const boxAt=(cx,base)=>({l:cx-bw/2,r:cx+bw/2,t:base-font-(latest?5:3),b:base+(latest?6:4)});
      const fits=(cx,base)=>{const b=boxAt(cx,base);return b.l>=safeLeft-.01&&b.r<=safeRight+.01&&b.t>=4&&b.b<=safeBottom&&!segments.some(seg=>hits(b,seg))&&!boxes.some(o=>overlap(b,o))&&!available.some(o=>{const ox=x(o.i),oy=y(o.average);return ox>=b.l-6&&ox<=b.r+6&&oy>=b.t-6&&oy<=b.b+6;});};
      const candidates=[];
      for(const base of [py-16,py+font+14,py-34,py+font+32,font+8,top-12,height-bottom+font+15,safeBottom-4])for(const cx of [clampX(px),clampX(px-bw/4),clampX(px+bw/4)])candidates.push({cx,base});
      const pos=candidates.find(p=>fits(p.cx,p.base));
      if(pos)boxes.push(boxAt(pos.cx,pos.base));
      const halo=latest?`<circle class="weekly-latest-halo" aria-hidden="true" cx="${px}" cy="${py}" r="${compact?9:11}"/>`:'';
      const dot=halo+`<circle class="dot${w.current?' current-dot':''}${w.i===available[available.length-1].i?' weekly131-latest-dot':''}" cx="${px}" cy="${py}" r="${w.i===available[available.length-1].i?(compact?5:6.5):(compact?3.5:5)}"><title>${w.current?'Semana 1 (Atual)':'Semana '+(chartWeeks.length-w.i)}: ${esc(value)}</title></circle>`;
      // If a very long label cannot fit safely, its full value remains in the legend and point tooltip.
      const b=pos?boxAt(pos.cx,pos.base):null;
      const chip=latest&&b?`<rect class="weekly-latest-chip" aria-hidden="true" x="${b.l}" y="${b.t}" width="${b.r-b.l}" height="${b.b-b.t}" rx="6"/>`:'';
      return dot+(pos?chip+`<text class="weekly-point-label${latest?' weekly-latest-value':''}" x="${pos.cx}" y="${pos.base}" text-anchor="middle" style="font-size:${font}px" font-weight="700">${esc(value)}</text>`:'');
    }).join('');
    const labels=chartWeeks.map((w,i)=>`<text x="${x(i)}" y="${height-31}" text-anchor="middle" class="weekly-axis-x${w.current?' current-label':''}">${weekLabels[i]}${w.current?`<tspan x="${x(i)}" dy="14" class="weekly-axis-current">Atual</tspan>`:''}</text>`).join('');
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Média de ${aerobic?'tempos':'cargas'} por semana, da mais antiga à mais recente, com lacunas nas semanas sem dados"><defs><linearGradient id="weeklyEvolutionArea" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${height-bottom}"><stop offset="0%" stop-color="#d7ff00" stop-opacity=".12"/><stop offset="100%" stop-color="#d7ff00" stop-opacity="0"/></linearGradient></defs>${grid}${area}${paths}${dots}${labels}</svg>`;
}
function renderWeeklyEvolution(mode='all'){
  weeklyLastRenderedWeek=weekKey();
  const page=document.getElementById('weeklyEvolutionPage');if(!page||page.hidden)return;
  weekly133Info();
  const ficha=weeklyCurrentFichaId();
  if(weeklyLastFichaId!==undefined&&weeklyLastFichaId!==ficha)resetWeeklyFichaSelection();
  weeklyLastFichaId=ficha;
  const groups=weeklyGroups(), select=document.getElementById('weeklyEvolutionExercise');
  const tabs=document.getElementById('weeklyEvolutionTabs'),filter=document.getElementById('weeklyEvolutionFilter'),summary=filter.querySelector('summary');
  const hasFicha=weeklyHasFicha();
  tabs.hidden=false;
  tabs.querySelectorAll('button').forEach(btn=>{btn.disabled=!hasFicha;btn.classList.toggle('active',btn.id===(weeklyView==='numbers'?'weeklyNumbersTab':'weeklyChartTab'));});
  filter.hidden=false;
  if(groups.length<2)weeklyEvolutionSort='default';
  summary.setAttribute('aria-disabled',String(groups.length<2));
  summary.tabIndex=groups.length<2?-1:0;
  filter.classList.toggle('is-disabled',groups.length<2);
  filter.classList.toggle('is-active',weeklyEvolutionSort!=='default');
  filter.querySelectorAll('[data-weekly-sort]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.weeklySort===weeklyEvolutionSort)));
  if(!groups.length){
    closeWeeklyPopup(false);resetWeeklyFichaSelection();select.disabled=true;
    select.innerHTML='<option value="" disabled selected>Selecione um exercício</option>';
    document.getElementById('weeklyEvolutionContent').innerHTML='<div class="summary-empty-state">Nenhuma ficha de treino atual</div>';
    setupStyledSelects();refreshStyledSelect(select);return;
  }
  select.disabled=false;
  if(!groups.some(entry=>entry.key===weeklySelectedExercise))resetWeeklyFichaSelection();
  const periods=weeklyPeriods();
  const rankedQuery=weeklyEvolutionSort!=='default'&&mode!=='content';
  const buckets=rankedQuery?weeklyQueryWorkouts(periods):null;
  const metrics=new Map(rankedQuery?groups.map(entry=>[entry.key,weeklyRankingMetrics138(entry.group,periods,weeklyEvolutionSort,buckets)]):[]);
  const sorted=weeklyEvolutionSort==='default'||!metrics.size?groups:sortWeeklyEntries(groups,metrics);
  if(mode!=='content'){
    const optionMarkup=entry=>{
      const m=metrics.get(entry.key),showPercent=weeklyEvolutionSort==='gain'||weeklyEvolutionSort==='loss';
      const result=!m?'':showPercent?(m.fromZero!==null?weeklyZeroLabel(m.fromZero,isAerobicExercise(entry.group)):m.evolution===null?'':weeklyPercentLabel(m.evolution)):m.sets.toLocaleString('pt-BR')+(m.sets===1?' série':' séries');
      const tone=!m||!showPercent?'neutral':m.fromZero!==null?'positive':weeklyMetricTone(m.evolution);
      return `<option value="${esc(entry.key)}" data-weekly-result="${esc(result)}" data-weekly-tone="${tone}" ${entry.key===weeklySelectedExercise?'selected':''}>${esc(weeklyDisplayName(entry.group,groups))}</option>`;
    };
    const groupMarkup=(name,entries)=>entries.length?`<optgroup label="${esc(name)}">${entries.map(optionMarkup).join('')}</optgroup>`:'';
    const isPercent=weeklyEvolutionSort==='gain'||weeklyEvolutionSort==='loss';
    select.innerHTML='<option value="" disabled '+(!weeklySelectedExercise?'selected':'')+'>Selecione um exercício</option>'+
      (weeklyEvolutionSort==='default'?days.map(d=>groupMarkup(d,groups.filter(e=>e.day===d))).join(''):
      sorted.filter(e=>weeklyRankBucket(metrics.get(e.key),weeklyEvolutionSort)===0).map(optionMarkup).join('')+
      groupMarkup(isPercent?'EVOLUÇÃO A PARTIR DE ZERO':'SEM SÉRIES CONCLUÍDAS',sorted.filter(e=>weeklyRankBucket(metrics.get(e.key),weeklyEvolutionSort)===1))+
      (isPercent?groupMarkup('SEM DADOS SUFICIENTES',sorted.filter(e=>weeklyRankBucket(metrics.get(e.key),weeklyEvolutionSort)===2)):''));
    setupStyledSelects();refreshStyledSelect(select);
  }
  if(mode==='picker')return;
  const selectedEntry=groups.find(entry=>entry.key===weeklySelectedExercise);
  if(!selectedEntry){
    document.getElementById('weeklyEvolutionContent').innerHTML='<div class="evolution-initial"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18M6 15l5-5 4 4 6-7"/></svg><span>Selecione um exercício para consultar sua evolução.</span></div>';
    if(typeof setupStyledSelects==='function')setupStyledSelects();
    return;
  }
  function renderWeeklyGroup(group,unit=null,sourceWeeks=null){
  const rawWeeks=sourceWeeks||periods.map(d=>({...weeklyRecords(group,d,buckets?.get(weeklyDateKey(d))),date:d,label:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' a '+new Date(d.getTime()+6*86400000).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}));
  const units=weeklyUnitKinds123(group,rawWeeks);
  if(unit===null&&units.length>1)return units.map(a=>'<section class="weekly-exercise-group"><h3>'+ (a?'Tempo':'Carga (kg)')+'</h3>'+renderWeeklyGroup(group,a,rawWeeks)+'</section>').join('');
  const aerobic=unit===null?isAerobicExercise(group):unit;
  const weeks=unit===null?rawWeeks:rawWeeks.map(w=>weeklyRecordsForUnit123(w,aerobic));
  document.getElementById('weeklyNumbersTab').classList.toggle('active',weeklyView==='numbers');
  document.getElementById('weeklyChartTab').classList.toggle('active',weeklyView==='chart');
  const metrics=weeklyPeriodMetrics(weeks);
  const metricValue=v=>v===null?'—':esc(weeklyFmtAvg(v,aerobic));
   const periodSummary=weeklyPeriodSummary139(metrics,aerobic);
  if(weeklyView==='numbers'){
    return periodSummary+'<div class="weekly131-section-heading"><h3>Histórico semanal</h3></div>'+weeks.map((w,i)=>{
      const pending=w.pendingPlans.length>0;const missing=pending?'Pendente':'Não realizada';
      const seriesBlock=(j,done,load,aerobic,isPending=pending)=>`<span class="weekly-series-item${done?'':' missing'}" title="${done?'Realizada':isPending?missing:'Não realizada'}"><span class="weekly-series-label">Série ${j+1}:</span>${done?`<b class="weekly-series-value">${weeklyFormatLoad(load,aerobic)}</b>`:`${weeklyMissingIcon(isPending)}`}</span>`;
      const latest=new Map();for(const r of w.records)r.done.forEach((done,j)=>{if(done===true)latest.set(j,{load:r.loads[j],aerobic:r.aerobic});});
      const plannedCount=w.planned.reduce((m,p)=>Math.max(m,Number(p.sets)||0),0);
      const recordedCount=w.records.reduce((m,r)=>Math.max(m,weeklyRecordedSeriesCount135(r)),0);
      const visible=[...new Set([...Array.from({length:Math.max(plannedCount,recordedCount)},(_,j)=>j),...latest.keys()])].sort((a,b)=>a-b);
      const items=visible.map(j=>latest.has(j)?seriesBlock(j,true,latest.get(j).load,latest.get(j).aerobic):seriesBlock(j,false,'',aerobic,pending&&w.missedPlans.length===0&&j>=recordedCount));
      const multiple=w.records.length+w.pendingPlans.length+w.missedPlans.length>1;
      const sessionDetails=multiple?w.records.map((r,n)=>`<div class="weekly-session-detail"><small class="weekly-session-title">Sessão ${n+1}${r.day?' · '+esc(r.day):''} · ${esc(r.displayDate?r.displayDate.slice(5).split('-').reverse().join('/'):'Data não registrada')}${r.trainingName?' · '+esc(r.trainingName):''}</small><div class="weekly-series">${Array.from({length:weeklyRecordedSeriesCount135(r)},(_,j)=>seriesBlock(j,r.done[j]===true,r.loads[j],r.aerobic,false)).join('')}</div></div>`).join(''):'';
      const pendingDetails=multiple?w.pendingPlans.map(p=>{const name=futurePlans(state).find(t=>t.meta.id===(p.trainingId??weeklyCurrentFichaId()))?.meta.name;return `<div class="weekly-session-detail"><small class="weekly-session-title">Sessão pendente · ${esc(p.day)}${name?' · '+esc(name):''}</small><div class="weekly-series">${Array.from({length:Number(p.sets)||1},(_,j)=>seriesBlock(j,false,'',aerobic,true)).join('')}</div></div>`;}).join(''):'';
      const missedDetails=multiple?w.missedPlans.map(p=>{const name=p.trainingId===undefined?null:futurePlans(state).find(t=>t.meta.id===p.trainingId)?.meta.name;return `<div class="weekly-session-detail"><small class="weekly-session-title">Sessão não realizada · ${esc(p.day)}${name?' · '+esc(name):''}</small><div class="weekly-series">${Array.from({length:Number(p.sets)||1},(_,j)=>seriesBlock(j,false,'',aerobic,false)).join('')}</div></div>`;}).join(''):'';
      // O resultado das séries já aparece nos próprios boxes; manter aviso apenas sem séries visíveis.
      const exerciseStatus=weeklyExerciseStatus(w);
      const hasSeries=multiple?(w.records.some(r=>weeklyRecordedSeriesCount135(r)>0)||w.pendingPlans.length>0||w.missedPlans.length>0):items.length>0;
      const status=hasSeries?'':exerciseStatus==='not-planned'||exerciseStatus==='unknown'?weeklyExerciseStatusLabel(exerciseStatus):exerciseStatus==='pending'?'Exercício pendente.':exerciseStatus==='not-done'?'Exercício não realizado.':'';
      const average=w.average===null?'':`<span class="weekly-average">Média: <b>${metricValue(w.average)}</b></span>`;
      return `<article class="weekly-week-card${w.current?' weekly-current':''}"><div class="weekly-week-heading"><strong>${w.current?'Semana 1 (Atual)':'Semana '+(i+1)} · ${esc(w.label)}</strong>${average}</div>${multiple?sessionDetails+pendingDetails+missedDetails:items.length?`<div class="weekly-series">${items.join('')}</div>`:''}${status?`<p class="weekly-week-status">${esc(status)}</p>`:''}</article>`;
    }).join('');
  }else{
    const chartWeeks=[...weeks].reverse(); // Da semana mais antiga à mais recente, para leitura temporal do gráfico.
    const available=chartWeeks.map((w,i)=>({...w,i})).filter(w=>w.average!==null);
     const legend=`<div class="weekly-chart-legend weekly131-legend"><h3>Médias por semana</h3>${weeks.map((w,i)=>`<div class="weekly131-legend-row${w.current?' weekly131-legend-current':''}${w.average!==null&&i===weeks.findIndex(item=>item.average!==null)?' weekly-legend-latest':''}"><span><strong>${w.current?'Semana 1 (Atual)':'Semana '+(i+1)}</strong><small>${esc(w.label)}</small></span><span class="weekly131-legend-value"><span class="weekly132-average">${w.average!==null?esc(weeklyFmtAvg(w.average,aerobic)):'—'}</span><span class="weekly132-statuses">${weeklyChartStatuses132(w)}</span></span></div>`).join('')}${weeklyChartKey132()}</div>`;
    if(!available.length){return `${periodSummary}<div class="weekly-chart-wrap"><div class="summary-empty-state weekly131-empty"><strong>Sem médias para exibir</strong><span>Não há séries concluídas com registros válidos no período.</span></div></div>${legend}`;}
    return `${periodSummary}<div class="weekly-chart-wrap weekly131-chart"><div class="weekly131-section-heading"><h3>Média por semana</h3></div>${weeklyChartSvg(chartWeeks,aerobic)}<p class="weekly131-chart-note"><i aria-hidden="true"></i> Última média válida · Séries concluídas</p></div>${legend}`;
  }
  }
  const target=document.getElementById('weeklyEvolutionContent');
  const g=selectedEntry.group;const attrs=[g.muscle,g.equipment,g.execution,g.grip].filter(v=>v&&v!=='-').map(esc).join(' · ');target.innerHTML=`<section class="weekly-exercise-group"><header class="weekly131-exercise"><h2>${esc(g.name)}</h2>${attrs?`<p>${attrs}</p>`:''}</header>${renderWeeklyGroup(g)}</section>`;
  if(typeof setupStyledSelects==='function')setupStyledSelects();
}
// Ao retornar ao aplicativo após a virada de semana, recalcula as três semanas encerradas.
let weeklyLastRenderedWeek='';
function refreshWeeklyEvolutionOnResume(){
  const page=document.getElementById('weeklyEvolutionPage');
  if(page && !page.hidden && weeklyLastRenderedWeek!==weekKey())renderWeeklyEvolution();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshWeeklyEvolutionOnResume();});
window.addEventListener('focus',refreshWeeklyEvolutionOnResume);
function openWeeklyEvolution(restoring=false){
  closeSummaryPage();
  const page=document.getElementById('weeklyEvolutionPage');page.hidden=false;
  document.body.classList.add('weekly-evolution-open');
  weeklyEvolutionSort='default';
  closeWeeklyPopup(false);
  renderWeeklyEvolution();
  page.scrollTop=0;
  if(!restoring)persistUiState();
}
function closeWeeklyEvolution(){
  closeWeeklyPopup(false);
  document.getElementById('weeklyEvolutionPage').hidden=true;
  document.getElementById('weeklyEvolutionFilter').open=false;
  document.body.classList.remove('weekly-evolution-open');
  persistUiState();
}

