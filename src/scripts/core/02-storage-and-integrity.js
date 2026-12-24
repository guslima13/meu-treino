// ========================================
// CONFIGURAÇÕES E ARMAZENAMENTO
// ========================================

const days=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

let day=null;
// O estado do controle geral é independente para cada dia da semana.
const allExercisesCollapsedByDay=Object.fromEntries(days.map(workoutDay=>[workoutDay,MeuTreinoLocalSettings.safe(localStorage).cards==='closed']));
let allExercisesCollapsed=true;
const exerciseCollapseOverrides=new Map();
let editIndex=null;

// Regras transacionais e de identidade. Os registros históricos permanecem instantâneos.
function newExerciseId(prefix='exercise'){return prefix+'_'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'_'+Math.random().toString(36).slice(2));}
function sameExercise(a,b){return !!a&&!!b&&(a.id&&b.id&&a.id===b.id||exerciseVariationSignature(a)===exerciseVariationSignature(b));}
// Keep historical signatures intact. New registration uses only name, muscle, equipment and execution.
function exerciseNameKey(e){return comparisonKey(e?.name);}
function exerciseAttributeKey(e,k){return comparisonKey(e?.[k]||'-')||'-';}
function exerciseRegistrationConflict(a,b){
 if(exerciseNameKey(a)!==exerciseNameKey(b))return null;
 if(exerciseAttributeKey(a,'muscle')!==exerciseAttributeKey(b,'muscle'))return 'muscle';
 return ['equipment','execution'].every(k=>exerciseAttributeKey(a,k)===exerciseAttributeKey(b,k))?'variation':null;
}
function sameRegistration(a,b){return !!a&&!!b&&exerciseNameKey(a)===exerciseNameKey(b)&&['muscle','equipment','execution'].every(k=>exerciseAttributeKey(a,k)===exerciseAttributeKey(b,k));}
function registrationConflictIn(list,e,old=null){
 let result=null;
 for(const other of list){
  if(old&&sameExercise(other,old))continue;
  const kind=exerciseRegistrationConflict(other,e);
  if(!kind)continue;
  // Existing legacy entries remain accessible; do not merge or delete their IDs.
  if(old&&sameRegistration(e,old)&&!(exerciseVariationSignature(e)!==exerciseVariationSignature(old)&&exerciseVariationSignature(e)===exerciseVariationSignature(other)))continue;
  if(kind==='muscle')return kind;
  result=kind;
 }
 return result;
}
function registrationCandidates(){return [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat(),...cardDrafts120(state)];}
function duplicateVariation(e,old){return registrationConflictIn(registrationCandidates(),e,old);}
function changedMuscle(old,e){return !!old&&exerciseAttributeKey(old,'muscle')!==exerciseAttributeKey(e,'muscle');}
function muscleCorrectionNameConflict(e,old,list=registrationCandidates()){
 return changedMuscle(old,e)&&list.some(other=>!sameExercise(other,old)&&exerciseNameKey(other)===exerciseNameKey(e));
}
function registrationChangeConflict(before,after){
 for(let i=0;i<after.length;i++)for(let j=i+1;j<after.length;j++){
  const kind=exerciseRegistrationConflict(after[i],after[j]);if(!kind)continue;
  const a=before.find(x=>x.id===after[i].id),b=before.find(x=>x.id===after[j].id);
  if(!a||!b||exerciseRegistrationConflict(a,b)!==kind||!sameRegistration(a,after[i])||!sameRegistration(b,after[j])||(exerciseVariationSignature(after[i])===exerciseVariationSignature(after[j])&&exerciseVariationSignature(a)!==exerciseVariationSignature(b)))return kind;
 }
 return null;
}
function duplicateLinks(workouts){const signatures=new Set(),ids=new Set(),duplicates=[];for(const d of days)for(const e of workouts[d]||[]){const sig=exerciseVariationSignature(e);if(signatures.has(sig)||(e.id&&ids.has(e.id)))duplicates.push({day:d,exercise:e});signatures.add(sig);if(e.id)ids.add(e.id);}return duplicates;}
function weekdayFull(d){return d==='Sábado'?d:d+'-feira';}
function ruleBusy(){showCatalogNotice('Treino em andamento','Finalize o treino atual antes de realizar esta alteração.');}
function variationCollision(kind){if(kind==='muscle')showCatalogNotice('Nome de exercício já cadastrado','Já existe um exercício com esse nome em outro grupo muscular. Diferencie o nome do exercício para continuar.');else showCatalogNotice('Variação já cadastrada','Já existe um exercício com esse nome, grupo muscular, equipamento e execução. A pegada não diferencia variações. Altere o equipamento e/ou a execução.');}
function requestDistinctExerciseName(e,old,onConfirm,onCancel=()=>{},requireUnique=false){
 document.getElementById('distinctExerciseNameDialog')?.remove();
 const overlay=document.createElement('div');overlay.id='distinctExerciseNameDialog';overlay.className='confirm-backdrop';overlay.style.zIndex='99999';
 const panel=document.createElement('section');panel.className='confirm-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','distinctExerciseNameTitle');
 const title=document.createElement('h2');title.id='distinctExerciseNameTitle';title.textContent='Nome de exercício já cadastrado';
 const msg=document.createElement('p');const other=registrationCandidates().find(x=>!sameExercise(x,old)&&(requireUnique?exerciseNameKey(x)===exerciseNameKey(e):exerciseRegistrationConflict(x,e)==='muscle'));
 msg.textContent=requireUnique?'Já existe outro exercício com este nome. Diferencie o nome para corrigir o grupo muscular sem perder o histórico.':'Já existe um exercício com este nome vinculado a outro grupo muscular.';
 const detail=document.createElement('p');detail.textContent='Exercício existente: '+e.name+' — '+(other?.muscle||'Outro grupo muscular')+'. Novo exercício: '+e.name+' — '+(e.muscle||'-')+'.';
 const field=document.createElement('div');field.className='field';const label=document.createElement('label');label.htmlFor='distinctExerciseNameInput';label.textContent='Diferencie o nome para continuar';const input=document.createElement('input');input.id=label.htmlFor;input.type='text';input.value=e.name;input.autocomplete='off';
 const error=document.createElement('p');error.setAttribute('role','alert');error.style.color='var(--danger)';error.hidden=true;
 field.append(label,input,error);
 const row=document.createElement('div');row.className='confirm-actions';const cancel=document.createElement('button');cancel.type='button';cancel.className='btn';cancel.textContent='Cancelar';const confirm=document.createElement('button');confirm.type='button';confirm.className='btn primary';confirm.textContent='Confirmar';
 const close=()=>overlay.remove();
 cancel.onclick=()=>{close();onCancel();};
 const check=()=>{const name=input.value.trim();const conflict=registrationConflictIn(registrationCandidates(),{...e,name},old);let reason='';if(!name||exerciseNameKey({name})===exerciseNameKey(e))reason='Informe um nome diferente.';else if(requireUnique&&muscleCorrectionNameConflict({...e,name},old))reason='Este nome já está cadastrado. Informe um nome diferente.';else if(conflict==='muscle')reason='Este nome também está cadastrado em outro grupo muscular.';else if(conflict)reason='Já existe essa combinação de equipamento e execução para este nome.';error.textContent=reason;error.hidden=!reason;if(reason){input.focus();return;}close();onConfirm(name);};
 confirm.onclick=check;input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();check();}if(event.key==='Escape'){event.preventDefault();cancel.click();}});
 row.append(cancel,confirm);panel.append(title,msg,detail,field,row);overlay.append(panel);document.body.append(overlay);input.focus();input.setSelectionRange(input.value.length,input.value.length);
}
function identityForNew(e,x){const registry=x.exerciseIdentity||={retired:{},aliases:{}};registry.retired||={};const sig=exerciseVariationSignature(e);const old=registry.retired[sig];if(old&&!(x.exerciseCatalog||[]).some(a=>a.id===old)){delete registry.retired[sig];return old;}return newExerciseId();}
function reconcileIdentities(x,migrateCatalog=false){
 const r=x.exerciseIdentity||={};r.retired||={};r.aliases||={};
 const map=new Map(),used=new Set();
 for(const e of x.exerciseCatalog||[]){const sig=exerciseVariationSignature(e);if(map.has(sig)){if(e.id&&e.id!==map.get(sig).id)r.aliases[e.id]=map.get(sig).id;e.id=map.get(sig).id;continue;}let id=e.id;if(!id||used.has(id))id=r.retired[sig]&&!used.has(r.retired[sig])?r.retired[sig]:newExerciseId();e.id=id;used.add(id);map.set(sig,e);}
 // Legacy duplicate catalog entries are retained, not silently erased. New links are checked separately.
 for(const d of days)for(const e of x.workouts[d]||[]){const sig=exerciseVariationSignature(e);const oldId=e.id;let master=map.get(sig);if(!master&&e.id)master=(x.exerciseCatalog||[]).find(a=>a.id===e.id);if(!master&&migrateCatalog){e.id=e.id&&!used.has(e.id)?e.id:identityForNew(e,x);master=structuredClone(e);x.exerciseCatalog.push(master);map.set(sig,master);used.add(e.id);}if(master){e.id=master.id;if(oldId&&oldId!==e.id&&!used.has(oldId))r.aliases[oldId]=e.id;}else{e.id=e.id||newExerciseId();}}
 // Archived snapshots are never rewritten. Their complete attributes can disambiguate old history IDs.
 const archiveById=new Map();for(const t of x.trainingLibrary?.archived||[])for(const ex of Object.values(t.snapshot?.workouts||{}).flat()){if(!ex.id)continue;const sig=exerciseVariationSignature(ex);if(!archiveById.has(ex.id))archiveById.set(ex.id,new Set());archiveById.get(ex.id).add(sig);}
 // Reconnect records with full identity when possible; old snapshots without two attributes
 // are matched only if unique, never arbitrarily to a different variation.
 for(const w of x.completedWorkouts||[])for(const h of w.exercises||[]){const id=h.exerciseId;if(id&&(used.has(id)||r.aliases[id]))continue;const archiveSigs=archiveById.get(id);const sig=h.variationSignature||(h.execution!==undefined&&h.grip!==undefined?exerciseVariationSignature({name:h.exerciseName,muscle:h.muscle,equipment:h.equipment,execution:h.execution,grip:h.grip}):archiveSigs?.size===1?[...archiveSigs][0]:null);let candidates=sig?(x.exerciseCatalog||[]).filter(e=>exerciseVariationSignature(e)===sig):(x.exerciseCatalog||[]).filter(e=>comparisonKey(e.name)===comparisonKey(h.exerciseName)&&comparisonKey(e.muscle||'-')===comparisonKey(h.muscle||'-')&&comparisonKey(e.equipment||'-')===comparisonKey(h.equipment||'-'));if(id&&candidates.length===1)r.aliases[id]=candidates[0].id;else if(id&&sig&&!r.retired[sig])r.retired[sig]=id;}
 for(const d of days){const session=x.sessions?.[d];if(!isWorkoutOpenStatus(session?.status))continue;session.week||=weeklyDateKey(weeklyStart(new Date(session.startedAt)));session.performedLoads||={};(x.workouts[d]||[]).forEach((e,i)=>{const values=session.performedLoads[e.id]||={};const marks=x.weeklyChecks?.[session.week]?.[d+'_'+i]||[];marks.forEach((done,j)=>{if(done===true&&values[j]===undefined)values[j]=String(e.loads?.[j]??'');});});}
}
function historyIdentity(h,x){const r=x.exerciseIdentity||{};let id=h.exerciseId||h.id;if(id){const visited=new Set();while(r.aliases?.[id]&&!visited.has(id)){visited.add(id);id=r.aliases[id];}return id;}return h.variationSignature||exerciseVariationSignature({name:h.exerciseName,muscle:h.muscle,equipment:h.equipment,execution:h.execution,grip:h.grip});}
function rememberPerformedLoad(e,j,done){const session=state.sessions[day];if(!session||!e)return;session.performedLoads||={};const values=session.performedLoads[e.id]||={};if(done)values[j]=String(e.loads?.[j]??'');else delete values[j];}
function formOriginal(){return catalogEditing||(editIndex===null?(fNameSelect.value!==''?exercisePickerVariants[Number(fNameSelect.value)]:null):state.workouts[day]?.[editIndex]);}
// Consult the registered exercise, not a pending and potentially unconfirmed form change.
function otherRegisteredVariations(source,catalog){
 if(!source||!exerciseNameKey(source))return [];
 const unique=new Map();
 for(const ex of catalog||[]){
  if(exerciseNameKey(ex)!==exerciseNameKey(source)||exerciseAttributeKey(ex,'muscle')!==exerciseAttributeKey(source,'muscle')||sameExercise(ex,source))continue;
  const sig=exerciseVariationSignature(ex);if(!unique.has(sig))unique.set(sig,ex);
 }
 return [...unique.values()].sort((a,b)=>['equipment','execution','grip'].map(k=>String(a[k]||'-').localeCompare(String(b[k]||'-'),'pt-BR')).find(n=>n!==0)||0);
}
function otherVariationSource(){
 // A consulta independe dos modos de edição/construção e dos bloqueios do treino.
 const original=formOriginal();if(!original)return null;
 return (state.exerciseCatalog||[]).find(e=>sameExercise(e,original))||original;
}
function syncOtherVariationsButton(){
 const btn=document.getElementById('otherVariationsBtn'),label=document.getElementById('otherVariationsLabel');
 const source=otherVariationSource(),count=otherRegisteredVariations(source,state.exerciseCatalog).length;
 btn.hidden=!source;btn.disabled=!source||count===0;
 label.textContent='Variações ('+count+')';
 btn.setAttribute('aria-label',count+' outras variações cadastradas');
}
function closeOtherVariations(restoreFocus=true){
 const overlay=document.getElementById('otherVariationsDialog');if(!overlay)return;
 overlay.remove();
 if(restoreFocus&&modal.classList.contains('open'))document.getElementById('otherVariationsBtn')?.focus({preventScroll:true});
}
function openOtherVariations(){
 if(!modal.classList.contains('open'))return;
 const source=otherVariationSource(),variants=otherRegisteredVariations(source,state.exerciseCatalog);
 syncOtherVariationsButton();
 if(!source||!variants.length||document.getElementById('otherVariationsDialog'))return;
 const overlay=document.createElement('div');overlay.id='otherVariationsDialog';overlay.className='confirm-backdrop';
 const panel=document.createElement('section');panel.className='confirm-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','otherVariationsTitle');
 const title=document.createElement('h2');title.id='otherVariationsTitle';title.textContent='OUTRAS VARIAÇÕES';
 const context=document.createElement('p');context.className='other-variations-context';context.textContent=source.name+' · '+(source.muscle||'-');
 const list=document.createElement('div');list.className='other-variations-list';
 for(const ex of variants){
  const item=document.createElement('div');item.className='other-variation-item';
  for(const [key,label] of [['equipment','Equipamento'],['execution','Execução'],['grip','Pegada']]){
   const row=document.createElement('div');row.className='other-variation-field';
   const caption=document.createElement('span');caption.textContent=label;
   const value=document.createElement('b');value.textContent=String(ex[key]||'-');
   row.append(caption,value);item.append(row);
  }
  list.append(item);
 }
 const actions=document.createElement('div');actions.className='confirm-actions';
 const close=document.createElement('button');close.type='button';close.className='btn primary';close.textContent='Fechar';close.onclick=()=>closeOtherVariations();
 overlay.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeOtherVariations();}
  else if(event.key==='Tab'){event.preventDefault();close.focus();}
 });
 actions.append(close);panel.append(title,context,list,actions);overlay.append(panel);document.body.append(overlay);close.focus({preventScroll:true});
}
function readExerciseForm(old){return {...old,id:old.id||identityForNew(old,state),name:String(fName.value).trim(),muscle:fMuscle.value.trim(),equipment:String(editIndex===null?fEquipment.value:fEquipmentEdit.value).trim()||'-',execution:fExecution.value.trim()||'-',grip:fGrip.value.trim()||'-',sets:Math.max(1,Math.min(Math.max(5,Number(old.sets)||1),Math.trunc(Number(fSets.value)||1))),note:fNote.value.trim(),loads:readLoadFields()};}
function variationFields(){return [[fMuscle,'muscle'],[editIndex===null?fEquipment:fEquipmentEdit,'equipment'],[fExecution,'execution'],[fGrip,'grip']];}
function rememberFormAttributes(){window.__acceptedExerciseAttributes=Object.fromEntries(variationFields().map(([f,k])=>[k,f.value]));window.__acceptedExerciseName=fName.value;}
function isMandatoryVariation(old,e){return editIndex===null&&!catalogEditing&&['muscle','equipment','execution'].some(k=>exerciseAttributeKey(e,k)!==exerciseAttributeKey(old,k));}
function openRequestedExerciseVariation(e){
 closeModal();openInfoCatalog();pendingExerciseRename=null;openExerciseVariation(e.name);
 const dialog=document.getElementById('duplicateExerciseDialog');dialog.classList.remove('create-exercise-mode');
 document.getElementById('duplicateExerciseTitle').textContent='Criar variação do exercício';
 document.querySelector('#duplicateExerciseDialog .variation-intro').textContent='Confira os atributos da nova variação. O exercício original será preservado.';
 document.getElementById('saveVariationBtn').textContent='Criar variação';
 for(const [id,k] of [['variationMuscle','muscle'],['variationEquipment','equipment'],['variationExecution','execution'],['variationGrip','grip']]){const el=document.getElementById(id);preserveSelectValue(el,e[k]);el.value=e[k];}refreshAllStyledSelects();
}
function askExerciseVariation(e,mandatory,back,correctionNote=''){
 if(mandatory)ruleConfirm('Criar variação','A alteração deste atributo caracteriza uma nova variação do exercício.\n\nPara preservar o exercício original e seu histórico, é necessário cadastrar uma nova variação.',()=>openRequestedExerciseVariation(e),back);
 else ruleConfirm('Criar variação','Deseja criar uma nova variação deste exercício em vez de alterar seus atributos originais?'+correctionNote,()=>openRequestedExerciseVariation(e),back,['Não','Sim']);
}
function validFormAttributes(old,e,resume){
 if(isMandatoryVariation(old,e)){
  askExerciseVariation(e,false,()=>{for(const [f,k] of variationFields())if(['muscle','equipment','execution'].includes(k)&&exerciseAttributeKey(e,k)!==exerciseAttributeKey(old,k)){preserveSelectValue(f,old[k]||'-');}rememberFormAttributes();refreshAllStyledSelects();});return false;
 }
 if(!variationFields().every(([f,k])=>comparisonKey(f.value||'-')===comparisonKey(window.__acceptedExerciseAttributes?.[k]||'-'))){showCatalogNotice('Editar exercício','Confirme a alteração dos atributos antes de salvar.');return false;}
 if(comparisonKey(e.name)!==comparisonKey(window.__acceptedExerciseName??old.name)){
  askExerciseVariation(e,false,()=>{window.__acceptedExerciseName=fName.value;resume();});return false;
 }
 return true;
}
function installVariationRules(){
 for(const field of [fMuscle,fEquipment,fEquipmentEdit,fExecution,fGrip])field.addEventListener('change',ev=>{
  const old=formOriginal();if(!old||!modal.classList.contains('open'))return;
  const pair=variationFields().find(([f])=>f===field);if(!pair)return;const key=pair[1];const accepted=window.__acceptedExerciseAttributes||{};const prior=accepted[key]??old[key]??'-';if(comparisonKey(prior)===comparisonKey(field.value))return;
  const e=readExerciseForm(old);const revert=()=>{field.value=prior;refreshAllStyledSelects();};
  if(workoutEditProtected()&&findExerciseWorkoutDay(old)!=='-'){revert();ruleBusy();return;}
  if(field.disabled){revert();return;}
  const mandatory=isMandatoryVariation(old,e);
  const oldUnit=categoryUnit123(prior,state),newUnit=categoryUnit123(e.muscle,state),unitsChanged=key==='muscle'&&oldUnit!==newUnit;
  const accept=()=>{
   const loads=key==='muscle'?readLoadFields():null;
   window.__acceptedExerciseAttributes={...accepted,[key]:field.value};
   if(key==='muscle')renderLoadFields(unitsChanged?adaptedLoads123(loads,oldUnit,newUnit):loads,Number(fSets.value)||1,newUnit==='time');
   refreshAllStyledSelects();
  };
  // In both editing screens, all four attributes can be corrected without a new ID.
  // Adding an existing exercise retains the mandatory variation rules.
  askExerciseVariation(e,false,mandatory?revert:accept,!mandatory&&unitsChanged?'\n\nAo escolher Não, os valores incompatíveis serão limpos; cargas e tempos não serão convertidos. O histórico será preservado.':'');
 },true);
}
function validateCatalogTransform(transform){const list=state.exerciseCatalog||[];const proposed=list.map(transform);const effective=effectiveCatalog120(state);const conflict=registrationChangeConflict(list,proposed)||registrationChangeConflict(effective,effective.map(transform));if(conflict){variationCollision(conflict);return false;}if(workoutEditProtected()&&Object.values(state.workouts).flat().some(e=>exerciseVariationSignature(transform(e))!==exerciseVariationSignature(e))){ruleBusy();return false;}return true;}
function setStorageValue(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}
function recoverInterruptedImport(){try{const raw=localStorage.getItem('smartWorkoutImportJournalV2');if(!raw)return;const previous=JSON.parse(raw);for(const [k,v] of Object.entries(previous)){if(['smartWorkoutData','smartWorkoutProfileV1',...backupSettingKeys()].includes(k)&&(v===null||typeof v==='string')){setStorageValue(k,v);if(localStorage.getItem(k)!==v)throw Error('Recuperação não confirmada');}}localStorage.removeItem('smartWorkoutImportJournalV2');setTimeout(()=>showCatalogNotice('Importação interrompida','A importação não foi concluída. Os dados anteriores foram recuperados.'),0);}catch(e){workoutStorageReadBlocked=true;}}
function showSaveFailure110(){if(!unsaved110)return;saveWarning110=true;document.getElementById('auditSaveFailure')?.remove();auditDialog('auditSaveFailure','Falha ao salvar','Não foi possível salvar as últimas alterações. Não feche o aplicativo antes de tentar novamente ou exportar um backup com as alterações pendentes.',[['Exportar backup',()=>{auditExportPending();showSaveFailure110();},''],['Tentar novamente',()=>retrySave110(),'primary'],['Descartar alterações',()=>ruleConfirm('Descartar alterações','As alterações pendentes serão descartadas. Os últimos dados salvos serão mantidos.',()=>{unsaved110=null;unsavedUndo110=null;saveWarning110=false;location.reload();},()=>showSaveFailure110()),'danger']]);}

