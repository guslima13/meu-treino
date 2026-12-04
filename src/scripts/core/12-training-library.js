// ========================================
// MENU IMPORTAR / EXPORTAR
// ========================================

function libraryMissing(ex,source=state){
 const missing=[]; const master=source.exerciseCatalog||[];
 for(const k of ['muscle','equipment','execution','grip']){const v=comparisonKey(ex[k]);if(v&&v!=='-'&&!(source.catalogs[k]||[]).some(x=>comparisonKey(x)===v)&&!master.some(x=>comparisonKey(x[k])===v))missing.push(k);}
 if(!master.some(x=>exerciseVariationSignature(x)===exerciseVariationSignature(ex)||Array.isArray((source.editRollback||source.buildRollback)?.cardCatalogDrafts)&&x.id===ex.id)&&!missing.length)missing.push('exercise');
 return missing;
}
function libraryExerciseWarning(ex,i){const m=libraryMissing(ex);if(!m.length)return '';return `<div class="library-warning">${m.includes('exercise')?'Exercício excluído do catálogo':m.map(k=>esc(catalogLabels[k]||k)+(['execution','grip'].includes(k)?' excluída: ':' excluído: ')+esc(ex[k])).join(' · ')} <button class="btn" ${hasWorkoutInProgress()?'disabled':''} onclick="${m.includes('exercise')?'replaceExercise':'editExercise'}(${i})">${m.includes('exercise')?'Substituir exercício':'Substituir atributo'}</button></div>`;}
function libraryDate(){return new Date().toLocaleDateString('pt-BR');}
function libraryDayNumber(value){const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value||'');if(!m)return NaN;const d=new Date(Date.UTC(+m[3],+m[2]-1,+m[1]));return d.getUTCDate()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCFullYear()===+m[3]?d.getTime()/86400000:NaN;}
function libraryEnsurePeriods(t,current){if(!Array.isArray(t.periods)){t.periods=[{start:t.created,end:current?null:t.archived}];}if(!t.periods.length||t.periods.some((p,i)=>!p||!Number.isFinite(libraryDayNumber(p.start))||(p.end==null?(!current||i!==t.periods.length-1):(!Number.isFinite(libraryDayNumber(p.end))||libraryDayNumber(p.end)<libraryDayNumber(p.start)))))throw Error('Períodos de utilização inválidos');if(current&&t.periods[t.periods.length-1].end!=null)throw Error('Período atual inválido');}
function libraryPeriodExactDays(p){if(Number.isFinite(p.startAt)&&(p.end==null||Number.isFinite(p.endAt)))return Math.max(0,((p.end==null?Date.now():p.endAt)-p.startAt)/86400000);return Math.max(0,libraryDayNumber(p.end||libraryDate())-libraryDayNumber(p.start));}
function libraryPeriodDays(p){return Math.floor(libraryPeriodExactDays(p));}
function libraryDaysLabel(n){return n+' '+(n===1?'dia':'dias');}
function libraryPeriodsHtml(t,current){const periods=t.periods,visible=periods.filter(p=>libraryPeriodDays(p)>=1);return `<div class="library-periods">${visible.length?`<small>${current&&visible.length===1&&visible[0].end==null?'Período atual':'Períodos de utilização'}</small>`:''}${visible.map(p=>`<div class="library-period-row"><span>${esc(p.start)} – ${p.end?esc(p.end):'Hoje'}</span><b>${libraryDaysLabel(libraryPeriodDays(p))}</b></div>`).join('')}<div class="library-period-row library-period-total"><span>Tempo total de utilização</span><b>${libraryDaysLabel(Math.floor(periods.reduce((sum,p)=>sum+libraryPeriodExactDays(p),0)))}</b></div></div>`;}
function librarySnapshot(source=state,selectedDay=day){return structuredClone({workouts:source.workouts,checks:source.checks,notes:source.notes,weeklyChecks:source.weeklyChecks,sessions:source.sessions,selectedDay});}
function libraryLocked(){return workoutStorageReadBlocked||hasWorkoutInProgress()||!!protectedWorkoutDay()||!!state.buildMode||editingWorkout;}
function fichaHasExercises(x=state){return days.some(d=>(x.workouts?.[d]||[]).length>0);}
function fichaComparable(workouts){return days.map(d=>(workouts?.[d]||[]).map(e=>[e.id||'',e.name||'',e.muscle||'',e.equipment||'-',e.execution||'-',e.grip||'-',Number(e.sets)||1,e.note||'',Array.from({length:Number(e.sets)||1},(_,j)=>String(e.loads?.[j]??''))]));}
function fichaBuildChanged(x=state){return fichaHasExercises(x)||cardDrafts120(x).some(e=>{const m=x.exerciseCatalog.find(v=>v.id===e.id);return m&&!eq(catalogExerciseFields(e),catalogExerciseFields(m));});}
function fichaEditingChanged(x=state){return !!x.editRollback&&(!eq(fichaComparable(x.workouts),fichaComparable(x.editRollback.snapshot.workouts))||cardDrafts120(x).some(e=>{const m=x.exerciseCatalog.find(v=>v.id===e.id);return m&&!eq(catalogExerciseFields(e),catalogExerciseFields(m));}));}
function lastExerciseProtected(d=day){return !!editingWorkout&&!state.buildMode&&(state.workouts[d]||[]).length<=1;}
function validEditedDays(x=state){return days.every(d=>!(x.editRollback?.snapshot?.workouts?.[d]||[]).length||(x.workouts[d]||[]).length>0);}
function syncFichaModeButtons(){const building=!!state.buildMode, changed=building?fichaBuildChanged():fichaEditingChanged();const left=document.getElementById(building?'buildCancelBtn':'editWorkoutCancelBtn'),right=document.getElementById(building?'buildFinishBtn':'editWorkoutFinishBtn');if(building||editingWorkout){left.querySelector('.workout-label').textContent=changed?'CANCELAR':'SAIR';right.querySelector('.workout-label').textContent='SALVAR';right.disabled=!changed||!fichaHasExercises()||(!building&&!validEditedDays())||!!unsaved110||workoutStorageReadBlocked||tabConflict;}const hint=document.getElementById('emptyBuildHint');if(hint)hint.hidden=!building||fichaHasExercises();}
function prepareBeginEditing(x,selectedDay){
 if(x.buildMode||x.editRollback||Object.values(x.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status)||actionDeadline(s)>Date.now()))throw Error('Edição indisponível');
 recordWeeklyPlan(x);x.editRollback={snapshot:librarySnapshot(x,selectedDay),catalog:structuredClone(x.exerciseCatalog),catalogs:structuredClone(x.catalogs),identity:structuredClone(x.exerciseIdentity),empty:!!x.emptyNewLibrary,cardCatalogDrafts:[]};
 return x;
}
function auditFichaMode(action,confirmedLoss=false){return globalThis.MeuTreinoWorkoutUI?.route('fichaMode',{action,confirmed:true,confirmedLoss,selectedDay:day},()=>{day=days.includes(state.selectedDay)?state.selectedDay:day;if(action==='begin-edit'){closeBackupMenu();window.scrollTo(0,0);}else{hideUndo();exerciseCollapseOverrides.clear();if(action.endsWith('build'))closeBackupMenu();renderAllCatalogLists();refreshAllStyledSelects();}auditRenderNavigation();});}
function beginWorkoutEditing(){if(protectedWorkoutDay())return;if(workoutStorageReadBlocked){showWorkoutStorageReadWarning();return;}if(hasWorkoutInProgress()){ruleBusy();return;}if(state.buildMode)return;if(editingWorkout)return;if(auditFichaMode('begin-edit'))return;prepareBeginEditing(state,day);editingWorkout=true;if(!save()){editingWorkout=!!state.editRollback;return;}closeBackupMenu();render();window.scrollTo(0,0);persistUiState();}
function clearFichaUndo110(){const id=state.trainingLibrary.current.id;const keep=undoHistory.filter(e=>e.before&&e.after&&eq(e.before.workouts,e.after.workouts)&&eq(e.before.weeklyChecks,e.after.weeklyChecks)&&eq(e.before.sessions,e.after.sessions)&&(!eq(e.before.exerciseCatalog,e.after.exerciseCatalog)||!eq(e.before.catalogs,e.after.catalogs)||!eq(e.before.equipmentPrepositions,e.after.equipmentPrepositions)));for(const e of keep){e.before.library=id;e.after.library=id;}undoHistory.splice(0,undoHistory.length,...keep);pendingUndoEntry=null;persistUndoHistory();hideUndo();}
function prepareConcludeEditing(x,confirmedLoss=false){
 if(!x.editRollback||!fichaEditingChanged(x)||!fichaHasExercises(x)||!validEditedDays(x))throw Error('Edição indisponível');
 const ids=new Set(Object.values(x.workouts).flat().map(e=>e.id));
 if(!confirmedLoss&&(x.futureAdjustments||[]).some(t=>t.ficha===x.trainingLibrary.current.id&&t.exerciseId!==null&&!ids.has(t.exerciseId)))throw Error('Confirmação de exclusão de ajustes obrigatória');
 const conflict=commitCardDrafts120(x);if(conflict)throw Error('registration:'+conflict);
 delete x.editRollback;return x;
}
function concludeWorkoutEditing(confirmedLoss=false){if(!editingWorkout||!fichaEditingChanged()||!fichaHasExercises()||!validEditedDays()||unsaved110||tabConflict||workoutStorageReadBlocked)return;const nextIds=new Set(Object.values(state.workouts).flat().map(e=>e.id));const lost=(state.futureAdjustments||[]).filter(t=>t.ficha===state.trainingLibrary.current.id&&t.exerciseId!==null&&!nextIds.has(t.exerciseId));if(lost.length&&!confirmedLoss){ruleConfirm('Excluir ajustes futuros','Ao salvar esta ficha, '+lost.length+' ajuste(s) vinculado(s) aos exercícios retirados serão excluídos definitivamente.',()=>concludeWorkoutEditing(true));return;}if(auditFichaMode('finish-edit',confirmedLoss))return;try{prepareConcludeEditing(state,confirmedLoss);}catch(e){if(e.message.startsWith('registration:'))variationCollision(e.message.slice(13));else return;return;}editingWorkout=false;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();renderAllCatalogLists();refreshAllStyledSelects();render();}
function cancelWorkoutEditing(){if(!editingWorkout||!state.editRollback)return;if(!fichaEditingChanged()){exitUnchangedEditing();return;}ruleConfirm('Cancelar edição','Ao cancelar a edição, as alterações realizadas na ficha e pelo card serão descartadas. As alterações realizadas diretamente no Cadastro geral serão preservadas.',restoreWorkoutEditing);}
function prepareExitUnchangedEditing(x){if(!x.editRollback||fichaEditingChanged(x))throw Error('Edição alterada');delete x.editRollback;return x;}
function exitUnchangedEditing(){if(!state.editRollback||fichaEditingChanged())return;if(auditFichaMode('exit-edit'))return;const next=structuredClone(state);delete next.editRollback;editingWorkout=false;state=next;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();render();}
function prepareRestoreEditing(source){
 const r=source.editRollback;if(!r)throw Error('Cópia da edição indisponível');
 const next=structuredClone(source),original=Object.values(r.snapshot.workouts).flat(),restore=Array.isArray(r.cardCatalogDrafts)?[]:restoreArchivedCatalog110(next,r.snapshot.workouts);for(const e of restore){for(const [sig,id] of Object.entries(next.exerciseIdentity.retired||{}))if(id===e.id&&sig===exerciseVariationSignature(e))delete next.exerciseIdentity.retired[sig];}for(const e of original)for(const k of ['muscle','equipment','execution','grip'])if(e[k]&&e[k]!=='-'&&!next.catalogs[k].some(v=>comparisonKey(v)===comparisonKey(e[k])))next.catalogs[k].push(e[k]);Object.assign(next,structuredClone(r.snapshot));if(!Array.isArray(r.cardCatalogDrafts))syncRestoredWorkouts110(next);if(r.empty)next.emptyNewLibrary=true;else delete next.emptyNewLibrary;delete next.editRollback;return next;
}
function restoreWorkoutEditing(){if(!state.editRollback)return;if(auditFichaMode('cancel-edit'))return;const next=prepareRestoreEditing(state);editingWorkout=false;state=next;day=days.includes(next.selectedDay)?next.selectedDay:day;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();renderAllCatalogLists();refreshAllStyledSelects();render();}
function openDataBackup(){updateLastBackupExport();document.getElementById("chooseImportBtn").disabled=!!unsaved110||!!protectedWorkoutDay()||hasWorkoutInProgress()||!!state.buildMode||editingWorkout;document.getElementById("dataBackupMenu").hidden=false;}
function resetLibraryProgress(next){next.checks={};next.weeklyChecks={};next.sessions={};next.todayNoticeDismissedDate=null;next.todayNoticeResumeAt=null;}
function showEmptyBuildConfirmation(){
 document.getElementById('ruleConfirmation')?.remove();
 const overlay=document.createElement('div');overlay.id='ruleConfirmation';overlay.className='confirm-backdrop';overlay.style.zIndex='99999';
 const panel=document.createElement('section');panel.className='confirm-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
 const h=document.createElement('h2');h.textContent='Concluir construção';
 const p=document.createElement('p');p.textContent='Nenhum exercício foi adicionado à ficha de treino.';
 const row=document.createElement('div');row.className='confirm-actions';
 for(const [label,fn] of [['Voltar',()=>{}],['Concluir',()=>concludeBuild(true)]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='btn'+(label==='Concluir'?' primary':'');b.onclick=()=>{overlay.remove();fn();};row.append(b);}
 panel.append(h,p,row);overlay.append(panel);document.body.append(overlay);
}
function requestCancelBuild(){
 if(!state.buildMode||workoutStorageReadBlocked)return;
 if(!fichaBuildChanged()){cancelBuild();return;}
 ruleConfirm('Cancelar construção','Ao cancelar a construção, as alterações realizadas na ficha e pelo card serão descartadas. As alterações realizadas diretamente no Cadastro geral serão preservadas.',()=>cancelBuild());
}
function prepareCancelBuild(source){
 const r=source.buildRollback;if(!source.buildMode||!r||r.draftId!==source.trainingLibrary.current.id)throw Error('Cópia da ficha anterior indisponível');
 const next=structuredClone(source),l=next.trainingLibrary;
 l.archived=l.archived.filter(t=>t.id!==r.current.id);l.current=structuredClone(r.current);l.next=r.nextId;
 // O catálogo é independente; restaurar apenas vínculos da ficha anterior.
 const original=Object.values(r.snapshot.workouts).flat(),originalIds=new Set(original.map(e=>e.id));
 const restore=Array.isArray(r.cardCatalogDrafts)?[]:restoreArchivedCatalog110(next,r.snapshot.workouts);
 for(const e of restore){const sig=exerciseVariationSignature(e);if(next.exerciseIdentity.retired?.[sig]===e.id)delete next.exerciseIdentity.retired[sig];for(const k of ['muscle','equipment','execution','grip'])if(e[k]&&e[k]!=='-'&&!next.catalogs[k].some(v=>comparisonKey(v)===comparisonKey(e[k])))next.catalogs[k].push(e[k]);}
 Object.assign(next,structuredClone(r.snapshot));if(!Array.isArray(r.cardCatalogDrafts))syncRestoredWorkouts110(next);next.todayNoticeDismissedDate=r.todayNoticeDismissedDate;next.todayNoticeResumeAt=r.todayNoticeResumeAt;
 if(r.emptyNewLibrary)next.emptyNewLibrary=true;else delete next.emptyNewLibrary;
 next.buildMode=false;delete next.buildRollback;
 // Legacy rendering creates empty check arrays for the restored ficha.
 // Materialize them on the candidate before saving, preserving existing marks.
 for(const d of days)(next.workouts[d]||[]).forEach((_,i)=>checksFor(d,i,next));
 return next;
}
function cancelBuild(){
 if(!state.buildMode||workoutStorageReadBlocked)return;
 if(auditFichaMode('cancel-build'))return;
 let next;try{next=prepareCancelBuild(state);}catch(e){showCatalogNotice('Cancelar construção','Não foi encontrada a cópia da ficha anterior. Nenhum dado foi alterado.');return;}
 if(commitLibrary(next,true,true)){closeBackupMenu();renderAllCatalogLists();refreshAllStyledSelects();render();}
}
function eligibleReturn111(x,archivedId){
 const r=x.sameDayReturn;
 return !!r&&!clockUnsafe110()&&r.date===localDateKey()&&r.week===weekKey()&&Date.now()>=r.createdAt&&Date.now()<r.expiresAt&&r.newId===x.trainingLibrary.current.id&&r.previousId===archivedId;
}
function rememberReturn111(x){
 const r=x.buildRollback;delete x.sameDayReturn;
 if(!r||clockUnsafe110()||!x.trainingLibrary.archived.some(t=>t.id===r.current.id))return;
 const now=new Date(),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 x.sameDayReturn={previousId:r.current.id,newId:x.trainingLibrary.current.id,date:localDateKey(now),week:weekKey(),createdAt:now.getTime(),expiresAt:end.getTime()};
}
function restoreReturn111(x,snapshot){
 const wk=weekKey();
 x.weeklyChecks={[wk]:structuredClone(snapshot.weeklyChecks?.[wk]||{})};
 x.sessions=Object.fromEntries(Object.entries(snapshot.sessions||{}).filter(([d,v])=>days.includes(d)&&v.week===wk&&v.status==='finished').map(([d,v])=>[d,structuredClone(v)]));
 // Old compatibility field must not revive marks from earlier weeks.
 x.checks=structuredClone(x.weeklyChecks[wk]);
}
function prepareConcludeBuild(source){
 if(!source.buildMode||!fichaHasExercises(source))throw Error('Construção indisponível');
 const next=structuredClone(source);const r=next.buildRollback;if(!r)throw Error('Cópia da ficha anterior indisponível');const conflict=commitCardDrafts120(next);if(conflict)throw Error('registration:'+conflict);const l=next.trainingLibrary;if(!r.emptyNewLibrary||fichaHasExercises(r.snapshot)){const previous=structuredClone(r.current),today=libraryDate(),now=Date.now(),period=previous.periods[previous.periods.length-1];period.end=today;period.endAt=now;l.archived=l.archived.filter(t=>t.id!==previous.id);l.archived.unshift({...previous,archived:today,snapshot:structuredClone(r.snapshot)});}rememberReturn111(next);next.buildMode=false;delete next.buildRollback;delete next.emptyNewLibrary;resetLibraryProgress(next);next.trainingLibrary.current.periods=[{start:libraryDate(),end:null,startAt:Date.now()}];return next;
}
function concludeBuild(confirmed=false){if(!state.buildMode||workoutStorageReadBlocked)return;if(!fichaHasExercises()||unsaved110||tabConflict)return;if(auditFichaMode('finish-build'))return;let next;try{next=prepareConcludeBuild(state);}catch(e){if(e.message.startsWith('registration:'))variationCollision(e.message.slice(13));return;}if(commitLibrary(next,false,true)){closeBackupMenu();render();}}
function libraryIcon(type){const paths={rename:'<path d="m4 16 4 4 12-12-4-4L4 16v4h4"/>',view:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',delete:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',activate:'<path d="M3 12a9 9 0 1 1 3 7M3 5v7h7"/>'};return `<svg class="library-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[type]}</svg>`;}
let libraryTab="current";
function setLibraryTab(tab){libraryTab=tab;renderTrainingLibrary();}
function renderTrainingLibrary(){const l=state.trainingLibrary,locked=libraryLocked(),dis=locked?'disabled':'';const card=(t,current)=>`<div class="library-card ${current?'library-current':''}"><small class="library-status">${current?(state.buildMode?'TREINO EM CONSTRUÇÃO':'TREINO ATUAL'):'ARQUIVADO'}</small><strong>${esc(t.name)}</strong><small>Criado em ${esc(t.created)}</small>${current?'':`<small>Arquivado em ${esc(t.archived)}</small>`}${current&&state.buildMode?`<small>${Object.values(state.workouts).flat().length} ${Object.values(state.workouts).flat().length===1?'exercício cadastrado':'exercícios cadastrados'}</small>`:libraryPeriodsHtml(t,current)}<div class="library-actions"><button class="btn" ${protectedWorkoutDay()?'disabled':''} onclick="renameLibrary(${Number(t.id)})">${libraryIcon('rename')}Renomear</button><button class="btn" onclick="viewLibrary(${Number(t.id)})">${libraryIcon('view')}Visualizar</button>${current?'':`<button class="btn library-delete" ${dis} onclick="requestLibrary('delete',${Number(t.id)})">${libraryIcon('delete')}Excluir</button>`}</div>${current?'':`<button class="btn library-activate" ${dis} onclick="requestLibrary('activate',${Number(t.id)})">${libraryIcon('activate')}<span class="workout-label">DEFINIR COMO TREINO ATUAL</span></button>`}</div>`;
 for(const [id,tab] of [['libraryCurrentTab','current'],['libraryHistoryTab','history']]){const b=document.getElementById(id);b.setAttribute('aria-pressed',String(libraryTab===tab));}
 const warning=locked&&!state.buildMode&&!editingWorkout?'<div class="library-card library-warning">TREINO EM ANDAMENTO OU ARMAZENAMENTO BLOQUEADO<br>Finalize o treino atual para criar ou trocar sua ficha de treino.</div>':'';
 const content=libraryTab==='current'?(state.emptyNewLibrary&&!Object.values(state.workouts).some(a=>a.length)&&!state.buildMode?'<p class="summary-page-intro">Nenhum treino cadastrado.</p>':card(l.current,true))+(state.buildMode?`<div class="workout-btn start active build-status library-build-status" role="status"><svg class="build-hammer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 12-8.4 8.4a2 2 0 0 1-2.8-2.8L12 9"/><path d="m18 15 4-4-3-3-2 2-3-3 2-2-3-3-4 4 3 3-1 1 3 3 1-1z"/></svg><span class="workout-label">NOVO TREINO EM CONSTRUÇÃO</span></div>`:editingWorkout?`<div class="workout-btn start active build-status library-build-status editing-status" role="status"><svg class="build-hammer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5L9 20l-6 1 1-6L16 3zM13 6l5 5"/></svg><span class="workout-label">EDIÇÃO EM ANDAMENTO</span></div>`:`<div class="library-mode-actions"><button type="button" class="workout-btn start library-build-new library-edit-current" ${dis} onclick="beginWorkoutEditing()"><svg class="build-hammer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5L9 20l-6 1 1-6L16 3zM13 6l5 5"/></svg><span class="workout-label">EDITAR TREINO</span></button><button type="button" class="workout-btn start library-build-new" ${dis} onclick="requestLibrary('new')"><svg class="build-hammer" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 12-8.4 8.4a2 2 0 0 1-2.8-2.8L12 9"/><path d="m18 15 4-4-3-3-2 2-3-3 2-2-3-3-4 4 3 3-1 1 3 3 1-1z"/></svg><span class="workout-label">NOVO TREINO</span></button></div>`):([...l.archived].sort((a,b)=>libraryDayNumber(b.archived)-libraryDayNumber(a.archived)).map(t=>card(t,false)).join('')||'<p class="summary-page-intro">Nenhum treino arquivado.</p>');
 document.getElementById('trainingLibrary').innerHTML=warning+content;document.getElementById('chooseImportBtn').disabled=!!protectedWorkoutDay()||hasWorkoutInProgress()||!!state.buildMode||editingWorkout;
}
function openBackupMenu(){libraryTab="current";renderTrainingLibrary();const p=document.getElementById('backupMenuConfirm');p.hidden=false;p.scrollTop=0;document.body.classList.add('summary-page-open');}
function closeBackupMenu(){document.getElementById('backupMenuConfirm').hidden=true;document.body.classList.remove('summary-page-open');}
let libraryPending=null;
function catalogMaster110(x,e){return x.exerciseCatalog.find(m=>m.id===e.id&&exerciseNameKey(m)===exerciseNameKey(e)&&exerciseAttributeKey(m,'muscle')===exerciseAttributeKey(e,'muscle'))||x.exerciseCatalog.find(m=>exerciseVariationSignature(m)===exerciseVariationSignature(e))||x.exerciseCatalog.find(m=>(m.id===e.id||m.id===historyIdentity(e,x))&&eq(evolutionAttributes(m),evolutionAttributes(e)));}
function restoreArchivedCatalog110(x,workouts){const restored=[];for(const e of Object.values(workouts||{}).flat()){let m=catalogMaster110(x,e);if(!m){m=structuredClone(e);if(!m.id||x.exerciseCatalog.some(a=>a.id===m.id))m.id=identityForNew(m,x);x.exerciseCatalog.push(m);restored.push(m);}for(const k of ['muscle','equipment','execution','grip']){const v=m[k];if(v&&v!=='-'&&!x.catalogs[k].some(a=>comparisonKey(a)===comparisonKey(v)))x.catalogs[k].push(v);}}return restored;}
function syncRestoredWorkouts110(x){for(const e of Object.values(x.workouts).flat()){const m=catalogMaster110(x,e);if(m)for(const k of ['id','name','muscle','equipment','execution','grip'])e[k]=m[k];}}
function missingArchived111(t){
 const ex=Object.values(t?.snapshot?.workouts||{}).flat();
 const categories=[['exercise','Exercícios'],['muscle','Grupos musculares'],['equipment','Equipamentos'],['execution','Execuções'],['grip','Pegadas']];
 const items=Object.fromEntries(categories.map(([k])=>[k,new Map()]));
 for(const e of ex){
  const master=catalogMaster110(state,e),m=master||e;
  if(!master){
   const base=(e.name||'Exercício')+(e.muscle?' ('+e.muscle+')':'');
   const similar=[...ex,...state.exerciseCatalog].some(a=>comparisonKey(a.name)===comparisonKey(e.name)&&comparisonKey(a.muscle)===comparisonKey(e.muscle)&&exerciseVariationSignature(a)!==exerciseVariationSignature(e));
   const details=['equipment','grip','execution'].map(k=>e[k]||'—').join(' · ');
   items.exercise.set(exerciseVariationSignature(e),similar?base+' — '+details:base);
  }
  for(const k of ['muscle','equipment','execution','grip'])if(m[k]&&m[k]!=='-'&&!state.catalogs[k].some(v=>comparisonKey(v)===comparisonKey(m[k])))items[k].set(comparisonKey(m[k]),m[k]);
 }
 return categories.map(([key,label])=>({label,names:[...items[key].values()]})).filter(g=>g.names.length);
}
function requestLibrary(action,id){if(protectedWorkoutDay())return;
 if(hasWorkoutInProgress()){ruleBusy();return;}if(libraryLocked())return;
 libraryPending={action,id};
 document.getElementById('libraryConfirm').classList.toggle('dialog-destructive',action==='delete');
 const title=document.getElementById('libraryConfirmTitle'),text=document.getElementById('libraryConfirmText');
 const details=document.getElementById('libraryRestoreDetails'),after=document.getElementById('libraryRestoreAfter');
 details.replaceChildren();details.hidden=true;after.hidden=true;document.getElementById('libraryConfirm').dataset.restore='false';
 title.textContent=action==='new'?'Novo treino':action==='activate'?'Definir como treino atual':'Excluir ficha de treino';
 text.textContent=action==='new'?'Ao salvar um novo treino, a ficha atual será arquivada e poderá ser reativada posteriormente.':action==='activate'?'O treino anterior será arquivado e a ficha selecionada voltará à tela principal.':'Esta ficha será excluída permanentemente.\n\nSeus registros de treinos realizados e de evolução serão preservados. As anotações de Ajustes futuros desta ficha também serão excluídas.';
 if(action==='activate'){
  const missing=missingArchived111(state.trainingLibrary.archived.find(t=>t.id===id));
  if(missing.length){
   title.textContent='Reativar ficha de treino';text.textContent='Esta ficha contém informações que foram excluídas do cadastro geral.';
   const heading=document.createElement('div');heading.className='restore-heading';heading.textContent='INFORMAÇÕES A RESTAURAR';details.append(heading);
   for(const group of missing){const section=document.createElement('div');section.className='restore-group';const h=document.createElement('strong');h.textContent=group.label+' ('+group.names.length+')';section.append(h);for(const name of group.names){const line=document.createElement('div');line.textContent=name;section.append(line);}details.append(section);}
   details.hidden=false;details.scrollTop=0;after.hidden=false;document.getElementById('libraryConfirm').dataset.restore='true';
  }
 }
 document.getElementById('libraryConfirm').hidden=false;
}
function closeLibraryConfirm(){libraryPending=null;document.getElementById('libraryConfirm').hidden=true;}
function prepareLibraryCommit(previous,next,restoringPrevious=false){
 if(!restoringPrevious&&duplicateLinks(next.workouts).length)throw Error('duplicate-links');
 const conflict=!restoringPrevious&&registrationChangeConflict(previous.exerciseCatalog||[],next.exerciseCatalog||[]);
 if(conflict)throw Error('registration:'+conflict);
 reconcileIdentities(next);
 if(!restoringPrevious&&duplicateLinks(next.workouts).length)throw Error('duplicate-links');
 return next;
}
function commitLibrary(next,restoringPrevious=false,keepCatalogUndo=false){
 if(workoutStorageReadBlocked)return false;const previous=state;
 try{prepareLibraryCommit(previous,next,restoringPrevious);}catch(e){if(e.message==='duplicate-links')showCatalogNotice('Exercícios vinculados mais de uma vez','A ficha possui vínculos duplicados e não pode ser ativada. Nenhum dado foi alterado.');else if(e.message.startsWith('registration:'))variationCollision(e.message.slice(13));else throw e;return false;}
 state=next;day=days.includes(next.selectedDay)?next.selectedDay:days[0];if(!save()){state=previous;return false;}
 if(previous.trainingLibrary?.current?.id!==state.trainingLibrary?.current?.id)resetWeeklyFichaSelection();
 if(keepCatalogUndo)clearFichaUndo110();else{undoHistory.length=0;pendingUndoEntry=null;persistUndoHistory();hideUndo();}exerciseCollapseOverrides.clear();render();renderTrainingLibrary();return true;
}
// Candidate preparation retains the current ficha snapshot and archived periods.
function prepareLibraryAction(source,p,selectedDay){
 if(!p||!['new','activate','delete'].includes(p.action)||source.buildMode||source.editRollback||Object.values(source.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status)||actionDeadline(s)>Date.now())||clockUnsafe110())throw Error('Ficha indisponível');
 recordWeeklyPlan(source);const next=structuredClone(source),l=next.trainingLibrary;const idx=l.archived.findIndex(t=>t.id===p.id);if(p.action==='delete'){if(idx<0)throw Error('Ficha arquivada não encontrada');l.archived.splice(idx,1);if(next.sameDayReturn?.previousId===p.id)delete next.sameDayReturn;}else{if(p.action==='activate'&&idx<0)throw Error('Ficha arquivada não encontrada');const returnEligible=p.action==='activate'&&eligibleReturn111(next,p.id);const target=p.action==='activate'?l.archived.splice(idx,1)[0]:null;const today=libraryDate(),now=Date.now();if(p.action==='new'){next.buildRollback={draftId:l.next,current:structuredClone(l.current),nextId:l.next,catalog:structuredClone(next.exerciseCatalog),emptyNewLibrary:!!next.emptyNewLibrary,cardCatalogDrafts:[],snapshot:librarySnapshot(source,selectedDay),todayNoticeDismissedDate:next.todayNoticeDismissedDate??null,todayNoticeResumeAt:next.todayNoticeResumeAt??null};}l.current.periods[l.current.periods.length-1].end=today;l.current.periods[l.current.periods.length-1].endAt=now;if(p.action!=='new'&&(!next.emptyNewLibrary||Object.values(next.workouts).some(a=>a.length)))l.archived.unshift({...l.current,archived:today,snapshot:librarySnapshot(source,selectedDay)});delete next.emptyNewLibrary;if(target){const {snapshot,archived,...meta}=target;l.current=meta;l.current.periods.push({start:today,end:null,startAt:now});if(!returnEligible)l.current.planningCycle=l.current.periods.length;Object.assign(next,snapshot);resetLibraryProgress(next);if(returnEligible)restoreReturn111(next,snapshot);delete next.sameDayReturn;restoreArchivedCatalog110(next,next.workouts);for(const ex of Object.values(next.workouts).flat()){const master=catalogMaster110(next,ex);if(master)for(const k of ['id','name','muscle','equipment','execution','grip'])ex[k]=master[k];}}else{next.buildMode=true;const id=l.next++;l.current={id,name:'Treino '+String(id).padStart(2,'0'),created:today,planningCycle:1,periods:[{start:today,end:null,startAt:now}]};Object.assign(next,{workouts:Object.fromEntries(days.map(d=>[d,[]])),checks:{},notes:{},weeklyChecks:{},sessions:{},selectedDay});resetLibraryProgress(next);}}
 // Rendering the legacy ficha initializes missing idle sessions. Do the same
 // before committing the candidate, without modifying any existing session.
 if(p.action==='new'||p.action==='activate')for(const d of days)if(!next.sessions?.[d])getWorkoutStatusForDay(d,next);
 return next;
}
function confirmLibraryAction(){if(protectedWorkoutDay())return;const p=libraryPending;closeLibraryConfirm();if(!p)return;if(hasWorkoutInProgress()){ruleBusy();return;}if(libraryLocked())return;if(globalThis.MeuTreinoWorkoutUI?.route('libraryAction',{action:p.action,id:p.id??null,confirmed:true,selectedDay:day}))return;let next;try{next=prepareLibraryAction(state,p,day);}catch(e){return;}if(commitLibrary(next)&&p.action!=='delete'){setLibraryTab('current');document.getElementById('backupMenuConfirm').scrollTop=0;if(p.action==='new'){closeBackupMenu();persistUiState();}}}

