
/* Protect the last three comparable sessions per exercise/unit, plus the exact
 * current/archived Summary groups and at least one record for each known unit.
 * Keep whole sessions, not fragments; ambiguous identities are retained. */
function storageSummaryProtected(source,records){
 const keep=new Set(),byId=new Map(),groups=[],positions=new Map(records.map((r,i)=>[r,i]));
 const add=(map,key,record)=>{let a=map.get(key);if(!a)map.set(key,a=[]);a.push(record);};
 for(const w of records){if(!Array.isArray(w.exercises)||!Number.isFinite(Date.parse(w.finishedAt))){keep.add(w);continue;}
  for(const e of w.exercises){if(!e.exerciseId){keep.add(w);continue;}add(byId,e.exerciseId,w);}
 }
 for(const workouts of [source.workouts,...(source.trainingLibrary?.archived||[]).map(t=>t.snapshot?.workouts)]){
  const perFicha=new Map();for(const list of Object.values(workouts||{}))for(const e of list||[]){if(!e.id)continue;const key=summaryExerciseSignature(e);let ids=perFicha.get(key);if(!ids)perFicha.set(key,ids=new Set());ids.add(e.id);}
  groups.push(...perFicha.values());
 }
 const protect=(ids,rows)=>{
  const units=new Map(),valid=new Map();
  for(const w of rows){const matching=(w.exercises||[]).filter(e=>ids.has(e.exerciseId));for(const e of matching){const unit=historicalUnit123(e,source)==='time'?'time':'load';add(units,unit,w);}
   const e=matching[0];if(!e)continue;const unit=historicalUnit123(e,source)==='time'?'time':'load';
   const has=(e.loads||[]).some((value,i)=>{if(Array.isArray(e.completedSets)&&e.completedSets[i]!==true)return false;const v=String(value??'').trim();return !!v&&Number.isFinite(unit==='time'?parseTimeMinutes(v):Number(v.replace(',','.')));});
   if(has)add(valid,unit,w);
  }
  const newest=(rows,n)=>[...new Set(rows)].sort((a,b)=>Date.parse(a.finishedAt)-Date.parse(b.finishedAt)).slice(-n);
  for(const rows of units.values())for(const w of newest(rows,1))keep.add(w);
  for(const rows of valid.values())for(const w of newest(rows,3))keep.add(w);
 };
 for(const [id,rows] of byId)protect(new Set([id]),rows);
 for(const ids of groups){if(ids.size<2)continue;const relevant=new Set();for(const id of ids)for(const w of byId.get(id)||[])relevant.add(w);protect(ids,[...relevant].sort((a,b)=>positions.get(a)-positions.get(b)));}
 return keep;
}
function storageLogicalBreakdown(values,legacy){
 const enc=new TextEncoder(),size=v=>enc.encode(v).length,rows=new Map(),add=(k,n)=>rows.set(k,(rows.get(k)||0)+n);
 const types={completedWorkouts:'Histórico de treinos',weeklyChecks:'Marcações semanais',weeklyPlans:'Planejamentos semanais',sessions:'Sessões',loadHistory:'Histórico de cargas',workouts:'Fichas e exercícios',trainingLibrary:'Fichas e exercícios',exerciseCatalog:'Cadastros',catalogs:'Cadastros',equipmentPrepositions:'Cadastros',futureAdjustments:'Ajustes Futuros e rascunhos',futureDraft:'Ajustes Futuros e rascunhos'};
 const classify=(obj,raw)=>{let assigned=0;for(const [k,v] of Object.entries(obj)){const n=size(JSON.stringify(v));let nested=0;if(k==='trainingLibrary')for(const t of v?.archived||[])for(const f of ['weeklyChecks','weeklyPlans','sessions'])if(t.snapshot?.[f]!=null){const b=size(JSON.stringify(t.snapshot[f]));add(types[f],b);nested+=b;}add(types[k]||'Outros dados da base',n-nested);assigned+=n;}add('Outros dados da base',Math.max(0,size(raw)-assigned));};
 for(const [k,v] of Object.entries(values||{})){if(typeof v!=='string')continue;
  if(k==='smartWorkoutData'){const x=JSON.parse(v);classify(x,v);}
  else if(/Recovery|Original|ImportJournal|UndoHistory/i.test(k))add('Cópias e recuperação',size(v));
  else if(/FutureDraft/i.test(k))add('Ajustes Futuros e rascunhos',size(v));
  else add('Perfil, configurações e metadados',size(v));
 }
 let legacyKnown=true;try{const marker=legacy.getItem(MeuTreinoMigration.guardKey);if(marker!==null)add('Perfil, configurações e metadados',size(marker));for(const k of MeuTreinoMigration.keys){const v=legacy.getItem(k);if(v!==null)add('Dados da versão anterior',size(v));}}catch(_){legacyKnown=false;}
 return {rows:[...rows].map(([label,bytes])=>({label,bytes})).sort((a,b)=>b.bytes-a.bytes),total:[...rows.values()].reduce((a,b)=>a+b,0),legacyKnown};
}


