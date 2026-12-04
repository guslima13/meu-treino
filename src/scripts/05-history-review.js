
function historyCleanupPlan(source,now=new Date()){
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
 next.completedWorkouts=original.filter(w=>{const t=new Date(w.finishedAt||w.startedAt);const wk=w.week||(Number.isFinite(+t)?weeklyDateKey(weeklyStart(t)):null);return !wk||keepWeek(wk);});
 removed.workouts=original.length-next.completedWorkouts.length;
 const count=Object.values(removed).reduce((a,b)=>a+b,0);
 const bytes=Math.max(0,new TextEncoder().encode(JSON.stringify(source)).length-new TextEncoder().encode(JSON.stringify(next)).length);
 return {candidate:next,cutoff:localHistoryDate(cutoff),removed,count,estimatedBytes:bytes};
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
  const msg='Serão removidos registros de semanas inteiramente anteriores a '+preview.cutoff.split('-').reverse().join('/')+': '+preview.removed.workouts+' treino(s), '+preview.removed.checkWeeks+' semana(s) de marcações, '+preview.removed.planWeeks+' semana(s) de planejamento e '+preview.removed.sessions+' sessão(ões), incluindo fichas arquivadas. Redução estimada dos dados: '+(preview.estimatedBytes/1024).toLocaleString('pt-BR',{maximumFractionDigits:1})+' KiB (não é garantia de espaço liberado). Recomendamos exportar um backup antes de continuar. Fichas, exercícios, atributos e histórico de cargas serão preservados.';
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