let libraryRenameId=null,libraryViewId=null;
function renameLibrary(id){if(protectedWorkoutDay())return;if(workoutStorageReadBlocked)return;const l=state.trainingLibrary,t=[l.current,...l.archived].find(x=>x.id===id);if(!t)return;libraryRenameId=id;const input=document.getElementById('libraryRenameInput');input.value=t.name;document.getElementById('libraryRename').hidden=false;input.focus();input.select();auditRememberForm('libraryRenameForm');}
function closeLibraryRename(){libraryRenameId=null;document.getElementById('libraryRename').hidden=true;}
function prepareRenameFicha(x,id,name){if(typeof name!=='string'||!name.trim()||name.trim().length>100||Object.values(x.sessions||{}).some(s=>actionDeadline(s)>Date.now()))throw Error('Nome ou ficha indisponível');const t=[x.trainingLibrary.current,...x.trainingLibrary.archived].find(t=>t.id===id);if(!t)throw Error('Ficha não encontrada');t.name=name.trim();return x;}
document.getElementById('libraryRenameForm').addEventListener('submit',e=>{e.preventDefault();if(protectedWorkoutDay()||workoutStorageReadBlocked||libraryRenameId===null)return;const name=document.getElementById('libraryRenameInput').value.trim();if(!name)return;if(globalThis.MeuTreinoWorkoutUI?.route('renameFicha',{id:libraryRenameId,name,selectedDay:day},()=>{hideUndo();renderTrainingLibrary();closeLibraryRename();}))return;const next=structuredClone(state);try{prepareRenameFicha(next,libraryRenameId,name);}catch(_){return;}if(commitLibrary(next))closeLibraryRename();});
function viewLibrary(id){libraryViewId=id;document.getElementById('libraryView').hidden=false;renderLibraryView(0);}
function closeLibraryView(){libraryViewId=null;document.getElementById('libraryView').hidden=true;}
function renderLibraryView(index){const l=state.trainingLibrary,t=[l.current,...l.archived].find(x=>x.id===libraryViewId);if(!t){closeLibraryView();return;}const workouts=t.id===l.current.id?state.workouts:t.snapshot.workouts;document.getElementById('libraryViewName').textContent=t.name;document.getElementById('libraryViewDate').textContent='Criado em '+t.created;document.getElementById('libraryViewDays').innerHTML=days.map((d,i)=>`<button class="btn ${i===index?'primary':''}" onclick="renderLibraryView(${i})" aria-pressed="${i===index}">${esc(d.slice(0,3))}</button>`).join('');document.getElementById('libraryViewDay').textContent=days[index];const list=workouts[days[index]]||[];document.getElementById('libraryViewList').scrollTop=0;document.getElementById('libraryViewList').innerHTML=list.map((ex,i)=>`<div class="library-view-row"><strong>${i+1}. ${esc(ex.name||'Exercício')}</strong><small>${esc(ex.muscle||'')} · ${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}${ex.equipment?' · '+esc(ex.equipment):''}</small></div>`).join('')||'<p>Nenhum exercício cadastrado neste dia.</p>';}
for(const [id,close] of [['libraryRename',closeLibraryRename],['libraryView',closeLibraryView]])document.getElementById(id).addEventListener('click',e=>{if(e.target.id===id)close();});