function historyCleanupPlan(source,now=new Date(),protectSummary=true){
 const cutoff=new Date(now.getFullYear(),now.getMonth()-6,1),next=structuredClone(source);
 const keepWeek=k=>auditKeepWeek138(k,cutoff);
 const removed={workouts:0,checkWeeks:0,planWeeks:0,sessions:0};
 const prune=x=>{
  for(const [key,count] of [['weeklyChecks','checkWeeks'],['weeklyPlans','planWeeks']])if(x[key]){
   const entries=Object.entries(x[key]),kept=entries.filter(([k])=>keepWeek(k));
   removed[count]+=entries.length-kept.length;x[key]=Object.fromEntries(kept);
  }
  if(x.sessions){const entries=Object.entries(x.sessions),kept=entries.filter(([d,v])=>!v.week||keepWeek(v.week));removed.sessions+=entries.length-kept.length;x.sessions=Object.fromEntries(kept);}
 };
 prune(next);next.skipWeeklyGapRecovery=true;
 for(const t of next.trainingLibrary.archived)prune(t.snapshot);
 const original=next.completedWorkouts||[];
 const protectedRecords=protectSummary?storageSummaryProtected(source,original):new Set();
 const keepRecord=w=>{const t=new Date(w.finishedAt||w.startedAt);const wk=w.week||(Number.isFinite(+t)?weeklyDateKey(weeklyStart(t)):null);return !wk||keepWeek(wk);};
 next.completedWorkouts=original.filter(w=>protectedRecords.has(w)||keepRecord(w));
 removed.workouts=original.length-next.completedWorkouts.length;
 const count=Object.values(removed).reduce((a,b)=>a+b,0);
 const bytes=Math.max(0,new TextEncoder().encode(JSON.stringify(source)).length-new TextEncoder().encode(JSON.stringify(next)).length);
 return {candidate:next,cutoff:localHistoryDate(cutoff),removed,count,estimatedBytes:bytes,protectedWorkouts:[...protectedRecords].filter(w=>!keepRecord(w)).length};
}
function localHistoryDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}