function retrySave110(){if(!unsaved110)return;const candidate=unsaved110;const completedDays=days.filter(d=>!workoutFullyMarked(d,state)&&workoutFullyMarked(d,candidate));try{if(!persistWorkoutTransaction(candidate)){showSaveFailure110();return;}state=candidate;unsaved110=null;saveWarning110=false;if(unsavedUndo110){showSavedUndo(unsavedUndo110);}unsavedUndo110=null;editingWorkout=!!state.editRollback;day=state.selectedDay||day;renderAllCatalogLists();refreshAllStyledSelects();render();completedDays.forEach(requestCompletedWorkoutFinish);}catch(e){showSaveFailure110();}}
function showTabConflict(){hideUndo();unsavedUndo110=null;tabConflict=true;if(document.getElementById('tabConflictDialog'))return;const actions=[];if(unsaved110||durableState&&auditMeaningfulDifference(state,auditDurableSnapshot138()))actions.push(['Exportar backup',()=>{auditExportPending();showTabConflict();},'']);actions.push(['Atualizar sessão',()=>location.reload(),'primary']);auditDialog('tabConflictDialog','Sessão simultânea','O aplicativo identificou alterações em outra aba. Para proteger seus dados, esta sessão foi temporariamente bloqueada. Exporte um backup se houver alterações pendentes antes de atualizar.',actions);}