(function(){
 const REVIEW_KEY='meuTreinoHistoryReviewAtV1', DAY=86400000, prompt=document.getElementById('historyReviewPrompt');
 const safeGet=k=>{try{return localStorage.getItem(k)}catch(_){return null}}, set=(k,v)=>{try{localStorage.setItem(k,String(v))}catch(_){}};
 function monthStart(offset){const now=new Date();return new Date(now.getFullYear(),now.getMonth()+offset,1)}
 function updateDescription(policy=null){const cutoff=monthStart(-6);document.getElementById('historyReviewKeepMonths').textContent='de '+cutoff.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})+' até o mês atual';document.getElementById('historyReviewDeleteMonths').textContent='registros de semanas inteiramente anteriores a esse período';const {used,limit,percent}=policy||auditStorageEstimate();const fmt=v=>(v/1048576).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' MiB';document.getElementById('auditStorageStats').innerHTML=`<strong style="color:var(--accent);font-size:20px">${fmt(used)} · ${Math.round(percent)}%</strong><div class="progress" style="margin:9px 0"><i style="width:${Math.min(100,percent)}%"></i></div><p>Disponível (estimativa): ${fmt(Math.max(0,limit-used))}<br>${policy?'Cota estimada pelo navegador':'Limite de referência'}: ${fmt(limit)}<br>Situação: ${percent>=90?'Crítica':percent>=75?'Atenção — recomendamos backup':percent>50?'Moderada':'Confortável'}</p><small>${policy?'Estimativa de uso e cota da origem informada pelo navegador; inclui outros dados da mesma origem e pode variar.':'Estimativa do localStorage deste navegador, incluindo cópias internas; o limite real pode variar.'}</small>`;}
 let checking=false;
 async function maybeShow(){if(!prompt.hidden||auditBusy()||checking)return;const ui=globalThis.MeuTreinoWorkoutUI;if(ui?.active){checking=true;try{const policy=await ui.storageAlert();if(policy.known&&policy.due&&prompt.hidden&&!auditBusy()){updateDescription(policy);prompt.hidden=false;}}catch(_){}finally{checking=false;}return;}const {percent}=auditStorageEstimate();const urgent=percent>=75&&Date.now()>=Number(safeGet('meuTreinoStorageAlertAt')||0);if(urgent){updateDescription();prompt.hidden=false;}}
 function close(days){const ui=globalThis.MeuTreinoWorkoutUI;if(ui?.active){ui.route('postponeStorageAlert',null,()=>{prompt.hidden=true;});return;}prompt.hidden=true;const now=Date.now();set('meuTreinoStorageAlertAt',now+(auditStorageEstimate().percent>=90?1:30)*DAY);}
 document.getElementById('historyReviewLater').onclick=()=>close(30);document.getElementById('historyReviewKeep').onclick=()=>close(365);
 document.getElementById('historyReviewDelete').onclick=()=>{
  if(auditBusy(prompt))return;
  const ui=globalThis.MeuTreinoWorkoutUI;let preview;try{preview=ui?.active?ui.previewHistoryCleanup():historyCleanupPlan(state);}catch(_){showCatalogNotice('Limpeza indisponível','Conclua as operações em andamento antes de continuar.');return;}
  if(!preview.count){showCatalogNotice('Históricos revisados','Não há registros antigos elegíveis para exclusão.');return;}
  const msg='Serão removidos registros de semanas inteiramente anteriores a '+preview.cutoff.split('-').reverse().join('/')+': '+preview.removed.workouts+' treino(s), '+preview.removed.checkWeeks+' semana(s) de marcações, '+preview.removed.planWeeks+' semana(s) de planejamento e '+preview.removed.sessions+' sessão(ões), incluindo fichas arquivadas. Treinos antigos necessários ao resumo preservados: '+preview.protectedWorkouts+'. Redução estimada dos dados: '+(preview.estimatedBytes/1024).toLocaleString('pt-BR',{maximumFractionDigits:1})+' KiB (não é garantia de espaço liberado). Recomendamos exportar um backup antes de continuar. Fichas, exercícios, atributos e histórico de cargas serão preservados.';
  const expected=auditCanonical138(state);
  ruleConfirm('Apagar históricos antigos',msg,()=>{
   if(ui?.active){if(auditBusy(prompt)){showCatalogNotice('Limpeza indisponível','Conclua as operações em andamento e abra novamente a prévia.');return;}ui.route('cleanupHistory',{expectedRevision:preview.revision,expectedCutoff:preview.cutoff,confirmed:true},()=>{prompt.hidden=true;showCatalogNotice('Históricos revisados','Registros antigos excluídos. Fichas, cadastro e histórico de cargas preservados.');});return;}
   if(auditBusy(prompt)||auditCanonical138(state)!==expected)return;
   const next=historyCleanupPlan(state).candidate;state=next;if(!save())return;
   try{localStorage.setItem('smartWorkoutRecoveryV2',durableState);if(localStorage.getItem('smartWorkoutRecoveryV2')!==durableState)throw Error('Cópia não confirmada');undoHistory.length=0;pendingUndoEntry=null;persistUndoHistory();hideUndo();close(365);render();showCatalogNotice('Históricos revisados','Registros antigos excluídos. Fichas, cadastro e histórico de cargas preservados.');}
   catch(e){close(30);showCatalogNotice('Limpeza parcial','Os dados principais foram salvos, mas não foi possível confirmar a atualização das cópias internas. Exporte um backup.');}
  });
 };
 globalThis.auditCheckStorageCapacity=maybeShow;
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybeShow()});window.addEventListener('pageshow',maybeShow);setTimeout(maybeShow,600);setInterval(maybeShow,60000);
})();


(function(){
 const panel=document.getElementById('storageDetails'),body=document.getElementById('storageDetailsContent'),review=document.getElementById('storageReview');
 let serial=0,expanded=new Set();
 const fmt=n=>n>=1048576?(n/1048576).toLocaleString('pt-BR',{maximumFractionDigits:2})+' MiB':(n/1024).toLocaleString('pt-BR',{maximumFractionDigits:2})+' KiB';
 function close(){++serial;panel.hidden=true;body.replaceChildren();expanded.clear();document.body.classList.remove('storage-page-open');document.getElementById('headerMenuTrigger')?.focus({preventScroll:true});}
 function block(title){const el=document.createElement('section');el.className='storage-block';const h=document.createElement('h2');h.textContent=title;el.append(h);body.append(el);return el;}
 function disclosure(parent,title,key){const el=document.createElement('details');el.className='storage-disclosure';el.open=expanded.has(key);const h=document.createElement('summary'),label=document.createElement('span');label.textContent=title;h.append(label);const content=document.createElement('div');content.className='storage-disclosure-content';el.append(h,content);parent.append(el);el.addEventListener('toggle',()=>{if(!el.isConnected)return;if(el.open)expanded.add(key);else expanded.delete(key);});return content;}
 function line(el,label,value){const row=document.createElement('div');row.className='storage-row';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;row.append(a,b);el.append(row);}
 function note(el,text){const p=document.createElement('p');p.className='storage-note';p.textContent=text;el.append(p);}
 async function refresh(){
  const seq=++serial;review.disabled=true;body.textContent='Calculando armazenamento…';
  try{
   const ui=globalThis.MeuTreinoWorkoutUI;if(!ui?.active||ui.busy)throw Error('Sessão indisponível');
   const data=storageLogicalBreakdown(ui.storageDetails(),localStorage),policy=await ui.storageAlert();
   if(seq!==serial||panel.hidden)return;
   body.replaceChildren();const total=block('Espaço utilizado');
   const t=document.createElement('strong');t.className='storage-total';t.textContent=fmt(data.total);total.append(t);
   note(total,'Tamanho lógico dos dados identificados (não é o espaço físico ocupado).');
   if(!data.legacyKnown)note(total,'Não foi possível medir todos os dados da versão anterior.');
   if(policy.known){line(total,'Ocupação estimada',policy.percent.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%');const meter=document.createElement('div'),fill=document.createElement('i');meter.className='storage-meter';meter.setAttribute('aria-hidden','true');fill.style.width=Math.max(0,Math.min(100,policy.percent))+'%';meter.append(fill);total.append(meter);line(total,'Uso / cota da origem',fmt(policy.used)+' / '+fmt(policy.limit));}
   else note(total,'Estimativa de uso e cota indisponível neste navegador.');
   const measurement=disclosure(body,'Como os valores são calculados','measurement');note(measurement,'O tamanho lógico não inclui chaves, índices, overhead ou arquivos do aplicativo. A estimativa do navegador pode incluir outros dados da origem, inclusive cache. A cota pode variar.');
   const list=disclosure(body,'Detalhamento dos dados','categories');for(const row of data.rows)line(list,row.label,fmt(row.bytes));
   const clean=block('Limpeza de históricos');note(clean,'Mantém os seis últimos meses completos, o mês atual e a semana de transição. Nenhuma exclusão automática.');
   const rules=disclosure(body,'O que será preservado','rules');note(rules,'Fichas, cadastros, cargas, ajustes e registros necessários à evolução de carga. Cópias de recuperação, dados da migração e cache não podem ser apagados nesta tela.');
   review.disabled=auditBusy(panel);
   if(review.disabled)note(clean,'Conclua o treino, edição ou operação pendente antes de revisar a limpeza.');
  }catch(_){if(seq===serial&&!panel.hidden)body.textContent='Não foi possível consultar os dados confirmados. Tente novamente após concluir operações pendentes.';}
 }
 globalThis.openStorageDetails=()=>{if(!panel.hidden)return;panel.hidden=false;document.body.classList.add('storage-page-open');panel.scrollTop=0;document.getElementById('storageClose').focus({preventScroll:true});refresh();};
 document.getElementById('storageClose').onclick=close;
 document.getElementById('storageRefresh').onclick=refresh;
 document.getElementById('storageBackup').onclick=()=>{close();exportData();};
 review.onclick=()=>{
  if(auditBusy(panel))return;
  let p;try{p=MeuTreinoWorkoutUI.previewHistoryCleanup(true);}catch(_){showCatalogNotice('Limpeza indisponível','Conclua as operações pendentes e tente novamente.');return;}
  if(!p.count){showCatalogNotice('Históricos revisados','Não há registros antigos elegíveis para exclusão.');return;}
  const msg='Semanas inteiramente anteriores a '+p.cutoff.split('-').reverse().join('/')+'. Treinos: '+p.removed.workouts+'; semanas de marcações: '+p.removed.checkWeeks+'; semanas de planejamento: '+p.removed.planWeeks+'; sessões: '+p.removed.sessions+'. Treinos antigos necessários ao resumo preservados: '+p.protectedWorkouts+'. Redução lógica estimada da base principal: '+fmt(p.estimatedBytes)+'. Registros necessários à evolução de carga são mantidos, assim como fichas, cadastros, cargas e ajustes. Recomendamos exportar um backup. A exclusão não pode ser desfeita.';
  auditDialog('storageManualConfirm','Apagar históricos antigos',msg,[['Cancelar',()=>{},''],['Apagar históricos',()=>{if(auditBusy(panel)){showCatalogNotice('Limpeza indisponível','Conclua as operações pendentes e reveja a prévia.');return;}MeuTreinoWorkoutUI.route('cleanupHistory',{expectedRevision:p.revision,expectedCutoff:p.cutoff,confirmed:true,manual:true},()=>{close();showCatalogNotice('Históricos revisados','Registros antigos elegíveis excluídos. Dados essenciais preservados.');});},'danger']]);
 };
})();