// A geração vincula o pequeno rascunho à base exata; importações e gravações completas
// invalidam automaticamente qualquer rascunho antigo, mesmo após interrupção.
function auditDraftValid138(x,d){return d===null||futureDataValid({futureDraft:d})&&futureTargetValid(x,d)&&(d.id===null||(x.futureAdjustments||[]).some(n=>n.id===d.id&&n.ficha===d.ficha&&n.exerciseId===d.exerciseId&&n.day===d.day));}
function auditApplyDraft138(x,overlay){if(overlay&&overlay.generation===x.auditDraftGeneration138){if(overlay.draft===null)delete x.futureDraft;else x.futureDraft=structuredClone(overlay.draft);}return x;}
function auditDurableSnapshot138(){return auditApplyDraft138(JSON.parse(durableState),draftOverlay138);}
function auditReadDraft138(x){draftOverlay138=null;observedDraftRaw138=localStorage.getItem(draftStorageKey138);if(!observedDraftRaw138)return x;try{const overlay=JSON.parse(observedDraftRaw138);if(!overlay||typeof overlay.generation!=='string'||!Object.hasOwn(overlay,'draft'))throw Error('Rascunho inválido');if(overlay.generation!==x.auditDraftGeneration138)return x;if(!auditDraftValid138(x,overlay.draft))throw Error('Rascunho sem vínculo');draftOverlay138=overlay;return auditApplyDraft138(x,overlay);}catch(e){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Rascunho inconsistente','O rascunho local não pôde ser validado. Nenhum dado foi alterado.'),0);return x;}}
function auditDraftAfterCommit138(){draftOverlay138=null;try{if(localStorage.getItem(draftStorageKey138)!==null)localStorage.removeItem(draftStorageKey138);observedDraftRaw138=localStorage.getItem(draftStorageKey138);}catch(e){console.warn('Rascunho anterior invalidado pela nova geração',e);}}
function auditDraftWrite138(desired){if(workoutStorageReadBlocked||tabConflict||unsaved110||storageRollbackPending||!auditDraftValid138(state,desired))return false;try{if(localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem(draftStorageKey138)!==observedDraftRaw138){showTabConflict();return false;}if(eq(state.futureDraft||null,desired))return true;if(typeof state.auditDraftGeneration138!=='string'||!observedWorkoutRaw){if(!futureCommit(()=>{},true))return false;}const overlay={generation:state.auditDraftGeneration138,draft:desired};const raw=JSON.stringify(overlay);localStorage.setItem(draftStorageKey138,raw);if(localStorage.getItem(draftStorageKey138)!==raw)throw Error('Rascunho não confirmado');observedDraftRaw138=raw;draftOverlay138=overlay;auditApplyDraft138(state,overlay);return true;}catch(e){console.warn(e);return false;}}
function persistWorkoutTransaction(next){if(globalThis.MeuTreinoStartupPending||globalThis.MeuTreinoWorkoutUI?.active)return false;if(!isValidWorkoutData(next))throw Error("Dados inválidos");const problems=auditIntegrity138(next);if(problems.length)throw Error('Dados inconsistentes: '+problems.slice(0,4).join('; '));const previous=localStorage.getItem('smartWorkoutData');if(tabConflict||previous!==observedWorkoutRaw||localStorage.getItem(draftStorageKey138)!==observedDraftRaw138){showTabConflict();return false;}if(!draftOverlay138&&typeof next.auditDraftGeneration138==='string'&&previous===JSON.stringify(next)){durableState=previous;return true;}const generation=newExerciseId('draft-base'),raw=JSON.stringify({...next,auditDraftGeneration138:generation});if(previous!==null){const parsed=JSON.parse(previous);if(!isValidWorkoutData(parsed))throw Error('Dados anteriores inválidos');localStorage.setItem('smartWorkoutRecoveryV2',previous);if(localStorage.getItem('smartWorkoutRecoveryV2')!==previous)throw Error('Cópia de recuperação não confirmada');}localStorage.setItem('smartWorkoutData',raw);if(localStorage.getItem('smartWorkoutData')!==raw){setStorageValue('smartWorkoutData',previous);throw Error('Gravação não confirmada');}next.auditDraftGeneration138=generation;durableState=raw;observedWorkoutRaw=raw;auditDraftAfterCommit138();try{const now=Date.now();if(!clockUnsafe110()&&now>=clockLastWrite110){localStorage.setItem('meuTreinoLastWriteAt',String(now));clockLastWrite110=now;}}catch(_){}return true;}
function backupSettingKeys(){return ['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1','meuTreinoMenuDescriptionsExpanded'];}
function normalizedNewMarkers(values,catalog){const raw=new Set(Array.isArray(values)?values.filter(v=>typeof v==='string'):[]);return new Set((catalog||[]).filter(e=>raw.has(exerciseVariationSignature(e))||raw.has([e.name,e.muscle,e.equipment,e.execution,e.grip].map(v=>String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')).join('|'))).map(exerciseVariationSignature));}
function collectBackupSettings(){const out=Object.fromEntries(backupSettingKeys().map(k=>[k,localStorage.getItem(k)]));out.smartWorkoutNewExercisePickerSignatures=JSON.stringify([...newExercisePickerSignatures]);return out;}
function validateBackupSettings(v){if(v===undefined)return {};if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Configurações inválidas');const out={};for(const k of backupSettingKeys()){if(!Object.hasOwn(v,k))continue;const raw=v[k];if(raw===null){out[k]=null;continue;}if(typeof raw!=='string')throw Error('Configuração inválida');if(k==='smartWorkoutNewExercisePickerSignatures'){const a=JSON.parse(raw);if(!Array.isArray(a)||!a.every(x=>typeof x==='string'))throw Error('Lista inválida');}else if(k==='smartWorkoutUiState_v1'){const a=JSON.parse(raw);if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Interface inválida');}else if(k==='meuTreinoMenuDescriptionsExpanded'){if(!['0','1'].includes(raw))throw Error('Preferência inválida');}else if(!Number.isFinite(Number(raw)))throw Error('Data inválida');out[k]=raw;}return out;}
function updateImportedGreeting(){try{const name=JSON.parse((globalThis.MeuTreinoWorkoutUI?.active?MeuTreinoWorkoutUI.readSetting('smartWorkoutProfileV1'):localStorage.getItem('smartWorkoutProfileV1'))||'{}')?.profileName||'';document.querySelector('.greeting').textContent=name.trim()?'Olá, '+name.trim().split(/\s+/)[0]+'!':'Olá!';}catch(_){}}
// Inverse operation calculated from before/after snapshots, applied to current state.
function undoSnapshot(x){const wk=weekKey();return structuredClone({workouts:x.workouts,exerciseCatalog:x.exerciseCatalog,catalogs:x.catalogs,equipmentPrepositions:x.equipmentPrepositions,exerciseIdentity:x.exerciseIdentity,catalogEditOrder:x.catalogEditOrder,muscleUnits123:x.muscleUnits123,editRollback:x.editRollback,buildRollback:x.buildRollback,newExercisePickerSignatures:x.newExercisePickerSignatures,weeklyChecks:x.weeklyChecks?.[wk]||{},sessions:x.sessions,todayNoticeDismissedDate:x.todayNoticeDismissedDate,todayNoticeResumeAt:x.todayNoticeResumeAt,week:wk,library:x.trainingLibrary?.current?.id});}
function eq(a,b){return JSON.stringify(a)===JSON.stringify(b);}
// 1.1.20: persistent draft catalog, isolated from direct catalog edits.
function cardDrafts120(x){return (x.editRollback||x.buildRollback)?.cardCatalogDrafts||[];}
function stageCard120(x,e,old,adding=false){
 const rollback=x.editRollback||x.buildRollback;
 if(!Array.isArray(rollback?.cardCatalogDrafts))return false;
 if(!adding&&eq(e,old))return true;
 const a=rollback.cardCatalogDrafts,i=a.findIndex(v=>v.id===e.id);
 if(i>=0)a[i]=structuredClone(e);else a.push(structuredClone(e));
 return true;
}
function effectiveCatalog120(x){
 const drafts=new Map(cardDrafts120(x).map(e=>[e.id,e]));
 return (x.exerciseCatalog||[]).map(e=>drafts.get(e.id)||e);
}
function patchExercise120(target,before,after,onlyMatching=false){
 const oldSets=Number(target.sets)||1,oldLoads=target.loads||[];
 const oldUnit=exerciseUnit123(target);
 for(const k of new Set([...Object.keys(before||{}),...Object.keys(after||{})])){
  if(k==='id'||k==='loads'||eq(before?.[k],after?.[k])||onlyMatching&&!eq(target[k],before?.[k]))continue;
  if(after?.[k]===undefined)delete target[k];else target[k]=structuredClone(after[k]);
 }
 const newUnit=exerciseUnit123(target),unitChanged=oldUnit!==newUnit,count=Number(target.sets)||1;
 const a=before?.loads||[],b=after?.loads||[];
 if(unitChanged||!eq(a,b)||oldSets!==count)target.loads=Array.from({length:count},(_,i)=>{
  if(unitChanged){const compatible=adaptedLoads123([oldLoads[i]??''],oldUnit,newUnit)[0];if(exerciseUnit123(target)!==exerciseUnit123(after))return compatible;if((oldUnit==='time')!==(newUnit==='time')||i>=oldSets||!eq(a[i],b[i])&&(!onlyMatching||eq(oldLoads[i],a[i])))return structuredClone(b[i]??'');return compatible;}
  if(isAerobicExercise(target)!==isAerobicExercise(after))return structuredClone(oldLoads[i]??'');
  if(i>=oldSets||!eq(a[i],b[i])&&(!onlyMatching||eq(oldLoads[i],a[i])))return structuredClone(b[i]??'');
  return structuredClone(oldLoads[i]??'');
 });
 return oldSets!==count;
}
function syncCommittedConsultations120(x,previous,source){
 const r=x.editRollback||x.buildRollback;if(!r||!previous)return;
 const prior=previous.editRollback||previous.buildRollback;if(!prior||!r.snapshot?.workouts)return;
 const old=new Map((previous.exerciseCatalog||[]).map(e=>[e.id,e]));
 const now=new Map((x.exerciseCatalog||[]).map(e=>[e.id,e]));
 for(const [id,a] of old){
  const b=now.get(id);
  if(!b){if(Array.isArray(r.cardCatalogDrafts))r.cardCatalogDrafts=r.cardCatalogDrafts.filter(e=>e.id!==id);continue;}
  if(eq(a,b))continue;
  for(const d of days)(r.snapshot.workouts[d]||[]).forEach((e,i)=>{
   if(e.id!==id)return;
   if(patchExercise120(e,a,b)){
    const marks=r.snapshot.weeklyChecks?.[weekKey()],key=d+'_'+i;
    if(Array.isArray(marks?.[key]))marks[key]=Array.from({length:Number(e.sets)||1},(_,j)=>marks[key][j]===true);
   }
  });
  const draft=r.cardCatalogDrafts?.find(e=>e.id===id);
  if(draft)patchExercise120(draft,a,b,source!=='direct-exercise');
 }
}
function commitCardDrafts120(x){
 const drafts=cardDrafts120(x),proposed=effectiveCatalog120(x);
 const conflict=registrationChangeConflict(x.exerciseCatalog||[],proposed);
 if(conflict)return conflict;
 const changed=new Map(drafts.map(e=>[e.id,e]));
 for(const old of x.exerciseCatalog||[]){
  const e=changed.get(old.id);if(e)markExerciseEditedIfChanged(x,old,e);
 }
 x.exerciseCatalog=proposed.map(e=>structuredClone(e));
 return null;
}
function restoredCatalogOrder120(before,current){
 const byId=new Map(current.map(e=>[e.id,e])),seen=new Set(),result=[];
 for(const e of before){if(byId.has(e.id)){result.push(byId.get(e.id));seen.add(e.id);}}
 return result.concat(current.filter(e=>!seen.has(e.id)));
}
function inverseFields(target,before,after){for(const key of new Set([...Object.keys(before||{}),...Object.keys(after||{})])){if(eq(before?.[key],after?.[key]))continue;if(!eq(target?.[key],after?.[key]))continue;if(before?.[key]===undefined)delete target[key];else target[key]=structuredClone(before[key]);}return target;}
function inverseObject(target,before,after){for(const key of new Set([...Object.keys(before||{}),...Object.keys(after||{})])){const a=before?.[key],b=after?.[key];if(eq(a,b))continue;if(a&&b&&target[key]&&typeof a==='object'&&!Array.isArray(a)&&typeof b==='object'&&!Array.isArray(b)){inverseObject(target[key],a,b);continue;}if(eq(target[key],b)){if(a===undefined)delete target[key];else target[key]=structuredClone(a);}}}
function workoutLocations(workouts,marks){const out=new Map();for(const d of days)(workouts[d]||[]).forEach((e,i)=>{if(!out.has(e.id))out.set(e.id,{exercise:e,day:d,index:i,marks:marks[d+'_'+i]});});return out;}
function restoreLinkNotice(d){showCatalogNotice('Restaurar exercício','');const el=document.getElementById('catalogNoticeMessage');const b=document.createElement('strong');b.style.color='#d7ff00';b.textContent='('+weekdayFull(d)+')';el.append(document.createTextNode('Este exercício já está vinculado ao treino atual '),b,document.createTextNode(' e não pode ser restaurado.'));}
function applyInverseAction(current,entry){
 const {before:b,after:a}=entry;if(b.library!==current.trainingLibrary.current.id)return null;
 const n=structuredClone(current),sameWeek=b.week===weekKey(),marks=n.weeklyChecks[weekKey()]||{};const bl=workoutLocations(b.workouts,b.weeklyChecks),al=workoutLocations(a.workouts,a.weeklyChecks),cl=workoutLocations(n.workouts,marks);
 const changed=new Set([...bl.keys(),...al.keys()].filter(id=>{const x=bl.get(id),y=al.get(id);return !eq(x?.exercise,y?.exercise)||x?.day!==y?.day||x?.index!==y?.index;}));
 // Do not restore a removed exercise if that identity (or its variation) is already linked.
 for(const id of changed){const x=bl.get(id),y=al.get(id),z=cl.get(id);if(x&&!y){const conflict=[...cl.values()].find(v=>sameExercise(v.exercise,x.exercise));if(conflict){restoreLinkNotice(conflict.day);return null;}}}
 // Rebuild only affected entries while retaining current values and checks for unrelated cards.
 const target=new Map(cl);
 for(const id of changed){const x=bl.get(id),y=al.get(id),z=cl.get(id);if(!x&&y){if(z&&eq(z.exercise,y.exercise)&&z.day===y.day)target.delete(id);continue;}if(x&&!y){target.set(id,{...structuredClone(x),marks:sameWeek?structuredClone(x.marks):undefined});continue;}if(x&&y&&z){const e=inverseFields(structuredClone(z.exercise),x.exercise,y.exercise);const movedAcrossDays=x.day!==y.day&&z.day===y.day;const restored=movedAcrossDays?(sameWeek?structuredClone(x.marks):undefined):structuredClone(z.marks||[]);if(restored!==undefined&&sameWeek&&Number(x.exercise.sets)>Number(y.exercise.sets)){for(let j=Number(y.exercise.sets);j<Number(x.exercise.sets);j++)restored[j]=x.marks?.[j]===true;}if(restored!==undefined&&e.sets<restored.length)restored.length=e.sets;target.set(id,{exercise:e,day:z.day===y.day?x.day:z.day,index:z.day===y.day&&z.index===y.index?x.index:z.index,marks:restored});}}
 // Keep original duplicate legacy links intact: do not apply ambiguous inverse.
 if(duplicateLinks(current.workouts).length&&changed.size){showCatalogNotice('Restaurar exercício','Resolva os vínculos duplicados da ficha antes de restaurar uma alteração.');return null;}
 if(changed.size){const otherMarks=Object.fromEntries(Object.entries(marks).filter(([k])=>!days.some(d=>k.startsWith(d+'_'))));for(const d of days){const rows=[...target.values()].filter(v=>v.day===d).sort((u,v)=>u.index-v.index);n.workouts[d]=rows.map(v=>v.exercise);rows.forEach((v,i)=>{if(v.marks!==undefined)otherMarks[d+'_'+i]=v.marks;});}n.weeklyChecks[weekKey()]=otherMarks;const dup=duplicateLinks(n.workouts);if(dup.length){restoreLinkNotice(dup[0].day);return null;}}
 // Catalog edits and additions/deletions are likewise scoped to the recorded IDs.
 const bc=new Map(b.exerciseCatalog.map(e=>[e.id,e])),ac=new Map(a.exerciseCatalog.map(e=>[e.id,e]));const nc=new Map(n.exerciseCatalog.map(e=>[e.id,e]));for(const id of new Set([...bc.keys(),...ac.keys()])){const x=bc.get(id),y=ac.get(id),z=nc.get(id);if(eq(x,y))continue;if(x&&!y){if(!z)nc.set(id,structuredClone(x));}else if(!x&&y){if(z&&eq(z,y)){if([...Object.values(n.workouts).flat(),...protectedRollbackExercises110(n)].some(e=>sameExercise(e,z))){showCatalogNotice('Desfazer alteração','Este exercício está vinculado à ficha atual ou à ficha que poderá ser restaurada.');return null;}nc.delete(id);}}else if(z)nc.set(id,inverseFields(z,x,y));}n.exerciseCatalog=restoredCatalogOrder120(b.exerciseCatalog,[...nc.values()]);
 const sigs=new Set();for(const e of n.exerciseCatalog){const sig=exerciseVariationSignature(e);if(sigs.has(sig)){variationCollision();return null;}sigs.add(sig);}
 for(const k of ['catalogs','equipmentPrepositions','exerciseIdentity','muscleUnits123'])inverseObject(n[k]||={},b[k],a[k]);
 if(b.catalogEditOrder||a.catalogEditOrder)inverseObject(n.catalogEditOrder||={},b.catalogEditOrder,a.catalogEditOrder);
 // Only the restart operation changes a session. Never restore a completed workout record.
 if(sameWeek&&entry.message==='Progresso do treino reiniciado'&&days.every(d=>eq(b.sessions?.[d],a.sessions?.[d])||eq(n.sessions?.[d],a.sessions?.[d]))){inverseObject(n.sessions,b.sessions,a.sessions);const changedMarks=new Set([...Object.keys(b.weeklyChecks),...Object.keys(a.weeklyChecks)]);for(const k of changedMarks)if(!eq(b.weeklyChecks[k],a.weeklyChecks[k])&&eq(marks[k],a.weeklyChecks[k])){if(b.weeklyChecks[k]===undefined)delete marks[k];else marks[k]=structuredClone(b.weeklyChecks[k]);}n.weeklyChecks[weekKey()]=marks;for(const k of ['todayNoticeDismissedDate','todayNoticeResumeAt'])if(eq(n[k],a[k]))n[k]=b[k];}
 if(entry.rename110){const {category,oldValue,newValue}=entry.rename110;if((n.catalogs[category]||[]).some(v=>comparisonKey(v)===comparisonKey(oldValue)))renameAttribute110(n,category,newValue,oldValue);}
 if(b.editRollback&&a.editRollback)n.editRollback=structuredClone(b.editRollback);if(b.buildRollback&&a.buildRollback)n.buildRollback=structuredClone(b.buildRollback);
 if(b.newExercisePickerSignatures!==undefined)n.newExercisePickerSignatures=structuredClone(b.newExercisePickerSignatures);else if(a.newExercisePickerSignatures!==undefined)delete n.newExercisePickerSignatures;
 return n;
}

let workoutStorageReadBlocked=false;
var durableState=null, storageRecoveryMessage='', storageRollbackPending=false;
var draftOverlay138=null,observedDraftRaw138=null;
var draftStorageKey138='smartWorkoutFutureDraftV1';
var observedWorkoutRaw=null,tabConflict=false,observedProfileRaw=null;
try{observedProfileRaw=localStorage.getItem('smartWorkoutProfileV1');}catch(_){}
var auditNavigationOnly=false;
var pendingUndoEntry=null;
var unsaved110=null,unsavedUndo110=null,saveWarning110=false;
var clockWall110=Date.now(),clockMono110=performance.now(),clockHeldWeek110=null,clockNotice110=false,clockSuspectSince110=null;var clockLastWrite110=0;try{clockLastWrite110=Number(localStorage.getItem('meuTreinoLastWriteAt'))||0;}catch(_){}
if(!globalThis.MeuTreinoStartupPending)recoverInterruptedImport();
try{observedProfileRaw=localStorage.getItem('smartWorkoutProfileV1');}catch(_){}
let state=globalThis.MeuTreinoStartupPending?freshWorkoutState():loadState();
if(globalThis.MeuTreinoStartupPending)durableState=JSON.stringify(state);
editingWorkout=!!state.editRollback;
day=days.includes(state.selectedDay)?state.selectedDay:days[0];

// A inicialização nunca deve apagar sessões ou progresso persistidos.
// A limpeza automática de dados de teste foi removida para proteger treinos ativos.


// Histórico de desfazer independente dos dados principais do treino.
const UNDO_STORAGE_KEY='smartWorkoutUndoHistory';
// Somente ações ainda elegíveis; remove avisos antigos desativados, sem alterar os dados do treino.
function isUndoMessageAllowed(message){return ['Exercícios trocados entre treinos','Exercício substituído','Exercício excluído','Exercício excluído do cadastro geral',].includes(message)||/^(Grupo muscular|Equipamento|Execução|Pegada) (?:excluíd[oa]|substituíd[oa] e excluíd[oa]) do cadastro$/.test(message);}
// Desfazer é temporário e nunca é restaurado de outra sessão.
const undoHistory=[];
function persistUndoHistory(){if(globalThis.MeuTreinoStartupPending||globalThis.MeuTreinoWorkoutUI?.active)return;try{localStorage.removeItem(UNDO_STORAGE_KEY);}catch(_){}}
persistUndoHistory();
let undoTimer=null;
let undoDeadline=0;
let applyingUndo=false;

function hideUndo(){
  const toast=document.getElementById('undoToast');
  if(toast)toast.classList.remove('show');
  if(undoTimer)clearTimeout(undoTimer);
  undoTimer=null;undoDeadline=0;undoHistory.length=0;pendingUndoEntry=null;
}
function undoEquivalent(a,b){const normalize=x=>({...x,weeklyChecks:Object.fromEntries(Object.entries(x.weeklyChecks||{}).filter(([k,v])=>Array.isArray(v)&&v.some(Boolean)))});return eq(normalize(a),normalize(b));}
function undoStateKey(raw){
 const x=typeof raw==='string'?JSON.parse(raw):structuredClone(raw);
 delete x.auditDraftGeneration138;delete x.selectedDay;
 // Navegação pode criar sessões ociosas e marcações vazias sem alterar o treino.
 for(const [d,v] of Object.entries(x.sessions||{}))if(v.status==='idle'&&!v.startedAt&&!v.finishedAt&&!v.restartCount)delete x.sessions[d];
 for(const [wk,marks] of Object.entries(x.weeklyChecks||{})){
   x.weeklyChecks[wk]=Object.fromEntries(Object.entries(marks||{}).filter(([k,v])=>Array.isArray(v)&&v.some(Boolean)));
   if(!Object.keys(x.weeklyChecks[wk]).length)delete x.weeklyChecks[wk];
 }
 return JSON.stringify(x);
}
function undoStillCurrent(entry){
 return !!entry?.after&&entry.stateKey===undoStateKey(state)&&entry.profileRaw===observedProfileRaw&&undoEquivalent(entry.after,undoSnapshot(state));
}
function showSavedUndo(entry){
  hideUndo();
  if(!entry?.after||document.hidden||undoEquivalent(entry.before,entry.after))return;
  entry.stateKey=undoStateKey(durableState?auditDurableSnapshot138():state);entry.profileRaw=observedProfileRaw;
  undoHistory.push(entry);undoDeadline=performance.now()+5000;
  document.getElementById('undoMessage').textContent=entry.message;
  document.getElementById('undoBtn').hidden=false;
  document.getElementById('undoToast').classList.add('show');
  undoTimer=setTimeout(hideUndo,5000);
}
function recordUndo(message){
 if(applyingUndo||!isUndoMessageAllowed(message))return;
 hideUndo();pendingUndoEntry={before:undoSnapshot(state),after:null,message};
}
function undoLastAction(){
 if(!undoHistory.length||pendingUndoEntry)return;
 if(performance.now()>=undoDeadline||document.hidden){hideUndo();return;}
 if(tabConflict||workoutStorageReadBlocked||storageRollbackPending||unsaved110){hideUndo();return;}
 if(hasWorkoutInProgress()){hideUndo();ruleBusy();return;}
 const entry=undoHistory[0];if(!undoStillCurrent(entry)){hideUndo();return;}
 if(globalThis.MeuTreinoWorkoutUI?.route('undoAction',{entry:structuredClone(entry),selectedDay:day},()=>{hideUndo();renderAllCatalogLists();refreshAllStyledSelects();auditRenderNavigation();}))return;
 try{if(localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem('smartWorkoutProfileV1')!==observedProfileRaw){hideUndo();showTabConflict();return;}}catch(_){hideUndo();return;}

 const next=applyInverseAction(state,entry);if(!next)return;
 applyingUndo=true;const old=state;state=next;if(!save()){state=old;applyingUndo=false;hideUndo();return;}
 newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);applyingUndo=false;hideUndo();renderAllCatalogLists();refreshAllStyledSelects();render();
}


function rawWeek110(ms=Date.now()){const d=new Date(ms);d.setHours(0,0,0,0);d.setDate(d.getDate()-d.getDay());return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function checkClock110(){if(!Number.isFinite(clockWall110)||!Number.isFinite(clockMono110))return;const now=Date.now(),mono=performance.now(),delta=(now-clockWall110)-(mono-clockMono110);const lastWriteRollback=clockLastWrite110>now+15*60000;if(lastWriteRollback||Math.abs(delta)>15*60000){if(clockSuspectSince110===null)clockSuspectSince110=mono;if(mono-clockSuspectSince110<2000){setTimeout(checkClock110,2100);return;}if(clockHeldWeek110==null){clockHeldWeek110=rawWeek110(lastWriteRollback?clockLastWrite110:clockWall110+mono-clockMono110);setTimeout(showClock110,0);}return;}clockSuspectSince110=null;if(clockHeldWeek110!=null){clockHeldWeek110=null;clockNotice110=false;}clockWall110=now;clockMono110=mono;}
function clockUnsafe110(){checkClock110();return clockHeldWeek110!=null||clockSuspectSince110!==null;}
function weekKey(){checkClock110();if(clockHeldWeek110!=null)return clockHeldWeek110;if(clockSuspectSince110!==null)return rawWeek110(Math.max(clockLastWrite110,clockWall110+performance.now()-clockMono110));
  // O ciclo semanal começa no domingo (getDay() === 0).
  // Todas as marcações da semana ficam vinculadas à data desse domingo.
  const d=new Date();
  d.setHours(0,0,0,0);
  d.setDate(d.getDate()-d.getDay());
  return d.getFullYear()+'-'+
    String(d.getMonth()+1).padStart(2,'0')+'-'+
    String(d.getDate()).padStart(2,'0');
}

function comparisonKey(value){
  return String(value??'').trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
}

// Ajustes futuros: armazenamento lógico separado, na mesma transação durável.
function futurePlans(x){const l=x.trainingLibrary;if(!l)return [];const b=x.buildMode&&x.buildRollback;const current=b?{meta:b.current,workouts:b.snapshot.workouts}:{meta:l.current,workouts:x.editRollback?.snapshot?.workouts||x.workouts};return [current,...l.archived.map(t=>({meta:t,workouts:t.snapshot.workouts}))];}
function futureCurrent(x=state){return futurePlans(x)[0];}
function consultationWorkouts120(x=state){return futureCurrent(x)?.workouts||Object.fromEntries(days.map(d=>[d,[]]));}
function consultationSessions120(x=state){return (x.buildMode?x.buildRollback?.snapshot?.sessions:x.editRollback?.snapshot?.sessions)||x.sessions||{};}
function futureTargetValid(x,t){const p=futurePlans(x).find(p=>p.meta.id===t.ficha);if(!p)return false;return t.exerciseId===null?days.includes(t.day):Object.values(p.workouts).flat().filter(e=>e.id===t.exerciseId).length===1;}
function futureNoteValid(t){return !!t&&typeof t==='object'&&!Array.isArray(t)&&typeof t.id==='string'&&t.id.length>0&&Number.isSafeInteger(t.ficha)&&((t.exerciseId===null&&days.includes(t.day))||(typeof t.exerciseId==='string'&&t.exerciseId.length>0&&t.day===null))&&typeof t.text==='string'&&!!t.text.trim()&&typeof t.done==='boolean';}
function futureDataValid(x){const a=x.futureAdjustments;if(a!==undefined&&(!Array.isArray(a)||!a.every(futureNoteValid)||new Set(a.map(t=>t.id)).size!==a.length))return false;const d=x.futureDraft;if(d!==undefined&&d!==null&&(!d||typeof d!=='object'||!Number.isSafeInteger(d.ficha)||!((d.exerciseId===null&&days.includes(d.day))||(typeof d.exerciseId==='string'&&d.day===null))||typeof d.text!=='string'||!(d.id===null||typeof d.id==='string')))return false;return true;}
function futurePrune(x){if(!Array.isArray(x.futureAdjustments))return;x.futureAdjustments=x.futureAdjustments.filter(t=>futureTargetValid(x,t));if(x.futureDraft&&(!futureTargetValid(x,x.futureDraft)||(x.futureDraft.id!==null&&!x.futureAdjustments.some(t=>t.id===x.futureDraft.id))))delete x.futureDraft;}
function futureSamePlan(a,b){if(!a||!b||a.meta.id!==b.meta.id||a.meta.created!==b.meta.created)return false;const sa=a.meta.periods?.[0]?.startAt,sb=b.meta.periods?.[0]?.startAt;if(Number.isFinite(sa)&&Number.isFinite(sb))return sa===sb;const ids=new Set(Object.values(a.workouts).flat().map(e=>e.id).filter(Boolean));return Object.values(b.workouts).flat().some(e=>ids.has(e.id));}
function futureImportNotes(imported,local,useBackup){if(!useBackup){const old=futurePlans(local),target=futurePlans(imported);imported.futureAdjustments=(local.futureAdjustments||[]).filter(t=>futureTargetValid(imported,t)&&futureSamePlan(old.find(p=>p.meta.id===t.ficha),target.find(p=>p.meta.id===t.ficha))).map(t=>structuredClone(t));}if(!useBackup)delete imported.futureDraft;futurePrune(imported);}
function normalizeState(x){

if(!x||!x.workouts)
throw new Error('Backup inválido');

const legacyCatalogMigration=!Array.isArray(x.exerciseCatalog)||!x.trainingLibrary;
x.checks=x.checks||{};
x.notes=x.notes||{};
x.weeklyChecks=x.weeklyChecks||{};
x.sessions=x.sessions||{};
for(const v of Object.values(x.sessions)){if(v.status==='paused'){v.status='active';const t=Date.parse(v.pausedAt||'');if(Number.isFinite(t)){v.excludedMs=(Number(v.excludedMs)||0)+Math.max(0,Math.min(Date.now(),+workoutDeadline(v))-t);delete v.pausedAt;}}}
x.catalogs=x.catalogs||{muscle:[],equipment:[],execution:[],grip:[]};
x.equipmentPrepositions=x.equipmentPrepositions||{};
['muscle','equipment','execution','grip'].forEach(key=>{if(!Array.isArray(x.catalogs[key])) x.catalogs[key]=[];});
// Migra a nomenclatura antiga de equipamento em todos os dados persistidos.
const oldEquipmentKey='Máq./Triângulo', newEquipmentName='Máquina Triângulo';
x.catalogs.equipment=x.catalogs.equipment.map(v=>comparisonKey(v)===comparisonKey(oldEquipmentKey)?newEquipmentName:v);
[...(Object.values(x.workouts||{}).flat()),...(x.exerciseCatalog||[])].forEach(ex=>{if(comparisonKey(ex?.equipment)===comparisonKey(oldEquipmentKey)) ex.equipment=newEquipmentName;});
if(x.equipmentPrepositions && Object.prototype.hasOwnProperty.call(x.equipmentPrepositions,oldEquipmentKey)){x.equipmentPrepositions[newEquipmentName]=x.equipmentPrepositions[oldEquipmentKey];delete x.equipmentPrepositions[oldEquipmentKey];}

// Catálogo mestre independente dos treinos semanais. Migra os exercícios
// existentes uma única vez e preserva itens mesmo quando saem de um dia.
if(!Array.isArray(x.exerciseCatalog)) x.exerciseCatalog=[];
if(!Array.isArray(x.loadHistory)) x.loadHistory=[];
if(!Array.isArray(x.completedWorkouts)) x.completedWorkouts=[];
if((x.progressVersion||0)<2){

const oldChecks={};

Object.keys(x.checks).forEach(k=>{
oldChecks[k]=Array.isArray(x.checks[k])
?x.checks[k].slice():[];
});

x.weeklyChecks[weekKey()]=oldChecks;
x.progressVersion=2;

}

if(!x.trainingLibrary) x.trainingLibrary={current:{id:1,name:'Treino 01',created:'01/11/2026'},archived:[],next:2};
const lib=x.trainingLibrary;
if(!lib.current||!Array.isArray(lib.archived)||!Number.isSafeInteger(lib.next)||lib.next<2||lib.archived.some(t=>!t||!t.snapshot||!days.every(d=>Array.isArray(t.snapshot.workouts?.[d])))) throw new Error('Histórico de fichas inválido');
for(const t of [lib.current,...lib.archived]) libraryEnsurePeriods(t,t===lib.current);
reconcileIdentities(x,legacyCatalogMigration);
if(x.buildMode&&x.buildRollback&&x.buildRollback.cardCatalogDrafts===undefined)x.buildRollback.cardCatalogDrafts=[];
MeuTreinoTrainingHistory.markUnknownHistoricalUnits(x);
ensureUnits123(x);
x.appSchema=114;
recordEvolutionVersions(x);
 const r=x.sameDayReturn;
 if(r&&(!Number.isSafeInteger(r.previousId)||!Number.isSafeInteger(r.newId)||r.previousId===r.newId||typeof r.date!=='string'||typeof r.week!=='string'||!Number.isFinite(r.createdAt)||!Number.isFinite(r.expiresAt)||r.expiresAt<=r.createdAt||!lib.archived.some(t=>t.id===r.previousId)))delete x.sameDayReturn;
return x;

}

// Não converter erros de leitura em dados iniciais: isso poderia sobrescrever o backup local.

// Auditoria 1.1.38 — validação estrita após migração; não altera registros conflitantes.
function auditKeepWeek138(k,cutoff){
 if(!auditWeekKey138(k))return true;
 const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+6);return d>=cutoff;
}
function auditWeekKey138(k){
 if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;
 const d=new Date(k+'T12:00:00');
 return Number.isFinite(+d)&&weeklyDateKey(d)===k&&d.getDay()===0;
}
function auditCanonical138(v){
 if(Array.isArray(v))return '['+v.map(a=>auditCanonical138(a)).join(',')+']';
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+auditCanonical138(v[k])).join(',')+'}';
 return JSON.stringify(v);
}
function auditDeduplicate138(x){
 const unique=[],seen=new Map();
 for(const w of x.completedWorkouts||[]){
  if(!w.id){unique.push(w);continue;}
  if(seen.has(w.id)){
   if(auditCanonical138(seen.get(w.id))!==auditCanonical138(w))throw Error('Histórico inconsistente: sessões diferentes com o mesmo identificador.');
   continue;
  }
  seen.set(w.id,w);unique.push(w);
 }
 if(Array.isArray(x.completedWorkouts))x.completedWorkouts=unique;
}
function historicalCalendarIssues(x){
 const issues=[];
 const weeks=(snap,label)=>{for(const k of ['weeklyPlans','weeklyChecks'])for(const w of Object.keys(snap?.[k]||{}))if(!auditWeekKey138(w))issues.push(label+': '+w);for(const v of Object.values(snap?.sessions||{}))if(v.week!==undefined&&!auditWeekKey138(v.week))issues.push(label+' sessão: '+v.week);};
 const checkRecord=w=>{
  const start=Date.parse(w.startedAt),end=Date.parse(w.finishedAt);
  if(w.startedAt!=null&&!Number.isFinite(start)||w.finishedAt!=null&&!Number.isFinite(end)||Number.isFinite(start)&&Number.isFinite(end)&&end<start)issues.push('Datas da sessão: '+(w.id||w.day));
  if(w.durationMs!==undefined&&(!Number.isFinite(w.durationMs)||w.durationMs<0||Number.isFinite(start)&&Number.isFinite(end)&&w.durationMs>end-start))issues.push('Duração da sessão: '+(w.id||w.day));
  if(w.calendar){const c=w.calendar;if(!validWorkoutCalendar(c,w.week)||!Number.isFinite(start)||!Number.isFinite(end)||!workoutCalendarContains(c,start)||!workoutCalendarContains(c,end)||end>c.cutoffAt)issues.push('Calendário da sessão: '+(w.id||w.day));}
  else if(w.week&&auditWeekKey138(w.week)){// Legacy UTC timestamps do not prove the original timezone. Check the possible civil-week range.
   const weekStart=Date.parse(w.week+'T00:00:00Z'),t=Number.isFinite(start)?start:end;
   if(Number.isFinite(t)&&(t<weekStart-14*3600000||t>=weekStart+7*86400000+14*3600000))issues.push('Semana incompatível: '+(w.id||w.day));
  }
 };
 weeks(x,'Ficha atual');for(const t of x.trainingLibrary?.archived||[])weeks(t.snapshot,'Ficha arquivada '+t.id);
 for(const b of [x.editRollback,x.buildRollback])if(b?.snapshot)weeks(b.snapshot,'Cópia da ficha');
 for(const w of x.completedWorkouts||[])checkRecord(w);
 for(const snap of [x,...(x.trainingLibrary?.archived||[]).map(t=>t.snapshot),x.editRollback?.snapshot,x.buildRollback?.snapshot].filter(Boolean))for(const s of Object.values(snap.sessions||{})){if(s.calendar&&(!validWorkoutCalendar(s.calendar,s.week)||!workoutCalendarContains(s.calendar,Date.parse(s.startedAt))||Date.parse(s.startedAt)<s.calendar.dayStartAt||Date.parse(s.startedAt)>s.calendar.cutoffAt))issues.push('Calendário de sessão inválido');if(s.actionRecovery?.record)checkRecord(s.actionRecovery.record);}
 return [...new Set(issues)];
}
function workoutCalendarContains(c,t){
 try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:c.zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(t).map(p=>[p.type,p.value]));return parts.year+'-'+parts.month+'-'+parts.day===c.date;}catch(_){return false;}
}
function validStoredWorkoutCalendar(c,week){
 if(!c||typeof c.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(c.date)||!auditWeekKey138(c.week)||c.week!==week||typeof c.zone!=='string'||!c.zone||c.zone.length>100||![c.dayStartAt,c.noticeAt,c.cutoffAt].every(Number.isFinite))return false;
 const n=Date.parse(c.date+'T00:00:00Z'),w=Date.parse(week+'T00:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===c.date&&n>=w&&n<w+7*86400000&&Math.abs(c.dayStartAt-n)<=15*3600000&&c.noticeAt>c.dayStartAt&&c.cutoffAt>c.noticeAt&&c.cutoffAt-c.dayStartAt<=27*3600000&&c.cutoffAt-c.dayStartAt>=21*3600000;
}
function validWorkoutCalendar(c,week){
 if(!validStoredWorkoutCalendar(c,week))return false;
 try{const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:c.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const parts=t=>Object.fromEntries(fmt.formatToParts(t).map(p=>[p.type,p.value]));const a=parts(c.noticeAt),b=parts(c.cutoffAt),date=p=>p.year+'-'+p.month+'-'+p.day;const n=Date.parse(c.date+'T00:00:00Z'),w=Date.parse(week+'T00:00:00Z');return workoutCalendarContains(c,c.dayStartAt)&&date(a)===c.date&&date(b)===c.date&&a.hour==='23'&&a.minute==='30'&&b.hour==='23'&&b.minute==='59'&&c.noticeAt%60000===0&&c.cutoffAt%60000===0&&n>=w&&n<w+7*86400000;}catch(_){return false;}
}
function missingHistoricalLoads(x){return (x.completedWorkouts||[]).flatMap(w=>(w.exercises||[]).flatMap(e=>(e.completedSets||[]).flatMap((done,j)=>done===true&&!String(e.loads?.[j]??'').trim()?[{workout:w,exercise:e,index:j}]:[])));}
function auditIntegrity138(x){
 const problems=[];
 for(const w of x.completedWorkouts||[])if(w.calendar){const c=w.calendar,a=Date.parse(w.startedAt),b=Date.parse(w.finishedAt);if(!validStoredWorkoutCalendar(c,w.week)||!Number.isFinite(a)||!Number.isFinite(b)||a<c.dayStartAt||b<a||b>c.cutoffAt||!Number.isFinite(w.durationMs)||w.durationMs<0||w.durationMs>b-a)problems.push('Calendário de sessão inválido');if(missingHistoricalLoads({completedWorkouts:[w]}).length)problems.push('Série realizada sem carga ou tempo');}
 for(const s of Object.values(x.sessions||{}))if(s.calendar&&(!validStoredWorkoutCalendar(s.calendar,s.week)||!Number.isFinite(Date.parse(s.startedAt))||Date.parse(s.startedAt)<s.calendar.dayStartAt||Date.parse(s.startedAt)>s.calendar.cutoffAt))problems.push('Calendário de sessão inválido');
 for(const [k,items] of Object.entries(x.weeklyPlans||{}))if(!auditWeekKey138(k))problems.push('Planejamento: '+k);
 for(const k of Object.keys(x.weeklyChecks||{}))if(!auditWeekKey138(k))problems.push('Marcações: '+k);
 const seen=new Set();
 for(const w of x.completedWorkouts||[]){
  if(w.id&&seen.has(w.id))problems.push('Sessão duplicada: '+w.id);
  if(w.id)seen.add(w.id);
  if(w.week!==undefined&&!auditWeekKey138(w.week))problems.push('Semana do treino: '+w.week);
  for(const e of w.exercises||[]){
   const unit=historicalUnit123(e,x);
   for(let j=0;j<(e.loads||[]).length;j++){
    const v=String(e.loads[j]??'').trim();
    if(v&&!validUnitValue123(v,unit))problems.push(e.exerciseName+' · '+String(w.week||w.finishedAt||'')+' · série '+(j+1)+': '+v);
   }
  }
 }
 for(const [d,v] of Object.entries(x.sessions||{})){
  if(!days.includes(d))problems.push('Dia de sessão inválido: '+d);
  if(v.week!==undefined&&!auditWeekKey138(v.week))problems.push('Semana da sessão: '+v.week);
 }
 if(Object.values(x.sessions||{}).filter(v=>isWorkoutOpenStatus(v.status)).length>1)problems.push('Mais de um treino em andamento');
 const aliases=x.exerciseIdentity?.aliases||{};
 for(const id of Object.keys(aliases)){
  const visited=new Set();let cursor=id;
  while(Object.hasOwn(aliases,cursor)){if(visited.has(cursor)){problems.push('Identidade circular: '+id);break;}visited.add(cursor);cursor=aliases[cursor];}
 }
 // Only validate index-based marks against the matching saved snapshot for the current week.
 // Old marks can refer to the former ordering of a legitimate historical ficha.
 const checkCurrent=(snapshot,workouts)=>{
  const marks=snapshot?.weeklyChecks?.[weekKey()]||{};
  for(const [k,values] of Object.entries(marks)){
   if(!Array.isArray(values)||!values.some(v=>v===true))continue;
   const m=/^(.+)_(\d+)$/.exec(k),e=m&&days.includes(m[1])?workouts?.[m[1]]?.[Number(m[2])]:null;
   // Finalized marks describe the recorded session, not subsequent plan edits.
   // Accept an out-of-plan mark only with matching immutable session evidence.
   const session=m&&snapshot.sessions?.[m[1]];
   const recorded=e&&session?.status==='finished'&&session.week===weekKey()
    ?(snapshot.completedWorkouts||[]).find(w=>w.day===m[1]&&w.week===session.week&&w.trainingId===snapshot.trainingLibrary?.current?.id&&w.startedAt===session.startedAt&&w.finishedAt===session.finishedAt)?.exercises?.find(h=>h.exerciseId===e.id)
    :null;
   if(!e||values.some((v,i)=>v===true&&i>=Number(e.sets)&&recorded?.completedSets?.[i]!==true))problems.push('Marcação sem exercício ou série: '+k);
  }
 };
 if(!x.editRollback&&!x.buildRollback)checkCurrent(x,x.workouts);
 for(const n of x.futureAdjustments||[])if(!futureTargetValid(x,n))problems.push('Ajuste sem vínculo: '+n.id);
 const draft=x.futureDraft;
 if(draft&&(!futureTargetValid(x,draft)||(draft.id!==null&&!(x.futureAdjustments||[]).some(n=>n.id===draft.id&&n.ficha===draft.ficha&&n.exerciseId===draft.exerciseId&&n.day===draft.day))))problems.push('Rascunho sem vínculo');
 return [...new Set(problems)];
}

function isValidWorkoutData(raw){
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const str=v=>typeof v==='string';
 const validCycle=v=>v===undefined||Number.isSafeInteger(v)&&v>=0;
 const exercise=e=>obj(e)&&(e.measureUnit123===undefined||validMeasureType123(e.measureUnit123))&&str(e.name)&&!!e.name.trim()&&Number.isSafeInteger(Number(e.sets))&&Number(e.sets)>=1&&Number(e.sets)<=100&&['muscle','equipment','execution','grip','note','id'].every(k=>e[k]===undefined||str(e[k]))&&(e.loads===undefined||Array.isArray(e.loads)&&e.loads.every(v=>v===null||str(v)||typeof v==='number'))&&(e.reps===undefined||str(e.reps)||Array.isArray(e.reps)&&e.reps.every(v=>v===null||str(v)||typeof v==='number'));
 const workouts=w=>obj(w)&&days.every(d=>Array.isArray(w[d])&&w[d].every(exercise));
 const checks=c=>obj(c)&&Object.values(c).every(v=>Array.isArray(v)&&v.every(x=>x===true||x===false||x===null));
 const session=v=>obj(v)&&['idle','active','paused','finished'].includes(v.status)&&(!isWorkoutOpenStatus(v.status)||(typeof v.startedAt==='string'&&Number.isFinite(Date.parse(v.startedAt))));
 if(!obj(raw)||!workouts(raw.workouts)||Number(raw.appSchema||0)>114||!MeuTreinoTrainingHistory.validEvidence(raw.performanceDays114,validStoredWorkoutCalendar))return false;
 // Validate new history fields before normalization, including restart recovery.
 const historyFieldsValid=w=>w==null||Array.isArray(w.exercises)&&w.exercises.every(e=>e&&(e.referenceUnitUncertain===undefined||e.referenceUnitUncertain===true)&&MeuTreinoTrainingHistory.validPlannedLoads(e,validUnitValue123));
 if(Array.isArray(raw.completedWorkouts)&&!raw.completedWorkouts.every(historyFieldsValid))return false;
 const historySnapshots=[raw,...(Array.isArray(raw.trainingLibrary?.archived)?raw.trainingLibrary.archived.map(t=>t?.snapshot):[]),raw.editRollback?.snapshot,raw.buildRollback?.snapshot];
 for(const snap of historySnapshots)for(const v of Object.values(snap?.sessions||{})){
  if(!historyFieldsValid(v?.actionRecovery?.record)||!historyFieldsValid(v?.preStartSnapshot?.sessionBefore?.actionRecovery?.record))return false;
 }
 if(raw.muscleUnits123!==undefined&&(!obj(raw.muscleUnits123)||Object.values(raw.muscleUnits123).some(u=>!validMeasureType123(u))))return false;
 const validMeasure123=e=>e.measureUnit123===undefined||validMeasureType123(e.measureUnit123);
 if(Array.isArray(raw.completedWorkouts)&&raw.completedWorkouts.some(w=>Array.isArray(w?.exercises)&&w.exercises.some(e=>e&&!validMeasure123(e))))return false;
 if(raw.weeklyPlans&&Object.values(raw.weeklyPlans).some(a=>Array.isArray(a)&&a.some(e=>e&&!validMeasure123(e))))return false;
 if(raw.exerciseCatalog!==undefined&&(!Array.isArray(raw.exerciseCatalog)||!raw.exerciseCatalog.every(exercise)))return false;
 if(raw.catalogs!==undefined&&(!obj(raw.catalogs)||Object.values(raw.catalogs).some(v=>!Array.isArray(v)||!v.every(str))))return false;
 if(!catalogEditOrderValid(raw.catalogEditOrder))return false;
 if(raw.weeklyChecks!==undefined&&(!obj(raw.weeklyChecks)||!Object.values(raw.weeklyChecks).every(checks)))return false;
 if(raw.sessions!==undefined&&(!obj(raw.sessions)||!Object.values(raw.sessions).every(session)))return false;
 if(raw.completedWorkouts!==undefined&&(!Array.isArray(raw.completedWorkouts)||!raw.completedWorkouts.every(w=>obj(w)&&validCycle(w.planningCycle)&&days.includes(w.day)&&Number.isFinite(Date.parse(w.finishedAt||w.startedAt))&&Array.isArray(w.exercises)&&w.exercises.every(e=>obj(e)&&str(e.exerciseName)&&Array.isArray(e.completedSets)&&e.completedSets.every(v=>typeof v==='boolean')&&Array.isArray(e.loads)))))return false;
 if(raw.completedWorkouts&&raw.completedWorkouts.some(w=>w.exercises.some(e=>e.evolutionVersion!==undefined&&!str(e.evolutionVersion)||e.evolutionAttributesSnapshot!==undefined&&(!obj(e.evolutionAttributesSnapshot)||Object.values(e.evolutionAttributesSnapshot).some(v=>!str(v))))))return false;
 if(raw.loadHistory!==undefined&&!Array.isArray(raw.loadHistory))return false;
 if(raw.trainingLibrary!==undefined){const l=raw.trainingLibrary;if(!obj(l)||!obj(l.current)||!Array.isArray(l.archived)||!Number.isSafeInteger(l.next)||![l.current,...l.archived].every(t=>obj(t)&&validCycle(t.planningCycle)&&str(t.name)&&Number.isSafeInteger(t.id)&&str(t.created))||new Set([l.current,...l.archived].map(t=>t.id)).size!==l.archived.length+1||!l.archived.every(t=>obj(t.snapshot)&&workouts(t.snapshot.workouts)))return false;}
 if(raw.exerciseIdentity!==undefined&&(!obj(raw.exerciseIdentity)||['aliases','retired'].some(k=>raw.exerciseIdentity[k]!==undefined&&(!obj(raw.exerciseIdentity[k])||Object.values(raw.exerciseIdentity[k]).some(v=>!str(v))))))return false;
 if(raw.newExercisePickerSignatures!==undefined&&(!Array.isArray(raw.newExercisePickerSignatures)||!raw.newExercisePickerSignatures.every(str)))return false;
 if(raw.checks!==undefined&&!checks(raw.checks))return false;
 if(raw.notes!==undefined&&!obj(raw.notes))return false;
 if(!futureDataValid(raw))return false;
 if(raw.equipmentPrepositions!==undefined&&(!obj(raw.equipmentPrepositions)||Object.values(raw.equipmentPrepositions).some(v=>!['na','no','com'].includes(v))))return false;
 if(raw.selectedDay!==undefined&&!days.includes(raw.selectedDay))return false;
 if(raw.editRollback!==undefined){const r=raw.editRollback;if(r?.cardCatalogDrafts!==undefined&&(!Array.isArray(r.cardCatalogDrafts)||!r.cardCatalogDrafts.every(e=>exercise(e)&&typeof e.id==='string'&&(raw.exerciseCatalog||[]).some(m=>m.id===e.id))||new Set(r.cardCatalogDrafts.map(e=>e.id)).size!==r.cardCatalogDrafts.length))return false;if(!obj(r)||raw.buildMode||!obj(r.snapshot)||!workouts(r.snapshot.workouts)||!Array.isArray(r.catalog)||!r.catalog.every(exercise)||!obj(r.catalogs)||!obj(r.identity)||typeof r.empty!=='boolean'||Object.values(raw.sessions||{}).some(v=>isWorkoutOpenStatus(v.status)))return false;if(!isValidWorkoutData({workouts:r.snapshot.workouts,checks:r.snapshot.checks,notes:r.snapshot.notes,weeklyChecks:r.snapshot.weeklyChecks,sessions:r.snapshot.sessions,selectedDay:r.snapshot.selectedDay}))return false;}
 if(raw.skipWeeklyGapRecovery!==undefined&&typeof raw.skipWeeklyGapRecovery!=='boolean')return false;
 if(raw.weeklyPlans!==undefined&&(!obj(raw.weeklyPlans)||Object.entries(raw.weeklyPlans).some(([k,a])=>!/^\d{4}-\d{2}-\d{2}$/.test(k)||!Array.isArray(a)||!a.every(e=>exercise(e)&&validCycle(e.planningCycle)&&days.includes(e.day)&&str(e.version)))))return false;
 if(raw.buildMode!==undefined&&typeof raw.buildMode!=='boolean')return false;
 if(raw.buildRollback!==undefined){const r=raw.buildRollback,l=raw.trainingLibrary;if(r?.cardCatalogDrafts!==undefined&&(!Array.isArray(r.cardCatalogDrafts)||!r.cardCatalogDrafts.every(e=>exercise(e)&&typeof e.id==='string'&&(raw.exerciseCatalog||[]).some(m=>m.id===e.id))||new Set(r.cardCatalogDrafts.map(e=>e.id)).size!==r.cardCatalogDrafts.length))return false;if(obj(r)&&r.catalog!==undefined&&(!Array.isArray(r.catalog)||!r.catalog.every(exercise)))return false;if(!raw.buildMode||!obj(r)||!l||r.draftId!==l.current.id||r.nextId!==r.draftId||l.next!==r.nextId+1||!obj(r.current)||r.current.id===r.draftId||typeof r.emptyNewLibrary!=='boolean'||!obj(r.snapshot)||!isValidWorkoutData({workouts:r.snapshot.workouts,checks:r.snapshot.checks,notes:r.snapshot.notes,weeklyChecks:r.snapshot.weeklyChecks,sessions:r.snapshot.sessions,selectedDay:r.snapshot.selectedDay,trainingLibrary:{current:r.current,archived:[],next:r.nextId}}))return false;try{libraryEnsurePeriods(structuredClone(r.current),true);}catch(_){return false;}}
 const validWeek=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(Date.parse(k+'T12:00:00'));
 const sessionDetails=v=>(v.week===undefined||validWeek(v.week))&&(v.performedLoads===undefined||obj(v.performedLoads)&&Object.values(v.performedLoads).every(a=>obj(a)&&Object.values(a).every(x=>str(x)||typeof x==='number')))&&(v.preStartSnapshot==null||obj(v.preStartSnapshot)&&checks(v.preStartSnapshot.progress||{}));
 if(raw.sessions&&Object.values(raw.sessions).some(v=>!sessionDetails(v)))return false;
 if(raw.sessions&&Object.entries(raw.sessions).some(([d,v])=>{const a=v.actionRecovery;if(a===undefined)return false;return !obj(a)||!isWorkoutOpenStatus(v.status)||!obj(a.session)||a.session.status!=='finished'||a.session.actionRecovery!==undefined||!checks(a.progress)||!Array.isArray(a.workouts)||!a.workouts.every(exercise)||!obj(a.record)||a.record.day!==d||a.record.week!==v.week||!isValidWorkoutData({workouts:Object.fromEntries(days.map(k=>[k,[]])),completedWorkouts:[a.record]});}))return false;
 if(raw.weeklyChecks&&Object.keys(raw.weeklyChecks).some(k=>!validWeek(k)))return false;
 if(raw.completedWorkouts&&raw.completedWorkouts.some(w=>w.exercises.some(e=>e.loads.some(v=>v!==null&&!str(v)&&typeof v!=='number')||e.completedSets.length!==e.loads.length)))return false;
 if(raw.trainingLibrary&&raw.trainingLibrary.archived.some(t=>{const snap=t.snapshot;return snap.weeklyChecks!==undefined&&(!obj(snap.weeklyChecks)||Object.values(snap.weeklyChecks).some(v=>!checks(v)))||snap.sessions!==undefined&&(!obj(snap.sessions)||Object.values(snap.sessions).some(v=>!session(v)||!sessionDetails(v)));}))return false;
 return true;
}
function freshWorkoutState(){
  return normalizeState({
    workouts:structuredClone(initial), checks:{}, notes:{}, weeklyChecks:{},
    sessions:{}, loadHistory:[], catalogs:{muscle:[],equipment:[],execution:[],grip:[]},
    equipmentPrepositions:{}, exerciseCatalog:[], progressVersion:2, trainingLibrary:{current:{id:1,name:"Treino 01",created:libraryDate()},archived:[],next:2}, emptyNewLibrary:true
  });
}
function loadState(){
 if(workoutStorageReadBlocked)return freshWorkoutState();
 let primaryRead=false;
 try{
  const stored=localStorage.getItem('smartWorkoutData');primaryRead=true;observedWorkoutRaw=stored;
  if(stored===null){const fresh=auditReadDraft138(freshWorkoutState());durableState=JSON.stringify(fresh);return fresh;}
  const parsed=JSON.parse(stored);if(Number(parsed?.appSchema||0)>114){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Versão incompatível','Os dados foram gravados em uma versão mais recente. Atualize o aplicativo. Nenhum dado foi alterado.'),0);return freshWorkoutState();}if(!isValidWorkoutData(parsed))throw Error('Dados inválidos');
  auditDeduplicate138(parsed);const normalized=normalizeState(parsed);if(!isValidWorkoutData(normalized))throw Error("Migração inválida");const issues=auditIntegrity138(normalized);if(issues.length){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Dados inconsistentes','Foram encontrados registros que precisam de revisão. Nenhum dado foi alterado. '+issues.slice(0,4).join('; ')),0);}auditReadDraft138(normalized);durableState=JSON.stringify(normalized);return normalized;
 }catch(error){
  if(String(error?.message||'').startsWith('Histórico inconsistente:')){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Histórico inconsistente','Há sessões conflitantes. Nenhum dado foi alterado.'),0);return freshWorkoutState();}
  if(!primaryRead){workoutStorageReadBlocked=true;return freshWorkoutState();}
  try{const raw=localStorage.getItem('smartWorkoutRecoveryV2');const parsed=JSON.parse(raw);if(Number(parsed?.appSchema||0)>114||!isValidWorkoutData(parsed))throw Error('Sem recuperação');auditDeduplicate138(parsed);const recovered=normalizeState(parsed);if(!isValidWorkoutData(recovered)||auditIntegrity138(recovered).length)throw Error('Recuperação inválida');recovered.auditDraftGeneration138=newExerciseId('draft-base');const candidate=JSON.stringify(recovered);if(observedWorkoutRaw!==null){localStorage.setItem('meuTreinoRecoveryOriginal',observedWorkoutRaw);if(localStorage.getItem('meuTreinoRecoveryOriginal')!==observedWorkoutRaw)throw Error('Original não preservado');}localStorage.setItem('smartWorkoutData',candidate);if(localStorage.getItem('smartWorkoutData')!==candidate)throw Error('Recuperação não confirmada');durableState=JSON.stringify(recovered);observedWorkoutRaw=durableState;auditDraftAfterCommit138();storageRecoveryMessage='Foi recuperada a última cópia válida. Alterações mais recentes podem não ter sido preservadas.';setTimeout(()=>showCatalogNotice('Dados recuperados',storageRecoveryMessage),0);return recovered;}catch(_){workoutStorageReadBlocked=true;return freshWorkoutState();}
 }
}
function showWorkoutStorageReadWarning(){
  if(workoutStorageReadBlocked) document.getElementById('storageReadErrorDialog').hidden=false;
}
if(workoutStorageReadBlocked) setTimeout(showWorkoutStorageReadWarning,0);

// Prepara o candidato sem publicar o resultado ou tocar no armazenamento.
function recordPerformanceDay114(x){
 if(clockUnsafe110())return false;
 const saved=futureCurrent(x),now=Date.now();
 return MeuTreinoTrainingHistory.observeDay(x,saved?.meta,saved?.workouts,captureWorkoutCalendar(new Date(now)),now);
}
function prepareWorkoutForSave(state,selectedDay){
 if(state.emptyNewLibrary&&Object.values(state.workouts).some(a=>a.length))delete state.emptyNewLibrary;
 ensureUnits123(state);
 state.selectedDay=selectedDay;state.progressVersion=2;state.appSchema=114;
 if(state.sameDayReturn&&!clockUnsafe110()&&(state.sameDayReturn.date!==localDateKey()||Date.now()>=state.sameDayReturn.expiresAt))delete state.sameDayReturn;
 for(const d of days){const session=state.sessions?.[d];if(!isWorkoutOpenStatus(session?.status))continue;const marks=state.weeklyChecks?.[session.week||weekKey()]||{};session.performedLoads||={};(state.workouts[d]||[]).forEach((e,i)=>{const loads=session.performedLoads[e.id]||={};(marks[d+'_'+i]||[]).forEach((done,j)=>{if(done===true){if(loads[j]===undefined&&validLoad110(e,j,state))loads[j]=String(e.loads?.[j]??'');}else delete loads[j];});});}
 recordWeeklyPlan(state);
 recordPerformanceDay114(state);
 futurePrune(state);
 return state;
}

function save(source='ordinary'){
 if(globalThis.MeuTreinoStartupPending||globalThis.MeuTreinoWorkoutUI?.active)return false; // No legacy writes during preparation or activation.
 if(workoutStorageReadBlocked){hideUndo();showWorkoutStorageReadWarning();return false;}
 if(storageRollbackPending||tabConflict||unsaved110){hideUndo();return false;}
 try{if(localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw){hideUndo();showTabConflict();return false;}}catch(e){unsaved110=structuredClone(state);unsavedUndo110=pendingUndoEntry?structuredClone({...pendingUndoEntry,after:undoSnapshot(state)}):null;hideUndo();if(durableState)state=auditDurableSnapshot138();setTimeout(showSaveFailure110,0);return false;}
 if(source!=='card'&&!applyingUndo&&durableState&&(state.editRollback||state.buildRollback)){
  const previous=auditDurableSnapshot138();
  syncCommittedConsultations120(state,previous,source);
  const conflict=registrationChangeConflict(effectiveCatalog120(previous),effectiveCatalog120(state));
  if(conflict){state=previous;editingWorkout=!!state.editRollback;hideUndo();newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);variationCollision(conflict);return false;}
 }
 prepareWorkoutForSave(state,day);
 try{
  if(!persistWorkoutTransaction(state))throw Error('Gravação não confirmada');
  if(pendingUndoEntry){const entry=pendingUndoEntry;entry.after=undoSnapshot(state);showSavedUndo(entry);}
  else if(!applyingUndo&&undoHistory.length&&!undoStillCurrent(undoHistory[0]))hideUndo();
 }catch(error){
  unsaved110=structuredClone(state);unsavedUndo110=pendingUndoEntry?structuredClone({...pendingUndoEntry,after:undoSnapshot(state)}):null;
  hideUndo();
  if(durableState){state=auditDurableSnapshot138();day=days.includes(state.selectedDay)?state.selectedDay:day;try{newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);}catch(_){}}
  storageRollbackPending=true;setTimeout(()=>{try{render();renderAllCatalogLists();}finally{storageRollbackPending=false;}showSaveFailure110();},0);return false;
 }
 const summaryPage=document.getElementById('summaryPage');if(summaryPage&&!summaryPage.hidden&&typeof renderSummaryPage==='function')renderSummaryPage();
 if(typeof futureRefreshMenu==='function')futureRefreshMenu();
 return true;
}

