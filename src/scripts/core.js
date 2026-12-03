

// Referências explícitas aos controles do formulário. Isso evita depender
// do acesso implícito a elementos por seus IDs, que pode falhar em alguns
// navegadores móveis e WebViews e impedir a abertura dos modais.
const modal = document.getElementById('modal');
const fName = document.getElementById('fName');
const fNameSelect = document.getElementById('fNameSelect');
const fMuscle = document.getElementById('fMuscle');
const fEquipment = document.getElementById('fEquipment');
const fEquipmentEdit = document.getElementById('fEquipmentEdit');
const equipmentAddField = document.getElementById('equipmentAddField');
const equipmentEditField = document.getElementById('equipmentEditField');
const fExecution = document.getElementById('fExecution');
const fGrip = document.getElementById('fGrip');
const fSets = document.getElementById('fSets');
const fNote = document.getElementById('fNote');
const fDay = document.getElementById('fDay');
const exerciseForm = document.getElementById('exerciseForm');
let editingWorkout=false;
const addBtn = document.getElementById('addBtn');
const resetBtn = document.getElementById('resetBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const cancelBtn = document.getElementById('cancelBtn');

// ========================================
// TREINOS ORIGINAIS
// ========================================

const initial = {"Segunda":[],"Terça":[],"Quarta":[],"Quinta":[],"Sexta":[],"Sábado":[]};

// ========================================
// CONFIGURAÇÕES E ARMAZENAMENTO
// ========================================

const days=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

let day=null;
// O estado do controle geral é independente para cada dia da semana.
const allExercisesCollapsedByDay=Object.fromEntries(days.map(workoutDay=>[workoutDay,true]));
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
 document.getElementById('duplicateExerciseTitle').textContent='CRIAR VARIAÇÃO DO EXERCÍCIO';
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
function showSaveFailure110(){if(!unsaved110)return;saveWarning110=true;document.getElementById('auditSaveFailure')?.remove();auditDialog('auditSaveFailure','Falha ao salvar','Não foi possível salvar as últimas alterações. Não feche o aplicativo antes de tentar novamente ou exportar um backup com as alterações pendentes.',[['Tentar novamente',()=>retrySave110(),'primary'],['Exportar backup',()=>{auditExportPending();showSaveFailure110();},''],['Descartar alterações',()=>ruleConfirm('Descartar alterações','As alterações pendentes serão descartadas. Os últimos dados salvos serão mantidos.',()=>{unsaved110=null;unsavedUndo110=null;saveWarning110=false;location.reload();},()=>showSaveFailure110()),'danger']]);}

function retrySave110(){if(!unsaved110)return;const candidate=unsaved110;try{if(!persistWorkoutTransaction(candidate)){showSaveFailure110();return;}state=candidate;unsaved110=null;saveWarning110=false;if(unsavedUndo110){showSavedUndo(unsavedUndo110);}unsavedUndo110=null;editingWorkout=!!state.editRollback;day=state.selectedDay||day;renderAllCatalogLists();refreshAllStyledSelects();render();}catch(e){showSaveFailure110();}}
function showTabConflict(){hideUndo();unsavedUndo110=null;tabConflict=true;if(document.getElementById('tabConflictDialog'))return;const actions=[];if(unsaved110||durableState&&auditMeaningfulDifference(state,auditDurableSnapshot138()))actions.push(['Exportar backup',()=>{auditExportPending();showTabConflict();},'']);actions.push(['Atualizar sessão',()=>location.reload(),'primary']);auditDialog('tabConflictDialog','Sessão simultânea','O aplicativo identificou alterações em outra aba. Para proteger seus dados, esta sessão foi temporariamente bloqueada. Exporte um backup se houver alterações pendentes antes de atualizar.',actions);}

// A geração vincula o pequeno rascunho à base exata; importações e gravações completas
// invalidam automaticamente qualquer rascunho antigo, mesmo após interrupção.
function auditDraftValid138(x,d){return d===null||futureDataValid({futureDraft:d})&&futureTargetValid(x,d)&&(d.id===null||(x.futureAdjustments||[]).some(n=>n.id===d.id&&n.ficha===d.ficha&&n.exerciseId===d.exerciseId&&n.day===d.day));}
function auditApplyDraft138(x,overlay){if(overlay&&overlay.generation===x.auditDraftGeneration138){if(overlay.draft===null)delete x.futureDraft;else x.futureDraft=structuredClone(overlay.draft);}return x;}
function auditDurableSnapshot138(){return auditApplyDraft138(JSON.parse(durableState),draftOverlay138);}
function auditReadDraft138(x){draftOverlay138=null;observedDraftRaw138=localStorage.getItem(draftStorageKey138);if(!observedDraftRaw138)return x;try{const overlay=JSON.parse(observedDraftRaw138);if(!overlay||typeof overlay.generation!=='string'||!Object.hasOwn(overlay,'draft'))throw Error('Rascunho inválido');if(overlay.generation!==x.auditDraftGeneration138)return x;if(!auditDraftValid138(x,overlay.draft))throw Error('Rascunho sem vínculo');draftOverlay138=overlay;return auditApplyDraft138(x,overlay);}catch(e){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Rascunho inconsistente','O rascunho local não pôde ser validado. Nenhum dado foi alterado.'),0);return x;}}
function auditDraftAfterCommit138(){draftOverlay138=null;try{if(localStorage.getItem(draftStorageKey138)!==null)localStorage.removeItem(draftStorageKey138);observedDraftRaw138=localStorage.getItem(draftStorageKey138);}catch(e){console.warn('Rascunho anterior invalidado pela nova geração',e);}}
function auditDraftWrite138(desired){if(workoutStorageReadBlocked||tabConflict||unsaved110||storageRollbackPending||!auditDraftValid138(state,desired))return false;try{if(localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem(draftStorageKey138)!==observedDraftRaw138){showTabConflict();return false;}if(eq(state.futureDraft||null,desired))return true;if(typeof state.auditDraftGeneration138!=='string'||!observedWorkoutRaw){if(!futureCommit(()=>{},true))return false;}const overlay={generation:state.auditDraftGeneration138,draft:desired};const raw=JSON.stringify(overlay);localStorage.setItem(draftStorageKey138,raw);if(localStorage.getItem(draftStorageKey138)!==raw)throw Error('Rascunho não confirmado');observedDraftRaw138=raw;draftOverlay138=overlay;auditApplyDraft138(state,overlay);return true;}catch(e){console.warn(e);return false;}}
function persistWorkoutTransaction(next){if(!isValidWorkoutData(next))throw Error("Dados inválidos");const problems=auditIntegrity138(next);if(problems.length)throw Error('Dados inconsistentes: '+problems.slice(0,4).join('; '));const previous=localStorage.getItem('smartWorkoutData');if(tabConflict||previous!==observedWorkoutRaw||localStorage.getItem(draftStorageKey138)!==observedDraftRaw138){showTabConflict();return false;}if(!draftOverlay138&&typeof next.auditDraftGeneration138==='string'&&previous===JSON.stringify(next)){durableState=previous;return true;}const generation=newExerciseId('draft-base'),raw=JSON.stringify({...next,auditDraftGeneration138:generation});if(previous!==null){const parsed=JSON.parse(previous);if(!isValidWorkoutData(parsed))throw Error('Dados anteriores inválidos');localStorage.setItem('smartWorkoutRecoveryV2',previous);if(localStorage.getItem('smartWorkoutRecoveryV2')!==previous)throw Error('Cópia de recuperação não confirmada');}localStorage.setItem('smartWorkoutData',raw);if(localStorage.getItem('smartWorkoutData')!==raw){setStorageValue('smartWorkoutData',previous);throw Error('Gravação não confirmada');}next.auditDraftGeneration138=generation;durableState=raw;observedWorkoutRaw=raw;auditDraftAfterCommit138();try{const now=Date.now();if(!clockUnsafe110()&&now>=clockLastWrite110){localStorage.setItem('meuTreinoLastWriteAt',String(now));clockLastWrite110=now;}}catch(_){}return true;}
function backupSettingKeys(){return ['smartWorkoutNewExercisePickerSignatures','smartWorkoutUiState_v1','meuTreinoHistoryReviewAtV1'];}
function normalizedNewMarkers(values,catalog){const raw=new Set(Array.isArray(values)?values.filter(v=>typeof v==='string'):[]);return new Set((catalog||[]).filter(e=>raw.has(exerciseVariationSignature(e))||raw.has([e.name,e.muscle,e.equipment,e.execution,e.grip].map(v=>String(v??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')).join('|'))).map(exerciseVariationSignature));}
function collectBackupSettings(){const out=Object.fromEntries(backupSettingKeys().map(k=>[k,localStorage.getItem(k)]));out.smartWorkoutNewExercisePickerSignatures=JSON.stringify([...newExercisePickerSignatures]);return out;}
function validateBackupSettings(v){if(v===undefined)return {};if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Configurações inválidas');const out={};for(const k of backupSettingKeys()){if(!Object.hasOwn(v,k))continue;const raw=v[k];if(raw===null){out[k]=null;continue;}if(typeof raw!=='string')throw Error('Configuração inválida');if(k==='smartWorkoutNewExercisePickerSignatures'){const a=JSON.parse(raw);if(!Array.isArray(a)||!a.every(x=>typeof x==='string'))throw Error('Lista inválida');}else if(k==='smartWorkoutUiState_v1'){const a=JSON.parse(raw);if(!a||typeof a!=='object'||Array.isArray(a))throw Error('Interface inválida');}else if(!Number.isFinite(Number(raw)))throw Error('Data inválida');out[k]=raw;}return out;}
function updateImportedGreeting(){try{const name=JSON.parse(localStorage.getItem('smartWorkoutProfileV1')||'{}')?.profileName||'';document.querySelector('.greeting').textContent=name.trim()?'Olá, '+name.trim().split(/\s+/)[0]+'!':'Olá!';}catch(_){}}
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
recoverInterruptedImport();
try{observedProfileRaw=localStorage.getItem('smartWorkoutProfileV1');}catch(_){}
let state=loadState();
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
function persistUndoHistory(){try{localStorage.removeItem(UNDO_STORAGE_KEY);}catch(_){}}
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
for(const v of Object.values(x.sessions)){if(v.status==='paused'){v.status='active';const t=Date.parse(v.pausedAt||'');if(Number.isFinite(t)){v.excludedMs=(Number(v.excludedMs)||0)+Math.max(0,Math.min(Date.now(),new Date(new Date(v.startedAt).setHours(23,59,0,0)).getTime())-t);delete v.pausedAt;}}}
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
ensureUnits123(x);
x.appSchema=112;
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
function auditIntegrity138(x){
 const problems=[];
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
   if(!e||values.some((v,i)=>v===true&&i>=Number(e.sets)))problems.push('Marcação sem exercício ou série: '+k);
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
 if(!obj(raw)||!workouts(raw.workouts))return false;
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
  const parsed=JSON.parse(stored);if(Number(parsed?.appSchema||0)>112){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Versão incompatível','Os dados foram gravados em uma versão mais recente. Atualize o aplicativo. Nenhum dado foi alterado.'),0);return freshWorkoutState();}if(!isValidWorkoutData(parsed))throw Error('Dados inválidos');
  auditDeduplicate138(parsed);const normalized=normalizeState(parsed);if(!isValidWorkoutData(normalized))throw Error("Migração inválida");const issues=auditIntegrity138(normalized);if(issues.length){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Dados inconsistentes','Foram encontrados registros que precisam de revisão. Nenhum dado foi alterado. '+issues.slice(0,4).join('; ')),0);}auditReadDraft138(normalized);durableState=JSON.stringify(normalized);return normalized;
 }catch(error){
  if(String(error?.message||'').startsWith('Histórico inconsistente:')){workoutStorageReadBlocked=true;setTimeout(()=>showCatalogNotice('Histórico inconsistente','Há sessões conflitantes. Nenhum dado foi alterado.'),0);return freshWorkoutState();}
  if(!primaryRead){workoutStorageReadBlocked=true;return freshWorkoutState();}
  try{const raw=localStorage.getItem('smartWorkoutRecoveryV2');const parsed=JSON.parse(raw);if(Number(parsed?.appSchema||0)>112||!isValidWorkoutData(parsed))throw Error('Sem recuperação');auditDeduplicate138(parsed);const recovered=normalizeState(parsed);if(!isValidWorkoutData(recovered)||auditIntegrity138(recovered).length)throw Error('Recuperação inválida');recovered.auditDraftGeneration138=newExerciseId('draft-base');const candidate=JSON.stringify(recovered);if(observedWorkoutRaw!==null){localStorage.setItem('meuTreinoRecoveryOriginal',observedWorkoutRaw);if(localStorage.getItem('meuTreinoRecoveryOriginal')!==observedWorkoutRaw)throw Error('Original não preservado');}localStorage.setItem('smartWorkoutData',candidate);if(localStorage.getItem('smartWorkoutData')!==candidate)throw Error('Recuperação não confirmada');durableState=JSON.stringify(recovered);observedWorkoutRaw=durableState;auditDraftAfterCommit138();storageRecoveryMessage='Foi recuperada a última cópia válida. Alterações mais recentes podem não ter sido preservadas.';setTimeout(()=>showCatalogNotice('Dados recuperados',storageRecoveryMessage),0);return recovered;}catch(_){workoutStorageReadBlocked=true;return freshWorkoutState();}
 }
}
function showWorkoutStorageReadWarning(){
  if(workoutStorageReadBlocked) document.getElementById('storageReadErrorDialog').hidden=false;
}
if(workoutStorageReadBlocked) setTimeout(showWorkoutStorageReadWarning,0);

function save(source='ordinary'){
 if(workoutStorageReadBlocked){hideUndo();showWorkoutStorageReadWarning();return false;}
 if(storageRollbackPending||tabConflict||unsaved110){hideUndo();return false;}
 try{if(localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw){hideUndo();showTabConflict();return false;}}catch(e){unsaved110=structuredClone(state);unsavedUndo110=pendingUndoEntry?structuredClone({...pendingUndoEntry,after:undoSnapshot(state)}):null;hideUndo();if(durableState)state=auditDurableSnapshot138();setTimeout(showSaveFailure110,0);return false;}
 if(source!=='card'&&!applyingUndo&&durableState&&(state.editRollback||state.buildRollback)){
  const previous=auditDurableSnapshot138();
  syncCommittedConsultations120(state,previous,source);
  const conflict=registrationChangeConflict(effectiveCatalog120(previous),effectiveCatalog120(state));
  if(conflict){state=previous;editingWorkout=!!state.editRollback;hideUndo();newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);variationCollision(conflict);return false;}
 }
 if(state.emptyNewLibrary&&Object.values(state.workouts).some(a=>a.length))delete state.emptyNewLibrary;
 ensureUnits123(state);
 state.selectedDay=day;state.progressVersion=2;state.appSchema=112;
 if(state.sameDayReturn&&!clockUnsafe110()&&(state.sameDayReturn.date!==localDateKey()||Date.now()>=state.sameDayReturn.expiresAt))delete state.sameDayReturn;
 for(const d of days){const session=state.sessions?.[d];if(!isWorkoutOpenStatus(session?.status))continue;const marks=state.weeklyChecks?.[session.week||weekKey()]||{};session.performedLoads||={};(state.workouts[d]||[]).forEach((e,i)=>{const loads=session.performedLoads[e.id]||={};(marks[d+'_'+i]||[]).forEach((done,j)=>{if(done===true){if(loads[j]===undefined&&validLoad110(e,j))loads[j]=String(e.loads?.[j]??'');}else delete loads[j];});});}
 recordWeeklyPlan(state);
 futurePrune(state);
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

// ========================================
// CONTROLE DE INÍCIO E FINALIZAÇÃO
// ========================================

function getWorkoutStatus(){

state.sessions=state.sessions||{};

const currentWeek=weekKey();
let session=state.sessions[day];

// Cada sessão pertence a um ciclo semanal.
// Quando a semana muda (domingo), o status volta automaticamente
// para "idle", mesmo que o treino tenha sido finalizado ou ficado pendente.
if(!session || (session.week!==currentWeek && !isWorkoutOpenStatus(session.status))){

session={

status:'idle',
startedAt:null,
finishedAt:null,
resetExpiresAt:null,
restartCount:0,
week:currentWeek,
cancelOpportunityConsumed:false,
cancelAvailableUntil:null,
preStartSnapshot:null

};

state.sessions[day]=session;
if(!auditNavigationOnly)save();

}

if(!Number.isFinite(Number(session.resetExpiresAt))) session.resetExpiresAt=null;
if(!Number.isFinite(Number(session.restartCount))) session.restartCount=0;
if(typeof session.cancelOpportunityConsumed!=='boolean') session.cancelOpportunityConsumed=false;
if(!Object.prototype.hasOwnProperty.call(session,'cancelAvailableUntil')) session.cancelAvailableUntil=null;
if(!Object.prototype.hasOwnProperty.call(session,'preStartSnapshot')) session.preStartSnapshot=null;
return session;

}

function getNextOpenWorkoutMidnight(fromDate=new Date()){
  // Procura a próxima data de treino ainda em aberto (segunda a sábado).
  const weekdayNames={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'};
  for(let offset=1;offset<=21;offset++){
    const candidate=new Date(fromDate.getFullYear(),fromDate.getMonth(),fromDate.getDate()+offset,0,0,0,0);
    const workoutDay=weekdayNames[candidate.getDay()];
    if(!workoutDay) continue;
    if(!(state.workouts[workoutDay]||[]).length) continue;
    const candidateWeekStart=new Date(candidate.getFullYear(),candidate.getMonth(),candidate.getDate());
    candidateWeekStart.setDate(candidateWeekStart.getDate()-candidateWeekStart.getDay());
    const candidateWeekKey=candidateWeekStart.getFullYear()+'-'+String(candidateWeekStart.getMonth()+1).padStart(2,'0')+'-'+String(candidateWeekStart.getDate()).padStart(2,'0');
    const status=candidateWeekKey===weekKey()?getWorkoutStatusForDay(workoutDay):'idle';
    if(status==='idle' && !isDayWorkoutCompleted(workoutDay)) return candidate.getTime();
  }
  // Fallback seguro: próxima meia-noite, caso não haja treino aberto na janela.
  return new Date(fromDate.getFullYear(),fromDate.getMonth(),fromDate.getDate()+1,0,0,0,0).getTime();
}

function localDateKey(date=new Date()){
  return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}

function actionDeadline(session){
 if(session?.status!=='finished'||session.week!==weekKey())return 0;
 const t=Date.parse(session.finishedAt||'');if(!Number.isFinite(t))return 0;
 const d=new Date(t);d.setHours(23,59,0,0);
 return Math.min(Number(session.returnExpiresAt??session.resetExpiresAt)||0,t+600000,d.getTime());
}
function protectedWorkoutDay(){return days.find(d=>actionDeadline(state.sessions?.[d])>Date.now())||null;}
function workoutEditProtected(){return hasWorkoutInProgress()||!!protectedWorkoutDay();}
function linkedAttribute(category,value){return Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===comparisonKey(value));}
function linkedSignature(sig){return Object.values(state.workouts).flat().some(e=>exerciseVariationSignature(e)===sig);}
function finalWeekVisual(session){return session.status==='finished'&&actionDeadline(session)<=Date.now();}
function workoutActionSafe(){return !clockUnsafe110()&&!tabConflict&&!workoutStorageReadBlocked&&!unsaved110&&!state.buildMode&&!editingWorkout;}
function startWorkout(){
if(protectedWorkoutDay()||!workoutActionSafe())return;
 const todayCutoff=new Date();todayCutoff.setHours(23,59,0,0);if(Date.now()>=todayCutoff.getTime())return;
if(clockUnsafe110()){if(clockHeldWeek110!=null)showClock110();return;}
  if(!(state.workouts[day]||[]).length){showCatalogNotice("Iniciar treino","Nenhum exercício foi adicionado a este dia.");return;}
if(state.buildMode||editingWorkout)return;
  if(duplicateLinks(state.workouts).length){showCatalogNotice("Exercícios vinculados mais de uma vez","A ficha contém vínculos duplicados de uma versão anterior. Retire os vínculos repetidos antes de iniciar.");return;}
  if((state.workouts[day]||[]).some(e=>libraryMissing(e).length)){showCatalogNotice('Treino indisponível','Substitua os exercícios ou atributos excluídos antes de iniciar o treino.');return;}
  const session=getWorkoutStatus();
  if(session.status!=='idle') return;

  // Apenas um treino pode permanecer em andamento por vez, independentemente do dia.
  const otherActiveDay=days.find(workoutDay=>
    workoutDay!==day && isWorkoutOpenStatus(getWorkoutStatusForDay(workoutDay))
  );
  if(otherActiveDay){
    const toast=document.getElementById('undoToast');
    const message=document.getElementById('undoMessage');
    const undoButton=document.getElementById('undoBtn');
    if(toast && message){
      hideUndo();
      message.textContent=`O treino de ${otherActiveDay} já está em andamento. Finalize ou reinicie esse treino antes de iniciar outro.`;
      if(undoButton) undoButton.hidden=true;
      toast.classList.add('show');
      undoTimer=setTimeout(hideUndo,4000);
    }
    return;
  }

  const weeklyProgress=weekData();
  const dayProgressSnapshot={};
  Object.keys(weeklyProgress).filter(key=>key.startsWith(day+'_')).forEach(key=>{
    dayProgressSnapshot[key]=structuredClone(weeklyProgress[key]);
  });
  session.preStartSnapshot={
    sessionBefore:structuredClone({...session,preStartSnapshot:null}),
    progress:dayProgressSnapshot,
    todayNoticeDismissedDate:state.todayNoticeDismissedDate??null,
    todayNoticeResumeAt:state.todayNoticeResumeAt??null
  };
  session.cancelOpportunityConsumed=true;
  session.cancelAvailableUntil=null;
  session.status='active';
  session.performedLoads={};
  session.startedAt=new Date().toISOString();
  session.finishedAt=null;
  session.resetExpiresAt=null;
  const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
  // Iniciar o treino de hoje mantém o aviso durante toda a sessão.
  // Iniciar outro dia adia o próximo aviso até a meia-noite do próximo treino em aberto.
  if(day!==todayName) state.todayNoticeResumeAt=getNextOpenWorkoutMidnight(new Date());
  save();
  render();
}

const ACTION_DIALOG_MAX_MS=60000;

function finishWorkout(options={}){
if(clockUnsafe110()){if(!options.automatic&&clockHeldWeek110!=null)showClock110();return;}
if(state.buildMode)return;
  const targetDay=options.targetDay||day;
  let forcedFinishedAt=options.finishedAt||null;
  const session=options.targetDay ? state.sessions?.[targetDay] : getWorkoutStatus();
  if(!session) return;
  if(!isWorkoutOpenStatus(session.status)) return;
  const cutoff=new Date(session.startedAt);cutoff.setHours(23,59,0,0);if(!options.automatic&&Number.isFinite(cutoff.getTime())&&Date.now()>=cutoff.getTime()){options={...options,automatic:true};forcedFinishedAt=cutoff.toISOString();}
  const wk=session.week||weekKey();
  const marks=(state.weeklyChecks[wk]||={});
  if(!(state.workouts[targetDay]||[]).some((e,i)=>(marks[targetDay+'_'+i]||[]).slice(0,Number(e.sets)||1).some(v=>v===true))){
    const cancel=()=>{
      if(!isWorkoutOpenStatus(session.status))return;
      const protectedRecord=session.actionRecovery;
      if(protectedRecord){
        Object.keys(marks).filter(k=>k.startsWith(targetDay+'_')).forEach(k=>delete marks[k]);
        Object.assign(marks,structuredClone(protectedRecord.progress));
        const prior=structuredClone(protectedRecord.session);
        prior.restartCount=Math.max(Number(prior.restartCount)||0,Number(session.restartCount)||0);
        if(options.automatic){prior.resetExpiresAt=null;prior.returnExpiresAt=null;}
        state.sessions[targetDay]=prior;
        state.workouts[targetDay]=structuredClone(protectedRecord.workouts);
        state.todayNoticeDismissedDate=protectedRecord.todayNoticeDismissedDate;state.todayNoticeResumeAt=protectedRecord.todayNoticeResumeAt;
        if(!state.completedWorkouts.some(w=>w.id===protectedRecord.record.id))state.completedWorkouts.push(structuredClone(protectedRecord.record));
        save();render();return;
      }
      const snapshot=session.preStartSnapshot;
      Object.keys(marks).filter(k=>k.startsWith(targetDay+'_')).forEach(k=>delete marks[k]);
      if(snapshot){Object.assign(marks,structuredClone(snapshot.progress||{}));state.todayNoticeDismissedDate=snapshot.todayNoticeDismissedDate;state.todayNoticeResumeAt=snapshot.todayNoticeResumeAt;}
      if(snapshot?.sessionBefore){state.sessions[targetDay]=structuredClone(snapshot.sessionBefore);}else Object.assign(session,{status:'idle',startedAt:null,finishedAt:null,resetExpiresAt:null,cancelAvailableUntil:null,preStartSnapshot:null,performedLoads:{}});
      // Cancelar o treino de hoje sem séries deve reativar o aviso, sem afetar a recuperação de um treino já registrado.
      const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
      if(targetDay===todayName&&state.sessions[targetDay]?.status==='idle'&&!isDayWorkoutCompleted(targetDay)){state.todayNoticeDismissedDate=null;state.todayNoticeResumeAt=null;}
      save();render();
    };if(options.automatic)cancel();else ruleConfirm('Cancelar treino',session.actionRecovery?'Nenhuma série foi realizada. Ao cancelar, o registro da última finalização será restaurado.':'Nenhuma série foi concluída. Deseja cancelar o treino sem registrar a realização?',cancel);return;
  }
  session.status='finished';
  session.cancelAvailableUntil=null;
  session.preStartSnapshot=null;
  session.finishedAt=forcedFinishedAt||new Date().toISOString();
  // Guarda um retrato de todos os exercícios previstos nesta sessão finalizada.
  // Preserva também as séries não realizadas, sem incluí-las nas médias de carga.
  state.completedWorkouts=Array.isArray(state.completedWorkouts)?state.completedWorkouts:[];
  const completedExercises=(state.workouts[targetDay]||[]).flatMap((exercise,index)=>{
    const count=Number(exercise.sets)||1;
    const historicalWeek=session.week||weekKey();
    const historicalChecks=state.weeklyChecks?.[historicalWeek]||{};
    const checks=Array.isArray(historicalChecks[targetDay+'_'+index])?historicalChecks[targetDay+'_'+index]:[];
    const completed=Array.from({length:count},(_,setIndex)=>checks[setIndex]===true);
    // Registra cada série confirmada individualmente; séries não realizadas ficam vazias.
    const loads=Array.from({length:count},(_,setIndex)=>completed[setIndex]?String(session.performedLoads?.[exercise.id]?.[setIndex]??(exercise.loads||[])[setIndex]??'').trim():'');
    const measureUnit123=exerciseUnit123(exercise);
    const numericLoads=loads.filter(value=>value!=='').map(value=>measureUnit123==='time'?parseTimeMinutes(value):weeklyNumber(value)).filter(Number.isFinite);
    return [{
      exerciseId:exercise.id||(exercise.id='exercise_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9)),
      exerciseName:String(exercise.name||'Exercício'),
      muscle:String(exercise.muscle||''),measureUnit123,
      equipment:String(exercise.equipment||''),
      execution:String(exercise.execution||'-'),grip:String(exercise.grip||'-'),variationSignature:exerciseVariationSignature(exercise),evolutionVersion:evolutionVersion(exercise),
      loads,
      completedSets:completed,
      average:numericLoads.length?numericLoads.reduce((sum,value)=>sum+value,0)/numericLoads.length:null
    }];
  });
  // Uma sessão reiniciada substitui o seu próprio registro anterior SOMENTE
  // quando a nova finalização é confirmada. Outros treinos não são afetados.
  const replacementId=session.replacesCompletedWorkoutId||null;
  const replacementIndex=replacementId
    ?state.completedWorkouts.findIndex(item=>item.id===replacementId && item.day===targetDay && item.week===(session.week||weekKey()))
    :-1;
  const finishedRecord={
    id:replacementIndex>=0?state.completedWorkouts[replacementIndex].id:session.actionRecovery?.record?.id||'workout_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8),
    day:targetDay,
    trainingId:state.trainingLibrary.current.id,
    planningCycle:planningCycle122(state.trainingLibrary.current),
    trainingName:state.trainingLibrary.current.name,
    week:session.week||weekKey(),
    startedAt:session.startedAt,
    finishedAt:session.finishedAt,
    durationMs:Math.max(0,Date.parse(session.finishedAt)-Date.parse(session.startedAt)-(Number(session.excludedMs)||0)),
    exercises:completedExercises
  };
  if(replacementIndex>=0) state.completedWorkouts.splice(replacementIndex,1,finishedRecord);
  else state.completedWorkouts.push(finishedRecord);
  session.replacesCompletedWorkoutId=null;
  // O primeiro encerramento válido do ciclo libera Reiniciar por até 10 minutos.
  // Depois de usar Reiniciar uma vez, o segundo encerramento não libera outro reinício.
  delete session.actionRecovery;
  session.returnExpiresAt=options.automatic?null:Date.parse(session.finishedAt)+600000;
  session.resetExpiresAt=options.automatic||Number(session.restartCount)>0?null:session.returnExpiresAt;
  const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
  if(!options.automatic && targetDay===todayName) state.todayNoticeDismissedDate=localDateKey();
  save();
  if(document.getElementById('forgottenWorkoutConfirm')) document.getElementById('forgottenWorkoutConfirm').hidden=true;
  render();
}

function isDayWorkoutCompleted(targetDay, source=state){
  const exercises=source.workouts[targetDay]||[];
  if(source.sessions?.[targetDay]?.week===weekKey()&&source.sessions[targetDay].status==='finished')return true;
  if(!exercises.length) return false;
  const checks=source===state?weekData():(source.weeklyChecks?.[weekKey()]||{});
  return exercises.every((exercise,index)=>{
    const setCount=+exercise.sets||1;
    const completed=checks[targetDay+'_'+index];
    for(let setIndex=0;setIndex<setCount;setIndex++){
      if(completed?.[setIndex]!==true) return false;
    }
    return true;
  });
}

function getWorkoutStatusForDay(targetDay){
state.sessions=state.sessions||{};
const currentWeek=weekKey();
let session=state.sessions[targetDay];
if(!session || (session.week!==currentWeek && !isWorkoutOpenStatus(session.status))){
session={status:'idle',startedAt:null,finishedAt:null,resetExpiresAt:null,restartCount:0,week:currentWeek,cancelOpportunityConsumed:false,cancelAvailableUntil:null,preStartSnapshot:null};
state.sessions[targetDay]=session;
}
return session.status;
}

let resetButtonExpiryTimer=null;
function renderWorkoutButtons(){
const building=!!state.buildMode;document.body.classList.toggle("building-workout",building);document.getElementById("buildControls").hidden=!building;document.getElementById("buildFinishBtn").hidden=!building;document.getElementById("buildCancelBtn").hidden=!building;
  syncMoveDayLock();

const session=getWorkoutStatus();

const startBtn=document.getElementById(
'startWorkoutBtn'
);

const finishBtn=document.getElementById(
'finishWorkoutBtn'
);
const resetIcon=document.getElementById('resetBtn');
const remaining=actionDeadline(session)-Date.now();
const canReturn=remaining>0&&workoutActionSafe()&&!hasWorkoutInProgress();
const canReset=canReturn&&(Number(session.restartCount)||0)===0;
const actions=document.getElementById('workoutQuickActions');
const pauseButton=document.getElementById('pauseWorkoutBtn');
const open=isWorkoutOpenStatus(session.status);
const visible=open||remaining>0;
if(actions)actions.hidden=!visible;
resetIcon.hidden=!visible;resetIcon.disabled=!canReset;
pauseButton.hidden=!visible;pauseButton.disabled=!canReturn;
const countdown=document.getElementById('workoutActionCountdown');
countdown.hidden=remaining<=0;
if(remaining>0){const sec=Math.ceil(remaining/1000);countdown.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}

if(session.status==='idle'){
startBtn.classList.remove('paused');

const activeWorkoutDay=days.find(workoutDay=>workoutDay!==day && isWorkoutOpenStatus(getWorkoutStatusForDay(workoutDay)));
const todayCutoff=new Date();todayCutoff.setHours(23,59,0,0);
const startBlocked=Boolean(activeWorkoutDay)||!!protectedWorkoutDay()||editingWorkout||Date.now()>=todayCutoff.getTime();

const wasRestarted=(Number(session.restartCount)||0)>0;
if(wasRestarted){
  startBtn.innerHTML='<span class="workout-indicator restart-start-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.7-2L20 12M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.7 2L4 12"/></svg></span><span class="workout-label">REINICIAR TREINO</span>';
}else{
  startBtn.innerHTML='<span class="workout-indicator" aria-hidden="true"><svg viewBox="0 0 32 24" focusable="false"><path d="M2 8h3V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h10V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h3v8h-3v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4H11v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4H2z"/></svg></span><span class="workout-label">INICIAR TREINO</span>';
}

// Quando outro dia estiver ativo, preserve a bolinha do indicador, mas deixe-a vazia.
const startIndicator=startBtn.querySelector('.workout-indicator');
if(startBlocked && startIndicator) startIndicator.innerHTML='';
startBtn.disabled=startBlocked;
startBtn.title=editingWorkout?'Conclua a edição antes de iniciar o treino.':startBlocked?'Aguarde a conclusão do treino ou do prazo de retomada.':'';

startBtn.classList.remove('active');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">FINALIZAR TREINO</span>';

finishBtn.disabled=true;

}

else if(isWorkoutOpenStatus(session.status)){

startBtn.innerHTML='<span class="workout-indicator" aria-hidden="true">'+(session.status==='paused'?'<svg viewBox="0 0 24 24" focusable="false"><path d="M8 5v14M16 5v14"/></svg>':'<svg viewBox="0 0 32 24" focusable="false"><path d="M2 8h3V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h10V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4h3v8h-3v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-4H11v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4H2z"/></svg>')+'</span><span class="workout-label">'+(Number(session.restartCount)>0?'TREINO REINICIADO':'TREINO EM ANDAMENTO')+'</span>';

startBtn.disabled=true;

startBtn.classList.add('active');
startBtn.classList.toggle('paused',session.status==='paused');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">FINALIZAR TREINO</span>';

finishBtn.disabled=false;

}

else if(session.status==='finished'){
startBtn.classList.remove('paused');

startBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">TREINO FINALIZADO</span>';

startBtn.disabled=true;

startBtn.classList.remove('active');

finishBtn.innerHTML='<span class="workout-indicator workout-check-indicator" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12.5 9.2 18 20 6"/></svg></span><span class="workout-label">TREINO FINALIZADO</span>';

finishBtn.disabled=true;

}

const anyOpen=hasWorkoutInProgress();
if(anyOpen||building) editingWorkout=false;
const toolbar=addBtn.closest('.toolbar');
toolbar.hidden=anyOpen||!!protectedWorkoutDay();
startBtn.hidden=editingWorkout;
finishBtn.hidden=!open||building||editingWorkout;
finishBtn.parentElement.hidden=!building&&!open&&!editingWorkout;
document.getElementById('editWorkoutControls').hidden=!editingWorkout;
document.getElementById('editWorkoutFinishBtn').hidden=!editingWorkout;
document.getElementById('editWorkoutCancelBtn').hidden=!editingWorkout;
finishBtn.parentElement.classList.toggle('paired-mode',building||editingWorkout);
syncFichaModeButtons();
const normalShortcuts=!anyOpen&&!protectedWorkoutDay();
toolbar.classList.toggle('normal-shortcuts',normalShortcuts);
for(const id of ['quickEditBtn','quickBuildBtn']){const b=document.getElementById(id);b.hidden=!normalShortcuts;b.disabled=!normalShortcuts||building||editingWorkout||workoutStorageReadBlocked||!!protectedWorkoutDay();}
if(editingWorkout&&actions)actions.hidden=true;
addBtn.hidden=true;
addBtn.disabled=anyOpen;
 syncProtectedControls();
// Só permite marcar séries e exercícios enquanto o treino estiver ativo.
const canMarkProgress=isWorkoutOpenStatus(session.status);
 syncFinalExerciseVisual(session);
document.querySelectorAll('.set-done-btn,.exercise-done-btn').forEach(button=>{
const card=button.closest("[data-exercise-index]");const e=state.workouts[day]?.[Number(card?.dataset.exerciseIndex)];const j=button.classList.contains("set-done-btn")?Array.from(card?.querySelectorAll(".set-done-btn")||[]).indexOf(button):-1;button.disabled=!canMarkProgress||(j>=0&&!validLoad110(e,j)&&!button.classList.contains("done"));
});

}

// ========================================
// RENDERIZAÇÃO
// ========================================

function syncProgressOverviewToggle(expanded){
  const content=document.getElementById('progressOverviewContent');
  const button=document.getElementById('progressOverviewToggle');
  if(!content || !button) return;

  content.hidden=!expanded;
  const isExpanded=!content.hidden;
  button.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

  const label=isExpanded?'Recolher barras de progresso':'Expandir barras de progresso';
  button.setAttribute('aria-label',label);
  button.title=label;
}

function toggleProgressOverview(){
  const content=document.getElementById('progressOverviewContent');
  if(!content) return;
  syncProgressOverviewToggle(content.hidden);
}


(function initializeProgressOverviewCollapsed(){
  const init=()=>syncProgressOverviewToggle(false);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

function toggleAllExerciseDetails(){
  const motionBefore=motionCapture128();
  allExercisesCollapsed=[...document.querySelectorAll("#exerciseList .exercise")].some(card=>card.classList.contains("is-collapsed"));
  // Atua somente sobre os cards do treino/dia atualmente exibido.
  allExercisesCollapsed=!allExercisesCollapsed;
  allExercisesCollapsedByDay[day]=allExercisesCollapsed;

  // Remove apenas as exceções individuais deste dia; os demais dias preservam seu estado.
  for(const key of exerciseCollapseOverrides.keys()){
    if(key.startsWith(day+'_')) exerciseCollapseOverrides.delete(key);
  }

  document.querySelectorAll('#exerciseList .exercise').forEach(card=>{
    card.classList.toggle('is-collapsed',allExercisesCollapsed);
    const button=card.querySelector('.exercise-collapse-btn:not(.exercise-collapse-all-btn)');
    if(button) updateExerciseCollapseButton(button,allExercisesCollapsed);
  });
  updateExerciseListToggle();
  alignExerciseDragHandles();
  motionCards128(motionBefore);
}

function updateExerciseCollapseButton(button,collapsed){
  const arrowPath=collapsed?'m6 9 6 6 6-6':'m6 15 6-6 6 6';
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrowPath}"/></svg>`;
  button.setAttribute('aria-expanded',String(!collapsed));
  button.title=collapsed?'Expandir este exercício':'Recolher este exercício';
  button.setAttribute('aria-label',button.title);
}

function toggleExerciseDetails(index,button){
  const card=button.closest('.exercise');
  if(!card) return;
  const motionBefore=motionCapture128();
  const collapsed=!card.classList.contains('is-collapsed');
  card.classList.toggle('is-collapsed',collapsed);
  exerciseCollapseOverrides.set(`${day}_${index}`,collapsed);
  updateExerciseCollapseButton(button,collapsed);
  if(!collapsed) alignExerciseDragHandles();
  motionCards128(motionBefore);
}

function updateExerciseListToggle(){
  const button=document.querySelector('#exerciseList .exercise-collapse-all-btn');
  if(!button) return;

  // Seta para baixo = cards recolhidos (ação: expandir).
  // Seta para cima = cards expandidos (ação: recolher).
  const anyCollapsed=[...document.querySelectorAll('#exerciseList .exercise')].some(card=>card.classList.contains('is-collapsed'));
  const arrowPath=anyCollapsed?'M6 6l6 5 6-5 M6 13l6 5 6-5':'M6 11l6-5 6 5 M6 18l6-5 6 5';
  const label=anyCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino';
  button.setAttribute('aria-expanded',String(!anyCollapsed));
  button.setAttribute('aria-label',label);
  button.title=label;
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrowPath}"/></svg>`;
}

function alignExerciseDragHandles(){
  const cards=[...document.querySelectorAll('#exerciseList .exercise')];

  // Todos os cabeçalhos passam a reservar a altura do maior cabeçalho visível.
  // Assim, a seta Expandir e a alça Mover ocupam a mesma coordenada vertical
  // em todos os cards, mesmo quando algum exercício tem menos informações.
  cards.forEach(card=>{
    const head=card.querySelector('.exhead');
    if(head) head.style.minHeight='';
  });
  const maxHeadHeight=cards.reduce((max,card)=>{
    const head=card.querySelector('.exhead');
    return head ? Math.max(max,head.getBoundingClientRect().height) : max;
  },0);
  cards.forEach(card=>{
    const head=card.querySelector('.exhead');
    if(head && maxHeadHeight) head.style.minHeight=`${maxHeadHeight}px`;
  });

  cards.forEach(card=>{
    const check=card.querySelector('.exercise-head-controls .exercise-done-btn');
    const collapse=card.querySelector('.exercise-collapse-btn');
    if(!check) return;
    const checkRect=check.getBoundingClientRect();
    const checkCenterX=checkRect.left+checkRect.width/2;
    const collapseRow=card.querySelector('.exercise-collapse-row');
    if(collapseRow && collapse){
      collapseRow.style.removeProperty('translate');
      const lastButton=collapseRow.lastElementChild;
      if(lastButton){
        const r=lastButton.getBoundingClientRect();
        collapseRow.style.setProperty('translate',`${checkCenterX-(r.left+r.width/2)}px 0px`,'important');
      }
    }

    // Centraliza horizontalmente a coluna de ações sob o botão de check.
    // Usa a propriedade translate para não alterar dimensões, fluxo, padding,
    // gaps ou o transform vertical já existente.
    const actions=card.querySelector('.actions');
    if(actions && !card.closest('#exerciseList') && getComputedStyle(actions).display!=='none'){
      actions.style.removeProperty('translate');
      const actionsRect=actions.getBoundingClientRect();
      const actionsCenterX=actionsRect.left + actionsRect.width/2;
      const corridaExtraLeft = 0;
      actions.style.setProperty(
        'translate',
        `${checkCenterX-actionsCenterX-corridaExtraLeft}px -13px`,
        'important'
      );
    }
  });
  if(typeof window.alignLoadIconsNow==='function') window.alignLoadIconsNow();
}

window.addEventListener('resize',alignExerciseDragHandles);

function closeDayWorkoutPreview(){
  document.getElementById('dayWorkoutPreview')?.remove();
}
function showDayWorkoutPreview(targetDay,anchor){
  closeDayWorkoutPreview();
  const exercises=state.workouts[targetDay]||[];
  const panel=document.createElement('div');
  panel.id='dayWorkoutPreview';
  panel.className='day-workout-preview';
  panel.innerHTML=exercises.length?exercises.map(ex=>`
    <div class="day-preview-row">
      <div class="day-preview-main">
        <strong>${esc(ex.name||'Exercício')}</strong>
        <small>${esc(ex.muscle||'Grupo muscular não informado')}</small>
      </div>
      <div class="day-preview-side">
        <span>${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}</span>
        <small>${esc(ex.equipment||'Sem equipamento informado')}</small>
      </div>
    </div>`).join(''):'<div class="day-preview-empty">Nenhum exercício cadastrado</div>';
  document.body.appendChild(panel);
  const rect=anchor.getBoundingClientRect();
  const width=Math.min(290,window.innerWidth-24);
  panel.style.width=width+'px';
  const left=Math.max(10,Math.min(window.innerWidth-width-10,rect.left+rect.width/2-width/2));
  panel.style.left=left+'px';
  panel.style.top=Math.min(window.innerHeight-12,rect.bottom+17)+'px';
  panel.style.setProperty('--preview-pointer-x',Math.max(14,Math.min(width-14,rect.left+rect.width/2-left))+'px');
  const maxHeight=Math.max(120,window.innerHeight-rect.bottom-30);
  panel.style.maxHeight=Math.min(390,maxHeight)+'px';
}
window.addEventListener('scroll',closeDayWorkoutPreview,{passive:true});
window.addEventListener('resize',closeDayWorkoutPreview);
window.addEventListener('blur',closeDayWorkoutPreview);


function render(){

allExercisesCollapsed=allExercisesCollapsedByDay[day]??true;

const dayLabel={

Segunda:'SEGUNDA-FEIRA',
Terça:'TERÇA-FEIRA',
Quarta:'QUARTA-FEIRA',
Quinta:'QUINTA-FEIRA',
Sexta:'SEXTA-FEIRA',
Sábado:'SÁBADO'

}[day]||day.toUpperCase();

const dayExercises=state.workouts[day]||[];

const muscleGroups=[
...new Set(
dayExercises
.map(e=>(e.muscle||'').trim())
.filter(Boolean)
)
];

document.getElementById('dayTitle').textContent=
dayLabel;

document.getElementById('dayMuscles').textContent=
muscleGroups.length
?muscleGroups.map(m=>m.toUpperCase()).join(' | ')
:'Grupos musculares não informados';



const todayWeekday={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
const todayNoticeSuppressed=!!state.todayNoticeResumeAt && Date.now()<Number(state.todayNoticeResumeAt);
const todayAlreadyDismissed=state.todayNoticeDismissedDate===localDateKey();
const neutralDayNav=!!state.buildMode||editingWorkout;
document.getElementById('daynav').innerHTML=
days.map(d=>{
  const workoutStatus=getWorkoutStatusForDay(d);
  const inProgress=!neutralDayNav&&workoutStatus==='active';
  // Durante a edição, preserva a conclusão visual da ficha antes das alterações.
  const completionSource=editingWorkout?(state.editRollback?.snapshot||state):state;
  const finished=!state.buildMode&&(editingWorkout
    ?completionSource.sessions?.[d]?.week===weekKey()&&completionSource.sessions[d].status==='finished'
    :workoutStatus==='finished');
  const completed=!state.buildMode&&(finished||isDayWorkoutCompleted(d,completionSource));
  const showTodayNotice=!neutralDayNav&&d===todayWeekday && !todayNoticeSuppressed && !todayAlreadyDismissed && workoutStatus!=='finished' && (isWorkoutOpenStatus(workoutStatus)||!isDayWorkoutCompleted(d)) && (state.workouts[d]||[]).length>0;
  const dayText=d.slice(0,3).toUpperCase();
  const selected=d===day;
  const statusText=completed?'Treino concluído':inProgress?'Treino em andamento':'';
  const statusIcon=completed?'<span class="day-completed-check" aria-hidden="true">✓</span>':inProgress?'<svg class="day134-clock" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>':'';
  const dayLabel=[dayText+(showTodayNotice?' É HOJE!':''),weekdayFull(d),d===todayWeekday?'Hoje':'',statusText,selected?'Selecionado':''].filter(Boolean).join(', ');
  return `<div class="day-item ${selected?'active':''} ${completed?'completed':''} ${finished?'finished':''} ${inProgress?'workout-in-progress':''}" data-day-item="${d}">
    <button type="button" class="daybtn ${selected?'active':''} ${completed?'completed':''} ${inProgress?'workout-in-progress':''} ${showTodayNotice?'today-notice':''}" data-day="${d}" aria-pressed="${selected}" aria-label="${dayLabel}" ${d===todayWeekday?'aria-current="date"':''}><span class="day134-name"><span class="daybtn-label">${dayText}</span>${showTodayNotice?statusIcon:''}</span><span class="day134-status">${showTodayNotice?'<span class="day134-today" aria-hidden="true">É HOJE!</span>':statusIcon||'<span class="day134-dot" aria-hidden="true"></span>'}</span></button>
  </div>`;
}).join('');


document.querySelectorAll('.day-item .daybtn').forEach(b=>{
  let holdTimer=null;
  let longPressTriggered=false;
  let suppressClick=false;
  let activePointerId=null;
  const clearHold=()=>{if(holdTimer){clearTimeout(holdTimer);holdTimer=null;}};
  const releasePreview=()=>{
    clearHold();
    if(longPressTriggered){
      closeDayWorkoutPreview();
      // O clique sintético que alguns navegadores disparam após pointerup
      // não deve trocar o dia depois de um gesto de pressionar e segurar.
      suppressClick=true;
      setTimeout(()=>{suppressClick=false;longPressTriggered=false;},450);
    }
    activePointerId=null;
  };
  b.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse' && event.button!==0) return;
    longPressTriggered=false;
    suppressClick=false;
    clearHold();
    activePointerId=event.pointerId;
    try{b.setPointerCapture(event.pointerId);}catch(_){ }
    holdTimer=setTimeout(()=>{
      holdTimer=null;
      longPressTriggered=true;
      showDayWorkoutPreview(b.dataset.day,b);
    },360);
  });
  b.addEventListener('pointerup',releasePreview);
  b.addEventListener('pointercancel',releasePreview);
  b.addEventListener('lostpointercapture',()=>{
    // O pointer capture pode ser perdido após o pointerup; só fecha se
    // ainda houver um gesto ativo, evitando fechamento prematuro.
    if(activePointerId!==null) releasePreview();
  });
  b.addEventListener('contextmenu',event=>event.preventDefault());
  b.addEventListener('click',event=>{
    if(longPressTriggered || suppressClick){event.preventDefault();event.stopPropagation();return;}
    closeDayWorkoutPreview();
    closeResetDialog();
    day=b.dataset.day;
    persistUiState();
    auditRenderNavigation();
  });
});

const list=state.workouts[day]||[];

const total=plannedSets(list);

let done=0;
let completedExercises=0;

list.forEach((e,i)=>{

const checks=checksFor(day,i);
const exerciseSets=+e.sets||1;

done+=checks.filter(Boolean).length;

if(Array.from(
{length:exerciseSets},
(_,j)=>checks[j]===true
).every(Boolean)){
completedExercises++;
}

});

const dailyPct=total
?Math.min(100,done/total*100)
:0;

document.getElementById('exerciseProgress').textContent=
completedExercises+'/'+list.length;

document.getElementById('setProgress').textContent=
done+'/'+total;

document.getElementById('progressBar').style.width=
dailyPct+'%';

document.getElementById('dailyPercent').textContent=
Math.round(dailyPct)+'%';

// PROGRESSO SEMANAL

const weekly=weeklyTotals();

const weeklyPct=weekly.total
?Math.min(100,weekly.done/weekly.total*100)
:0;

document.getElementById(
'weeklyProgressBar'
).style.width=weeklyPct+'%';

document.getElementById(
'weeklyPercent'
).textContent=Math.round(weeklyPct)+'%';

document.getElementById(
'weeklyDescription'
).textContent=
weekly.done+' de '+weekly.total+(weekly.total===1?' série concluída nesta semana.':' séries concluídas nesta semana.');

// EXERCÍCIOS
// Determina o estado visual antes de inserir os cards e antes de qualquer medida de layout.
const renderedSession126=getWorkoutStatus();
const renderedFinal126=finalWeekVisual(renderedSession126);
const renderedOpen126=isWorkoutOpenStatus(renderedSession126.status)||(renderedSession126.status==='finished'&&!renderedFinal126);

document.getElementById('exerciseList').innerHTML=
list.length

?list.map((e,i)=>{

const checks=checksFor(day,i);
const completion126=exerciseCompletion124(checks,+e.sets||1);
const collapseKey=`${day}_${i}`;
const exerciseCollapsed=exerciseCollapseOverrides.has(collapseKey)
  ?exerciseCollapseOverrides.get(collapseKey)
  :allExercisesCollapsed;

return `

<article class="exercise ${(+e.sets||1)<=3?'compact-actions':'single-row-actions'} ${String(e.name||'').trim().toLocaleLowerCase('pt-BR')==='corrida'?'exercise-running':''} ${exerciseCollapsed?'is-collapsed':''} ${renderedFinal126?'exercise-week-closed':renderedOpen126&&completion126==='done'?'exercise-finished-active':''}" data-exercise-index="${i}" ${canReorderExercises()?'data-reorder="true"':''}>

<div class="exercise-main">

<div class="exhead">

<div>

<div class="exnum">
Exerc. ${String(i+1).padStart(2,'0')} · ${esc(e.muscle)}
</div>

<h3 title="${esc(e.name)}">${esc(e.name)}</h3>${libraryExerciseWarning(e,i)}

<div class="meta exercise-meta"
title="Equipamento: ${esc(e.equipment)} · Pegada: ${esc(e.grip)} · Execução: ${esc(e.execution)}${e.note?' · '+esc(e.note):''}">
  <span><b>Equipamento:</b> ${esc(e.equipment)}</span>
  <span><b>Pegada:</b> ${esc(e.grip)}</span>
  <span><b>Execução:</b> ${esc(e.execution)}</span>
  ${e.note?`<span><b>Observação:</b> ${esc(e.note)}</span>`:''}
</div>

</div>
<div class="actions">

<button type="button" class="iconbtn" onclick="editExercise(${i})" title="Editar" aria-label="Editar">✎</button>
<button type="button" class="iconbtn replace-exercise-icon" onclick="replaceExercise(${i})" ${!structuralEditAllowed()?'disabled aria-disabled="true"':''} title="Substituir exercício" aria-label="Substituir exercício"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7h-9a4 4 0 0 0-4 4v2"/><path d="m4 10 3 3 3-3"/><path d="M4 17h9a4 4 0 0 0 4-4v-2"/><path d="m20 14-3-3-3 3"/></svg></button>
<button type="button" class="iconbtn" onclick="deleteExercise(${i})" ${(!structuralEditAllowed()||lastExerciseProtected())?'disabled aria-disabled="true"':''} title="Excluir exercício" aria-label="Excluir exercício"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>

</div>

<div class="exercise-head-controls">
<button
type="button"
class="exercise-done-btn ${completion126} ${renderedSession126.status==='finished'&&completion126!=='done'?'finished-'+completion126:''}"
${!isWorkoutOpenStatus(renderedSession126.status)?'disabled':''}
onclick="toggleExercise(${i})"
title="${Array.from({length:+e.sets||1},(_,j)=>checks[j]===true).every(Boolean)?'Desmarcar exercício':'Concluir todas as séries'}"
aria-label="${Array.from({length:+e.sets||1},(_,j)=>checks[j]===true).every(Boolean)?'Desmarcar exercício':'Concluir todas as séries do exercício'}">
<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>
</button>

</div>
${i===0?`<button type="button" class="exercise-collapse-btn exercise-collapse-all-btn" onclick="toggleAllExerciseDetails()" aria-expanded="${!allExercisesCollapsed}" aria-label="${allExercisesCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino'}" title="${allExercisesCollapsed?'Expandir todos os exercícios deste treino':'Recolher todos os exercícios deste treino'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${allExercisesCollapsed?'M6 6l6 5 6-5 M6 13l6 5 6-5':'M6 11l6-5 6 5 M6 18l6-5 6 5'}"/></svg></button>`:''}

</div>

<div class="exercise-sets-area">



<div class="sets-table${+e.sets>5?' legacy-extra-sets':''}" style="--set-columns:${Math.min(5,+e.sets||1)}">

<div class="sets-head">
<span>Série</span>
<span>${isAerobicExercise(e)?'Tempo':'Carga (kg)'}</span>
<span>FEITO?</span>
</div>

${Array.from(
{length:+e.sets||1},
(_,j)=>`

<div class="set-row ${checks[j]?'completed':''}">

<span class="set-number">
Série ${j+1}
</span>

<div class="saved-load-value${isAerobicExercise(e)?' duration-value':''}" aria-label="${isAerobicExercise(e)?'Tempo':'Carga'} salva da série ${j+1}">
${esc(isAerobicExercise(e)?formatTimeValue((e.loads||[])[j]):String((e.loads||[])[j]??'')) || '—'}${!isAerobicExercise(e)&&String((e.loads||[])[j]??'').trim()!==''&&Number.isFinite(Number(String((e.loads||[])[j]).replace(',','.')))?'<span class="load-unit-129">kg</span>':''}
</div>

<button
type="button"
class="set-done-btn ${checks[j]?'done':''}"
aria-label="${checks[j]?'Desmarcar':'Marcar'} série ${j+1} como feita"
onclick="toggleSet(${i},${j},${!checks[j]})">

${checks[j]?`<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>`:'OK'}

</button>

</div>

`
).join('')}

</div>

</div>

</div>




</article>

`;

}).join('')

:'<div class="empty">Nenhum exercício cadastrado neste treino. Acesse “Meus treinos” e selecione “Editar treino” para começar.</div>';

if(hasWorkoutInProgress()||state.buildMode)editingWorkout=false;
if((state.buildMode||editingWorkout)&&!hasWorkoutInProgress()){const list=document.getElementById("exerciseList");list.querySelector(".empty")?.remove();if(lastExerciseProtected()&&dayExercises.length===1)list.insertAdjacentHTML("beforeend",'<p class="ficha-minimum-hint">Mantenha pelo menos um exercício neste dia.</p>');list.insertAdjacentHTML("beforeend",`<button type="button" class="build-add-card" onclick="openBuildAdd()" aria-label="Adicionar exercício em ${esc(day)}">+</button>`);}
// Alinha a alça com as medidas reais dos botões após montar os cartões.
alignExerciseDragHandles();

// Desativa as setas apenas quando a carga abdominal salva é texto.
updateExerciseListToggle();

// Os valores dos cards são somente leitura; a edição ocorre na janela Editar.

// ATUALIZA OS BOTÕES DE CONTROLE

renderWorkoutButtons();

if(!auditNavigationOnly)save();

}

// Histórico definitivo de cargas: criado exclusivamente por finishWorkout().
// Registros legados loadHistory permanecem armazenados, sem serem consultados.

// ========================================
// MARCAÇÃO DE SÉRIES
// ========================================

function validLoad110(e,j,x=state){return !!e&&validUnitValue123(e.loads?.[j],exerciseUnit123(e,x));}
function allowWorkoutMarks122(){
 const session=getWorkoutStatus();
 if(!isWorkoutOpenStatus(session.status))return false;
 const cutoff=new Date(session.startedAt);
 if(Number.isFinite(cutoff.getTime())){
  cutoff.setHours(23,59,0,0);
  if(Date.now()>=cutoff.getTime()){
   finishWorkout({targetDay:day,finishedAt:cutoff.toISOString(),automatic:true});
   return false;
  }
 }
 return true;
}
function toggleSet(i,j,v){
if(clockUnsafe110()||tabConflict||workoutStorageReadBlocked||unsaved110)return;
if(!allowWorkoutMarks122())return;
if(v&&!validLoad110(state.workouts[day]?.[i],j))return;
if(state.buildMode)return;

if(!isWorkoutOpenStatus(getWorkoutStatus().status)) return;


const a=checksFor(day,i);
const wasDone=a[j]===true;
const motionProgress=motionProgressCapture128();
const motionBefore=motionCapture128();
a[j]=v;
if(wasDone!==v)rememberPerformedLoad(state.workouts[day][i],j,v);
// A marcação é provisória; a carga só entra no histórico ao finalizar o treino.

save();

// Atualização pontual: não reconstrói os cartões nem a barra lateral de ícones.
// Reconstruir exerciseList com innerHTML a cada OK causava o salto/piscada.
const card=document.querySelector(`#exerciseList .exercise[data-exercise-index="${i}"]`);
const row=card?.querySelectorAll('.set-row')[j];
if(row){
  row.classList.toggle('completed',!!v);
  const btn=row.querySelector('.set-done-btn');
  if(btn){
    btn.classList.toggle('done',!!v);
    btn.setAttribute('aria-label',`${v?'Desmarcar':'Marcar'} série ${j+1} como feita`);
    btn.innerHTML=v?'<svg class="check-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.2 18 20 6"/></svg>':'OK';
    btn.setAttribute('onclick',`toggleSet(${i},${j},${!v})`);
    if(v&&!wasDone)motionCheck128(btn.querySelector('.check-mark'));
  }
}
const exercises=state.workouts[day]||[];
let finishedExercises=0, finishedSets=0;
for(let k=0;k<exercises.length;k++){
  const c=checksFor(day,k), n=+exercises[k].sets||1;
  finishedSets+=Array.from({length:n},(_,t)=>c[t]===true).filter(Boolean).length;
  const complete=Array.from({length:n},(_,t)=>c[t]===true).every(Boolean);
  if(complete) finishedExercises++;
  if(k===i && card){
    const exerciseButton=card.querySelector('.exercise-done-btn');
    if(exerciseButton){
      card.classList.toggle('exercise-finished-active',complete && (isWorkoutOpenStatus(getWorkoutStatus().status)||getWorkoutStatus().status==='finished'));
      const wasComplete=exerciseButton.classList.contains('done');
      if(complete&&!wasComplete){exerciseCollapseOverrides.set(day+'_'+i,true);card.classList.add('is-collapsed');updateExerciseListToggle();motionCheck128(exerciseButton.querySelector('.check-mark'));}
      exerciseButton.classList.toggle('done',complete);
      exerciseButton.title=complete?'Desmarcar exercício':'Concluir todas as séries';
      exerciseButton.setAttribute('aria-label',complete?'Desmarcar exercício':'Concluir todas as séries do exercício');
    }
  }
}
const totalSets=plannedSets(exercises);
const dailyPercent=totalSets?Math.min(100,finishedSets/totalSets*100):0;
document.getElementById('exerciseProgress').textContent=finishedExercises+'/'+exercises.length;
document.getElementById('setProgress').textContent=finishedSets+'/'+totalSets;
document.getElementById('progressBar').style.width=dailyPercent+'%';
document.getElementById('dailyPercent').textContent=Math.round(dailyPercent)+'%';
const weekly=weeklyTotals();
const weeklyPercent=weekly.total?Math.min(100,weekly.done/weekly.total*100):0;
document.getElementById('weeklyProgressBar').style.width=weeklyPercent+'%';
document.getElementById('weeklyPercent').textContent=Math.round(weeklyPercent)+'%';
document.getElementById('weeklyDescription').textContent=weekly.done+' de '+weekly.total+(weekly.total===1?' série concluída nesta semana.':' séries concluídas nesta semana.');
// Os botões de início/fim continuam sincronizados sem substituir os exercícios.
renderWorkoutButtons();
motionProgress128(motionProgress);motionCards128(motionBefore);

}

function toggleExercise(i){
if(clockUnsafe110()||tabConflict||workoutStorageReadBlocked||unsaved110)return;
if(!allowWorkoutMarks122())return;

if(!isWorkoutOpenStatus(getWorkoutStatus().status)) return;

const exercise=state.workouts[day][i];
if(!exercise) return;


const checks=checksFor(day,i);
const count=+exercise.sets||1;
const alreadyDone=Array.from(
{length:count},
(_,j)=>checks[j]===true
).every(Boolean);

for(let j=0;j<count;j++){
  const wasDone=checks[j]===true;
  checks[j]=!alreadyDone&&validLoad110(exercise,j);
  if(wasDone!==checks[j])rememberPerformedLoad(exercise,j,checks[j]);
  // Nenhum registro de carga é criado antes da finalização do treino.
}

// O check geral não altera a abertura/recolhimento do card.
const motionProgress=motionProgressCapture128();
save();
render();
motionProgress128(motionProgress);
if(!alreadyDone)motionCheck128(document.querySelector('#exerciseList .exercise[data-exercise-index="'+i+'"] .exercise-done-btn.done .check-mark'));

}

function adjustTimeStep(i,j,direction,button){
  const e=state.workouts[day][i];
  if(!e) return;
  e.loads=e.loads||[];
  const control=button ? button.closest('.load-control') : null;
  const input=control ? control.querySelector('.set-input') : null;
  const current=String(input?.value ?? e.loads[j] ?? '').trim();
  const parsed=current===''?0:parseTimeMinutes(current);
  if(parsed===null) return;
  const next=Math.max(0,parsed+direction*10);
  const formatted=formatTimeMinutes(next);
  e.loads[j]=formatted;
  if(input) input.value=formatTimeValue(formatted);

  if(control){
    control.classList.remove('adjusting');
    void control.offsetWidth;
    control.classList.add('adjusting');
    clearTimeout(control._adjustingTimer);
    control._adjustingTimer=setTimeout(()=>control.classList.remove('adjusting'),350);
  }
  save();
}

function toggleDisplayLoadStepper(input){
  const control=input?.closest('.load-control');
  if(!control) return;
  const value=String(input.value||'').trim();
  const numeric=value==='' || /^[-+]?\d+(?:[,.]\d+)?$/.test(value);
  control.querySelectorAll('.load-stepper button').forEach(button=>button.disabled=!numeric);
}

function adjustLoadStep(i,j,direction,button){
  const e=state.workouts[day][i];
  if(!e) return;
  e.loads=e.loads||[];
  const control=button ? button.closest('.load-control') : null;
  const input=control ? control.querySelector('.set-input') : null;
  const current=String(input?.value ?? e.loads[j] ?? '').trim();

  // Não tenta somar valores descritivos, como "Corpo" ou "1h".
  if(current!=='' && !/^[-+]?\d+(?:[,.]\d+)?$/.test(current)) return;

  const numeric=current===''?0:Number(current.replace(',','.'));
  const next=Math.max(0,Math.round((numeric+direction*1.25)*100)/100);
  const formatted=Number.isInteger(next)
    ?String(next)
    :String(next).replace('.',',');

  e.loads[j]=formatted;

  // Atualiza o próprio campo da série clicada, sem depender de seletor
  // baseado na posição do exercício na página.
  if(input) input.value=formatted;

  // Realce breve ao usar as setas, sem focar o campo nem abrir o teclado.
  if(control){
    control.classList.remove('adjusting');
    void control.offsetWidth;
    control.classList.add('adjusting');
    clearTimeout(control._adjustingTimer);
    control._adjustingTimer=setTimeout(()=>{
      control.classList.remove('adjusting');
    },350);
  }

  save();
}

function changeLoad(i,j,v){

const e=state.workouts[day][i];
if((e.loads||[])[j]===v) return;
e.loads=e.loads||[];

e.loads[j]=v;

save();

}

function changeReps(i,j,v){if(protectedWorkoutDay())return;
if(!/^\d+$/.test(String(v))||Number(v)<=0||!Number.isSafeInteger(Number(v)))return;

const e=state.workouts[day][i];
if((Array.isArray(e.reps)?e.reps:[e.reps])[j]===v) return;
// Versões anteriores armazenavam a duração em texto (por exemplo, 1h).
if(!Array.isArray(e.reps))e.reps=e.reps===undefined?[]:[e.reps];

e.reps[j]=v;

save();

}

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

// ========================================
// EDIÇÃO DE EXERCÍCIOS
// ========================================

// Unidade da categoria independente do nome; unidade histórica independente do cadastro.
function validMeasureType123(unit){return unit==='kg'||unit==='time'||unit==='mixed';}
function defaultMuscleUnit123(muscle){const key=comparisonKey(muscle);return /aerobic|cardio/.test(key)?'time':/abdomen|abdominal/.test(key)?'mixed':'kg';}
function measureTypeLabel123(unit){return unit==='time'?'Tempo':unit==='mixed'?'KG + Texto':'KG';}
function categoryUnit123(muscle,x){
 const key=comparisonKey(muscle),map=x?.muscleUnits123;
 return map&&Object.hasOwn(map,key)?map[key]:defaultMuscleUnit123(muscle);
}
function setCategoryUnit123(x,muscle,unit){
 const key=comparisonKey(muscle);if(!key||key==='-'||!validMeasureType123(unit))return;
 x.muscleUnits123||={};Object.defineProperty(x.muscleUnits123,key,{value:unit,writable:true,enumerable:true,configurable:true});
}
function exerciseUnit123(ex,x=state){return validMeasureType123(ex?.measureUnit123)?ex.measureUnit123:categoryUnit123(ex?.muscle,x);}
function isAerobicExercise(ex,x=state){return !!ex&&exerciseUnit123(ex,x)==='time';}
function isAbdominalExercise(ex,x=state){return !!ex&&exerciseUnit123(ex,x)==='mixed';}
function explicitTime123(v){const raw=String(v??'').trim();return /[^0-9\s]/.test(raw)&&parseTimeMinutes(raw)!==null;}
function validUnitValue123(value,unit){
 const v=String(value??'').trim();
 if(unit==='time')return (parseTimeMinutes(v)??0)>0;
 if(unit==='mixed'&&comparisonKey(v)==='corpo')return true;
 return /^\d+(?:[,.]\d+)?$/.test(v)&&Number.isFinite(Number(v.replace(',','.')));
}
function adaptedLoads123(loads,from,to){
 if(from===to)return [...loads];
 if((from==='time')!==(to==='time'))return loads.map(()=>'');
 return loads.map(v=>String(v??'').trim()&&!validUnitValue123(v,to)?'':v);
}
function historicalUnit123(e,x){
 if(validMeasureType123(e.measureUnit123))return e.measureUnit123;
 const values=(e.loads||[]).filter(v=>String(v??'').trim());
 if(values.some(explicitTime123))return 'time';
 if(values.some(v=>comparisonKey(v)==='corpo'))return 'mixed';
 return categoryUnit123(e.muscle||e.evolutionAttributesSnapshot?.muscle||'',x);
}
function archivedCategoryExercises123(x){
 return [...(x.trainingLibrary?.archived||[]).flatMap(t=>Object.values(t.snapshot?.workouts||{}).flat()),...[x.editRollback,x.buildRollback].flatMap(r=>[...(r?.catalog||[]),...(r?.cardCatalogDrafts||[]),...Object.values(r?.snapshot?.workouts||{}).flat()])];
}
function categoryExercises123(x){
 return [...new Set([...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat(),...archivedCategoryExercises123(x)])];
}
function reservedCategory123(x,muscle){return archivedCategoryExercises123(x).some(e=>comparisonKey(e.muscle)===comparisonKey(muscle));}
function stampHistoricalUnits123(x){
 const stampRecord=w=>{for(const e of w?.exercises||[])if(!validMeasureType123(e.measureUnit123))e.measureUnit123=historicalUnit123(e,x);};
 for(const w of x.completedWorkouts||[])stampRecord(w);
 for(const list of Object.values(x.weeklyPlans||{}))for(const p of list)if(!validMeasureType123(p.measureUnit123))p.measureUnit123=categoryUnit123(p.muscle,x);
 const snapshots=[x,...(x.trainingLibrary?.archived||[]).map(t=>t.snapshot),x.editRollback?.snapshot,x.buildRollback?.snapshot];
 for(const snap of snapshots)for(const session of Object.values(snap?.sessions||{}))stampRecord(session.actionRecovery?.record);
}
function ensureUnits123(x){
 x.muscleUnits123||={};
 const legacy=Number(x.appSchema||0)<112;
 const exercises=categoryExercises123(x);
 const groups=new Map();
 for(const e of exercises){const key=comparisonKey(e.muscle);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
 const names=[...(x.catalogs?.muscle||[]),...exercises.map(e=>e.muscle)];
 for(const name of names){
  const key=comparisonKey(name);if(!key||key==='-')continue;
  const has=Object.hasOwn(x.muscleUnits123,key);let unit=categoryUnit123(name,x);
  if(legacy){
   const values=(groups.get(key)||[]).flatMap(e=>e.loads||[]);
   const body=values.some(v=>comparisonKey(v)==='corpo'),time=values.some(explicitTime123);
   if(unit!=='time'&&!time&&(body||defaultMuscleUnit123(name)==='mixed'))unit='mixed';
   else if(!has&&time&&!body)unit='time';
  }
  if(!has||unit!==categoryUnit123(name,x))setCategoryUnit123(x,name,unit);
 }
 stampHistoricalUnits123(x);
}
function reclassifyExercise123(e,muscle,x){
 const from=exerciseUnit123(e,x),to=categoryUnit123(muscle,x);
 if(from!==to)e.loads=adaptedLoads123(e.loads||[],from,to);
 delete e.measureUnit123;e.muscle=muscle;
}
function renameMuscleUnit123(x,oldValue,newValue){
 stampHistoricalUnits123(x);
 setCategoryUnit123(x,newValue,categoryUnit123(oldValue,x));
}
function changeMuscleUnit123(x,muscle,to){
 const from=categoryUnit123(muscle,x);if(from===to)return;
 stampHistoricalUnits123(x);
 for(const e of categoryExercises123(x))if(comparisonKey(e.muscle)===comparisonKey(muscle)){
  e.loads=adaptedLoads123(e.loads||[],exerciseUnit123(e,x),to);
  delete e.measureUnit123;
 }
 setCategoryUnit123(x,muscle,to);
}

function parseTimeMinutes(value){
  const raw=String(value??'').trim().toLocaleLowerCase('pt-BR');
  if(!raw) return null;
  let match=raw.match(/^(\d{1,3})\s*:\s*(\d{1,2})$/);
  if(!match) match=raw.match(/^(\d{1,3})\s*(?:hr\.?|h\.?|horas?)\s*(?:(\d{1,2})\s*(?:m\.?|min\.?|mins\.?|minutos?)?)?$/);
  if(match){const minutes=Number(match[2]||0);return minutes<60?Number(match[1])*60+minutes:null;}
  match=raw.match(/^(\d+)\s*(?:m\.?|min\.?|mins\.?|minutos?)?$/);
  if(match){const n=Number(match[1]);return Number.isSafeInteger(n)&&n<=59999?n:null;}
  return null;
}
function formatTimeMinutes(total){
  const minutes=Math.min(59999,Math.max(0,Math.round(Number(total)||0)));
  return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
function formatDurationLabel(total){
  if(total===null||!Number.isFinite(total))return '';
  const minutes=Math.max(0,Math.round(total)),hours=Math.floor(minutes/60),remainder=minutes%60;
  return hours?`${hours} hr${remainder?' '+remainder+' min':''}`:`${minutes} min`;
}
function formatTimeValue(value){
  const minutes=parseTimeMinutes(value);
  // Valores antigos não reconhecidos continuam visíveis, sem apagar o conteúdo.
  return minutes===null?String(value??'').trim():formatDurationLabel(minutes);
}
function formatTimeInput(input){
  if(!input)return;
  auditLoadMessage(input);
}
function normalizeTimeInput(input){
  if(!input)return;
  formatTimeInput(input);
  const minutes=parseTimeMinutes(input.value);
  if(minutes!==null)input.value=formatDurationLabel(minutes);
}

function renderLoadFields(loads,sets,aerobic=isAerobicExercise({muscle:fMuscle.value})){
  const container=document.getElementById('loadsBySet');
  if(!container) return;
  hideAuditLoadToast();
  const count=Math.max(1,Math.min(100,Number(sets)||1));
  container.classList.toggle('legacy-load-fields',count>5);
  const abdominal=isAbdominalExercise({muscle:fMuscle.value});
  const label=document.getElementById('loadsLabel');
  if(label) label.textContent=aerobic?'Tempo de cada série':'Carga de cada série';
  container.innerHTML=Array.from({length:count},(_,index)=>`
    <div class="load-set-field">
      <label for="editLoad${index}">Série ${index+1}</label>
      <div class="load-control ${abdominal?'abdominal-load':''}">
        <input id="editLoad${index}" class="edit-load-input set-input" type="text"
          inputmode="${aerobic?'text':(abdominal?'text':'decimal')}" ${abdominal?'data-mixed-field="true"':''} ${aerobic?'data-time-field="true" data-original-time="'+esc(loads[index]??'')+'"':''}
          placeholder="${aerobic?'30 min':(abdominal?'KG ou Corpo':'Carga (kg)')}"
          oninput="${aerobic?'formatTimeInput(this)':(abdominal?'toggleEditLoadStepper(this)':'')}"
          onblur="${aerobic?'normalizeTimeInput(this)':''}"
          value="${esc(aerobic?formatTimeValue(loads[index]):(loads[index]??''))}">
        <div class="load-stepper" aria-label="${aerobic?'Ajustar tempo':'Ajustar carga'}">
          <button type="button" aria-label="${aerobic?'Aumentar tempo em 5 minutos':'Aumentar carga em 1,25 kg'}" onclick="adjustEditLoadStep(${index},1,this,${aerobic})">▲</button>
          <button type="button" aria-label="${aerobic?'Diminuir tempo em 5 minutos':'Diminuir carga em 1,25 kg'}" onclick="adjustEditLoadStep(${index},-1,this,${aerobic})">▼</button>
        </div>
      </div>
    </div>
  `).join('');
  if(abdominal) container.querySelectorAll('.edit-load-input').forEach(toggleEditLoadStepper);
}

function toggleEditLoadStepper(input){
  const control=input?.closest('.load-control');
  if(!control) return;
  const value=String(input.value||'').trim();
  const numeric=value==='' || /^[-+]?\d+(?:[,.]\d+)?$/.test(value);
  control.querySelectorAll('.load-stepper button').forEach(button=>button.disabled=!numeric);
}

function adjustEditLoadStep(index,direction,button,aerobic=false){
  const control=button?.closest('.load-control');
  const input=control?.querySelector('.edit-load-input');
  if(!input) return;
  const current=String(input.value||'').trim();
  if(aerobic){
    const minutes=current===''?0:parseTimeMinutes(current);
    if(minutes===null) return;
    input.value=formatTimeValue(formatTimeMinutes(Math.max(0,minutes+direction*5)));
    formatTimeInput(input);
  }else{
    if(current!=='' && !/^[-+]?\d+(?:[,.]\d+)?$/.test(current)) return;
    const numeric=current===''?0:Number(current.replace(',','.'));
    const next=Math.max(0,Math.round((numeric+direction*1.25)*100)/100);
    input.value=Number.isInteger(next)?String(next):String(next).replace('.',',');
  }
  // Em exercícios aeróbicos o valor HH:MM é válido, mas não é um número decimal.
  // Não desabilitar as setas após o primeiro toque.
  if(!aerobic) toggleEditLoadStepper(input);
  auditLoadMessage(input);
  control.classList.remove('adjusting');
  void control.offsetWidth;
  control.classList.add('adjusting');
  clearTimeout(control._adjustingTimer);
  control._adjustingTimer=setTimeout(()=>control.classList.remove('adjusting'),350);
}

function readLoadFields(){
  return Array.from(document.querySelectorAll('.edit-load-input')).map(input=>{
    const value=input.value.trim();
    if(!input.hasAttribute('data-time-field')||!value)return /^\d+(?:[,.]\d+)?$/.test(value)?value.replace('.',','):input.hasAttribute('data-mixed-field')&&comparisonKey(value)==='corpo'?'Corpo':value;
    const original=input.dataset.originalTime??'';
    if(value===formatTimeValue(original))return original;
    const minutes=parseTimeMinutes(value);
    return minutes===null?value:formatTimeMinutes(minutes);
  });
}
function auditLoadMessage(input){const v=input.value.trim(),time=input.hasAttribute('data-time-field');let msg='';if(v){if(time){const n=parseTimeMinutes(v);if(n===null||!Number.isFinite(n))msg='Informe um tempo válido. Exemplo: 30 min ou 01:15.';else if(n<=0)msg='Informe um tempo superior a zero.';}else if(/^[-−]/.test(v))msg='Informe uma carga igual ou superior a zero.';else if(!validUnitValue123(v,input.hasAttribute('data-mixed-field')?'mixed':'kg'))msg=input.hasAttribute('data-mixed-field')?'Informe um valor numérico ou utilize o termo “Corpo”.':'Informe uma carga numérica em kg.';}input.setCustomValidity(msg);input.setAttribute('aria-invalid',String(!!msg));input.classList.toggle('invalid-field-110',!!msg);if(!msg&&auditLoadToastField===input)hideAuditLoadToast();return msg;}
var auditLoadToastField=null,auditLoadToastTimer=0,auditLoadInvalidBatch=false;
function hideAuditLoadToast(){clearTimeout(auditLoadToastTimer);auditLoadToastField=null;const toast=document.getElementById('auditLoadToast');if(toast)toast.hidden=true;}
function positionAuditLoadToast(){const toast=document.getElementById('auditLoadToast'),vp=window.visualViewport;if(toast&&!toast.hidden)toast.style.setProperty('--keyboard-gap',`${vp?Math.max(0,window.innerHeight-vp.height-vp.offsetTop):0}px`);}
function showAuditLoadToast(input,msg){
  if(!msg)return;
  const toast=document.getElementById('auditLoadToast');if(!toast)return;
  const label=input.closest('.load-set-field')?.querySelector('label')?.textContent?.trim();
  auditLoadToastField=input;
  toast.querySelector('span').textContent=(label?label+': ':'')+msg;
  toast.hidden=false;positionAuditLoadToast();clearTimeout(auditLoadToastTimer);auditLoadToastTimer=setTimeout(hideAuditLoadToast,5000);
}
function validateDurationFields(showNotice=true){let first=null,message='';for(const input of document.querySelectorAll('.edit-load-input')){const msg=auditLoadMessage(input);if(msg&&!first){first=input;message=msg;}}if(first&&showNotice){showAuditLoadToast(first,message);first.focus({preventScroll:true});}return !first;}

function preserveExerciseDropdownValues(exercise){
  if(!exercise) return;
  state.catalogs=state.catalogs||{muscle:[],equipment:[],execution:[],grip:[]};
  ['muscle','equipment','execution','grip'].forEach(category=>{
    state.catalogs[category]=Array.isArray(state.catalogs[category])?state.catalogs[category]:[];
    const value=String(exercise[category]??'').trim();
    if(!value || value==='-') return;
    const key=comparisonKey(value);
    if(!state.catalogs[category].some(item=>comparisonKey(item)===key)){
      state.catalogs[category].push(value);
    }
  });
}

function upsertExerciseCatalog(exercise,oldExercise=null){
 const copy=structuredClone(exercise);copy.id=oldExercise?.id||copy.id||identityForNew(copy,state);
 const index=state.exerciseCatalog.findIndex(e=>e.id===copy.id||oldExercise&&exerciseVariationSignature(e)===exerciseVariationSignature(oldExercise));
 if(index>=0){markExerciseEditedIfChanged(state,oldExercise||state.exerciseCatalog[index],copy);state.exerciseCatalog[index]=copy;}else state.exerciseCatalog.push(copy);exercise.id=copy.id;preserveExerciseDropdownValues(copy);return true;
}

function updateCanonicalExerciseFromAdd(selectedVariant,updatedExercise){
 if(!selectedVariant||!updatedExercise)return false;const old=state.exerciseCatalog.find(e=>e.id===selectedVariant.id)||selectedVariant;const e={...updatedExercise,id:old.id||identityForNew(old,state)};
 const conflict=duplicateVariation(e,old);if(conflict){variationCollision(conflict);return false;}
 const countChanged=Number(old.sets)!==Number(e.sets),noteChanged=String(old.note||'')!==String(e.note||'');
 const loadChanged=j=>isAerobicExercise(old)!==isAerobicExercise(e)||String(old.loads?.[j]??'')!==String(e.loads?.[j]??'');
 upsertExerciseCatalog(e,old);updatedExercise.id=e.id;
 for(const d of days)(state.workouts[d]||[]).forEach((item,i)=>{if(sameExercise(item,old)){const previous=Number(item.sets)||1;for(const k of ['id','name','muscle','equipment','execution','grip'])if(!Array.isArray((state.editRollback||state.buildRollback)?.cardCatalogDrafts)||!eq(old[k],e[k]))item[k]=e[k];if(noteChanged)item.note=e.note;if(countChanged)item.sets=e.sets;const len=Number(item.sets)||1;item.loads=Array.from({length:len},(_,j)=>isAerobicExercise(item)!==isAerobicExercise(e)?item.loads?.[j]??'':loadChanged(j)||j>=previous?e.loads?.[j]??'':item.loads?.[j]??'');if(previous!==Number(item.sets))resizeRuleChecks(d,i,item.sets);}});return true;
}

function getCatalogValues(category,includeDash=false){
  const unique=new Map();
  const add=value=>{
    const item=String(value??'').trim();
    if(!item || (item==='-' && !includeDash)) return;
    const key=comparisonKey(item);
    if(!unique.has(key)) unique.set(key,item);
  };
  (state.catalogs?.[category]||[]).forEach(add);
  Object.values(state.workouts||{}).flat().forEach(ex=>{if(!libraryMissing(ex).includes(category))add(ex?.[category]);});
  (state.exerciseCatalog||[]).forEach(ex=>add(ex?.[category]));
  if(includeDash) add('-');
  return [...unique.values()].sort((a,b)=>a==='-'?-1:b==='-'?1:a.localeCompare(b,'pt-BR'));
}

function populateCatalogSelect(select,category,selectedValue='',includeDash=false){
  if(!select) return;
  const options=getCatalogValues(category,includeDash);
  const selected=String(selectedValue??'').trim();
  if(selected && !options.some(v=>comparisonKey(v)===comparisonKey(selected))) options.push(selected);
  options.sort((a,b)=>a==='-'?-1:b==='-'?1:a.localeCompare(b,'pt-BR'));
  select.innerHTML=options.map(item=>`<option value="${esc(item)}">${esc(item)}</option>`).join('');
  select.value=selected;
  if(selected && select.value!==selected){
    const option=document.createElement('option');option.value=selected;option.textContent=selected;select.appendChild(option);select.value=selected;
  }
}

function getRegisteredEquipment(){
  return getCatalogValues('equipment',false);
}

function renderEquipmentOptions(){
  const options=getCatalogValues('equipment',true);
  [fEquipment,fEquipmentEdit].forEach(select=>{
    if(!select) return;
    const selected=select.value;
    select.innerHTML=options.map(item=>`<option value="${esc(item)}">${esc(item)}</option>`).join('');
    select.value=selected;
  });
}

function setupEquipmentPicker(){ /* Equipamento agora é exclusivamente lista suspensa. */ }

// Garante que o valor salvo exista no select antes de selecioná-lo.
// Essa função é usada ao abrir os formulários de adicionar/editar.
function preserveSelectValue(select, value){
  if(!select) return;
  const desired=String(value ?? '').trim();
  if(desired && !Array.from(select.options).some(option=>option.value===desired)){
    const option=document.createElement('option');
    option.value=desired;
    option.textContent=desired;
    select.appendChild(option);
    Array.from(select.options).sort((a,b)=>a.value==='-'?-1:b.value==='-'?1:a.textContent.localeCompare(b.textContent,'pt-BR')).forEach(item=>select.appendChild(item));
  }
  select.value=desired;
}

function findExerciseWorkoutDay(exercise){return exercise?days.find(d=>(state.workouts[d]||[]).some(e=>sameExercise(e,exercise)))||'-':'-';}

// Durante um treino ativo, os atributos de identidade ficam somente para leitura.
// Em Adicionar, o seletor de exercício continua acessível para consultar/ajustar séries e cargas.
function structuralEditAllowed(){return !workoutEditProtected() && !!(state.buildMode||editingWorkout);}
function syncExerciseIdentityLock(){
 const source=formOriginal();const linked=!!source&&findExerciseWorkoutDay(source)!=='-';const blocked=workoutEditProtected()&&linked;
 const editingCard=editIndex!==null&&!catalogEditing;
 for(const field of [fName,fMuscle,fEquipment,fEquipmentEdit,fExecution,fGrip]){field.disabled=blocked||(editingCard&&(field===fName||!structuralEditAllowed()));field.setAttribute('aria-disabled',String(field.disabled));if(field.tagName==='SELECT')refreshStyledSelect(field);}
 fDay.disabled=!!catalogEditing||editIndex===null||!structuralEditAllowed();if(fDay.disabled)fDay.value=catalogEditing?findExerciseWorkoutDay(catalogEditing):editIndex===null?(buildAddDay||findExerciseWorkoutDay(source)):day;refreshStyledSelect(fDay);syncEditDayButton();
 fNameSelect.disabled=false;refreshStyledSelect(fNameSelect);fSets.disabled=blocked;
 document.getElementById('decreaseSetsBtn').disabled=blocked||Number(fSets.value)<=1;document.getElementById('increaseSetsBtn').disabled=blocked||Number(fSets.value)>=5;
 fNote.disabled=blocked;
}

let buildAddDay=null;
let catalogEditing=null;
function restrictedBuildAdd(){return buildAddDay!==null && (state.buildMode||editingWorkout) && !hasWorkoutInProgress();}
function openBuildAdd(){if(hasWorkoutInProgress()||(!state.buildMode&&!editingWorkout))return;editExercise(null,day); }
function editExercise(i,originDay=null,catalogItem=null){
  catalogEditing=catalogItem;
  if(i===null&&!catalogItem&&(!days.includes(originDay)||!structuralEditAllowed()))return;
  buildAddDay=i===null && days.includes(originDay)?originDay:null;


if(i!==null && !catalogItem && !state.workouts[day]?.[i]) return;
editIndex=i;
modal.classList.toggle('existing-exercise',i!==null);
document.querySelector('#exerciseForm button[type=submit]').textContent=i===null?'Adicionar':'Salvar';

const e=i===null

?{

name:'',
muscle:'',
equipment:'',
execution:'',
grip:'',
sets:4,
loads:[],
note:''

}

:(catalogItem||state.workouts[day][i]);

document.getElementById('modalTitle').textContent=
i===null
?(restrictedBuildAdd()?'ADICIONAR EXERCÍCIO':'Configurar exercícios')
:'EDITAR EXERCÍCIO';

fName.value=e.name||'';
const nameSelectRoot=fNameSelect.closest('.styled-select');
if(i===null){
  // Em Adicionar, o nome só pode ser escolhido entre os exercícios cadastrados.
  fName.hidden=true;
  fName.required=false;
  fNameSelect.hidden=false;
  fNameSelect.required=true;
  if(nameSelectRoot) nameSelectRoot.hidden=false;
  refreshExerciseNamePickerOptions();
  fNameSelect.value='';
  fName.value='';
  refreshStyledSelect(fNameSelect);
}else{
  // Em Editar, mantém o campo de texto para permitir corrigir/renomear o exercício.
  fName.hidden=false;
  fName.required=true;
  fName.classList.toggle('locked-exercise-name',!catalogItem);
  fNameSelect.hidden=true;
  fNameSelect.required=false;
  if(nameSelectRoot) nameSelectRoot.hidden=true;
  fNameSelect.value='';
}
// Grupos musculares disponíveis são reunidos de todos os exercícios cadastrados.
const registeredMuscles=getCatalogValues('muscle',false);
// Os grupos disponíveis são os cadastrados, com tipo de registro definido.

const muscleOptions=[...registeredMuscles].sort((a,b)=>a.localeCompare(b,'pt-BR'));
if(e.muscle && !muscleOptions.includes(e.muscle)){
  muscleOptions.push(e.muscle);
  muscleOptions.sort((a,b)=>a.localeCompare(b,'pt-BR'));
}
fMuscle.innerHTML=muscleOptions
  .map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('');

// Adicionar mantém digitação livre; Editar usa somente a lista suspensa padronizada.
equipmentAddField.hidden = i!==null;
equipmentEditField.hidden = i===null;
fEquipment.value=e.equipment||'-';
const equipmentOptions=getCatalogValues('equipment',true).sort((a,b)=>a==='-'?-1:b==='-'?1:a.localeCompare(b,'pt-BR'));
const currentEquipment=String(e.equipment||'-').trim()||'-';
if(!equipmentOptions.some(item=>item.toLocaleLowerCase('pt-BR')===currentEquipment.toLocaleLowerCase('pt-BR'))){
  equipmentOptions.push(currentEquipment);
  equipmentOptions.sort((a,b)=>a==='-'?-1:b==='-'?1:a.localeCompare(b,'pt-BR'));
}
fEquipment.innerHTML=equipmentOptions.map(item=>`<option value="${esc(item)}">${esc(item)}</option>`).join('');
fEquipmentEdit.innerHTML=equipmentOptions.map(item=>`<option value="${esc(item)}">${esc(item)}</option>`).join('');
fEquipment.value=currentEquipment;
fEquipmentEdit.value=currentEquipment;
populateCatalogSelect(fExecution,'execution',e.execution||'-',true);
populateCatalogSelect(fGrip,'grip',e.grip||'-',true);

// No cadastro, os campos de seleção começam com o rótulo "Selecione".
// Na edição, continuam mostrando os valores já salvos no exercício.
if(i===null){
  [fEquipment,fExecution,fGrip].forEach(select=>{ if(select) select.selectedIndex=-1; });
}

preserveSelectValue(fMuscle,e.muscle);
refreshAllStyledSelects();

fSets.max=String(Math.max(5,Number(e.sets)||1));fSets.value=e.sets||4;

document.getElementById('decreaseSetsBtn').disabled=(+fSets.value)<=1;
document.getElementById('increaseSetsBtn').disabled=(+fSets.value)>=5;

fNote.value=e.note||'';
if(fDay){ const weekdayOrder=['-','Segunda','Terça','Quarta','Quinta','Sexta','Sábado']; Array.from(fDay.options).sort((a,b)=>weekdayOrder.indexOf(a.value)-weekdayOrder.indexOf(b.value)).forEach(option=>fDay.appendChild(option)); fDay.value=i===null?(buildAddDay||'-'):day; fDay.closest('.field').hidden=false; fDay.disabled=hasWorkoutInProgress(); if(fDay.disabled && i===null) fDay.value='-'; refreshStyledSelect(fDay); }

if(i!==null){clearNewExercisePickerMark(e);renderExerciseCatalogList();}
renderLoadFields(e.loads||[],e.sets||4,isAerobicExercise(e));
syncExerciseIdentityLock();

modal.classList.remove('edit-mode','add-page-mode');
modal.classList.add('edit-mode');
modal.classList.add('open');
if(catalogEditing)document.querySelector('#exerciseForm button[type=submit]').textContent='Salvar';
document.body.classList.remove('exercise-page-open');
document.getElementById('exercisePageEyebrow').textContent=i===null?'GERENCIAR TREINO':'EDITAR EXERCÍCIO';
  rememberFormAttributes();
  syncOtherVariationsButton();
  auditRememberForm("exerciseForm");

}

// Ao escolher um nome existente no campo de adicionar, replica seus dados e cargas.
// Se o nome digitado não existir no catálogo, limpa os campos dependentes.
function handleExerciseNameInput(selectedVariant=null){
  if(editIndex!==null) return;
  const typed=fName.value.trim();
  const catalog=state.exerciseCatalog||[];
  const match=selectedVariant || (typed
    ? [...catalog].reverse().find(ex=>String(ex.name||'').trim().toLocaleLowerCase('pt-BR')===typed.toLocaleLowerCase('pt-BR'))
    : null);

  const setField=(select,value)=>{
    const current=String(value??'').trim();
    if(current && !Array.from(select.options).some(option=>option.value===current)){
      const option=document.createElement('option');
      option.value=current;
      option.textContent=current;
      select.appendChild(option);
      Array.from(select.options).sort((a,b)=>a.value==='-'?-1:b.value==='-'?1:a.textContent.localeCompare(b.textContent,'pt-BR')).forEach(item=>select.appendChild(item));
    }
    select.value=current;
    if(!current) select.selectedIndex=-1;
  };

  if(match){
        setField(fMuscle,match.muscle);
    fEquipment.value=match.equipment||'-';
    fEquipmentEdit.value=match.equipment||'-';
    setField(fExecution,match.execution||'-');
    setField(fGrip,match.grip||'-');
    refreshAllStyledSelects();
    fSets.max=String(Math.max(5,Number(match.sets)||1));fSets.value=match.sets||4;
    fNote.value=match.note||'';
    renderLoadFields(match.loads||[],match.sets||4,isAerobicExercise(match));
  }else{
        setField(fMuscle,'');
    fEquipment.value='-';
    fEquipmentEdit.value='-';
    setField(fExecution,'');
    setField(fGrip,'');
    fSets.value=4;
    fNote.value='';
    renderLoadFields([],4);
  }

  document.getElementById('decreaseSetsBtn').disabled=(+fSets.value)<=1;
  document.getElementById('increaseSetsBtn').disabled=(+fSets.value)>=5;
}

fMuscle.addEventListener('change',()=>{
  // Tempo e carga são unidades diferentes: ao trocar o grupo muscular,
  // limpa os valores antigos e recria os campos no formato da nova categoria.
  refreshAllStyledSelects();
});

fName.addEventListener('input',handleExerciseNameInput);
fNameSelect.addEventListener('change',()=>{
  const selected=fNameSelect.selectedOptions[0];
  const index=Number(fNameSelect.value);
  const chosen=Number.isInteger(index)?exercisePickerVariants[index]:null;
  if(!selected || selected.disabled || !chosen || fNameSelect.value===''){syncOtherVariationsButton();return;}
  clearNewExercisePickerMark(chosen);renderExerciseCatalogList();
  fName.value=String(chosen.name||'');
  handleExerciseNameInput(chosen);
  if(fDay){
    fDay.value=restrictedBuildAdd()?(days.includes(fDay.value)?fDay.value:buildAddDay):findExerciseWorkoutDay(chosen);
    fDay.disabled=hasWorkoutInProgress();
    refreshStyledSelect(fDay);
  }
  syncExerciseIdentityLock();
  rememberFormAttributes();
  syncOtherVariationsButton();
  refreshStyledSelect(fNameSelect);
});

function closeModal(){
 closeOtherVariations(false);
 hideAuditLoadToast();
 document.querySelectorAll('.styled-select-menu[data-portal="true"]').forEach(closeStyledSelectMenu);
 document.getElementById("editDayOverview").hidden=true;
  buildAddDay=null;catalogEditing=null;


modal.classList.remove('open','edit-mode','add-page-mode');
document.body.classList.remove('exercise-page-open');

}

function saveExercise(ev){
 ev.preventDefault();if(!validateDurationFields())return;if(catalogEditing){saveSharedCatalogExercise();return;}
 const old=formOriginal();if(!old)return;
 const adding=editIndex===null;
 if(adding&&(!restrictedBuildAdd()||findExerciseWorkoutDay(old)!=='-')){if(hasWorkoutInProgress())ruleBusy();else showCatalogNotice('Exercício já vinculado','Este exercício já está em um dia da ficha atual. Selecione outro exercício.');return;}
 const e=readExerciseForm(old);if(!adding)e.name=changedMuscle(old,e)?(window.__acceptedExerciseName??old.name):old.name;if(!e.name)return;
 const active=workoutEditProtected();
 if(active&&(adding||e.sets!==Number(old.sets)||e.note!==(old.note||'')||exerciseVariationSignature(e)!==exerciseVariationSignature(old)||fDay.value!==day)){ruleBusy();return;}
 if(!adding&&!structuralEditAllowed()&&['muscle','equipment','execution','grip'].some(k=>comparisonKey(e[k]||'-')!==comparisonKey(old[k]||'-'))){showCatalogNotice('Editar exercício','Conclua o treino e acesse Editar treino para alterar os atributos.');return;}
 if(!adding&&muscleCorrectionNameConflict(e,old)){
  requestDistinctExerciseName(e,old,name=>{fName.value=name;window.__acceptedExerciseName=name;saveExercise(ev);},()=>{},true);return;
 }
 const conflict=duplicateVariation(e,old);if(conflict){variationCollision(conflict);return;}
 if(!validFormAttributes(old,e,()=>saveExercise(ev)))return;
 hideUndo();
 if(adding){if(!stageCard120(state,e,old,true))upsertExerciseCatalog(e,old);state.workouts[buildAddDay].push(structuredClone(e));}
 else{
  const sourceDay=day,idx=editIndex,targetDay=structuralEditAllowed()?fDay.value:day;
  if(targetDay!==sourceDay&&lastExerciseProtected())return;
  if(targetDay!==sourceDay&&targetDay!=='-'&&(state.workouts[targetDay]||[]).some(other=>sameExercise(other,old))){showCatalogNotice('Exercício já vinculado','Este exercício já está em um dia da ficha atual.');return;}
  const currentMarks=(currentWeekData()[day+'_'+idx]||[]).slice();
  state.workouts[sourceDay][idx]=e;if(!stageCard120(state,e,old))upsertExerciseCatalog(e,old);resizeRuleChecks(sourceDay,idx,e.sets);for(const d of days)(state.workouts[d]||[]).forEach((other,i)=>{if(other!==e&&sameExercise(other,old)){for(const k of ['id','name','muscle','equipment','execution','grip'])other[k]=e[k];}});
  if(targetDay!==sourceDay&&(targetDay==='-'||days.includes(targetDay))){state.workouts[sourceDay].splice(idx,1);shiftChecksAfterDelete(idx);if(targetDay!=='-'){const target=state.workouts[targetDay];const n=target.length;target.push(e);delete weekData()[targetDay+'_'+n];}}
 }
 if(!save('card'))return;closeModal();renderAllCatalogLists();refreshAllStyledSelects();renderEquipmentOptions();render();
}

// ========================================
// DUPLICAR E SUBSTITUIR EXERCÍCIOS
// ========================================

function shiftChecksAfterInsert(i){
  const data=currentWeekData();
  const next={};
  Object.keys(data).forEach(k=>{
    if(!k.startsWith(day+'_')){
      next[k]=data[k];
      return;
    }
    const n=Number(k.slice(day.length+1));
    if(!Number.isInteger(n)||n<=i) next[k]=data[k];
    else next[day+'_'+(n+1)]=data[k];
  });
  state.weeklyChecks[weekKey()]=next;
}

function duplicateExercise(i){showCatalogNotice('Exercício já vinculado','Este exercício já está em um dia da ficha atual. Cadastre uma variação para adicionar outra versão.');}

function replacementDays(ex){return days.filter(d=>(state.workouts[d]||[]).some(e=>sameExercise(e,ex)));}
function replaceExercise(i){
  if(!structuralEditAllowed()) return;
  // Substituições ficam bloqueadas enquanto qualquer treino estiver aberto, inclusive pausado.
  if(hasWorkoutInProgress()) return;
  const current=state.workouts[day][i];
  if(!current) return;

  // O catálogo de substituição vem do cadastro mestre, não dos exercícios
  // atualmente distribuídos nos dias da semana.
  const catalogByName=new Map();
  // O catálogo de substituição usa exclusivamente os registros mestres.
  (state.exerciseCatalog||[]).forEach(ex=>{
    const name=String(ex?.name||'').trim();
    const nameKey=exerciseVariationSignature(ex);
    if(name && !catalogByName.has(nameKey)) catalogByName.set(nameKey,JSON.parse(JSON.stringify(ex)));
  });
  let catalog=[...catalogByName.values()];
  const initialLabels=getExerciseDisplayNames(catalog);
  catalog=catalog.map((ex,index)=>({ex,label:initialLabels[index]}))
    .sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'))
    .map(item=>item.ex);

  if(!catalog.length){
    showCatalogNotice('Substituição indisponível','Ainda não há outros exercícios cadastrados nos treinos para usar como substituição.');
    return;
  }

  window.exerciseReplacementTarget=i;
  window.exerciseReplacementCatalog=catalog;

  const groups={};
  // Os grupos cadastrados também aparecem no catálogo, mesmo antes de receberem
  // um exercício. Os exercícios disponíveis continuam vindo apenas do catálogo mestre.
  getCatalogValues('muscle',false).forEach(muscle=>{groups[muscle]=[];});
  groups.Outros ||= [];
  catalog.forEach((ex,index)=>{
    const muscle=String(ex.muscle||'').trim()||'Outros';
    (groups[muscle] ||= []).push({ex,index});
  });

  const replacementLabels=getExerciseDisplayNames(catalog);
  const replacementLocations=catalog.map(replacementDays);
  const groupMarkup=Object.entries(groups)
    .sort((a,b)=>a[0].localeCompare(b[0],'pt-BR'))
    .map(([muscle,items])=>`
      <details class="replace-group">
        <summary>
          <span class="replace-group-name">${esc(muscle)}</span>
          <span class="replace-group-count">${items.length} ${items.length===1?'exercício':'exercícios'}</span>
          <span class="replace-chevron">⌄</span>
        </summary>
        <div class="replace-options">
          ${items.length ? items.map(({ex,index})=>`
            <button type="button" class="replace-option" ${replacementLocations[index].includes(day)?'disabled aria-disabled="true"':''} onclick="chooseReplacement(${index})">
              <span class="replace-option-title">${esc(replacementLabels[index]||ex.name||'Exercício sem nome')}</span>
              <span class="replace-option-details">
                <span class="replace-attribute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M4 8l4-4M16 20l4-4M2 6l4-4M18 22l4-4M3 7l4 4M13 17l4 4M7 3l4 4M17 13l4 4"/></svg><span class="replace-attribute-copy"><b>Equipamento</b><span class="replace-attribute-value">${esc(String(ex.equipment || '—'))}</span></span></span>
                <span class="replace-attribute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V3.5a1.5 1.5 0 0 1 3 0V11M14 11V5.5a1.5 1.5 0 0 1 3 0V12M17 12V8.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1c-2 0-4-1-5-3l-4-6a1.7 1.7 0 0 1 2.7-2L8 14"/></svg><span class="replace-attribute-copy"><b>Pegada</b><span class="replace-attribute-value">${esc(String(ex.grip || '—'))}</span></span></span>
                <span class="replace-attribute"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/></svg><span class="replace-attribute-copy"><b>Execução</b><span class="replace-attribute-value">${esc(String(ex.execution || '—'))}</span></span></span>
                <span class="replace-attribute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></svg><span class="replace-attribute-copy"><b>Séries</b><span class="replace-attribute-value">${esc(String(ex.sets || '—'))}</span></span></span>
              </span>
              <span class="replace-option-footer">
                <span class="replace-location ${replacementLocations[index].length?'is-linked':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg><span>${esc(replacementLocations[index].length?replacementLocations[index].map(weekdayFull).join(' · '):'Fora do treino')}</span></span>
                <span class="replace-select-label">Selecionar</span>
              </span>
            </button>
          `).join('') : '<p class="replace-hint">Nenhum exercício cadastrado neste grupo muscular.</p>'}
        </div>
      </details>
    `).join('');

  const modal=document.createElement('div');
  modal.className='replace-modal-backdrop';
  modal.id='exerciseReplaceModal';
  modal.innerHTML=`
    <section class="replace-modal" role="dialog" aria-modal="true" aria-labelledby="replaceModalTitle">
      <header class="replace-modal-header">
        <div>
          <h2 id="replaceModalTitle">Substituir exercício</h2>
          <p>Escolha um exercício para entrar no lugar de <b>${esc(current.name)}</b>.</p>
        </div>
        <button type="button" class="replace-close" onclick="closeReplaceModal()" aria-label="Fechar">×</button>
      </header>
      <div class="replace-modal-body">
        <p class="replace-hint">Toque em um grupo muscular para ver os exercícios disponíveis.</p>
        ${groupMarkup}
      </div>
      <footer class="replace-modal-footer">
        <span>${catalog.length} ${catalog.length===1?'opção':'opções'} no catálogo</span>
        <button type="button" class="replace-cancel" onclick="closeReplaceModal()">Cancelar</button>
      </footer>
    </section>
  `;
  modal.addEventListener('click',event=>{
    if(event.target===modal) closeReplaceModal();
  });
  document.body.appendChild(modal);
}

function closeReplaceModal(){
  document.getElementById('exerciseReplaceModal')?.remove();
  window.exerciseReplacementTarget=null;
  window.exerciseReplacementCatalog=null;
}

let pendingDirectExerciseSwap=null;

function closeDuplicateExerciseConfirm(){
  document.getElementById('duplicateActiveExerciseConfirm')?.remove();
  pendingDirectExerciseSwap=null;
}

function confirmDirectExerciseSwap(){
  if(!structuralEditAllowed()) return;
  const pending=pendingDirectExerciseSwap;
  closeDuplicateExerciseConfirm();
  if(!pending) return;
  const {targetDay,targetIndex,sourceDay,sourceIndex}=pending;
  if(targetDay===sourceDay)return;
  const target=state.workouts[targetDay]?.[targetIndex];
  const source=state.workouts[sourceDay]?.[sourceIndex];
  if(!target || !source) return;

  if(duplicateLinks(state.workouts).length){showCatalogNotice('Exercícios vinculados mais de uma vez','Retire os vínculos repetidos antes de realizar esta troca.');return;}
  recordUndo('Exercícios trocados entre treinos');
  state.workouts[targetDay][targetIndex]=JSON.parse(JSON.stringify(source));
  state.workouts[sourceDay][sourceIndex]=JSON.parse(JSON.stringify(target));

  // A conclusão pertence à sessão do dia, não ao exercício em outra sessão.
  const checks=currentWeekData();
  delete checks[targetDay+'_'+targetIndex];
  delete checks[sourceDay+'_'+sourceIndex];

  closeReplaceModal();
  save();
  render();
}

function openDuplicateExerciseConfirm(selected,sourceDay,sourceIndex,targetIndex){
  if(sourceDay===day)return;
  closeDuplicateExerciseConfirm();
  pendingDirectExerciseSwap={targetDay:day,targetIndex,sourceDay,sourceIndex};
  const modal=document.createElement('div');
  modal.id='duplicateActiveExerciseConfirm';
  modal.className='confirm-backdrop';
  modal.innerHTML=`
    <section class="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="duplicateActiveExerciseTitle">
      <h2 id="duplicateActiveExerciseTitle">Exercício já ativo</h2>
      <p></p>
      <div class="confirm-actions">
        <button type="button" class="btn" id="cancelDirectExerciseSwap">Cancelar</button>
        <button type="button" class="btn primary" id="confirmDirectExerciseSwap">Troca direta</button>
      </div>
    </section>`;
  modal.querySelector('p').textContent=
    `O exercício ${selected.name||'selecionado'} já está ativo no treino de ${sourceDay}. O que deseja fazer?`;
  modal.querySelector('#cancelDirectExerciseSwap').addEventListener('click',closeDuplicateExerciseConfirm);
  modal.querySelector('#confirmDirectExerciseSwap').addEventListener('click',confirmDirectExerciseSwap);
  modal.addEventListener('click',event=>{if(event.target===modal) closeDuplicateExerciseConfirm();});
  document.body.appendChild(modal);
}

function chooseReplacement(index){
  if(!structuralEditAllowed()){if(hasWorkoutInProgress())ruleBusy();return;}
  const i=window.exerciseReplacementTarget;
  const candidate=window.exerciseReplacementCatalog?.[index];
  const master=candidate&&state.exerciseCatalog.find(e=>e.id===candidate.id);
  const selected=master&&state.buildMode?(cardDrafts120(state).find(e=>e.id===master.id)||master):master;
  if(!selected || !Number.isInteger(i) || !state.workouts[day][i]) return;

  // Só considera duplicado quando nome e características da variação coincidem.
  // Ex.: mesmo nome com Barra W e Barra Reta representa exercícios diferentes.
  if(replacementDays(selected).includes(day))return;
  let existing=null;
  for(const workoutDay of days){
    const found=(state.workouts[workoutDay]||[]).findIndex((exercise,exerciseIndex)=>
      !(workoutDay===day && exerciseIndex===i) &&
      sameExercise(exercise,selected)
    );
    if(found>=0){existing={day:workoutDay,index:found};break;}
  }
  if(existing){
    openDuplicateExerciseConfirm(selected,existing.day,existing.index,i);
    return;
  }

  recordUndo('Exercício substituído');
  state.workouts[day][i]=JSON.parse(JSON.stringify(selected));
  if(isAerobicExercise(selected)) state.workouts[day][i].type='aerobico';
  currentWeekData()[day+'_'+i]=[];
  closeReplaceModal();
  save();
  render();
}

// ========================================
// EXCLUIR E MOVER EXERCÍCIOS
// ========================================

let pendingDeleteIndex=null;

function deleteExercise(i){
  if(!structuralEditAllowed()||lastExerciseProtected()) return;
  const exercise=state.workouts[day]?.[i];
  if(!exercise) return;
  pendingDeleteIndex=i;
  document.getElementById('deleteConfirmMessage').textContent=
    `Tem certeza de que deseja excluir o exercício "${exercise.name}" deste treino?`;
  document.getElementById('deleteConfirm').hidden=false;
}

function closeDeleteDialog(){
  document.getElementById('deleteConfirm').hidden=true;
  pendingDeleteIndex=null;
}

function confirmDeleteExercise(){
  if(!structuralEditAllowed()||lastExerciseProtected()){closeDeleteDialog();return;}
  const i=pendingDeleteIndex;
  const exercise=state.workouts[day]?.[i];
  closeDeleteDialog();
  if(!exercise) return;
  recordUndo('Exercício excluído');
  state.workouts[day].splice(i,1);
  shiftChecksAfterDelete(i);
  save();
  render();
}

function moveExerciseToPosition(fromIndex,toIndex){
  if(!canReorderExercises())return;
  const list=state.workouts[day]||[];
  if(!Number.isInteger(fromIndex)||!Number.isInteger(toIndex)||
     fromIndex<0||fromIndex>=list.length||toIndex<0||toIndex>=list.length||
     fromIndex===toIndex) return;

  hideUndo();

  // Move as marcações junto com o exercício correspondente.
  const checks=currentWeekData();
  const checkEntries=list.map((_,index)=>{
    const value=checks[day+'_'+index];
    return Array.isArray(value)?value.slice():undefined;
  });

  const collapseEntries=list.map((_,index)=>exerciseCollapseOverrides.get(day+'_'+index));
  const [movedCollapse]=collapseEntries.splice(fromIndex,1);collapseEntries.splice(toIndex,0,movedCollapse);
  collapseEntries.forEach((value,index)=>{const key=day+'_'+index;if(value===undefined)exerciseCollapseOverrides.delete(key);else exerciseCollapseOverrides.set(key,value);});
  const [exercise]=list.splice(fromIndex,1);
  list.splice(toIndex,0,exercise);
  const [movedChecks]=checkEntries.splice(fromIndex,1);
  checkEntries.splice(toIndex,0,movedChecks);

  Object.keys(checks).forEach(key=>{
    if(key.startsWith(day+'_')) delete checks[key];
  });
  checkEntries.forEach((value,index)=>{
    if(value!==undefined) checks[day+'_'+index]=value;
  });

  save();
  render();
}

// Reordenação exclusiva dos cards recolhidos.
// O card original permanece conectado ao DOM para manter pointer capture;
// uma cópia fixed acompanha o ponto exato do dedo/mouse em toda a viewport.
let exerciseDragBound=false;
let activeExerciseDrag=null;
let pendingExercisePress=null;

function beginExerciseDrag(press){
  if(!press || pendingExercisePress!==press || activeExerciseDrag || !canReorderExercises() || press.workoutDay!==day || !press.card.isConnected) {cancelPendingExercisePress();return;}
  const {card,handle,pointerId,startX,startY}=press;
  pendingExercisePress=null;
  handle.classList.remove('press-pending');
  handle.classList.add('long-press-armed');

  const rect=card.getBoundingClientRect();
  const fromIndex=Number(card.dataset.exerciseIndex);
  if(!Number.isInteger(fromIndex)) return;

  const placeholder=document.createElement('div');
  placeholder.className='exercise-drag-placeholder';
  placeholder.style.width=rect.width+'px';
  placeholder.style.height=rect.height+'px';
  placeholder.setAttribute('aria-hidden','true');

  const floating=card.cloneNode(true);
  floating.classList.add('exercise-drag-floating');
  floating.style.width=rect.width+'px';
  floating.style.height=rect.height+'px';
  floating.style.left=rect.left+'px';
  floating.style.top=rect.top+'px';
  floating.removeAttribute('data-exercise-index');

  try{handle.setPointerCapture(pointerId);}catch(_){}
  card.parentNode.insertBefore(placeholder,card);
  card.classList.add('exercise-drag-source');
  card.style.position='absolute';
  card.style.visibility='hidden';
  card.style.width='0px';
  card.style.height='0px';
  card.style.minHeight='0px';
  card.style.margin='0';
  card.style.padding='0';
  card.style.border='0';
  card.style.overflow='hidden';

  document.body.appendChild(floating);
  document.body.classList.add('exercise-drag-active');
  activeExerciseDrag={
    listElement:press.listElement,card,placeholder,floating,fromIndex,workoutDay:press.workoutDay,
    originalStyle:press.originalStyle,
    pointerId,
    offsetX:startX-rect.left,
    offsetY:startY-rect.top,
    handle
  };
}

function cancelPendingExercisePress(){
  const press=pendingExercisePress;
  if(!press) return;
  clearTimeout(press.timer);
  press.handle.classList.remove('press-pending');
  pendingExercisePress=null;
}

function canReorderExercises(){return structuralEditAllowed()&&!workoutStorageReadBlocked&&!storageRollbackPending&&!unsaved110&&!tabConflict;}
function bindExerciseDrag(){
  if(exerciseDragBound) return;
  const listElement=document.getElementById('exerciseList');
  if(!listElement) return;
  exerciseDragBound=true;

  listElement.addEventListener('pointerdown',event=>{
    if(!canReorderExercises() || !(event.target instanceof Element) || event.target.closest('button,input,select,textarea,a,label,[role="button"],[contenteditable]') || activeExerciseDrag || pendingExercisePress) return;
    if(event.pointerType==='mouse' && event.button!==0) return;
    const card=event.target.closest('.exercise');
    if(!card || card.parentElement!==listElement) return;
    const handle=card;
    const fromIndex=Number(card.dataset.exerciseIndex);
    if(!Number.isInteger(fromIndex)) return;

    const press={
      listElement,card,handle,pointerId:event.pointerId,workoutDay:day,
      startX:event.clientX,startY:event.clientY,
      originalStyle:card.getAttribute('style'),
      timer:null
    };
    handle.classList.add('press-pending');
    pendingExercisePress=press;
    press.timer=setTimeout(()=>beginExerciseDrag(press),400);
    // Importante: não cancelar o pointerdown. Um deslize antes de 1s
    // cancela a intenção de arrastar e não inicia a movimentação do card.
  },{passive:true});

  function moveDrag(event){
    const press=pendingExercisePress;
    if(press && event.pointerId===press.pointerId){
      const dx=event.clientX-press.startX;
      const dy=event.clientY-press.startY;
      if(Math.hypot(dx,dy)>9) cancelPendingExercisePress();
      return;
    }

    const drag=activeExerciseDrag;
    if(!drag || event.pointerId!==drag.pointerId) return;
    if(!canReorderExercises()||drag.workoutDay!==day||!drag.card.isConnected){finishDrag(event,true);return;}
    event.preventDefault();
    drag.floating.style.left=(event.clientX-drag.offsetX)+'px';
    drag.floating.style.top=(event.clientY-drag.offsetY)+'px';

    const cards=[...drag.listElement.querySelectorAll(':scope > .exercise:not(.exercise-drag-source)')];
    const next=cards.find(card=>{
      const r=card.getBoundingClientRect();
      return event.clientY-drag.offsetY+drag.floating.getBoundingClientRect().height/2<r.top+r.height/2;
    });
    if(next) drag.listElement.insertBefore(drag.placeholder,next);
    else drag.listElement.insertBefore(drag.placeholder,drag.listElement.querySelector('.build-add-card'));
  }

  function finishDrag(event,cancelled){
    const press=pendingExercisePress;
    if(press && (!event || event.pointerId===press.pointerId)){
      cancelPendingExercisePress();
      // A alça é uma div com role=button e tabindex=0. Em alguns navegadores,
      // o foco após o toque aplica um contorno/estado visual diferente ao soltar.
      // Retirar o foco após um toque simples evita essa mudança de aparência.
      press.handle.blur();
      return;
    }
    const drag=activeExerciseDrag;
    if(!drag || (event && event.pointerId!==drag.pointerId)) return;
    const order=[...drag.listElement.children].filter(el=>
      el.classList && (
        el.classList.contains('exercise-drag-placeholder') ||
        (el.classList.contains('exercise') &&
         !el.classList.contains('exercise-drag-source'))
      )
    );
    const toIndex=order.indexOf(drag.placeholder);
    const fromIndex=drag.fromIndex;

    drag.card.classList.remove('exercise-drag-source');
    if(drag.originalStyle===null) drag.card.removeAttribute('style');
    else drag.card.setAttribute('style',drag.originalStyle);
    drag.floating.remove();
    drag.placeholder.remove();
    drag.handle.classList.remove('long-press-armed','press-pending');
    document.body.classList.remove('exercise-drag-active');
    activeExerciseDrag=null;

    if(!cancelled && canReorderExercises() && drag.workoutDay===day && drag.card.isConnected && Number.isInteger(toIndex) && toIndex!==fromIndex){
      moveExerciseToPosition(fromIndex,toIndex);
    }else{
      render();
    }
  }

  window.addEventListener('pointermove',moveDrag,{passive:false});
  // A rolagem iniciada sobre a alça deve ser nativa. Depois que a pressão
  // longa ativa o arrasto, evita rolagem concorrente enquanto o dedo move o card.
  window.addEventListener('touchmove',event=>{
    if(!activeExerciseDrag || !event.cancelable) return;
    event.preventDefault();
  },{passive:false,capture:true});
  listElement.addEventListener('contextmenu',event=>{if(canReorderExercises() && event.target.closest('.exercise') && !event.target.closest('button,input,select,textarea,a'))event.preventDefault();});
  window.addEventListener('pointerup',event=>finishDrag(event,false));
  window.addEventListener('pointercancel',event=>finishDrag(event,true));
  function cancelDragGesture(){if(pendingExercisePress)cancelPendingExercisePress();if(activeExerciseDrag)finishDrag(null,true);}
  window.addEventListener('blur',cancelDragGesture);
  window.addEventListener('orientationchange',cancelDragGesture);
  screen.orientation?.addEventListener('change',cancelDragGesture);
}

// MOVER EXERCÍCIO PARA OUTRO DIA
// ========================================

let pendingMoveIndex=null;

// Impede transferências entre dias durante qualquer treino em andamento.
function isWorkoutOpenStatus(status){return status==='active'||status==='paused';}
function hasWorkoutInProgress(){
  return Object.values(state.sessions||{}).some(session=>isWorkoutOpenStatus(session?.status));
}
function syncMoveDayLock(){
  const locked=!structuralEditAllowed();
  const daySelect=document.getElementById('fDay');
  if(daySelect){
    daySelect.disabled=locked;

    if(locked && editIndex===null) daySelect.value=findExerciseWorkoutDay(fNameSelect.value!==''?exercisePickerVariants[Number(fNameSelect.value)]:null);
    if(typeof refreshStyledSelect==='function') refreshStyledSelect(daySelect);
  }
  if(document.getElementById('modal')?.classList.contains('open')) syncExerciseIdentityLock();
  if(locked && !document.getElementById('moveDayConfirm').hidden) closeMoveDayDialog();
}

function openMoveDayDialog(index){
  if(!structuralEditAllowed()||lastExerciseProtected()) return;
  if(hasWorkoutInProgress()) return;
  const exercise=state.workouts[day]?.[index];
  if(!exercise) return;
  pendingMoveIndex=index;
  document.getElementById('moveDayMessage').textContent=`Mover o exercício "${exercise.name}" para qual dia da semana?`;
  const shortDays=['Seg','Ter','Qua','Qui','Sex','Sáb'];
  document.getElementById('moveDayOptions').innerHTML=days.map((target,index)=>
    `<button type="button" class="btn" data-target-day="${esc(target)}" ${target===day?'disabled aria-disabled="true"':''}>${shortDays[index]}</button>`
  ).join('');
  document.getElementById('moveDayConfirm').hidden=false;
}

function closeMoveDayDialog(){
  document.getElementById('moveDayConfirm').hidden=true;
  pendingMoveIndex=null;
}

function moveExerciseToDay(targetDay){
  if(!structuralEditAllowed()||lastExerciseProtected()) return;
  if(hasWorkoutInProgress()){closeMoveDayDialog();return;}
  const index=pendingMoveIndex;
  if(!Number.isInteger(index) || targetDay===day || !days.includes(targetDay)) return;
  const source=state.workouts[day]||[];
  const exercise=source[index];
  if(!exercise) return;
  if(days.some(d=>d!==day&&(state.workouts[d]||[]).some(e=>sameExercise(e,exercise)))){showCatalogNotice('Exercício já vinculado','Este exercício já está em um dia da ficha atual.');return;}
  hideUndo();
  const checks=(currentWeekData()[day+'_'+index]||[]).slice();
  source.splice(index,1);
  shiftChecksAfterDelete(index);
  const target=state.workouts[targetDay]||(state.workouts[targetDay]=[]);
  const targetIndex=target.length;
  target.push(exercise);
  state.weeklyChecks=state.weeklyChecks||{};
  state.weeklyChecks[weekKey()]=state.weeklyChecks[weekKey()]||{};
  delete state.weeklyChecks[weekKey()][targetDay+'_'+targetIndex];
  closeMoveDayDialog();
  save();
  render();
}

// ========================================
// CADASTRO DE INFORMAÇÕES
// ========================================

function openInfoCatalog(){
  const page=document.getElementById('infoCatalogModal');
  page.hidden=false;
  document.body.classList.add('catalog-page-open');
  renderAllCatalogLists();
  page.scrollTop=0;
}
function closeInfoCatalog(){
  const page=document.getElementById('infoCatalogModal');
  if(page) page.hidden=true;
  document.body.classList.remove('catalog-page-open');
}

const catalogLabels={muscle:'Grupo muscular',equipment:'Equipamento',execution:'Execução',grip:'Pegada'};
const catalogSortModes={exercise:'alpha',muscle:'alpha',equipment:'alpha',execution:'alpha',grip:'alpha'};
function catalogSortMarkup(category){
 const mode=catalogSortModes[category];
 return '<div class="catalog-sort" role="group" aria-label="Ordenar lista"><span class="catalog-sort-label">Ordenar por:</span>'+[['alpha','A–Z'],['recent','Últimos cadastrados'],['edited','Últimos editados']].map(([key,label])=>'<button type="button" class="btn" data-catalog-sort="'+category+'" data-sort-mode="'+key+'" aria-pressed="'+String(mode===key)+'">'+label+'</button>').join('')+'</div>';
}
function catalogRegistrationRanks(items,key){
 const ranks=new Map();items.forEach((item,index)=>{const k=key(item);if(!ranks.has(k))ranks.set(k,index);});return ranks;
}
function catalogRecentCompare(ranks,keyA,keyB,labelA,labelB){
 return (ranks.get(keyB)??-1)-(ranks.get(keyA)??-1)||labelA.localeCompare(labelB,'pt-BR');
}
// Independent edit sequence, included in workout backups.
function catalogEditOrderValid(order){
 return order===undefined||!!order&&typeof order==='object'&&!Array.isArray(order)&&Object.entries(order).every(([k,v])=>['exercise','muscle','equipment','execution','grip'].includes(k)&&Array.isArray(v)&&v.every(a=>typeof a==='string')&&new Set(v).size===v.length);
}
function markCatalogEdited(x,category,key){
 if(!key)return;
 const order=x.catalogEditOrder||={};
 order[category]=[...(order[category]||[]).filter(v=>v!==key),key];
}
function forgetCatalogEdited(x,category,key){
 if(x.catalogEditOrder?.[category])x.catalogEditOrder[category]=x.catalogEditOrder[category].filter(v=>v!==key);
}
function catalogExerciseFields(e){
 const sets=Number(e?.sets)||1;
 return JSON.stringify([String(e?.name||''),...['muscle','equipment','execution','grip','note'].map(k=>String(e?.[k]??'')),sets,Array.from({length:sets},(_,i)=>String(e?.loads?.[i]??''))]);
}
function markExerciseEditedIfChanged(x,old,next){
 if(old?.id&&catalogExerciseFields(old)!==catalogExerciseFields(next))markCatalogEdited(x,'exercise',old.id);
}
function orderedCatalogValues(category,values,x=state){
 const mode=catalogSortModes[category];
 if(mode==='alpha')return values;
 const ranks=mode==='edited'?catalogRegistrationRanks(x.catalogEditOrder?.[category]||[],v=>v):catalogRegistrationRanks(x.catalogs?.[category]||[],comparisonKey);
 return [...values].sort((a,b)=>catalogRecentCompare(ranks,comparisonKey(a),comparisonKey(b),a,b));
}
function compareCatalogExerciseRows(a,b,ranks,edits){
 const mode=catalogSortModes.exercise;
 if(mode==='edited')return catalogRecentCompare(edits,a.ex.id,b.ex.id,a.label,b.label);
 return mode==='recent'?catalogRecentCompare(ranks,exerciseVariationSignature(a.ex),exerciseVariationSignature(b.ex),a.label,b.label):a.label.localeCompare(b.label,'pt-BR');
}
function renderCatalogList(category){
  const container=document.getElementById('catalogList-'+category);
  if(!container) return;
  const values=orderedCatalogValues(category,getCatalogValues(category,false));
  container.innerHTML=catalogSortMarkup(category)+(values.length?values.map(value=>`
    <div class="catalog-list-item"><span>${esc(value)}</span>
      <div style="display:flex;gap:6px"><button type="button" class="btn" data-catalog-edit="${category}" data-catalog-value="${esc(value)}">Editar</button><button type="button" class="btn danger" data-catalog-delete="${category}" data-catalog-value="${esc(value)}">Excluir</button></div>
    </div>`).join(''):'<div class="catalog-empty">Nenhuma opção cadastrada.</div>');
 syncProtectedControls();
}
function exerciseVariationSignature(ex){
 return JSON.stringify([comparisonKey(ex?.name),...['muscle','equipment','execution','grip'].map(k=>comparisonKey(ex?.[k]||'-')||'-')]);
}
let exercisePickerVariants=[];
// Marcações persistentes exibidas somente no menu suspenso de Adicionar.
// Guardamos apenas as assinaturas dos exercícios ainda não selecionados.
const NEW_EXERCISE_PICKER_STORAGE_KEY='smartWorkoutNewExercisePickerSignatures';
function loadNewExercisePickerSignatures(){
 try{const source=Array.isArray(state.newExercisePickerSignatures)?state.newExercisePickerSignatures:JSON.parse(localStorage.getItem(NEW_EXERCISE_PICKER_STORAGE_KEY)||'[]');return normalizedNewMarkers(source,state.exerciseCatalog);}catch(_){return new Set();}
}
const newExercisePickerSignatures=loadNewExercisePickerSignatures();
function persistNewExercisePickerSignatures(defer=false){state.newExercisePickerSignatures=[...newExercisePickerSignatures];if(!defer&&!save()){newExercisePickerSignatures.clear();for(const sig of state.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);}}
function markNewExerciseForPicker(exercise){
  const signature=exerciseVariationSignature(exercise);
  if(!signature) return;
  newExercisePickerSignatures.add(signature);
  persistNewExercisePickerSignatures(true);
}
function clearNewExercisePickerMark(exercise){
  const signature=exerciseVariationSignature(exercise);
  if(!signature) return;
  if(newExercisePickerSignatures.delete(signature)) persistNewExercisePickerSignatures();
}
function getAllExerciseVariants(){
  const unique=new Map();
  // O cadastro mestre é a única fonte de exercícios disponíveis nas listas.
  // Cópias presentes nos treinos nunca criam novas opções de catálogo.
  (state.exerciseCatalog||[]).forEach(ex=>{
    const name=String(ex?.name||'').trim();
    if(!name) return;
    const signature=exerciseVariationSignature(ex);
    if(!unique.has(signature)) unique.set(signature,JSON.parse(JSON.stringify(ex)));
  });
  const variants=[...unique.values()];
  const activeSignatures=new Set(variants.map(exerciseVariationSignature));
  let removedStaleMark=false;
  [...newExercisePickerSignatures].forEach(signature=>{
    if(!activeSignatures.has(signature)){
      newExercisePickerSignatures.delete(signature);
      removedStaleMark=true;
    }
  });
  if(removedStaleMark) persistNewExercisePickerSignatures();
  const labels=getExerciseDisplayNames(variants);
  return variants.map((ex,index)=>({ex,label:labels[index]}))
    .sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'))
    .map(item=>item.ex);
}
function equipmentPreposition(equipment){
  const raw=String(equipment||'').trim();
  if(!raw || raw==='-') return '';
  const first=raw.split(/[\/\s]+/)[0].toLocaleLowerCase('pt-BR');
  const normalized=raw.toLocaleLowerCase('pt-BR');
  const saved=state.equipmentPrepositions||{};
  const savedKey=Object.keys(saved).find(k=>k.toLocaleLowerCase('pt-BR')===normalized);
  if(savedKey && ['na','no','com'].includes(saved[savedKey])) return saved[savedKey];
  if(/^(máquina|maquina|máquinas|maquinas|polia|polias|esteira|esteiras)$/.test(first)) return 'na';
  if(/^(banco|bancos|colchonete|colchonetes|leg|legpress|scott|scotts|smith|smiths|aparelho|aparelhos)$/.test(first) ||
     normalized.startsWith('leg press')) return 'no';
  if(/^(barra|barras|corda|cordas|halter|halteres)$/.test(first)) return 'com';
  return 'com';
}
function refreshExerciseNamePickerOptions(){
  const select=document.getElementById('fNameSelect');
  if(!select) return;
  const previousValue=select.value;
  const previous=previousValue!=='' ? exercisePickerVariants[Number(previousValue)] : null;
  const previousSignature=previous?exerciseVariationSignature(previous):'';
  exercisePickerVariants=getAllExerciseVariants();
  if(state.buildMode&&restrictedBuildAdd()){const drafts=new Map(cardDrafts120(state).map(e=>[e.id,e]));exercisePickerVariants=exercisePickerVariants.map(e=>structuredClone(drafts.get(e.id)||e));}
  const labels=getExerciseDisplayNames(exercisePickerVariants);
  const used=new Set();
  const option=(index,assigned)=>`<option value="${index}" ${restrictedBuildAdd()&&assigned?'disabled':''}>${esc(labels[index])}</option>`;
  const groups=days.map(d=>{
    const indices=(state.workouts[d]||[]).map(ex=>exercisePickerVariants.findIndex(v=>exerciseVariationSignature(v)===exerciseVariationSignature(ex))).filter(i=>i>=0&&!used.has(i)&&used.add(i));
    return indices.length?`<optgroup label="${esc(d)}">${indices.map(i=>option(i,true)).join('')}</optgroup>`:'';
  });
  const outside=exercisePickerVariants.map((_,i)=>i).filter(i=>!used.has(i));
  select.innerHTML='<option value="" disabled selected>Selecione um exercício</option>'+groups.join('')+(outside.length?`<optgroup label="Fora do treino">${outside.map(i=>option(i,false)).join('')}</optgroup>`:'');
  const nextIndex=previousSignature?exercisePickerVariants.findIndex(ex=>exerciseVariationSignature(ex)===previousSignature):-1;
  select.value=nextIndex>=0&&!Array.from(select.options).find(o=>o.value===String(nextIndex))?.disabled?String(nextIndex):'';
  refreshStyledSelect(select);
}
function getExerciseDisplayNames(variants){
  const labels=variants.map(ex=>String(ex?.name||'').trim());
  const groups=new Map();
  variants.forEach((ex,index)=>{
    const key=String(ex?.name||'').trim().toLocaleLowerCase('pt-BR');
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(index);
  });
  const value=(ex,key)=>{
    const v=String(ex?.[key]??'').trim();
    return v && v!=='-' ? v : '';
  };
  groups.forEach(indices=>{
    if(indices.length<2) return;
    const suffixes=new Map();
    const byEquipment=new Map();
    indices.forEach(index=>{
      const equipment=value(variants[index],'equipment');
      const equipmentKey=equipment.toLocaleLowerCase('pt-BR');
      if(!byEquipment.has(equipmentKey)) byEquipment.set(equipmentKey,[]);
      byEquipment.get(equipmentKey).push(index);
      suffixes.set(index,equipment?`${equipmentPreposition(equipment)} ${equipment}`:'');
    });
    // Quando o equipamento se repete, a execução passa a completar o sobrenome.
    byEquipment.forEach(sameEquipment=>{
      if(sameEquipment.length<2) return;
      sameEquipment.forEach(index=>{
        const execution=value(variants[index],'execution');
        suffixes.set(index,[suffixes.get(index),execution].filter(Boolean).join(' '));
      });
    });
    // Desempates finais apenas se equipamento e execução também coincidirem.
    const bySuffix=new Map();
    indices.forEach(index=>{
      const key=(suffixes.get(index)||'').toLocaleLowerCase('pt-BR');
      if(!bySuffix.has(key)) bySuffix.set(key,[]);
      bySuffix.get(key).push(index);
    });
    bySuffix.forEach(tied=>{
      if(tied.length<2) return;
      tied.forEach(index=>{
        const ex=variants[index];
        const extra=[value(ex,'muscle'),value(ex,'grip')].filter(Boolean).join(' ');
        if(extra) suffixes.set(index,[suffixes.get(index),extra].filter(Boolean).join(' '));
      });
    });
    indices.forEach(index=>{
      const suffix=suffixes.get(index);
      labels[index]=suffix?`${labels[index]} ${suffix}`:labels[index];
    });
  });
  return labels;
}
function getAllExerciseNames(){
  const names=new Map();
  (state.exerciseCatalog||[]).forEach(ex=>{
    const name=String(ex?.name||'').trim();
    if(name){const key=name.toLocaleLowerCase('pt-BR');if(!names.has(key)) names.set(key,name);}
  });
  return [...names.values()].sort((a,b)=>a.localeCompare(b,'pt-BR'));
}
function renderExerciseCatalogList(){
  const container=document.getElementById('exerciseCatalogList');
  if(!container) return;
  const variants=getAllExerciseVariants();
  const labels=getExerciseDisplayNames(variants);
  const search=document.getElementById('exerciseCatalogSearch');
  const results=document.getElementById('exerciseCatalogResults')||container;
  const query=String(search?.value||'').trim().toLocaleLowerCase('pt-BR');
  const ranks=catalogRegistrationRanks(state.exerciseCatalog||[],exerciseVariationSignature);
  const edits=catalogRegistrationRanks(state.catalogEditOrder?.exercise||[],v=>v);
  const visible=variants.map((ex,index)=>({ex,index,label:labels[index]}))
    .filter(item=>!query || item.label.toLocaleLowerCase('pt-BR').includes(query))
    .sort((a,b)=>compareCatalogExerciseRows(a,b,ranks,edits));
  results.innerHTML=catalogSortMarkup('exercise')+(visible.length?visible.map(({label,index,ex})=>`
    <div class="catalog-list-item"><span>${esc(label)}${newExercisePickerSignatures.has(exerciseVariationSignature(ex))?'<b class="new-exercise-tag"> - NOVO</b>':''}</span>
      <div style="display:flex;gap:6px"><button type="button" class="btn" data-exercise-catalog-edit="${index}">Editar</button><button type="button" class="btn danger" data-exercise-catalog-delete="${index}">Excluir</button></div>
    </div>`).join(''):`<div class="catalog-empty">${query?'Nenhum exercício encontrado.':'Nenhum exercício cadastrado.'}</div>`);
 syncProtectedControls();
}
function addExerciseCatalogValue(){
  const input=document.getElementById('newExercise');
  const name=String(input?.value||'').trim();
  const feedback=document.getElementById('catalogFeedback');
  if(!name){
    showCatalogNotice('Aviso','Informe o nome do exercício.');
    return;
  }
  state.exerciseCatalog=Array.isArray(state.exerciseCatalog)?state.exerciseCatalog:[];
  const normalized=comparisonKey(name);
  const exists=(state.exerciseCatalog||[]).some(ex=>comparisonKey(ex?.name)===normalized)
    || Object.values(state.workouts||{}).flat().some(ex=>comparisonKey(ex?.name)===normalized);
  if(exists){
    openExerciseVariation(name);
    return;
  }
  openExerciseVariation(name);
}
let pendingExerciseVariationName='';
function normalizeVariationValue(value){
  const normalized=String(value??'').trim();
  return normalized||'-';
}
function variationValueKey(value){
  return comparisonKey(normalizeVariationValue(value));
}
function getExistingExerciseVariations(name){
  const key=comparisonKey(name);
  const unique=new Map();
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{
    if(comparisonKey(ex?.name)!==key) return;
    const signature=exerciseVariationSignature(ex);
    if(!unique.has(signature)) unique.set(signature,ex);
  });
  return [...unique.values()];
}
function openExerciseVariation(name){
  const existing=getExistingExerciseVariations(name);
  pendingExerciseVariationName=existing[0]?.name||name;
  const current=existing[existing.length-1]||{};
  const isNew=existing.length===0 && !pendingExerciseRename?.newName;
  document.getElementById('duplicateExerciseTitle').textContent=isNew?'CRIAR EXERCÍCIO':'CRIAR VARIAÇÃO DO EXERCÍCIO';
  document.getElementById('duplicateExerciseDialog').classList.toggle('create-exercise-mode',isNew);
  document.querySelector('#duplicateExerciseDialog .variation-intro').textContent=isNew?'Este exercício ainda não está cadastrado. Selecione os atributos abaixo para criar um novo exercício.':'Mantenha o grupo muscular e altere o equipamento e/ou a execução. A pegada não diferencia variações. Para outro grupo muscular, diferencie o nome.';
  document.getElementById('saveVariationBtn').textContent=isNew?'Criar exercício':'Criar variação';
  const config=[
    ['variationMuscle','muscle'],
    ['variationEquipment','equipment'],
    ['variationExecution','execution'],
    ['variationGrip','grip']
  ];

  const summary=document.getElementById('variationExistingSummary');
  summary.style.display=isNew?'none':'';
  summary.innerHTML=existing.map((ex,index)=>`
    <div class="variation-existing-item">
      <p class="variation-existing-title">${existing.length>1?`Versão cadastrada ${index+1}`:'Atributos já cadastrados'}</p>
      <div class="variation-existing-grid">
        <div class="variation-existing-field"><b>Grupo muscular</b><span>${esc(normalizeVariationValue(ex.muscle))}</span></div>
        <div class="variation-existing-field"><b>Equipamento</b><span>${esc(normalizeVariationValue(ex.equipment))}</span></div>
        <div class="variation-existing-field"><b>Execução</b><span>${esc(normalizeVariationValue(ex.execution))}</span></div>
        <div class="variation-existing-field"><b>Pegada</b><span>${esc(normalizeVariationValue(ex.grip))}</span></div>
      </div>
    </div>
  `).join('');

  config.forEach(([id,key])=>{
    const select=document.getElementById(id);
    const values=getCatalogValues(key,true);
    if(!values.some(v=>v==='-')) values.unshift('-');
    const selected=normalizeVariationValue(current[key]);
    if(!values.some(v=>variationValueKey(v)===variationValueKey(selected))) values.push(selected);
    values.sort((a,b)=>a==='-'?-1:b==='-'?1:a.localeCompare(b,'pt-BR'));
    select.innerHTML=values.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');
    select.value=values.find(v=>variationValueKey(v)===variationValueKey(selected))||'-';
  });

  document.getElementById('duplicateExerciseDialog').hidden=false;
  refreshAllStyledSelects();
}
function closeExerciseVariation(){
  document.getElementById('duplicateExerciseDialog').hidden=true;
  pendingExerciseVariationName='';
  if(document.getElementById('catalogEditDialog').hidden) pendingExerciseRename=null;
}
function saveExerciseVariation(){
  if(!pendingExerciseVariationName) return;
  const variation={
    name:pendingExerciseVariationName,
    muscle:normalizeVariationValue(document.getElementById('variationMuscle').value),
    equipment:normalizeVariationValue(document.getElementById('variationEquipment').value),
    execution:normalizeVariationValue(document.getElementById('variationExecution').value),
    grip:normalizeVariationValue(document.getElementById('variationGrip').value),
    sets:4,loads:[],note:''
  };
  const existing=getExistingExerciseVariations(pendingExerciseVariationName);
  if(pendingExerciseRename?.newName){
    if(workoutEditProtected()&&linkedSignature(pendingExerciseRename.signature)){ruleBusy();return;}
    const original=pendingExerciseRename.original;
    const conflict=registrationConflictIn(existing,variation,original);
    if(conflict==='muscle'){requestDistinctExerciseName(variation,original,name=>{pendingExerciseRename.newName=name;pendingExerciseVariationName=name;saveExerciseVariation();});return;}
    if(conflict){variationCollision(conflict);return;}
    hideUndo();
    const oldSig=pendingExerciseRename.signature;
    for(const ex of state.exerciseCatalog||[])if(exerciseVariationSignature(ex)===oldSig)markExerciseEditedIfChanged(state,ex,{...ex,name:pendingExerciseRename.newName,muscle:variation.muscle,equipment:variation.equipment,execution:variation.execution,grip:variation.grip});
    [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{if(exerciseVariationSignature(ex)===oldSig){reclassifyExercise123(ex,variation.muscle,state);Object.assign(ex,{name:pendingExerciseRename.newName,equipment:variation.equipment,execution:variation.execution,grip:variation.grip});}});
    pendingExerciseRename=null;closeExerciseVariation();save();renderAllCatalogLists();refreshAllStyledSelects();render();
    document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${variation.name}" com atributos atualizados.`;return;
  }
  const conflict=registrationConflictIn(registrationCandidates(),variation);
  if(conflict==='muscle'){requestDistinctExerciseName(variation,null,name=>{pendingExerciseVariationName=name;saveExerciseVariation();});return;}
  if(conflict){variationCollision(conflict);return;}
  state.exerciseCatalog=Array.isArray(state.exerciseCatalog)?state.exerciseCatalog:[];
  hideUndo();
  variation.id=identityForNew(variation,state);
  state.exerciseCatalog.push(variation);
  markNewExerciseForPicker(variation);
  preserveExerciseDropdownValues(variation);
  if(!save())return;
  const search=document.getElementById('exerciseCatalogSearch'); if(search) search.value='';
  renderAllCatalogLists();
  refreshAllStyledSelects();
  document.getElementById('newExercise').value='';
  document.getElementById('catalogFeedback').textContent=existing.length?`Variação de "${pendingExerciseVariationName}" cadastrada com sucesso.`:`Exercício "${pendingExerciseVariationName}" cadastrado com sucesso.`;
  closeExerciseVariation();
}

function renderAllCatalogLists(){
  Object.keys(catalogLabels).forEach(renderCatalogList);
  renderExerciseCatalogList();
  refreshExerciseNamePickerOptions();syncProtectedControls();
}
let pendingCatalogDelete=null;
function requestCatalogDelete(type,details){
  if(type==='exercise' && ruleLinkedNotice(details.signature))return;
  pendingCatalogDelete={type,...details};
  const name=String(details.label??details.value??details.name??'').trim();
  document.getElementById('catalogDeleteConfirmMessage').textContent=
    `Deseja excluir "${name}" do cadastro?`;
  const linked=state.trainingLibrary.archived.filter(t=>Object.values(t.snapshot.workouts).flat().some(e=>type==='exercise'?exerciseVariationSignature(e)===details.signature:comparisonKey(e[details.category])===comparisonKey(details.value)));
  if(linked.length)document.getElementById('catalogDeleteConfirmMessage').textContent+=` Vinculado a ${linked.length} ficha(s) arquivada(s): ${linked.map(t=>t.name).join(', ')}. Permanecerá nessas fichas e poderá ser restaurado automaticamente ao reativá-las.`;
  document.getElementById('catalogDeleteConfirm').hidden=false;
}
function closeCatalogDeleteDialog(){
  document.getElementById('catalogDeleteConfirm').hidden=true;
  pendingCatalogDelete=null;
}
function confirmCatalogDelete(){
  const pending=pendingCatalogDelete;
  closeCatalogDeleteDialog();
  if(!pending) return;
  if(pending.type==='category') performDeleteCatalogValue(pending.category,pending.value);
  if(pending.type==='exercise') performDeleteExerciseFromGlobalCatalog(pending.signature,pending.label);
}
function getCatalogDependencyExercises(category,value){
  const key=comparisonKey(value), unique=new Map();
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{
    if(comparisonKey(ex?.[category])!==key) return;
    const sig=exerciseVariationSignature(ex);
    if(!unique.has(sig)) unique.set(sig,JSON.parse(JSON.stringify(ex)));
  });
  return [...unique.entries()];
}
function deleteCatalogValue(category,value){
  if(protectedAttr110(category,value))return;
  if(workoutEditProtected()&&Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===comparisonKey(value))){ruleBusy();return;}
  if(!catalogLabels[category] || !String(value).trim()) return;
  const dependencies=getCatalogDependencyExercises(category,value);
  if(dependencies.length){openCatalogDependencyDialog(category,value,dependencies);return;}
  requestCatalogDelete('category',{category,value});
}
function openCatalogDependencyDialog(category,value,dependencies){
  pendingCatalogDependency={category,value,dependencies};
  document.getElementById('catalogDependencyMessage').textContent=dependencies.length===1?'O exercício abaixo utiliza esta opção. Selecione uma substituição antes de excluí-la.':'Os exercícios abaixo utilizam esta opção. Selecione uma substituição para cada exercício antes de excluí-la.';
  const options=getCatalogValues(category,false).filter(v=>comparisonKey(v)!==comparisonKey(value));
  const list=document.getElementById('catalogDependencyList');
  list.innerHTML=options.length?dependencies.map(([sig,ex],i)=>`<div class="catalog-dependency-row"><label for="catalogDependency_${i}">${esc(ex.name||'Exercício')}</label><select id="catalogDependency_${i}" data-dependency-signature="${esc(sig)}">${options.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></div>`).join(''):'<div class="catalog-empty">Não há outras opções cadastradas para substituir. Cadastre uma nova opção antes de excluir esta.</div>';
  document.getElementById('saveCatalogDependencyBtn').disabled=!options.length;
  document.getElementById('catalogDependencyDialog').hidden=false;
  // Os selects inseridos dinamicamente recebem o mesmo componente visual
  // utilizado nas áreas Adicionar e Editar.
  setupStyledSelects();
  refreshAllStyledSelects();
}
let pendingCatalogDependency=null;
function closeCatalogDependencyDialog(){document.getElementById('catalogDependencyDialog').hidden=true;document.getElementById('saveCatalogDependencyBtn').disabled=false;pendingCatalogDependency=null;}
function saveCatalogDependencyChanges(){
  const pending=pendingCatalogDependency;if(!pending||protectedAttr110(pending.category,pending.value))return;
  if(workoutEditProtected()&&linkedAttribute(pending.category,pending.value)){ruleBusy();return;}
  const rows=[...document.querySelectorAll('#catalogDependencyList select')];
  if(!rows.length || rows.length!==pending.dependencies.length || rows.some(row=>!row.value)){showCatalogNotice('Substituição necessária','Selecione uma opção para cada exercício antes de excluir. Se não houver outra opção, cadastre uma nova primeiro.');return;}
  const replacements=new Map(rows.map(row=>[row.dataset.dependencySignature,row.value]));
  const proposed=ex=>replacements.has(exerciseVariationSignature(ex))?{...ex,[pending.category]:replacements.get(exerciseVariationSignature(ex))}:ex;
  if(!validateCatalogTransform(proposed))return;
  recordUndo(`${catalogLabels[pending.category]} ${['execution','grip'].includes(pending.category)?'substituída e excluída':'substituído e excluído'} do cadastro`);
  for(const ex of state.exerciseCatalog||[])markExerciseEditedIfChanged(state,ex,proposed(ex));
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{
    const replacement=replacements.get(exerciseVariationSignature(ex));
    if(replacement){if(pending.category==='muscle')reclassifyExercise123(ex,replacement,state);else ex[pending.category]=replacement;}
  });
  const category=pending.category,value=pending.value;
  closeCatalogDependencyDialog();
  performDeleteCatalogValue(category,value,true);
}
function performDeleteCatalogValue(category,value,skipUndo=false){
  if(protectedAttr110(category,value))return;
  if(!catalogLabels[category]) return;
  const normalized=comparisonKey(value);
  if(!normalized) return;
  if(workoutEditProtected()&&Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===normalized)){ruleBusy();return;}
  if(!skipUndo) recordUndo(`${catalogLabels[category]} ${['execution','grip'].includes(category)?'excluída':'excluído'} do cadastro`);
  state.catalogs=state.catalogs||{};
  forgetCatalogEdited(state,category,normalized);
  for(const ex of state.exerciseCatalog||[])if(comparisonKey(ex[category])===normalized)markExerciseEditedIfChanged(state,ex,{...ex,[category]:category==='muscle'?'':'-'});
  state.catalogs[category]=(state.catalogs[category]||[]).filter(item=>comparisonKey(item)!==normalized);
  [...Object.values(state.workouts||{}).flat(),...(state.exerciseCatalog||[])].forEach(ex=>{
    if(comparisonKey(ex?.[category])===normalized) ex[category]=category==='muscle'?'':'-';
  });
  if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`Opção "${value}" excluída com sucesso.`;
}

let pendingCatalogEdit=null;
function openNewMuscle124(value=''){
 pendingExerciseRename=null;pendingCatalogEdit={category:'muscle',value:'',creating:true};
 document.getElementById('catalogEditTitle').textContent='Novo grupo muscular';
 document.getElementById('catalogEditDescription124').hidden=true;
 document.getElementById('catalogEditNameLabel124').textContent='Nome do grupo muscular *';
 document.getElementById('catalogEditInput').value=value;
 document.getElementById('catalogEditUnitField123').hidden=false;
 document.getElementById('catalogEditUnit123').value='';
 refreshAllStyledSelects();
 document.getElementById('catalogEditDialog').hidden=false;
 document.getElementById('catalogEditInput').focus();
}
function openCatalogEdit(category,value){
  if(workoutEditProtected()&&Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===comparisonKey(value))){ruleBusy();return;}
  pendingExerciseRename=null;
  pendingCatalogEdit={category,value};
  document.getElementById('catalogEditTitle').textContent=category==='muscle'?'Editar grupo muscular':`Editar ${catalogLabels[category]}`;
  document.getElementById('catalogEditDescription124').hidden=category==='muscle';
  document.getElementById('catalogEditNameLabel124').textContent=category==='muscle'?'Nome do grupo muscular *':'Novo nome';
  document.getElementById('catalogEditInput').value=value;
  document.getElementById('catalogEditUnitField123').hidden=category!=='muscle';
  document.getElementById('catalogEditUnit123').value=category==='muscle'?categoryUnit123(value,state):'';
  refreshAllStyledSelects();
  document.getElementById('catalogEditDialog').hidden=false;
  document.getElementById('catalogEditInput').focus();
}
function closeCatalogEdit(){document.getElementById('catalogEditDialog').hidden=true;document.getElementById('catalogEditUnitField123').hidden=true;document.getElementById('catalogEditDescription124').hidden=false;document.getElementById('catalogEditNameLabel124').textContent='Novo nome';pendingCatalogEdit=null;}
function protectedRollbackExercises110(x=state){return [x.editRollback,x.buildRollback].flatMap(r=>Object.values(r?.snapshot?.workouts||{}).flat());}
function protectedAttr110(category,value){if([...protectedRollbackExercises110(),...cardDrafts120(state)].some(e=>comparisonKey(e[category])===comparisonKey(value))){showCatalogNotice('Excluir atributo','Este atributo está vinculado à ficha que poderá ser restaurada. Conclua ou cancele o modo em andamento antes de excluí-lo.');return true;}return false;}
function renameAttribute110(x,category,oldValue,newValue){
 if(category==='muscle')renameMuscleUnit123(x,oldValue,newValue);
 const rename=e=>{if(e&&comparisonKey(e[category])===comparisonKey(oldValue))e[category]=newValue;};
 const lists=[...x.trainingLibrary.archived.map(t=>Object.values(t.snapshot.workouts).flat()),... [x.editRollback,x.buildRollback].filter(Boolean).flatMap(r=>[Object.values(r.snapshot.workouts).flat(),r.catalog||[],r.cardCatalogDrafts||[]])];
 lists.flat().forEach(rename);
 for(const r of [x.editRollback,x.buildRollback].filter(Boolean)){if(r.catalogs?.[category])r.catalogs[category]=r.catalogs[category].map(v=>comparisonKey(v)===comparisonKey(oldValue)?newValue:v);}
 for(const w of x.completedWorkouts||[])for(const e of w.exercises||[]){rename(e);rename(e.evolutionAttributesSnapshot);if(e.variationSignature){e.variationSignature=exerciseVariationSignature({name:e.exerciseName,muscle:e.muscle,equipment:e.equipment,execution:e.execution,grip:e.grip});}}
 for(const a of Object.values(x.weeklyPlans||{}))a.forEach(rename);
 for(const registry of [x.exerciseIdentity,x.editRollback?.identity].filter(Boolean)){const retired={};for(const [key,id] of Object.entries(registry.retired||{})){try{const parts=JSON.parse(key);if(Array.isArray(parts)&&parts.length===5){const i=['name','muscle','equipment','execution','grip'].indexOf(category);if(comparisonKey(parts[i])===comparisonKey(oldValue))parts[i]=comparisonKey(newValue);retired[JSON.stringify(parts)]=id;}else retired[key]=id;}catch(_){retired[key]=id;}}registry.retired=retired;}
 if(Array.isArray(x.newExercisePickerSignatures)){const i=['name','muscle','equipment','execution','grip'].indexOf(category);x.newExercisePickerSignatures=x.newExercisePickerSignatures.map(sig=>{try{const a=JSON.parse(sig);if(Array.isArray(a)&&a.length===5&&comparisonKey(a[i])===comparisonKey(oldValue)){a[i]=comparisonKey(newValue);return JSON.stringify(a);}}catch(_){}return sig;});}
 recordEvolutionVersions(x);
}
function saveCatalogEdit(confirmed=false){
  if(!pendingCatalogEdit)return;
  if(pendingCatalogEdit.creating){
   const name=document.getElementById('catalogEditInput').value.trim(),unit=document.getElementById('catalogEditUnit123').value;
   if(!name){showCatalogNotice('Nome obrigatório','Digite um nome para continuar.');return;}
   if(!validMeasureType123(unit)){showCatalogNotice('Tipo de registro obrigatório','Selecione KG, Tempo ou KG + Texto.');return;}
   if(getCatalogValues('muscle',true).some(v=>comparisonKey(v)===comparisonKey(name))){showCatalogNotice('Opção já cadastrada','Já existe um grupo muscular com esse nome.');return;}
   if(finishAddCatalogValue('muscle',name,unit))closeCatalogEdit();
   return;
  }
  const {category,value:oldValue}=pendingCatalogEdit;
  if(workoutEditProtected()&&linkedAttribute(category,oldValue)){ruleBusy();return;}
  const newValue=String(document.getElementById('catalogEditInput').value||'').trim();
  if(!newValue){showCatalogNotice('Nome obrigatório','Digite um nome para continuar.');return;}
  const newUnit=category==='muscle'?document.getElementById('catalogEditUnit123').value:null,oldUnit=category==='muscle'?categoryUnit123(oldValue,state):null,unitChanged=category==='muscle'&&newUnit!==oldUnit;
  if(category==='muscle'&&!validMeasureType123(newUnit)){showCatalogNotice('Tipo de registro obrigatório','Selecione KG, Tempo ou KG + Texto.');return;}
  if(category==='muscle'&&comparisonKey(newValue)!==comparisonKey(oldValue)&&reservedCategory123(state,newValue)){showCatalogNotice('Nome reservado','Este nome pertence a um grupo presente em fichas arquivadas. Utilize outro nome.');return;}
  if(unitChanged&&(hasWorkoutInProgress()||protectedWorkoutDay())){ruleBusy();return;}
  if(unitChanged&&(state.buildMode||state.editRollback)){showCatalogNotice('Conclua a edição','Salve ou cancele a edição ou construção da ficha antes de alterar o tipo de registro.');return;}
  const duplicate=getCatalogValues(category,false).some(v=>comparisonKey(v)===comparisonKey(newValue)&&comparisonKey(v)!==comparisonKey(oldValue));
  if(duplicate){showCatalogNotice('Opção já cadastrada',`Já existe uma opção com esse nome em ${catalogLabels[category]}.`);return;}
  if(!validateCatalogTransform(ex=>comparisonKey(ex[category])===comparisonKey(oldValue)?{...ex,[category]:newValue}:ex))return;
  if(!confirmed&&unitChanged){ruleConfirm('Alterar tipo de registro',`Alterar “${oldValue}” para “${newValue}” (${measureTypeLabel123(oldUnit)} → ${measureTypeLabel123(newUnit)}). As fichas atuais e arquivadas serão atualizadas. Valores incompatíveis serão limpos, sem conversão. Treinos realizados e suas médias serão preservados.`,()=>saveCatalogEdit(true));return;}
  if(!confirmed&&oldValue!==newValue){ruleConfirm('Renomear opção',`Alterar “${oldValue}” para “${newValue}”. A alteração será aplicada ao Cadastro geral, às fichas atuais e arquivadas e aos registros históricos. Utilize para corrigir ou padronizar nomenclaturas.`,()=>saveCatalogEdit(true));return;}
  hideUndo();
  if(oldValue!==newValue){forgetCatalogEdited(state,category,comparisonKey(oldValue));markCatalogEdited(state,category,comparisonKey(newValue));for(const ex of state.exerciseCatalog||[])if(comparisonKey(ex[category])===comparisonKey(oldValue))markExerciseEditedIfChanged(state,ex,{...ex,[category]:newValue});}
  state.catalogs[category]=(state.catalogs[category]||[]).map(v=>comparisonKey(v)===comparisonKey(oldValue)?newValue:v);
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{if(comparisonKey(ex?.[category])===comparisonKey(oldValue))ex[category]=newValue;});
  renameAttribute110(state,category,oldValue,newValue);
  if(unitChanged)changeMuscleUnit123(state,newValue,newUnit);
  if(category==='equipment'&&state.equipmentPrepositions){const oldKey=Object.keys(state.equipmentPrepositions).find(k=>comparisonKey(k)===comparisonKey(oldValue));if(oldKey){state.equipmentPrepositions[newValue]=state.equipmentPrepositions[oldKey];delete state.equipmentPrepositions[oldKey];}}
  closeCatalogEdit();if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`${catalogLabels[category]} ${['execution','grip'].includes(category)?'atualizada':'atualizado'} para "${newValue}".`;
}
let pendingExerciseRename=null;
function openExerciseCatalogEdit(indexValue){
  const ex=getAllExerciseVariants()[Number(indexValue)];if(!ex)return;
  clearNewExercisePickerMark(ex);renderExerciseCatalogList();
  editExercise(-1,null,ex);
}
function saveSharedCatalogExercise(){
 if(!validateDurationFields())return;
 const old=catalogEditing;if(!old)return;
 const e=readExerciseForm(old);if(!e.name)return;
 if(workoutEditProtected()&&findExerciseWorkoutDay(old)!=='-'&&(e.name!==old.name||e.sets!==Number(old.sets)||e.note!==(old.note||'')||exerciseVariationSignature(e)!==exerciseVariationSignature(old))){ruleBusy();return;}
 if(muscleCorrectionNameConflict(e,old)){
  requestDistinctExerciseName(e,old,name=>{fName.value=name;window.__acceptedExerciseName=name;saveSharedCatalogExercise();},()=>{},true);return;
 }
 const conflict=duplicateVariation(e,old);
 if(conflict==='muscle'&&exerciseNameKey(e)!==exerciseNameKey(old)){requestDistinctExerciseName(e,old,name=>{fName.value=name;window.__acceptedExerciseName=name;saveSharedCatalogExercise();});return;}
 if(conflict){variationCollision(conflict);return;}if(!validFormAttributes(old,e,()=>saveSharedCatalogExercise()))return;
 hideUndo();preserveExerciseDropdownValues(old);
 if(!updateCanonicalExerciseFromAdd(old,e))return;
 if(!save('direct-exercise'))return;closeModal();renderAllCatalogLists();refreshAllStyledSelects();renderEquipmentOptions();render();
}
function saveExerciseCatalogRename(){
  if(!pendingExerciseRename)return false;
  if(workoutEditProtected()&&linkedSignature(pendingExerciseRename.signature)){ruleBusy();return false;}
  const newName=String(document.getElementById('catalogEditInput').value||'').trim();
  if(!newName){showCatalogNotice('Nome obrigatório','Digite um nome para continuar.');return true;}
  const original=pendingExerciseRename.original;
  const collision=(state.exerciseCatalog||[]).some(ex=>comparisonKey(ex.name)===comparisonKey(newName)&&exerciseVariationSignature(ex)!==pendingExerciseRename.signature)
    ||Object.values(state.workouts||{}).flat().some(ex=>comparisonKey(ex.name)===comparisonKey(newName)&&exerciseVariationSignature(ex)!==pendingExerciseRename.signature);
  if(collision){
    const proposed={...original,name:newName};
    if(registrationConflictIn(getExistingExerciseVariations(newName),proposed,original)==='muscle'){
      requestDistinctExerciseName(proposed,original,name=>{document.getElementById('catalogEditInput').value=name;saveExerciseCatalogRename();});return true;
    }
    closeCatalogEdit();
    pendingExerciseRename.newName=newName;
    openExerciseVariation(newName);
    const values={muscle:original.muscle,equipment:original.equipment,execution:original.execution,grip:original.grip};
    [['variationMuscle','muscle'],['variationEquipment','equipment'],['variationExecution','execution'],['variationGrip','grip']].forEach(([id,key])=>{const el=document.getElementById(id);if([...el.options].some(o=>comparisonKey(o.value)===comparisonKey(values[key])))el.value=[...el.options].find(o=>comparisonKey(o.value)===comparisonKey(values[key])).value;});
    refreshAllStyledSelects();return true;
  }
  hideUndo();
  const oldSig=pendingExerciseRename.signature;
  for(const ex of state.exerciseCatalog||[])if(exerciseVariationSignature(ex)===oldSig)markExerciseEditedIfChanged(state,ex,{...ex,name:newName});
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].forEach(ex=>{if(exerciseVariationSignature(ex)===oldSig)ex.name=newName;});
  closeCatalogEdit();pendingExerciseRename=null;if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${newName}".`;return true;
}
function shiftChecksForDayAfterDelete(dayName,index){
 const data=weekData();const next={};Object.keys(data).forEach(key=>{if(!key.startsWith(dayName+'_')){next[key]=data[key];return;}const n=Number(key.slice(dayName.length+1));if(!Number.isInteger(n)||n<index)next[key]=data[key];else if(n>index)next[dayName+'_'+(n-1)]=data[key];});state.weeklyChecks[weekKey()]=next;
}
function deleteExerciseFromGlobalCatalog(indexValue){
  const variants=getAllExerciseVariants();
  const index=Number(indexValue);
  const exercise=Number.isInteger(index)?variants[index]:null;
  if(!exercise) return;
  const label=getExerciseDisplayNames(variants)[index];
  requestCatalogDelete('exercise',{signature:exerciseVariationSignature(exercise),label});
}
function performDeleteExerciseFromGlobalCatalog(signature,label){
  if(!signature || ruleLinkedNotice(signature)) return;
  const master=state.exerciseCatalog.find(e=>exerciseVariationSignature(e)===signature);if(master&&Object.values(state.workouts).flat().some(e=>e.id===master.id)){showCatalogNotice('Excluir exercício','Este exercício está vinculado à ficha atual. Retire-o da ficha antes de excluí-lo do cadastro.');return;}
  if(protectedRollbackExercises110().some(e=>exerciseVariationSignature(e)===signature||master&&e.id===master.id)){showCatalogNotice("Excluir exercício","Este exercício está vinculado à ficha que poderá ser restaurada. Conclua ou cancele o modo em andamento antes de excluí-lo.");return;}
  recordUndo('Exercício excluído do cadastro geral');
  const matches=ex=>exerciseVariationSignature(ex)===signature;
  [...(state.exerciseCatalog||[]),...Object.values(state.workouts||{}).flat()].filter(matches).forEach(preserveExerciseDropdownValues);
  state.exerciseCatalog.filter(matches).forEach(e=>{forgetCatalogEdited(state,'exercise',e.id);(state.exerciseIdentity.retired||={})[exerciseVariationSignature(e)]=e.id;});
  state.exerciseCatalog=(state.exerciseCatalog||[]).filter(ex=>!matches(ex));
  newExercisePickerSignatures.delete(signature);persistNewExercisePickerSignatures(true);
  days.forEach(dayName=>{
    const list=state.workouts[dayName]||[];
    for(let i=list.length-1;i>=0;i--) if(matches(list[i])){list.splice(i,1);shiftChecksForDayAfterDelete(dayName,i);}
  });
  if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`Exercício "${label||'variação'}" excluído com sucesso.`;
}
function showCatalogNotice(title,message){
  document.getElementById('catalogNotice').style.zIndex='100000';
  document.getElementById('catalogNoticeTitle').textContent=title;
  document.getElementById('catalogNoticeMessage').textContent=message;
  document.getElementById('catalogNotice').hidden=false;
}
function closeCatalogNotice(){document.getElementById('catalogNotice').hidden=true;}
let pendingEquipmentPrepositionValue='';
function askEquipmentPreposition(value){
  pendingEquipmentPrepositionValue=value;
  document.getElementById('equipmentPrepositionChoice').value='com';
  document.getElementById('equipmentPrepositionDialog').hidden=false;
}
function closeEquipmentPrepositionDialog(){
  document.getElementById('equipmentPrepositionDialog').hidden=true;
  pendingEquipmentPrepositionValue='';
}
function saveEquipmentPreposition(){
  if(!pendingEquipmentPrepositionValue) return;
  state.equipmentPrepositions=state.equipmentPrepositions||{};
  state.equipmentPrepositions[pendingEquipmentPrepositionValue]=document.getElementById('equipmentPrepositionChoice').value;
  const value=pendingEquipmentPrepositionValue;
  closeEquipmentPrepositionDialog();
  finishAddCatalogValue('equipment',value);
}
function finishAddCatalogValue(category,value,selectedUnit=null){
  const inputIds={muscle:'newMuscle',equipment:'newEquipment',execution:'newExecution',grip:'newGrip'};
  const input=document.getElementById(inputIds[category]);
  state.catalogs=state.catalogs||{muscle:[],equipment:[],execution:[],grip:[]};
  state.catalogs[category]=state.catalogs[category]||[];
  const unit=category==='muscle'?selectedUnit:null;
  if(category==='muscle'&&(!validMeasureType123(unit)||reservedCategory123(state,value)&&categoryUnit123(value,state)!==unit)){showCatalogNotice('Tipo de registro incompatível','Selecione um tipo válido. Categorias ainda presentes em fichas arquivadas devem conservar sua classificação.');return;}
  state.catalogs[category].push(value);
  if(category==='muscle')setCategoryUnit123(state,value,unit);
  if(!save())return;
  if(input) input.value='';
  
  document.getElementById('catalogFeedback').textContent=`${catalogLabels[category]} "${value}" ${category==='execution'||category==='grip'?'cadastrada':'cadastrado'} com sucesso.`;
  renderCatalogList(category);
  refreshAllStyledSelects();
  renderAllCatalogLists();
  render();
  return true;
}

function addCatalogValue(category){
  const inputIds={muscle:'newMuscle',equipment:'newEquipment',execution:'newExecution',grip:'newGrip'};
  const input=document.getElementById(inputIds[category]);
  const value=String(input?.value||'').trim();
  if(category==='muscle'){openNewMuscle124(value);return;}
  if(!value){showCatalogNotice('Aviso',`Informe uma opção para ${catalogLabels[category]}.`);return;}
  const exists=getCatalogValues(category,true).some(item=>comparisonKey(item)===comparisonKey(value));
  if(exists){
    showCatalogNotice('Aviso',`Esse atributo já está cadastrado.`);
    return;
  }
  
  if(category==='equipment'){
    askEquipmentPreposition(value);
    return;
  }
  finishAddCatalogValue(category,value);
}

// ========================================
// MENU IMPORTAR / EXPORTAR
// ========================================

function libraryMissing(ex){
 const missing=[]; const master=state.exerciseCatalog||[];
 for(const k of ['muscle','equipment','execution','grip']){const v=comparisonKey(ex[k]);if(v&&v!=='-'&&!(state.catalogs[k]||[]).some(x=>comparisonKey(x)===v)&&!master.some(x=>comparisonKey(x[k])===v))missing.push(k);}
 if(!master.some(x=>exerciseVariationSignature(x)===exerciseVariationSignature(ex)||Array.isArray((state.editRollback||state.buildRollback)?.cardCatalogDrafts)&&x.id===ex.id)&&!missing.length)missing.push('exercise');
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
function librarySnapshot(){return structuredClone({workouts:state.workouts,checks:state.checks,notes:state.notes,weeklyChecks:state.weeklyChecks,sessions:state.sessions,selectedDay:day});}
function libraryLocked(){return workoutStorageReadBlocked||hasWorkoutInProgress()||!!protectedWorkoutDay()||!!state.buildMode||editingWorkout;}
function fichaHasExercises(x=state){return days.some(d=>(x.workouts?.[d]||[]).length>0);}
function fichaComparable(workouts){return days.map(d=>(workouts?.[d]||[]).map(e=>[e.id||'',e.name||'',e.muscle||'',e.equipment||'-',e.execution||'-',e.grip||'-',Number(e.sets)||1,e.note||'',Array.from({length:Number(e.sets)||1},(_,j)=>String(e.loads?.[j]??''))]));}
function fichaBuildChanged(x=state){return fichaHasExercises(x)||cardDrafts120(x).some(e=>{const m=x.exerciseCatalog.find(v=>v.id===e.id);return m&&!eq(catalogExerciseFields(e),catalogExerciseFields(m));});}
function fichaEditingChanged(x=state){return !!x.editRollback&&(!eq(fichaComparable(x.workouts),fichaComparable(x.editRollback.snapshot.workouts))||cardDrafts120(x).some(e=>{const m=x.exerciseCatalog.find(v=>v.id===e.id);return m&&!eq(catalogExerciseFields(e),catalogExerciseFields(m));}));}
function lastExerciseProtected(d=day){return !!editingWorkout&&!state.buildMode&&(state.workouts[d]||[]).length<=1;}
function validEditedDays(x=state){return days.every(d=>!(x.editRollback?.snapshot?.workouts?.[d]||[]).length||(x.workouts[d]||[]).length>0);}
function syncFichaModeButtons(){const building=!!state.buildMode, changed=building?fichaBuildChanged():fichaEditingChanged();const left=document.getElementById(building?'buildCancelBtn':'editWorkoutCancelBtn'),right=document.getElementById(building?'buildFinishBtn':'editWorkoutFinishBtn');if(building||editingWorkout){left.querySelector('.workout-label').textContent=changed?'CANCELAR':'SAIR';right.querySelector('.workout-label').textContent='SALVAR';right.disabled=!changed||!fichaHasExercises()||(!building&&!validEditedDays())||!!unsaved110||workoutStorageReadBlocked||tabConflict;}const hint=document.getElementById('emptyBuildHint');if(hint)hint.hidden=!building||fichaHasExercises();}
function beginWorkoutEditing(){if(protectedWorkoutDay())return;if(workoutStorageReadBlocked){showWorkoutStorageReadWarning();return;}if(hasWorkoutInProgress()){ruleBusy();return;}if(state.buildMode)return;if(editingWorkout)return;recordWeeklyPlan(state);state.editRollback={snapshot:librarySnapshot(),catalog:structuredClone(state.exerciseCatalog),catalogs:structuredClone(state.catalogs),identity:structuredClone(state.exerciseIdentity),empty:!!state.emptyNewLibrary,cardCatalogDrafts:[]};editingWorkout=true;if(!save()){editingWorkout=!!state.editRollback;return;}closeBackupMenu();render();window.scrollTo(0,0);persistUiState();}
function clearFichaUndo110(){const id=state.trainingLibrary.current.id;const keep=undoHistory.filter(e=>e.before&&e.after&&eq(e.before.workouts,e.after.workouts)&&eq(e.before.weeklyChecks,e.after.weeklyChecks)&&eq(e.before.sessions,e.after.sessions)&&(!eq(e.before.exerciseCatalog,e.after.exerciseCatalog)||!eq(e.before.catalogs,e.after.catalogs)||!eq(e.before.equipmentPrepositions,e.after.equipmentPrepositions)));for(const e of keep){e.before.library=id;e.after.library=id;}undoHistory.splice(0,undoHistory.length,...keep);pendingUndoEntry=null;persistUndoHistory();hideUndo();}
function concludeWorkoutEditing(confirmedLoss=false){if(!editingWorkout||!fichaEditingChanged()||!fichaHasExercises()||!validEditedDays()||unsaved110||tabConflict||workoutStorageReadBlocked)return;const nextIds=new Set(Object.values(state.workouts).flat().map(e=>e.id));const lost=(state.futureAdjustments||[]).filter(t=>t.ficha===state.trainingLibrary.current.id&&t.exerciseId!==null&&!nextIds.has(t.exerciseId));if(lost.length&&!confirmedLoss){ruleConfirm('Excluir ajustes futuros','Ao salvar esta ficha, '+lost.length+' ajuste(s) vinculado(s) aos exercícios retirados serão excluídos definitivamente.',()=>concludeWorkoutEditing(true));return;}const conflict=commitCardDrafts120(state);if(conflict){variationCollision(conflict);return;}delete state.editRollback;editingWorkout=false;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();renderAllCatalogLists();refreshAllStyledSelects();render();}
function cancelWorkoutEditing(){if(!editingWorkout||!state.editRollback)return;if(!fichaEditingChanged()){exitUnchangedEditing();return;}ruleConfirm('Cancelar edição','Ao cancelar a edição, as alterações realizadas na ficha e pelo card serão descartadas. As alterações realizadas diretamente no Cadastro geral serão preservadas.',restoreWorkoutEditing);}
function exitUnchangedEditing(){if(!state.editRollback||fichaEditingChanged())return;const next=structuredClone(state);delete next.editRollback;editingWorkout=false;state=next;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();render();}
function restoreWorkoutEditing(){const r=state.editRollback;if(!r)return;const next=structuredClone(state),original=Object.values(r.snapshot.workouts).flat(),restore=Array.isArray(r.cardCatalogDrafts)?[]:restoreArchivedCatalog110(next,r.snapshot.workouts);for(const e of restore){for(const [sig,id] of Object.entries(next.exerciseIdentity.retired||{}))if(id===e.id&&sig===exerciseVariationSignature(e))delete next.exerciseIdentity.retired[sig];}for(const e of original)for(const k of ['muscle','equipment','execution','grip'])if(e[k]&&e[k]!=='-'&&!next.catalogs[k].some(v=>comparisonKey(v)===comparisonKey(e[k])))next.catalogs[k].push(e[k]);Object.assign(next,structuredClone(r.snapshot));if(!Array.isArray(r.cardCatalogDrafts))syncRestoredWorkouts110(next);if(r.empty)next.emptyNewLibrary=true;else delete next.emptyNewLibrary;delete next.editRollback;editingWorkout=false;state=next;day=days.includes(next.selectedDay)?next.selectedDay:day;if(!save()){editingWorkout=!!state.editRollback;return;}clearFichaUndo110();renderAllCatalogLists();refreshAllStyledSelects();render();}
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
function cancelBuild(){
 if(!state.buildMode||workoutStorageReadBlocked)return;
 const r=state.buildRollback;
 if(!r||r.draftId!==state.trainingLibrary.current.id){showCatalogNotice('Cancelar construção','Não foi encontrada a cópia da ficha anterior. Nenhum dado foi alterado.');return;}
 const next=structuredClone(state),l=next.trainingLibrary;
 l.archived=l.archived.filter(t=>t.id!==r.current.id);l.current=structuredClone(r.current);l.next=r.nextId;
 // O catálogo é independente; restaurar apenas vínculos da ficha anterior.
 const original=Object.values(r.snapshot.workouts).flat(),originalIds=new Set(original.map(e=>e.id));
 const restore=Array.isArray(r.cardCatalogDrafts)?[]:restoreArchivedCatalog110(next,r.snapshot.workouts);
 for(const e of restore){const sig=exerciseVariationSignature(e);if(next.exerciseIdentity.retired?.[sig]===e.id)delete next.exerciseIdentity.retired[sig];for(const k of ['muscle','equipment','execution','grip'])if(e[k]&&e[k]!=='-'&&!next.catalogs[k].some(v=>comparisonKey(v)===comparisonKey(e[k])))next.catalogs[k].push(e[k]);}
 Object.assign(next,structuredClone(r.snapshot));if(!Array.isArray(r.cardCatalogDrafts))syncRestoredWorkouts110(next);next.todayNoticeDismissedDate=r.todayNoticeDismissedDate;next.todayNoticeResumeAt=r.todayNoticeResumeAt;
 if(r.emptyNewLibrary)next.emptyNewLibrary=true;else delete next.emptyNewLibrary;
 next.buildMode=false;delete next.buildRollback;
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
function concludeBuild(confirmed=false){if(!state.buildMode||workoutStorageReadBlocked)return;if(!fichaHasExercises()||unsaved110||tabConflict)return;const next=structuredClone(state);const r=next.buildRollback;if(!r)return;const conflict=commitCardDrafts120(next);if(conflict){variationCollision(conflict);return;}const l=next.trainingLibrary;if(!r.emptyNewLibrary||fichaHasExercises(r.snapshot)){const previous=structuredClone(r.current),today=libraryDate(),now=Date.now(),period=previous.periods[previous.periods.length-1];period.end=today;period.endAt=now;l.archived=l.archived.filter(t=>t.id!==previous.id);l.archived.unshift({...previous,archived:today,snapshot:structuredClone(r.snapshot)});}rememberReturn111(next);next.buildMode=false;delete next.buildRollback;delete next.emptyNewLibrary;resetLibraryProgress(next);next.trainingLibrary.current.periods=[{start:libraryDate(),end:null,startAt:Date.now()}];if(commitLibrary(next,false,true)){closeBackupMenu();render();}}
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
 details.replaceChildren();details.hidden=true;after.hidden=true;
 title.textContent=action==='new'?'Novo treino':action==='activate'?'Definir como treino atual':'Excluir ficha de treino';
 text.textContent=action==='new'?'Ao salvar um novo treino, a ficha atual será arquivada e poderá ser reativada posteriormente.':action==='activate'?'O treino anterior será arquivado e a ficha selecionada voltará à tela principal.':'Esta ficha será excluída permanentemente.\n\nSeus registros de treinos realizados e de evolução serão preservados. As anotações de Ajustes futuros desta ficha também serão excluídas.';
 if(action==='activate'){
  const missing=missingArchived111(state.trainingLibrary.archived.find(t=>t.id===id));
  if(missing.length){
   title.textContent='Reativar ficha de treino';text.textContent='Esta ficha contém informações que foram excluídas do cadastro geral.';
   const heading=document.createElement('div');heading.className='restore-heading';heading.textContent='INFORMAÇÕES A RESTAURAR';details.append(heading);
   for(const group of missing){const section=document.createElement('div');section.className='restore-group';const h=document.createElement('strong');h.textContent=group.label+' ('+group.names.length+')';section.append(h);for(const name of group.names){const line=document.createElement('div');line.textContent=name;section.append(line);}details.append(section);}
   details.hidden=false;details.scrollTop=0;after.hidden=false;
  }
 }
 document.getElementById('libraryConfirm').hidden=false;
}
function closeLibraryConfirm(){libraryPending=null;document.getElementById('libraryConfirm').hidden=true;}
function commitLibrary(next,restoringPrevious=false,keepCatalogUndo=false){
 if(workoutStorageReadBlocked)return false;const previous=state;
 if(!restoringPrevious&&duplicateLinks(next.workouts).length){showCatalogNotice('Exercícios vinculados mais de uma vez','A ficha possui vínculos duplicados e não pode ser ativada. Nenhum dado foi alterado.');return false;}
 const conflict=!restoringPrevious&&registrationChangeConflict(previous.exerciseCatalog||[],next.exerciseCatalog||[]);
 if(conflict){variationCollision(conflict);return false;}
 reconcileIdentities(next);if(!restoringPrevious&&duplicateLinks(next.workouts).length){showCatalogNotice('Exercícios vinculados mais de uma vez','A ficha possui vínculos duplicados e não pode ser ativada. Nenhum dado foi alterado.');return false;}state=next;day=days.includes(next.selectedDay)?next.selectedDay:days[0];if(!save()){state=previous;return false;}
 if(previous.trainingLibrary?.current?.id!==state.trainingLibrary?.current?.id)resetWeeklyFichaSelection();
 if(keepCatalogUndo)clearFichaUndo110();else{undoHistory.length=0;pendingUndoEntry=null;persistUndoHistory();hideUndo();}exerciseCollapseOverrides.clear();render();renderTrainingLibrary();return true;
}
function confirmLibraryAction(){if(protectedWorkoutDay())return;const p=libraryPending;closeLibraryConfirm();if(!p)return;if(hasWorkoutInProgress()){ruleBusy();return;}if(libraryLocked())return;recordWeeklyPlan(state);const next=structuredClone(state),l=next.trainingLibrary;const idx=l.archived.findIndex(t=>t.id===p.id);if(p.action==='delete'){if(idx<0)return;l.archived.splice(idx,1);if(next.sameDayReturn?.previousId===p.id)delete next.sameDayReturn;}else{if(p.action==='activate'&&idx<0)return;const returnEligible=p.action==='activate'&&eligibleReturn111(next,p.id);const target=p.action==='activate'?l.archived.splice(idx,1)[0]:null;const today=libraryDate(),now=Date.now();if(p.action==='new'){next.buildRollback={draftId:l.next,current:structuredClone(l.current),nextId:l.next,catalog:structuredClone(next.exerciseCatalog),emptyNewLibrary:!!next.emptyNewLibrary,cardCatalogDrafts:[],snapshot:librarySnapshot(),todayNoticeDismissedDate:next.todayNoticeDismissedDate??null,todayNoticeResumeAt:next.todayNoticeResumeAt??null};}l.current.periods[l.current.periods.length-1].end=today;l.current.periods[l.current.periods.length-1].endAt=now;if(p.action!=='new'&&(!next.emptyNewLibrary||Object.values(next.workouts).some(a=>a.length)))l.archived.unshift({...l.current,archived:today,snapshot:librarySnapshot()});delete next.emptyNewLibrary;if(target){const {snapshot,archived,...meta}=target;l.current=meta;l.current.periods.push({start:today,end:null,startAt:now});if(!returnEligible)l.current.planningCycle=l.current.periods.length;Object.assign(next,snapshot);resetLibraryProgress(next);if(returnEligible)restoreReturn111(next,snapshot);delete next.sameDayReturn;restoreArchivedCatalog110(next,next.workouts);for(const ex of Object.values(next.workouts).flat()){const master=catalogMaster110(next,ex);if(master)for(const k of ['id','name','muscle','equipment','execution','grip'])ex[k]=master[k];}}else{next.buildMode=true;const id=l.next++;l.current={id,name:'Treino '+String(id).padStart(2,'0'),created:today,planningCycle:1,periods:[{start:today,end:null,startAt:now}]};Object.assign(next,{workouts:Object.fromEntries(days.map(d=>[d,[]])),checks:{},notes:{},weeklyChecks:{},sessions:{},selectedDay:day});resetLibraryProgress(next);}}if(commitLibrary(next)&&p.action!=='delete'){setLibraryTab('current');document.getElementById('backupMenuConfirm').scrollTop=0;if(p.action==='new'){closeBackupMenu();persistUiState();}}}
let libraryRenameId=null,libraryViewId=null;
function renameLibrary(id){if(protectedWorkoutDay())return;if(workoutStorageReadBlocked)return;const l=state.trainingLibrary,t=[l.current,...l.archived].find(x=>x.id===id);if(!t)return;libraryRenameId=id;const input=document.getElementById('libraryRenameInput');input.value=t.name;document.getElementById('libraryRename').hidden=false;input.focus();input.select();auditRememberForm('libraryRenameForm');}
function closeLibraryRename(){libraryRenameId=null;document.getElementById('libraryRename').hidden=true;}
document.getElementById('libraryRenameForm').addEventListener('submit',e=>{e.preventDefault();if(protectedWorkoutDay()||workoutStorageReadBlocked||libraryRenameId===null)return;const name=document.getElementById('libraryRenameInput').value.trim();if(!name)return;const next=structuredClone(state),l=next.trainingLibrary,t=[l.current,...l.archived].find(x=>x.id===libraryRenameId);if(!t)return;t.name=name;if(commitLibrary(next))closeLibraryRename();});
function viewLibrary(id){libraryViewId=id;document.getElementById('libraryView').hidden=false;renderLibraryView(0);}
function closeLibraryView(){libraryViewId=null;document.getElementById('libraryView').hidden=true;}
function renderLibraryView(index){const l=state.trainingLibrary,t=[l.current,...l.archived].find(x=>x.id===libraryViewId);if(!t){closeLibraryView();return;}const workouts=t.id===l.current.id?state.workouts:t.snapshot.workouts;document.getElementById('libraryViewName').textContent=t.name;document.getElementById('libraryViewDate').textContent='Criado em '+t.created;document.getElementById('libraryViewDays').innerHTML=days.map((d,i)=>`<button class="btn ${i===index?'primary':''}" onclick="renderLibraryView(${i})" aria-pressed="${i===index}">${esc(d.slice(0,3))}</button>`).join('');document.getElementById('libraryViewDay').textContent=days[index];const list=workouts[days[index]]||[];document.getElementById('libraryViewList').scrollTop=0;document.getElementById('libraryViewList').innerHTML=list.map((ex,i)=>`<div class="library-view-row"><strong>${i+1}. ${esc(ex.name||'Exercício')}</strong><small>${esc(ex.muscle||'')} · ${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}${ex.equipment?' · '+esc(ex.equipment):''}</small></div>`).join('')||'<p>Nenhum exercício cadastrado neste dia.</p>';}
for(const [id,close] of [['libraryRename',closeLibraryRename],['libraryView',closeLibraryView]])document.getElementById(id).addEventListener('click',e=>{if(e.target.id===id)close();});

// ========================================
// REINICIAR TREINO
// ========================================

let resetDialogTimer=null,resetDialogDeadline=0,resetDialogDay=null,resetDialogKind=null,resetDialogFinishedAt=null;
function closeResetDialog(){
 if(resetDialogTimer!==null)clearTimeout(resetDialogTimer);
 resetDialogTimer=null;resetDialogDeadline=0;resetDialogDay=null;resetDialogKind=null;resetDialogFinishedAt=null;
 document.getElementById('resetConfirm').hidden=true;document.getElementById('returnConfirm').hidden=true;
}
function expireResetDialog(){closeResetDialog();renderWorkoutButtons();}
function resetDay(){openWorkoutAction('restart');}
function returnDay(){openWorkoutAction('return');}
function openWorkoutAction(kind){
 if(!workoutActionSafe()||hasWorkoutInProgress())return;
 const session=getWorkoutStatus(),deadline=actionDeadline(session);
 if(deadline<=Date.now()||(kind==='restart'&&Number(session.restartCount)>0))return;
 closeResetDialog();resetDialogDay=day;resetDialogKind=kind;resetDialogFinishedAt=session.finishedAt;
 document.getElementById(kind==='restart'?'resetConfirm':'returnConfirm').hidden=false;
 resetDialogDeadline=Math.min(deadline,Date.now()+ACTION_DIALOG_MAX_MS);
 resetDialogTimer=setTimeout(expireResetDialog,Math.max(0,resetDialogDeadline-Date.now()));
}
function confirmResetDay(){
 const target=resetDialogDay,kind=resetDialogKind,session=state.sessions?.[target];
 if(!workoutActionSafe()||hasWorkoutInProgress()||!target||target!==day||!kind||session?.finishedAt!==resetDialogFinishedAt||Date.now()>=resetDialogDeadline||actionDeadline(session)<=Date.now()||(kind==='restart'&&Number(session.restartCount)>0)){expireResetDialog();return;}
 closeResetDialog();
 const previousRecord=(state.completedWorkouts||[]).find(w=>w.day===target&&w.week===session.week&&w.finishedAt===session.finishedAt&&(w.trainingId===undefined||w.trainingId===state.trainingLibrary.current.id)&&planningCycle122(w)===planningCycle122(state.trainingLibrary.current));
 if(!previousRecord){showCatalogNotice('Registro indisponível','Não foi possível localizar a última finalização. Nenhum dado foi alterado.');return;}
 hideUndo();
 const marks=state.weeklyChecks[session.week]||={};
 const progress=Object.fromEntries(Object.entries(marks).filter(([k])=>k.startsWith(target+'_')));
 const snapshot=structuredClone({session,progress,workouts:state.workouts[target],record:previousRecord,todayNoticeDismissedDate:state.todayNoticeDismissedDate??null,todayNoticeResumeAt:state.todayNoticeResumeAt??null});
 const oldFinished=Date.parse(session.finishedAt);
 session.actionRecovery=snapshot;
 session.replacesCompletedWorkoutId=previousRecord.id;
 state.completedWorkouts=state.completedWorkouts.filter(w=>w!==previousRecord);
 if(kind==='restart'){
   Object.keys(progress).forEach(k=>delete marks[k]);session.performedLoads={};session.startedAt=new Date().toISOString();session.excludedMs=0;
   session.restartCount=(Number(session.restartCount)||0)+1;
 }else{
   session.excludedMs=(Number(session.excludedMs)||0)+Math.max(0,Date.now()-oldFinished);
   session.performedLoads||={};
   for(const ex of previousRecord.exercises||[]){const values=session.performedLoads[ex.exerciseId]||={};ex.completedSets.forEach((done,i)=>{if(done)values[i]=String(ex.loads[i]??'');});}
 }
 session.status='active';session.finishedAt=null;session.resetExpiresAt=null;session.returnExpiresAt=null;session.preStartSnapshot=null;
 session.cancelAvailableUntil=null;session.cancelOpportunityConsumed=true;
 const todayName={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
 if(target===todayName){state.todayNoticeDismissedDate=null;state.todayNoticeResumeAt=null;}
 if(save())render();else if(tabConflict&&!unsaved110&&durableState){state=auditDurableSnapshot138();render();}
}
function exerciseCompletion124(checks,count){
 const done=Array.from({length:count},(_,i)=>checks[i]===true).filter(Boolean).length;
 return done===count?'done':done>0?'partial':'none';
}
function syncFinalExerciseVisual(session=getWorkoutStatus()){
 const final=finalWeekVisual(session);
 const openOrGrace=isWorkoutOpenStatus(session.status)||(session.status==='finished'&&!final);
 document.querySelectorAll('#exerciseList .exercise[data-exercise-index]').forEach(card=>{
   const e=state.workouts[day]?.[Number(card.dataset.exerciseIndex)];if(!e)return;
   const checks=checksFor(day,Number(card.dataset.exerciseIndex));
   const count=Number(e.sets)||1,done=Array.from({length:count},(_,i)=>checks[i]===true).filter(Boolean).length;
   card.classList.toggle('exercise-finished-active',openOrGrace&&done===count);
   card.classList.toggle('exercise-week-closed',final);
   const check=card.querySelector('.exercise-done-btn');
   if(check){
    const completion=exerciseCompletion124(checks,count);
    check.classList.toggle('done',completion==='done');
    check.classList.toggle('partial',completion==='partial');
    check.classList.toggle('none',completion==='none');
    check.classList.toggle('finished-none',session.status==='finished'&&completion==='none');
    check.classList.toggle('finished-partial',session.status==='finished'&&completion==='partial');
    check.setAttribute('aria-pressed',completion==='done'?'true':completion==='partial'?'mixed':'false');
    const status=done+' de '+count+' séries realizadas';
    const action=session.status==='finished'?'Exercício finalizado':completion==='done'?'Desmarcar exercício':'Concluir todas as séries do exercício';
    check.title=action+' — '+status;
    check.setAttribute('aria-label',action+' — '+status);
   }
 });
}
function syncProtectedControls(){
 const locked=!!protectedWorkoutDay();
 document.body.classList.toggle('workout-grace',locked);
 const variants=getAllExerciseVariants();
 document.querySelectorAll('#infoCatalogModal [data-catalog-edit],#infoCatalogModal [data-catalog-delete],#infoCatalogModal [data-exercise-catalog-edit],#infoCatalogModal [data-exercise-catalog-delete]').forEach(el=>{
   const category=el.dataset.catalogEdit||el.dataset.catalogDelete;
   const index=Number(el.dataset.exerciseCatalogEdit??el.dataset.exerciseCatalogDelete);
   const blocked=locked&&(category?linkedAttribute(category,el.dataset.catalogValue):!el.hasAttribute('data-exercise-catalog-edit')&&!!variants[index]&&findExerciseWorkoutDay(variants[index])!=='-');
   if(blocked){if(!el.disabled){el.dataset.graceDisabled='1';el.disabled=true;}}else if(el.dataset.graceDisabled){delete el.dataset.graceDisabled;el.disabled=false;}
 });
 const imp=document.getElementById('chooseImportBtn');if(imp)imp.disabled=locked||!!unsaved110||hasWorkoutInProgress()||!!state.buildMode||editingWorkout;
}
let lastProtectedWorkout=null;
function updateWorkoutActionClock(){
 const protectedDay=protectedWorkoutDay();
 if(resetDialogDay&&(Date.now()>=resetDialogDeadline||actionDeadline(state.sessions?.[resetDialogDay])<=Date.now()))closeResetDialog();
 if(lastProtectedWorkout!==protectedDay){lastProtectedWorkout=protectedDay;renderWorkoutButtons();if(!document.getElementById('backupMenuConfirm').hidden)renderTrainingLibrary();syncProtectedControls();}
 else if(protectedDay===day){const remaining=actionDeadline(state.sessions[day])-Date.now(),sec=Math.max(0,Math.ceil(remaining/1000));document.getElementById('workoutActionCountdown').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
}
setInterval(updateWorkoutActionClock,250);
window.addEventListener('pageshow',updateWorkoutActionClock);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateWorkoutActionClock();});

// ========================================
// EXPORTAR BACKUP
// ========================================

const backupProfileKey='smartWorkoutProfileV1';
function validateBackupProfile(profile){
  if(profile===null)return;
 const fields=['profileName','profileBirth','profileHeight','profileWeight'];
  if(!profile||typeof profile!=='object'||Array.isArray(profile)||!fields.every(k=>typeof profile[k]==='string'&&profile[k].trim()))throw new Error('Perfil inválido');
  const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(profile.profileBirth);
  if(!m)throw new Error('Data inválida');
  const d=+m[1],mo=+m[2],y=+m[3],birth=new Date(y,mo-1,d);
  if(y<1900||birth>new Date()||birth.getFullYear()!==y||birth.getMonth()!==mo-1||birth.getDate()!==d)throw new Error('Data inválida');
  const number=v=>/^\d+(?:[,.]\d+)?$/.test(v.trim())?Number(v.trim().replace(',','.')):NaN;
  let h=number(profile.profileHeight);if(h>=50&&h<=250){h/=100;profile.profileHeight=String(h).replace('.',',');}const w=number(profile.profileWeight),b=w/(h*h);
  if(!(h>0&&w>0&&b>0&&Number.isFinite(b)))throw new Error('Altura ou peso inválido');
}
function exportData(){
if(tabConflict||localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem(backupProfileKey)!==observedProfileRaw){showTabConflict();return;}
if(workoutStorageReadBlocked){showCatalogNotice('Backup indisponível','Os dados salvos não puderam ser lidos. Importe um backup válido para recuperá-los.');return;}
let profile;
try{
  profile=JSON.parse(localStorage.getItem(backupProfileKey)||'null');
  validateBackupProfile(profile);
}catch(error){showCatalogNotice('Backup indisponível','Não foi possível ler o perfil para exportar o backup. Nenhum dado foi alterado.');return;}

const blob=new Blob(

[JSON.stringify({...((unsaved110)||state),futureAdjustments:((unsaved110)||state).futureAdjustments||[],futureDraft:undefined,auditDraftGeneration138:undefined,backupProfile:profile,backupSettings:collectBackupSettings(),backupExportedAt:new Date().toISOString()},null,2)],

{type:'application/json'}

);

const url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;

const now=new Date(),pad=v=>String(v).padStart(2,'0');a.download=`backup-meu-treino_${pad(now.getDate())}-${pad(now.getMonth()+1)}-${now.getFullYear()}_${pad(now.getHours())}h${pad(now.getMinutes())}.json`;

a.click();
try{localStorage.setItem('meuTreinoLastExport',now.toISOString());localStorage.removeItem('meuTreinoBackupSnooze');updateLastBackupExport();}catch(e){console.warn('Data da exportação não armazenada',e);}

setTimeout(
()=>URL.revokeObjectURL(url),
1000
);

}

// ========================================
// IMPORTAR BACKUP
// ========================================

function backupDateLabel(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleDateString('pt-BR')+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):null;}
function updateLastBackupExport(){const el=document.getElementById('lastBackupExport');let v=null;try{const raw=localStorage.getItem('meuTreinoLastExport');if(raw)v=backupDateLabel(raw);}catch(_){}if(el)el.textContent=v?'Última exportação solicitada: '+v+' · confira se o arquivo foi salvo.':'Nenhuma exportação solicitada';}
function showImportOverview(raw){const rows=[];if(raw.editRollback||raw.buildMode)rows.push(['Modo em andamento',raw.editRollback?'Edição':'Construção']);if(raw.backupExportedAt&&backupDateLabel(raw.backupExportedAt))rows.push(['Data do backup',backupDateLabel(raw.backupExportedAt)]);if(Object.hasOwn(raw,'backupProfile'))rows.push(['Perfil pessoal',raw.backupProfile?'Cadastrado':'Não cadastrado']);if(raw.trainingLibrary?.current)rows.push(['Ficha atual',raw.trainingLibrary.current.name]);if(Array.isArray(raw.trainingLibrary?.archived))rows.push(['Fichas arquivadas',raw.trainingLibrary.archived.length]);if(Array.isArray(raw.exerciseCatalog))rows.push(['Exercícios cadastrados',raw.exerciseCatalog.length]);if(Array.isArray(raw.completedWorkouts))rows.push(['Treinos realizados',raw.completedWorkouts.length]);document.getElementById('importBackupOverview').innerHTML=rows.map(([k,v])=>`<div><span>${esc(k)}</span><strong>${esc(String(v))}</strong></div>`).join('');}
let pendingImportedBackup=null;
function closeImportBackupDialog(){
  pendingImportedBackup=null;
  document.getElementById('importBackupConfirm').hidden=true;
}
function importData(file){
 if(hasWorkoutInProgress()){ruleBusy();return;}if(state.buildMode||editingWorkout)return;
 const r=new FileReader();window.meuTreinoReadingBackup=true;r.addEventListener("loadend",()=>{window.meuTreinoReadingBackup=false;});const invalid=()=>showCatalogNotice('Backup inválido','O arquivo selecionado está corrompido ou é incompatível com o aplicativo. Nenhum dado foi alterado.');
 r.onload=()=>{try{const parsed=JSON.parse(r.result);if(Number(parsed?.appSchema||0)>112)throw Error('Versão incompatível');if(!parsed||typeof parsed!=='object'||!parsed.workouts)throw Error('Arquivo incompatível');if(!isValidWorkoutData(parsed))throw Error('Dados inconsistentes');const dupNames=(parsed.exerciseCatalog||[]).filter((e,i,a)=>a.findIndex(v=>exerciseVariationSignature(v)===exerciseVariationSignature(e))<i).map(e=>e.name);const dupLinks=duplicateLinks(parsed.workouts);if(dupNames.length||dupLinks.length)throw Error('Duplicidades: '+[...new Set([...dupNames,...dupLinks.map(v=>typeof v==='string'?v:v.exercise?.name||'vínculo repetido')])].join(', '));const hasProfile=Object.prototype.hasOwnProperty.call(parsed,'backupProfile');const profile=parsed.backupProfile;if(hasProfile)validateBackupProfile(profile);const settings=validateBackupSettings(parsed.backupSettings);delete parsed.backupProfile;delete parsed.backupSettings;showImportOverview({...parsed,...(hasProfile?{backupProfile:profile}:{})});delete parsed.backupExportedAt;if(Number(parsed.appSchema||0)>112)throw Error('Versão incompatível');ensureUnits123(parsed);const invalidFields=auditInvalidBackupLoads(parsed);if(invalidFields.length)throw Error('Cargas inválidas: '+invalidFields.join('; '));auditDeduplicate138(parsed);const imported=normalizeState(parsed);imported.appSchema=112;const integrity138=auditIntegrity138(imported);if(integrity138.length)throw Error('Histórico inconsistente: '+integrity138.slice(0,8).join('; '));const markerSource=Array.isArray(imported.newExercisePickerSignatures)?imported.newExercisePickerSignatures:Object.hasOwn(settings,'smartWorkoutNewExercisePickerSignatures')?JSON.parse(settings.smartWorkoutNewExercisePickerSignatures||'[]'):[...newExercisePickerSignatures];imported.newExercisePickerSignatures=[...normalizedNewMarkers(markerSource,imported.exerciseCatalog)];if(!isValidWorkoutData(imported)||duplicateLinks(imported.workouts).length||new Set(imported.exerciseCatalog.map(exerciseVariationSignature)).size!==imported.exerciseCatalog.length||Object.values(imported.sessions).filter(v=>isWorkoutOpenStatus(v.status)).length>1)throw Error('Backup incompatível');if(protectedWorkoutDay()||hasWorkoutInProgress()){return;}if(state.buildMode||editingWorkout)return;pendingImportedBackup={imported,hasProfile,profile,settings};const pr=document.getElementById('auditRestoreProfile'),lay=document.getElementById('auditRestoreLayout');pr.checked=false;pr.disabled=!hasProfile;lay.disabled=!Object.hasOwn(settings,'smartWorkoutUiState_v1');lay.checked=!lay.disabled;const fa=document.getElementById('auditRestoreFuture');fa.disabled=!Array.isArray(parsed.futureAdjustments);fa.checked=!fa.disabled;refreshFutureImportPreview();document.getElementById('importBackupConfirm').hidden=false;}catch(e){console.warn(e);const msg=e.message||'';if(msg==='Versão incompatível')showCatalogNotice('Backup de versão mais recente','Atualize o aplicativo antes de importar. Nenhum dado foi alterado.');else if(e instanceof SyntaxError)showCatalogNotice('Arquivo danificado','Não foi possível ler o JSON do backup. Nenhum dado foi alterado.');else if(msg.startsWith('Duplicidades:'))showCatalogNotice('Cadastros duplicados',msg+'. Corrija os registros na versão de origem. Nenhum dado foi alterado.');else if(msg.startsWith('Histórico inconsistente:'))showCatalogNotice('Dados históricos inconsistentes',msg+'. Nenhum dado foi alterado.');else if(msg.startsWith('Cargas inválidas:'))showCatalogNotice('Cargas ou tempos inválidos',msg+'. Corrija no arquivo de origem antes de importar. Nenhum dado foi alterado.');else if(msg==='Arquivo incompatível')showCatalogNotice('Arquivo incompatível','O arquivo não foi reconhecido como backup do Meu Treino. Nenhum dado foi alterado.');else showCatalogNotice('Dados inconsistentes','Não foi possível validar os dados do backup. Nenhum dado foi alterado.');}};r.onerror=invalid;r.readAsText(file);
}
function confirmImportBackup(){if(protectedWorkoutDay())return;
 if(!pendingImportedBackup||unsaved110||protectedWorkoutDay())return;if(tabConflict||localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem(backupProfileKey)!==observedProfileRaw){showTabConflict();return;}if(hasWorkoutInProgress()){closeImportBackupDialog();ruleBusy();return;}if(state.buildMode||editingWorkout){closeImportBackupDialog();return;}
 const {hasProfile,profile,settings}=pendingImportedBackup;const imported=structuredClone(pendingImportedBackup.imported);futureImportNotes(imported,state,document.getElementById('auditRestoreFuture').checked);imported.skipWeeklyGapRecovery=true;recordWeeklyPlan(imported);const problems138=auditIntegrity138(imported);if(problems138.length){showCatalogNotice('Dados inconsistentes',problems138.slice(0,5).join('; ')+'. Nenhum dado foi alterado.');return;}imported.auditDraftGeneration138=newExerciseId('draft-base');const values={'smartWorkoutData':JSON.stringify(imported)};if(hasProfile&&document.getElementById('auditRestoreProfile').checked)values[backupProfileKey]=profile===null?null:JSON.stringify(profile);Object.assign(values,settings);if(!document.getElementById('auditRestoreLayout').checked)delete values.smartWorkoutUiState_v1;
 let previous=null;try{previous=Object.fromEntries(Object.keys(values).map(k=>[k,localStorage.getItem(k)]));localStorage.setItem('smartWorkoutImportJournalV2',JSON.stringify(previous));if(previous.smartWorkoutData){let valid=false;try{valid=isValidWorkoutData(JSON.parse(previous.smartWorkoutData));}catch(_){}if(valid)localStorage.setItem('smartWorkoutRecoveryV2',previous.smartWorkoutData);}for(const [k,v] of Object.entries(values)){setStorageValue(k,v);if(localStorage.getItem(k)!==v)throw Error('Gravação não confirmada');}localStorage.removeItem('smartWorkoutImportJournalV2');}
 catch(error){let restored=true;try{if(previous)for(const [k,v] of Object.entries(previous)){setStorageValue(k,v);if(localStorage.getItem(k)!==v)restored=false;}if(restored)localStorage.removeItem('smartWorkoutImportJournalV2');}catch(_){restored=false;}closeImportBackupDialog();if(!restored)workoutStorageReadBlocked=true;showCatalogNotice('Falha na importação',restored?'Não foi possível concluir a importação. Os dados anteriores foram preservados.':'Não foi possível confirmar a recuperação dos dados anteriores. Não faça novas alterações.');return;}
 auditDraftAfterCommit138();workoutStorageReadBlocked=false;state=imported;editingWorkout=!!state.editRollback;durableState=JSON.stringify(imported);observedWorkoutRaw=durableState;observedProfileRaw=localStorage.getItem(backupProfileKey);undoHistory.length=0;pendingUndoEntry=null;persistUndoHistory();hideUndo();const chosenUi=readUiState();day=days.includes(chosenUi.selectedDay)?chosenUi.selectedDay:days.includes(imported.selectedDay)?imported.selectedDay:days[0];if(['days','muscle','muscleSets','equipment','execution','grip'].includes(chosenUi.filter))activeSummaryFilter=chosenUi.filter;newExercisePickerSignatures.clear();for(const sig of imported.newExercisePickerSignatures||[])newExercisePickerSignatures.add(sig);updateImportedGreeting();closeImportBackupDialog();renderAllCatalogLists();refreshAllStyledSelects();render();if(!document.getElementById('backupMenuConfirm').hidden)renderTrainingLibrary();showCatalogNotice('Backup importado','Os dados do backup foram importados.');
}

// ========================================
// EVENTOS DOS BOTÕES
// ========================================

document.getElementById('cancelVariationBtn').addEventListener('click',closeExerciseVariation);
document.getElementById('saveVariationBtn').addEventListener('click',saveExerciseVariation);
document.getElementById('duplicateExerciseDialog').addEventListener('click',event=>{if(event.target.id==='duplicateExerciseDialog') closeExerciseVariation();});
document.getElementById('undoBtn').onclick=undoLastAction;

addBtn.addEventListener('click',openBackupMenu);

resetBtn.onclick=resetDay;

document.getElementById('cancelResetBtn').onclick=closeResetDialog;
document.getElementById('confirmResetBtn').onclick=confirmResetDay;
document.getElementById('returnConfirm').addEventListener('click',event=>{if(event.target.id==='returnConfirm')closeResetDialog();});
document.getElementById('resetConfirm').addEventListener('click',event=>{
  if(event.target.id==='resetConfirm') closeResetDialog();
});
document.getElementById('cancelDeleteBtn').onclick=closeDeleteDialog;
document.getElementById('confirmDeleteBtn').onclick=confirmDeleteExercise;
document.getElementById('deleteConfirm').addEventListener('click',event=>{
  if(event.target.id==='deleteConfirm') closeDeleteDialog();
});
document.getElementById('cancelCatalogDeleteBtn').onclick=closeCatalogDeleteDialog;
document.getElementById('confirmCatalogDeleteBtn').onclick=confirmCatalogDelete;
document.getElementById('catalogDeleteConfirm').addEventListener('click',event=>{
  if(event.target.id==='catalogDeleteConfirm') closeCatalogDeleteDialog();
});


document.getElementById('backupMenuBtn')?.addEventListener('click',openBackupMenu);
document.getElementById('closeBackupMenuBtn').onclick=closeBackupMenu;
document.getElementById('chooseExportBtn').onclick=()=>{document.getElementById('exportBackupConfirm').hidden=false;};
document.getElementById('cancelExportBackupBtn').onclick=()=>{document.getElementById('exportBackupConfirm').hidden=true;};
document.getElementById('confirmExportBackupBtn').onclick=()=>{document.getElementById('exportBackupConfirm').hidden=true;exportData();};
document.getElementById('exportBackupConfirm').addEventListener('click',e=>{if(e.target.id==='exportBackupConfirm')document.getElementById('exportBackupConfirm').hidden=true;});
document.getElementById('chooseImportBtn').onclick=()=>{if(protectedWorkoutDay())return;if(hasWorkoutInProgress()){ruleBusy();return;}if(state.buildMode||editingWorkout)return;importFile.click();};
document.getElementById('cancelImportBackupBtn').onclick=closeImportBackupDialog;
document.getElementById('confirmImportBackupBtn').onclick=confirmImportBackup;
document.getElementById('importBackupConfirm').addEventListener('click',e=>{if(e.target.id==='importBackupConfirm')closeImportBackupDialog();});
document.getElementById('ackStorageReadErrorBtn').onclick=()=>{document.getElementById('storageReadErrorDialog').hidden=true;};
document.getElementById('infoCatalogBtn').onclick=openInfoCatalog;
document.getElementById('summaryBtn')?.addEventListener('click',openSummaryPage);
document.getElementById('summaryBackBtn').onclick=closeSummaryPage;
document.getElementById('summaryFilterSelect').addEventListener('change',event=>{
  activeSummaryFilter=event.target.value;
  renderSummaryPage();
  persistUiState();
});
document.getElementById('summaryContent').addEventListener('change',event=>{
  if(event.target.id==='summaryLoadExercise') summaryLoadGroupIndex=event.target.value;
  if(event.target.id==='summaryLoadExercise') renderSummaryPage();
});
document.getElementById('closeInfoCatalogBtn').onclick=()=>{const fields=[...document.querySelectorAll('#infoCatalogModal .catalog-entry input')].filter(e=>e.value.trim());if(fields.length)ruleConfirm('Alterações não salvas','Existem informações digitadas que ainda não foram cadastradas. Ao sair, elas serão descartadas.',()=>{fields.forEach(e=>e.value='');closeInfoCatalog();},()=>{},['Continuar editando','Descartar']);else closeInfoCatalog();};
document.querySelectorAll('[data-catalog-add]').forEach(button=>button.addEventListener('click',()=>addCatalogValue(button.dataset.catalogAdd)));
document.querySelector('[data-exercise-add]').addEventListener('click',addExerciseCatalogValue);
document.getElementById('newExercise').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addExerciseCatalogValue();}});
document.getElementById('closeCatalogNoticeBtn').onclick=closeCatalogNotice;
document.getElementById('cancelCatalogEditBtn').onclick=()=>{closeCatalogEdit();pendingExerciseRename=null;};
document.getElementById('saveCatalogEditBtn').onclick=()=>{if(pendingExerciseRename)saveExerciseCatalogRename();else saveCatalogEdit();};
document.getElementById('catalogEditInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('saveCatalogEditBtn').click();}});
document.getElementById('cancelCatalogDependencyBtn').onclick=closeCatalogDependencyDialog;
document.getElementById('saveCatalogDependencyBtn').onclick=saveCatalogDependencyChanges;
document.getElementById('cancelEquipmentPrepositionBtn').onclick=closeEquipmentPrepositionDialog;
document.getElementById('saveEquipmentPrepositionBtn').onclick=saveEquipmentPreposition;
document.getElementById('equipmentPrepositionDialog').addEventListener('click',event=>{if(event.target.id==='equipmentPrepositionDialog') closeEquipmentPrepositionDialog();});
document.getElementById('exerciseCatalogSearch').addEventListener('input',renderExerciseCatalogList);
document.getElementById('infoCatalogModal').addEventListener('click',event=>{
  const sortButton=event.target.closest('[data-catalog-sort]');
  if(sortButton){
    const category=sortButton.dataset.catalogSort,mode=sortButton.dataset.sortMode;
    if(!Object.hasOwn(catalogSortModes,category)||!['alpha','recent','edited'].includes(mode))return;
    if(catalogSortModes[category]!==mode){
      catalogSortModes[category]=mode;
      if(category==='exercise')renderExerciseCatalogList();else renderCatalogList(category);
      document.querySelector('#infoCatalogModal [data-catalog-sort="'+category+'"][data-sort-mode="'+mode+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  const listButton=event.target.closest('[data-catalog-list]');
  if(listButton){
    const category=listButton.dataset.catalogList;
    const panel=document.getElementById('catalogList-'+category);
    if(panel){
      panel.hidden=!panel.hidden;
      listButton.setAttribute('aria-expanded',String(!panel.hidden));
      renderCatalogList(category);
    }
    return;
  }
  const editButton=event.target.closest('[data-catalog-edit]');
  if(editButton){openCatalogEdit(editButton.dataset.catalogEdit,editButton.dataset.catalogValue);return;}
  const deleteButton=event.target.closest('[data-catalog-delete]');
  if(deleteButton){deleteCatalogValue(deleteButton.dataset.catalogDelete,deleteButton.dataset.catalogValue);return;}
  const exerciseToggle=event.target.closest('[data-exercise-catalog-toggle]');
  if(exerciseToggle){
    const panel=document.getElementById('exerciseCatalogList');
    panel.hidden=!panel.hidden;
    exerciseToggle.setAttribute('aria-expanded',String(!panel.hidden));
    renderExerciseCatalogList();
    return;
  }
  const exerciseEdit=event.target.closest('[data-exercise-catalog-edit]');
  if(exerciseEdit){openExerciseCatalogEdit(exerciseEdit.dataset.exerciseCatalogEdit);return;}
  const exerciseDelete=event.target.closest('[data-exercise-catalog-delete]');
  if(exerciseDelete) deleteExerciseFromGlobalCatalog(exerciseDelete.dataset.exerciseCatalogDelete);
});
document.getElementById('cancelMoveDayBtn').onclick=closeMoveDayDialog;
document.getElementById('moveDayOptions').addEventListener('click',event=>{const button=event.target.closest('[data-target-day]');if(button&&!button.disabled) moveExerciseToDay(button.dataset.targetDay);});
document.getElementById('moveDayConfirm').addEventListener('click',event=>{if(event.target.id==='moveDayConfirm') closeMoveDayDialog();});

document.getElementById('infoCatalogModal').addEventListener('click',event=>{if(event.target.id==='infoCatalogModal') closeInfoCatalog();});

importFile.onchange=e=>{

if(e.target.files[0])
importData(e.target.files[0]);

e.target.value='';

};

cancelBtn.onclick=()=>auditDiscardForm("exerciseForm",closeModal);

document.getElementById('otherVariationsBtn').addEventListener('click',openOtherVariations);
exerciseForm.onsubmit=saveExercise;
function updateSetCount(nextValue){
  if(!validateDurationFields(false))return;
  if(workoutEditProtected()&&findExerciseWorkoutDay(formOriginal())!=='-'){ruleBusy();return;}
  const currentLoads=readLoadFields();
  const next=Math.max(1,Math.min(Math.max(5,Number(fSets.value)||1),Math.trunc(Number(nextValue)||1)));
  fSets.value=next;
  // Mantém as cargas das séries que continuam existindo.
  // As novas séries recebem campos vazios.
  renderLoadFields(currentLoads,next);
  document.getElementById('decreaseSetsBtn').disabled=next<=1;
  document.getElementById('increaseSetsBtn').disabled=next>=5;
}

fSets.addEventListener('input',()=>{
  if(workoutEditProtected()&&findExerciseWorkoutDay(formOriginal())!=='-'){fSets.value=formOriginal().sets;return;}
  const current=readLoadFields();
  const next=Math.max(1,Math.min(Math.max(5,Number(formOriginal()?.sets)||1),Math.trunc(Number(fSets.value)||1)));
  if(fSets.value!=='') fSets.value=next;
  renderLoadFields(current,next);
  document.getElementById('decreaseSetsBtn').disabled=next<=1;
  document.getElementById('increaseSetsBtn').disabled=next>=5;
});

document.getElementById('decreaseSetsBtn').onclick=()=>{
  updateSetCount(Number(fSets.value)-1);
};

document.getElementById('increaseSetsBtn').onclick=()=>{
  updateSetCount(Number(fSets.value)+1);
};

// ========================================
// ALTERNÂNCIA ENTRE PROGRESSO DIÁRIO E SEMANAL
// ========================================

(function setupProgressSwipe(){
  const carousel=document.getElementById('progressCarousel');
  const track=document.getElementById('progressTrack');
  const prev=document.getElementById('progressPrev'),next=document.getElementById('progressNext');
  if(!carousel || !track) return;

  let activeSlide=0;
  let startX=0;
  let startY=0;

  function showSlide(index){
    activeSlide=Math.max(0,Math.min(1,index));
    track.style.transform=`translateX(-${activeSlide*50}%)`;
    prev.disabled=activeSlide===0;next.disabled=activeSlide===1;
  }

  carousel.addEventListener('touchstart',event=>{
    if(!event.touches || !event.touches.length) return;
    startX=event.touches[0].clientX;
    startY=event.touches[0].clientY;
  },{passive:true});

  carousel.addEventListener('touchend',event=>{
    if(!event.changedTouches || !event.changedTouches.length) return;
    const dx=event.changedTouches[0].clientX-startX;
    const dy=event.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)) showSlide(activeSlide+(dx<0?1:-1));
  },{passive:true});

  carousel.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft') showSlide(activeSlide-1);
    if(event.key==='ArrowRight') showSlide(activeSlide+1);
  });
  prev.onclick=()=>showSlide(0);next.onclick=()=>showSlide(1);
  carousel.tabIndex=0;
  showSlide(0);
})();


// ========================================
// LISTAS SUSPENSAS PADRONIZADAS (TODOS OS SELECTS)
// ========================================
function refreshStyledSelect(select){
  const root=select.closest('.styled-select');
  if(!root) return;
  const trigger=root.querySelector('.styled-select-trigger');
  const menu=root._weeklyMenu||root.querySelector('.styled-select-menu');
  const weeklyScroll=select.id==='weeklyEvolutionExercise'&&!menu.hidden?menu.scrollTop:null;
  trigger.disabled=select.disabled;
  trigger.setAttribute('aria-disabled',String(select.disabled));
  if(select.disabled){
    closeStyledSelectMenu(menu);
    trigger.setAttribute('aria-expanded','false');
  }
  const selected=Array.from(select.options).find(option=>option.value===select.value && select.selectedIndex>=0);
  const isExercisePicker=select.id==='fNameSelect';
  const isWeeklyPicker=select.id==='weeklyEvolutionExercise';
  trigger.querySelector('.styled-select-label').textContent=isWeeklyPicker ? (weeklySelectedExercise && selected ? selected.textContent : 'Selecione um exercício') : (selected ? selected.textContent : (isExercisePicker ? 'Selecione um exercício' : 'Selecione'));
  const previousSearch=isExercisePicker ? (menu.querySelector('.styled-select-search input')?.value||'') : '';
  menu.innerHTML='';
  let searchInput=null;
  if(isExercisePicker){
    const searchWrap=document.createElement('div');
    searchWrap.className='styled-select-search';
    searchWrap.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg><input type="search" placeholder="Procurar exercício..." aria-label="Procurar exercício nesta lista">';
    searchInput=searchWrap.querySelector('input');
    searchInput.value=previousSearch;
    menu.appendChild(searchWrap);
  }
  const options=Array.from(select.options);
  // O placeholder permanece no campo, mas não aparece como item dentro do menu.
  const menuOptions=options.filter(option=>(!isExercisePicker && !isWeeklyPicker && select.id!=='catalogEditUnit123') || option.value!=='');
  const filteredOptions=menuOptions.filter(option=>!isExercisePicker || !previousSearch || option.textContent.toLocaleLowerCase('pt-BR').includes(previousSearch.toLocaleLowerCase('pt-BR')));
  if(!filteredOptions.length){
    const empty=document.createElement('div');
    empty.className='styled-select-empty';
    empty.textContent='Nenhuma opção disponível';
    menu.appendChild(empty);
  } else {
    let lastWeeklyDay='';
    filteredOptions.forEach(option=>{
      if(isExercisePicker){
        const group=option.parentElement?.label||"";
        if(group&&group!==lastWeeklyDay){const h=document.createElement("div");h.className="weekly-select-day-heading add-picker-heading";h.textContent=group;menu.appendChild(h);lastWeeklyDay=group;}
      }
      if(isWeeklyPicker){
        const day=option.parentElement?.tagName==='OPTGROUP'?option.parentElement.label:'';
        if(day && day!==lastWeeklyDay){
          const heading=document.createElement('div');
          heading.className='weekly-select-day-heading'+(weeklyEvolutionSort!=='default'?' weekly-ranked-heading':'');
          heading.textContent=day;
          menu.appendChild(heading);
        }
        lastWeeklyDay=day;
      }
      const index=options.indexOf(option);
      const item=document.createElement('button');
      item.type='button';
      item.className='styled-select-option';
      if(isExercisePicker){
        const exercise=exercisePickerVariants[Number(option.value)];
        const signature=exercise?exerciseVariationSignature(exercise):'';
        if(signature && newExercisePickerSignatures.has(signature)){
          const name=document.createElement('span');
          name.textContent=option.textContent;
          const tag=document.createElement('span');
          tag.className='new-exercise-tag';
          tag.textContent=' - NOVO';
          item.append(name,tag);
        }else{
          item.textContent=option.textContent;
        }
      }else if(isWeeklyPicker&&option.dataset.weeklyResult){
        item.classList.add('weekly-ranked-option');
        const name=document.createElement('span');name.className='weekly-ranked-name';name.textContent=option.textContent;
        const result=document.createElement('span');result.className='weekly-ranked-result '+option.dataset.weeklyTone;result.textContent=option.dataset.weeklyResult;
        item.append(name,result);
      }else{
        item.textContent=option.textContent;
      }
      item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(select.selectedIndex===index));
      item.disabled=option.disabled;
      if(option.disabled) item.setAttribute('aria-disabled','true');
      item.addEventListener('click',()=>{
        if(option.disabled || select.disabled) return;
        // Restore the portaled menu before refreshing its select or firing listeners.
        if(isWeeklyPicker){
          closeWeeklyPopup(false);
          selectWeeklyExercise(option.value);
          trigger.focus({preventScroll:true});
          return;
        }
        closeStyledSelectMenu(menu);
        trigger.setAttribute('aria-expanded','false');
        select.selectedIndex=index;
        select.dispatchEvent(new Event('input',{bubbles:true}));
        select.dispatchEvent(new Event('change',{bubbles:true}));
        refreshStyledSelect(select);
        closeStyledSelectMenu(menu);
        trigger.setAttribute('aria-expanded','false');
        trigger.focus();
      });
      menu.appendChild(item);
    });
  }
  if(weeklyScroll!==null)menu.scrollTop=weeklyScroll;
  if(searchInput){
    searchInput.addEventListener('input',()=>{
      const value=searchInput.value;
      refreshStyledSelect(select);
      const nextInput=menu.querySelector('.styled-select-search input');
      if(nextInput){nextInput.value=value;nextInput.focus();nextInput.setSelectionRange(value.length,value.length);}
    });
    searchInput.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        closeStyledSelectMenu(menu);
        trigger.setAttribute('aria-expanded','false');
        trigger.focus();
      }
      if(event.key==='Enter'){
        const first=menu.querySelector('.styled-select-option:not(:disabled)');
        if(first){event.preventDefault();first.click();}
      }
    });
  }
}

// Menus da janela de substituição são exibidos em uma camada no body,
// evitando que os contêineres roláveis do modal cortem as opções no celular.
function openFloatingDayMenu(root,trigger,menu){
 const r=trigger.getBoundingClientRect(), gap=5, vh=window.innerHeight;
 menu._styledSelectRoot=root; menu.dataset.portal='true'; document.body.appendChild(menu);
 Object.assign(menu.style,{position:'fixed',left:r.left+'px',width:r.width+'px',zIndex:'20000',maxHeight:Math.max(70,vh-20)+'px'});
 menu.hidden=false; const h=menu.getBoundingClientRect().height;
 menu.style.top=Math.max(10,Math.min(r.bottom+gap,vh-h-10))+'px';
}
function closeStyledSelectMenu(menu){
  if(!menu) return;
  if(menu.classList.contains('weekly-popup-panel')){closeWeeklyPopup(false);return;}
  menu.hidden=true;
  if(menu.dataset.portal==='true'){
    const root=menu._styledSelectRoot;
    if(root) root.appendChild(menu);
    menu.dataset.portal='';
    menu._styledSelectRoot=null;
    menu.style.position='';
    menu.style.left='';
    menu.style.top='';
    menu.style.width='';
    menu.style.maxHeight='';
    menu.style.zIndex='';
  }
}
function openDependencySelectMenu(select,root,trigger,menu){
  const rect=trigger.getBoundingClientRect();
  const gap=6;
  const available=Math.max(120,window.innerHeight-rect.bottom-gap-14);
  menu._styledSelectRoot=root;
  menu.dataset.portal='true';
  document.body.appendChild(menu);
  menu.style.position='fixed';
  menu.style.left=`${Math.max(8,rect.left)}px`;
  menu.style.top=`${rect.bottom+gap}px`;
  menu.style.width=`${rect.width}px`;
  menu.style.maxHeight=`${Math.min(420,available)}px`;
  menu.style.zIndex='15000';
  menu.hidden=false;
}

function setupStyledSelects(){
  document.querySelectorAll('select').forEach((select,index)=>{
    if(select.closest('.styled-select')) return;
    const root=document.createElement('div');
    root.className='styled-select';
    select.parentNode.insertBefore(root,select);
    root.appendChild(select);
    select.classList.add('styled-select-native');

    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='styled-select-trigger';
    trigger.setAttribute('aria-haspopup','listbox');
    trigger.setAttribute('aria-expanded','false');
    trigger.innerHTML='<span class="styled-select-label"></span><span class="styled-select-arrow" aria-hidden="true"></span>';
    const menu=document.createElement('div');
    menu.className='styled-select-menu';
    menu.hidden=true;
    menu.setAttribute('role','listbox');
    root.append(trigger,menu);

    trigger.addEventListener('click',()=>{
      if(select.disabled) return;
      if(select.id==='weeklyEvolutionExercise'){openWeeklyPopup('exercises');return;}
      const willOpen=menu.hidden;
      document.querySelectorAll('.styled-select-menu').forEach(other=>closeStyledSelectMenu(other));
      document.querySelectorAll('.styled-select-trigger').forEach(other=>other.setAttribute('aria-expanded','false'));
      if(willOpen){
        refreshStyledSelect(select);
        if(select.closest('#duplicateExerciseDialog')) openVariationMenu(root,trigger,menu);
        else if(select.id==='fDay') openFloatingDayMenu(root,trigger,menu);
        else if(select.closest('#catalogDependencyList')) openDependencySelectMenu(select,root,trigger,menu);
        else menu.hidden=false;
      } else closeStyledSelectMenu(menu);
      trigger.setAttribute('aria-expanded',String(willOpen));
    });
    trigger.addEventListener('keydown',event=>{
      if(select.disabled) return;
      if(event.key==='ArrowDown' || event.key==='Enter' || event.key===' '){
        event.preventDefault();
        if(select.id==='weeklyEvolutionExercise'){openWeeklyPopup('exercises');return;}
        refreshStyledSelect(select);
        if(select.id==='fDay') openFloatingDayMenu(root,trigger,menu); else menu.hidden=false;
        trigger.setAttribute('aria-expanded','true');
        menu.querySelector('.styled-select-option')?.focus();
      }
    });
    menu.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        closeStyledSelectMenu(menu);
        trigger.setAttribute('aria-expanded','false');
        trigger.focus();
      }
    });
    const observer=new MutationObserver(()=>refreshStyledSelect(select));
    observer.observe(select,{childList:true,subtree:true,attributes:true});
    refreshStyledSelect(select);
  });
}

document.addEventListener('click',event=>{
  if(event.target.closest('.styled-select') || event.target.closest('.styled-select-menu')) return;
  document.querySelectorAll('.styled-select-menu').forEach(menu=>closeStyledSelectMenu(menu));
  document.querySelectorAll('.styled-select-trigger').forEach(trigger=>trigger.setAttribute('aria-expanded','false'));
});
window.addEventListener('resize',()=>{
  document.querySelectorAll('.styled-select-menu[data-portal="true"]').forEach(menu=>{
    const root=menu._styledSelectRoot;
    const select=root?.querySelector('select');
    const trigger=root?.querySelector('.styled-select-trigger');
    if(select && trigger) {if(select.id==='fDay') openFloatingDayMenu(root,trigger,menu); else openDependencySelectMenu(select,root,trigger,menu);}
  });
});
window.addEventListener('scroll',()=>{
  document.querySelectorAll('.styled-select-menu[data-portal="true"]').forEach(menu=>closeStyledSelectMenu(menu));
},{passive:true});

function refreshAllStyledSelects(){
  document.querySelectorAll('select').forEach(refreshStyledSelect);
}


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
function weeklyRankingMetrics138(group,periods,sort){
 const weeks=periods.map(d=>weeklyRecords(group,d));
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
 for(const w of x.completedWorkouts||[])for(const e of w.exercises||[]){
  const id=historyIdentity(e,x),snap=e.evolutionAttributesSnapshot||{};
  let execution=e.execution??snap.execution;
  // 1.0.0 stored equipment/execution/grip in the key. Use only recorded attributes.
  if(execution===undefined&&typeof e.evolutionVersion==='string'){try{const old=JSON.parse(e.evolutionVersion);if(Array.isArray(old)&&old.length===4)execution=old[2];}catch(_){}}
  if(execution===undefined){const candidates=(x.exerciseCatalog||[]).filter(a=>a.id===id&&comparisonKey(a.muscle||'-')===comparisonKey(e.muscle||'-')&&comparisonKey(a.equipment||'-')===comparisonKey(e.equipment||'-')&&(e.grip===undefined||comparisonKey(a.grip||'-')===comparisonKey(e.grip||'-')));if(candidates.length===1)execution=candidates[0].execution;}
  const attrs={muscle:e.muscle??snap.muscle??'-',equipment:e.equipment??snap.equipment??'-',execution:execution??'-'};
  e.evolutionVersion=JSON.stringify([id,...evolutionAttributes(attrs)]);
  e.evolutionAttributesSnapshot=Object.fromEntries(Object.entries(attrs).map(([k,v])=>[k,String(v)]));
 }
 for(const [week,plan] of Object.entries(x.weeklyPlans||{})){
  const merged=new Map();for(const e of plan){const version=evolutionVersion(e,x),key=JSON.stringify([e.trainingId??null,planningCycle122(e),e.day,version]);const old=merged.get(key);if(!old||Number(e.sets)>Number(old.sets))merged.set(key,{...e,version});}x.weeklyPlans[week]=[...merged.values()];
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
function weeklyRecords(group,weekDate){
 const key=weeklyDateKey(weekDate),end=new Date(weekDate);end.setDate(end.getDate()+7);const records=[];
 (state.completedWorkouts||[]).forEach(workout=>{const t=new Date(workout.finishedAt||workout.startedAt||'');if(workout.week?workout.week!==key:!(t>=weekDate&&t<end))return;(workout.exercises||[]).filter(ex=>group.ids.includes(weeklyEvolutionIdentity(ex))).forEach(ex=>records.push({date:t,loads:ex.loads||[],done:ex.completedSets||[],day:workout.day,trainingId:workout.trainingId,planningCycle:planningCycle122(workout),trainingName:workout.trainingName,aerobic:historicalUnit123(ex,state)==='time'}));});
 records.sort((a,b)=>a.date-b.date);const aerobic=isAerobicExercise(group),sessions=consultationSessions120(),ficha=weeklyCurrentFichaId();
 const planned=(state.weeklyPlans?.[key]||[]).filter(e=>group.ids.includes(weeklyEvolutionIdentity(e)));const known=Object.hasOwn(state.weeklyPlans||{},key);const current=key===weekKey();
 const cycle=planningCycle122(futureCurrent(state)?.meta);
 const pendingPlans=current?planned.filter(p=>!(p.finalized===true||((p.trainingId===undefined||p.trainingId===ficha)&&planningCycle122(p)===cycle&&sessions?.[p.day]?.week===key&&sessions[p.day].status==='finished'))):[];
 // A finalized plan without an exercise record can be recovered from legacy planning, even this week.
 // Pending plans must never consume a record from a previous completed session.
 const eligiblePlans=current?planned.filter(p=>!pendingPlans.includes(p)):planned;
 const coveredPlans=new Set(),usedRecords=new Set();
 for(const exact of [true,false])for(const p of eligiblePlans){if(coveredPlans.has(p))continue;const i=records.findIndex((r,i)=>!usedRecords.has(i)&&r.day===p.day&&planningCycle122(r)===planningCycle122(p)&&(exact?r.trainingId===p.trainingId:r.trainingId===undefined||p.trainingId===undefined));if(i>=0){coveredPlans.add(p);usedRecords.add(i);const count=Number(p.sets);if(Number.isSafeInteger(count)&&count>0)records[i].plannedSets=count;}}
 const missedPlans=eligiblePlans.filter(p=>!coveredPlans.has(p));
 const finished=current&&planned.length>0&&pendingPlans.length===0;
 return {key,records,finished,average:weeklyMean120(records,aerobic),planned,pendingPlans,missedPlans,known,current};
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
  return Math.max(r.loads.length,r.done.length,r.plannedSets||0);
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
  return '<div class="weekly132-key" aria-label="Legenda dos símbolos">'+weekly133StatusItems().map(row=>'<span>'+row[1]+esc(row[2])+'</span>').join('')+'</div>';
}
function weekly133Info(){
  const target=document.getElementById('weekly133InfoKey');
  if(target)target.innerHTML=weekly133StatusItems().map(row=>'<div>'+row[1]+'<span><strong>'+esc(row[2])+'</strong><br>'+esc(row[3])+'</span></div>').join('');
}
function weeklyPeriods(){const start=new Date(weekKey()+'T00:00:00');return [0,1,2,3].map(n=>{const d=new Date(start);d.setDate(d.getDate()-7*n);return d;});}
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
  const metrics=new Map(weeklyEvolutionSort==='default'||mode==='content'?[]:groups.map(entry=>[entry.key,weeklyRankingMetrics138(entry.group,periods,weeklyEvolutionSort)]));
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
  const rawWeeks=sourceWeeks||weeklyPeriods().map(d=>({...weeklyRecords(group,d),date:d,label:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' a '+new Date(d.getTime()+6*86400000).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}));
  const units=weeklyUnitKinds123(group,rawWeeks);
  if(unit===null&&units.length>1)return units.map(a=>'<section class="weekly-exercise-group"><h3>'+ (a?'Tempo':'Carga (kg)')+'</h3>'+renderWeeklyGroup(group,a,rawWeeks)+'</section>').join('');
  const aerobic=unit===null?isAerobicExercise(group):unit;
  const weeks=unit===null?rawWeeks:rawWeeks.map(w=>weeklyRecordsForUnit123(w,aerobic));
  document.getElementById('weeklyNumbersTab').classList.toggle('active',weeklyView==='numbers');
  document.getElementById('weeklyChartTab').classList.toggle('active',weeklyView==='chart');
  const metrics=weeklyPeriodMetrics(weeks);
  const tone=metrics.fromZero!==null?'positive':weeklyMetricTone(metrics.evolution);
  const metricValue=v=>v===null?'—':esc(weeklyFmtAvg(v,aerobic));
   const periodSummary=`<div class="weekly131-overview"><div class="weekly-period-summary"><div><small>Primeira média válida</small><strong>${metricValue(metrics.first)}</strong></div><div><small>Última média válida</small><strong>${metricValue(metrics.last)}</strong></div><div><small>Evolução no período</small><strong class="${tone}${metrics.fromZero===null&&metrics.evolution===null?' weekly137-insufficient':''}">${esc(metrics.fromZero!==null?weeklyZeroLabel(metrics.fromZero,aerobic):weeklyPercentLabel(metrics.evolution))}</strong></div></div></div>`;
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
      const sessionDetails=multiple?w.records.map((r,n)=>`<div class="weekly-session-detail"><small class="weekly-session-title">Sessão ${n+1}${r.day?' · '+esc(r.day):''} · ${esc(r.date.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}))}${r.trainingName?' · '+esc(r.trainingName):''}</small><div class="weekly-series">${Array.from({length:weeklyRecordedSeriesCount135(r)},(_,j)=>seriesBlock(j,r.done[j]===true,r.loads[j],r.aerobic,false)).join('')}</div></div>`).join(''):'';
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
     const legend=`<div class="weekly-chart-legend weekly131-legend"><h3>Médias por semana</h3>${weeks.map((w,i)=>`<div class="weekly131-legend-row${w.current?' weekly131-legend-current':''}"><span><strong>${w.current?'Semana 1 (Atual)':'Semana '+(i+1)}</strong><small>${esc(w.label)}</small></span><span class="weekly131-legend-value"><span class="weekly132-average">${w.average!==null?esc(weeklyFmtAvg(w.average,aerobic)):'—'}</span><span class="weekly132-statuses">${weeklyChartStatuses132(w)}</span></span></div>`).join('')}${weeklyChartKey132()}</div>`;
    if(!available.length){return `${periodSummary}<div class="weekly-chart-wrap"><div class="summary-empty-state weekly131-empty"><strong>Sem médias para exibir</strong><span>Não há séries concluídas com registros válidos no período.</span></div></div>${legend}`;}
    const compact=window.matchMedia('(max-width: 600px)').matches;
    const width=compact?360:680,height=compact?340:410,left=compact?55:75,right=compact?38:48,top=52,bottom=76;
    const vals=available.map(w=>w.average), min=Math.min(...vals),max=Math.max(...vals),pad=Math.max((max-min)*.15,1),low=Math.max(0,min-pad),high=max+pad;
    const x=i=>left+i*(width-left-right)/Math.max(1,chartWeeks.length-1),y=v=>top+(high-v)/(high-low)*(height-top-bottom);
    const grid=[0,.25,.5,.75,1].map(f=>{const yy=top+f*(height-top-bottom);return `<line class="gridline" x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}"/><text x="${left-9}" y="${yy+4}" text-anchor="end">${esc(aerobic?formatDurationLabel(high-f*(high-low)):(high-f*(high-low)).toLocaleString('pt-BR',{maximumFractionDigits:1}))}</text>`}).join('');
    // Interrompe a linha em semanas sem dados, sem sugerir uma evolução inexistente.
    let paths='';for(let i=1;i<chartWeeks.length;i++){const a=chartWeeks[i-1],b=chartWeeks[i];if(a.average!==null&&b.average!==null)paths+=`<line class="trend${b.current?' current-trend':''}" x1="${x(i-1)}" y1="${y(a.average)}" x2="${x(i)}" y2="${y(b.average)}"/>`;}
    // Reserve two horizontal bands outside the trend, with collision-checked local labels.
    const segments=[];for(let i=1;i<chartWeeks.length;i++){const a=chartWeeks[i-1],b=chartWeeks[i];if(a.average!==null&&b.average!==null)segments.push({x1:x(i-1),y1:y(a.average),x2:x(i),y2:y(b.average)});}
    const boxes=[],font=compact?11:14;
    const measure=document.createElement('canvas').getContext('2d');
    if(measure)measure.font='700 '+font+'px '+getComputedStyle(document.body).fontFamily;
    const overlap=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
    const hits=(b,seg)=>{const l=Math.max(b.l-4,seg.x1),r=Math.min(b.r+4,seg.x2);if(l>r)return false;const at=xx=>seg.y1+(seg.y2-seg.y1)*(xx-seg.x1)/(seg.x2-seg.x1);return Math.min(at(l),at(r))<=b.b+4&&Math.max(at(l),at(r))>=b.t-4;};
    const dots=available.map(w=>{
      const px=x(w.i),py=y(w.average),value=weeklyFmtAvg(w.average,aerobic);
      const bw=Math.max(24,(measure?measure.measureText(value).width:value.length*font)+8);
      const clampX=n=>Math.max(bw/2+2,Math.min(width-bw/2-2,n));
      const boxAt=(cx,base)=>({l:cx-bw/2,r:cx+bw/2,t:base-font-3,b:base+4});
      const fits=(cx,base)=>{const b=boxAt(cx,base);return b.l>=0&&b.r<=width&&b.t>=0&&b.b<height-27&&!segments.some(seg=>hits(b,seg))&&!boxes.some(o=>overlap(b,o))&&!available.some(o=>{const ox=x(o.i),oy=y(o.average);return ox>=b.l-6&&ox<=b.r+6&&oy>=b.t-6&&oy<=b.b+6;});};
      const candidates=[];
      for(const base of [py-16,py+font+14,py-34,py+font+32,font+5,top-12,height-bottom+font+15,height-34])for(const cx of [clampX(px),clampX(px-bw/4),clampX(px+bw/4)])candidates.push({cx,base});
      const pos=candidates.find(p=>fits(p.cx,p.base));
      if(pos)boxes.push(boxAt(pos.cx,pos.base));
      const dot=`<circle class="dot${w.current?' current-dot':''}${w.i===available[available.length-1].i?' weekly131-latest-dot':''}" cx="${px}" cy="${py}" r="${w.i===available[available.length-1].i?(compact?5:6.5):(compact?3.5:5)}"><title>${w.current?'Semana 1 (Atual)':'Semana '+(chartWeeks.length-w.i)}: ${esc(value)}</title></circle>`;
      // If a very long label cannot fit safely, its full value remains in the legend and point tooltip.
      return dot+(pos?`<text class="weekly-point-label" x="${pos.cx}" y="${pos.base}" text-anchor="middle" style="font-size:${font}px" font-weight="700">${esc(value)}</text>`:'');
    }).join('');
    const labels=chartWeeks.map((w,i)=>`<text x="${x(i)}" y="${height-19}" text-anchor="middle" class="${w.current?'current-label':''}">${w.current?'Sem. 1 (atual)':'Sem. '+(chartWeeks.length-i)}</text>`).join('');
    return `${periodSummary}<div class="weekly-chart-wrap weekly131-chart"><div class="weekly131-section-heading"><h3>Média por semana</h3><span>${aerobic?'Tempo':'Carga'}</span></div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Média de ${aerobic?'tempos':'cargas'} por semana, da mais antiga à mais recente, com lacunas nas semanas sem dados">${grid}${paths}${dots}${labels}</svg><p class="weekly131-chart-note"><i aria-hidden="true"></i> Última média válida · Séries concluídas</p></div>${legend}`;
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

// ========================================
// RESUMO GERAL DOS TREINOS ATIVOS
// ========================================
let activeSummaryFilter='days';
let summaryLoadGroupIndex='0';
// Persistência da navegação: independe do ciclo de vida da página.
const UI_STATE_KEY='smartWorkoutUiState_v1';
function readUiState(){
  try { return JSON.parse(localStorage.getItem(UI_STATE_KEY)||'{}')||{}; }
  catch(_){ return {}; }
}
function persistUiState(){
  if(tabConflict||workoutStorageReadBlocked)return;
  try {
    const summary=document.getElementById('summaryPage');
    localStorage.setItem(UI_STATE_KEY,JSON.stringify({
      screen:document.getElementById('weeklyEvolutionPage')?.hidden===false?'weekly':summary && !summary.hidden?'summary':'workout',
      filter:activeSummaryFilter,
      selectedDay:day,
      draftMode:state.buildMode?'build':state.editRollback?'edit':null,
      draftId:state.trainingLibrary?.current?.id??null,
      scrollY:window.scrollY||0,
      summaryScroll:summary?.scrollTop||0,
      savedAt:Date.now()
    }));
  }catch(_){}
}
function restoreUiState(){
  const ui=readUiState();
  if(days.includes(ui.selectedDay) && ui.selectedDay!==day){
    day=ui.selectedDay;
    state.selectedDay=day;
    render();
  }
  const allowed=['days','muscle','muscleSets','equipment','execution','grip'];
  if(allowed.includes(ui.filter)) activeSummaryFilter=ui.filter;
  if(ui.screen==='weekly'){
    openWeeklyEvolution(true);
  } else if(ui.screen==='summary'){
    openSummaryPage(true);
    requestAnimationFrame(()=>{
      const page=document.getElementById('summaryPage');
      if(page) page.scrollTop=Math.max(0,Number(ui.summaryScroll)||0);
      window.scrollTo(0,Math.max(0,Number(ui.scrollY)||0));
    });
  } else {
    requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,Number(ui.scrollY)||0)));
  }
}


function summaryExerciseSignature(ex){
  return [ex?.name,ex?.muscle,ex?.equipment,ex?.execution,ex?.grip]
    .map(value=>comparisonKey(value)).join('|');
}

function getActiveSummaryExercises(){
  const groups=new Map();
  days.forEach(dayName=>{
    (consultationWorkouts120()[dayName]||[]).forEach(ex=>{
      const signature=summaryExerciseSignature(ex);
      if(!groups.has(signature)) groups.set(signature,{signature,name:ex.name||'Exercício',muscle:ex.muscle||'-',equipment:ex.equipment||'-',execution:ex.execution||'-',grip:ex.grip||'-',ids:[],entries:[]});
      const group=groups.get(signature);
      if(ex.id && !group.ids.includes(ex.id)) group.ids.push(ex.id);
      group.entries.push({day:dayName,exercise:ex});
    });
  });
  return [...groups.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'pt-BR'));
}

function summaryMetricCards(activeEntries){
  const total=activeEntries.length;
  const activeDays=days.filter(dayName=>(consultationWorkouts120()[dayName]||[]).length>0).length;
  const totalSets=activeEntries.reduce((sum,item)=>sum+(Number(item.exercise.sets)||1),0);
  return `<div class="summary-overview-card"><strong>${totalSets}</strong><span>Séries planejadas</span></div>
    <div class="summary-overview-card"><strong>${total}</strong><span>Exercícios ativos</span></div>
    <div class="summary-overview-card"><strong>${activeDays}/${days.length}</strong><span>Dias com treino</span></div>`;
}

function summaryDayMarkup(){
  return `<div class="summary-day-list">${days.map(dayName=>{
    const list=consultationWorkouts120()[dayName]||[];
    const totalDaySets=list.reduce((sum,ex)=>sum+(Number(ex.sets)||1),0);
    return `<details class="summary-day-card"><summary class="summary-day-heading"><div class="summary-day-caption"><h3>${esc(dayName)}</h3><span>(${list.length} ${list.length===1?'exercício':'exercícios'} · ${totalDaySets} ${totalDaySets===1?'série':'séries'})</span></div><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      ${list.length?`<div class="summary-exercise-list">${list.map(ex=>`<div class="summary-exercise-row"><div><strong>${esc(ex.name||'Exercício')}</strong><small>${esc(ex.muscle||'Grupo muscular não informado')} · ${Number(ex.sets)||1} ${(Number(ex.sets)||1)===1?'série':'séries'}</small></div><span>${esc(ex.equipment||'-')}${isAerobicExercise(ex)&&(ex.loads||[]).some(v=>String(v??'').trim())?' · '+esc((ex.loads||[]).map(formatTimeValue).filter(Boolean).join(' / ')):''}</span></div>`).join('')}</div>`:`<p class="summary-empty-day">Nenhum exercício ativo neste dia.</p>`}
    </details>`;
  }).join('')}</div>`;
}

function summaryDistributionMarkup(field,title,description){
  const counts=new Map();
  days.forEach(dayName=>(consultationWorkouts120()[dayName]||[]).forEach(ex=>{
    const label=String(ex[field]||'Não informado').trim()||'Não informado';
    counts.set(label,(counts.get(label)||0)+1);
  }));
  const rows=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
  if(!rows.length) return `<div class="summary-empty-state">Ainda não há exercícios ativos para analisar.</div>`;
  const max=Math.max(...rows.map(item=>item[1]),1);
  return `<div class="summary-distribution-list">${rows.map(([label,count])=>`<div class="summary-distribution-row"><div class="summary-distribution-label"><strong>${esc(label)}</strong><b>${count}</b></div><div class="summary-bar-track"><i style="width:${(count/max*100).toFixed(1)}%"></i></div></div>`).join('')}</div>`;
}

function summaryMuscleSetsMarkup(){
  const totals=new Map();
  days.forEach(dayName=>(consultationWorkouts120()[dayName]||[]).forEach(ex=>{
    const label=String(ex.muscle||'Não informado').trim()||'Não informado';
    const sets=Math.max(0,Number(ex.sets)||1);
    const current=totals.get(label)||{sets:0,exercises:0};
    current.sets+=sets;
    current.exercises+=1;
    totals.set(label,current);
  }));
  const rows=[...totals.entries()].sort((a,b)=>b[1].sets-a[1].sets||a[0].localeCompare(b[0],'pt-BR'));
  if(!rows.length) return `<div class="summary-empty-state">Ainda não há exercícios ativos para analisar.</div>`;
  const max=Math.max(...rows.map(([,value])=>value.sets),1);
  const total=rows.reduce((sum,[,value])=>sum+value.sets,0);
  return `<div class="summary-distribution-list">${rows.map(([label,value])=>`<div class="summary-distribution-row"><div class="summary-distribution-label"><strong>${esc(label)} <small style="color:var(--muted);font-size:10px;font-weight:500">· ${value.exercises} ${value.exercises===1?'exercício':'exercícios'}</small></strong><b>${value.sets} ${value.sets===1?'série':'séries'}</b></div><div class="summary-bar-track"><i style="width:${(value.sets/max*100).toFixed(1)}%"></i></div></div>`).join('')}</div>`;
}

function summaryLoadValue(value,aerobic=false){
  const text=String(value??'').trim();
  if(!text) return 'Não informada';
  if(aerobic)return formatTimeValue(text);
  return /^[-+]?\d+(?:[,.]\d+)?$/.test(text)?text+' kg':text;
}

function summaryChartMarkup(workouts,aerobic=false){
  const points=workouts.map((item,index)=>({
    label:item.day+' '+new Date(item.finishedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),
    value:item.average
  })).filter(point=>Number.isFinite(point.value));
  if(!points.length) return '';
  const width=700,height=220,left=58,right=24,top=22,bottom=48;
  const min=Math.min(...points.map(point=>point.value)),max=Math.max(...points.map(point=>point.value));
  const range=max-min||Math.max(Math.abs(max)*.08,1);
  const x=index=>points.length===1?(left+width-right)/2:left+index*(width-left-right)/Math.max(points.length-1,1);
  const y=value=>top+(max-value)/range*(height-top-bottom);
  const coords=points.map((point,index)=>`${x(index).toFixed(1)},${y(point.value).toFixed(1)}`);
  const yLabels=[0,.5,1].map(r=>{
    const value=max-r*range,yy=top+r*(height-top-bottom);
    return `<text x="${left-9}" y="${yy+4}" text-anchor="end">${esc(aerobic?formatDurationLabel(value):Number(value.toFixed(2)).toLocaleString('pt-BR')+' kg')}</text><line x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}" />`;
  }).join('');
  const xLabels=points.map((point,index)=>`<text x="${x(index)}" y="${height-10}" text-anchor="middle">${esc(point.label)}</text>`).join('');
  const dots=points.map((point,index)=>`<circle cx="${x(index)}" cy="${y(point.value)}" r="5"><title>${esc(point.label)} · média ${(aerobic?formatDurationLabel(point.value):summaryLoadValue(point.value))}</title></circle>`).join('');
  return `<div class="summary-chart-wrap"><h3>Comparações</h3><svg class="summary-load-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Comparação da média ${aerobic?'dos tempos':'das cargas'} nos últimos três treinos concluídos"><g class="summary-chart-grid">${yLabels}</g>${points.length>1?`<polyline points="${coords.join(' ')}" />`:''}${dots}<g class="summary-chart-labels">${xLabels}</g></svg></div>`;
}

function summaryLoadsMarkup(){
  const groups=getActiveSummaryExercises();
  if(!groups.length) return `<div class="summary-section-heading"><div><h2>Evolução de carga</h2></div></div><div class="summary-empty-state">Adicione exercícios aos treinos para consultar a evolução das cargas.</div>`;
  const selectedIndex=Math.min(Math.max(Number(summaryLoadGroupIndex)||0,0),groups.length-1);
  summaryLoadGroupIndex=String(selectedIndex);
  const options=groups.map((group,index)=>`<option value="${index}" ${index===selectedIndex?'selected':''}>${esc(group.name)} · ${esc(group.muscle)} · ${esc(group.equipment)}</option>`).join('');
  const group=groups[selectedIndex];
  const ids=new Set(group.ids);
  const units=new Set([isAerobicExercise(group)]);
  for(const w of state.completedWorkouts||[])for(const e of w.exercises||[])if(ids.has(e.exerciseId))units.add(historicalUnit123(e,state)==='time');
  const renderUnit=aerobic=>{
  const recentWorkouts=(state.completedWorkouts||[])
    .map(workout=>{
      const exercise=(workout.exercises||[]).find(item=>ids.has(item.exerciseId));
      if(!exercise||(historicalUnit123(exercise,state)==='time')!==aerobic) return null;
      const numericLoads=(exercise.loads||[]).filter((value,setIndex)=>Array.isArray(exercise.completedSets)?exercise.completedSets[setIndex]===true:true).map(value=>String(value??'').trim()).filter(value=>value!=='').map(value=>aerobic?parseTimeMinutes(value):Number(value.replace(',','.'))).filter(Number.isFinite);
      if(!numericLoads.length) return null;
      return {...workout,exercise,average:numericLoads.reduce((sum,value)=>sum+value,0)/numericLoads.length};
    })
    .filter(Boolean)
    .sort((a,b)=>new Date(a.finishedAt).getTime()-new Date(b.finishedAt).getTime())
    .slice(-3);
  const historyMarkup=recentWorkouts.length?`<section class="summary-history-table-wrap"><h3>${recentWorkouts.length===1?'Último treino finalizado':`Últimos ${recentWorkouts.length} treinos finalizados`}</h3><div class="summary-history-list">${[...recentWorkouts].reverse().map((workout,index)=>{
    const date=new Date(workout.finishedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
    const chips=(workout.exercise.loads||[]).map((load,setIndex)=>({load,setIndex})).filter(item=>Array.isArray(workout.exercise.completedSets)?workout.exercise.completedSets[item.setIndex]===true:true).map(({load,setIndex})=>`<span>${setIndex+1}: ${esc(summaryLoadValue(load,aerobic))}</span>`).join('');
    return `<article class="summary-history-session"><div class="summary-history-session-heading"><strong>${esc(workout.day)} · ${esc(date)}</strong><b>Média: ${esc(aerobic?formatDurationLabel(workout.average):summaryLoadValue(workout.average))}</b></div><div class="summary-load-chips">${chips}</div></article>`;
  }).join('')}</div></section>`:`<div class="summary-empty-state">Ainda não há treinos finalizados com todas as séries deste exercício confirmadas. Finalize um treino após marcar as séries como feitas para registrar as cargas aqui.</div>`;
  return `${units.size>1?'<h3>'+(aerobic?'Tempo':'Carga (kg)')+'</h3>':''}${recentWorkouts.length?summaryChartMarkup(recentWorkouts,aerobic):''}${historyMarkup}`;
  };
  return `<div class="summary-section-heading"><div><h2>Evolução de carga</h2></div></div>
    <div class="summary-load-filters"><label>Exercício<select id="summaryLoadExercise">${options}</select></label></div>
    ${[...units].map(renderUnit).join('')}`;
}

function updateSummaryScrollIndicator(){
  const nav=document.getElementById('summaryTabs');
  const track=document.getElementById('summaryScrollIndicator');
  const thumb=document.getElementById('summaryScrollThumb');
  if(!nav || !track || !thumb) return;
  const total=nav.scrollWidth;
  const visible=nav.clientWidth;
  const ratio=total>0?Math.min(1,visible/total):1;
  const width=track.clientWidth;
  const thumbWidth=Math.max(24,width*ratio);
  const maxScroll=Math.max(0,total-visible);
  const position=maxScroll>0?Math.min(1,nav.scrollLeft/maxScroll):0;
  thumb.style.width=thumbWidth+'px';
  thumb.style.transform='translateX('+((width-thumbWidth)*position)+'px)';
  track.style.opacity=maxScroll>1?'1':'0.35';
}
document.getElementById('summaryTabs')?.addEventListener('scroll',updateSummaryScrollIndicator,{passive:true});
window.addEventListener('resize',updateSummaryScrollIndicator);

function renderSummaryPage(){
  const page=document.getElementById('summaryPage');
  if(!page || page.hidden) return;
  const activeEntries=days.flatMap(dayName=>(consultationWorkouts120()[dayName]||[]).map(ex=>({day:dayName,exercise:ex})));
  document.getElementById('summaryOverviewCards').innerHTML=summaryMetricCards(activeEntries);
  const filterSelect=document.getElementById('summaryFilterSelect');
  filterSelect.value=activeSummaryFilter;
  if(filterSelect.closest('.styled-select')) refreshStyledSelect(filterSelect);
  const content=document.getElementById('summaryContent');
  if(activeSummaryFilter==='days') content.innerHTML=summaryDayMarkup();
  else if(activeSummaryFilter==='muscle') content.innerHTML=summaryDistributionMarkup('muscle','Exercícios por grupo muscular','Quantidade de exercícios ativos em cada grupo muscular.');
  else if(activeSummaryFilter==='muscleSets') content.innerHTML=summaryMuscleSetsMarkup();
  else if(activeSummaryFilter==='equipment') content.innerHTML=summaryDistributionMarkup('equipment','Uso de equipamentos','Quantidade de exercícios ativos por equipamento.');
  else if(activeSummaryFilter==='execution') content.innerHTML=summaryDistributionMarkup('execution','Estilos de execução','Quantidade de exercícios ativos por tipo de execução.');
  else if(activeSummaryFilter==='grip') content.innerHTML=summaryDistributionMarkup('grip','Distribuição de pegadas','Quantidade de exercícios ativos por estilo de pegada.');
  else content.innerHTML=summaryLoadsMarkup();
  setupStyledSelects();
  requestAnimationFrame(updateSummaryScrollIndicator);
}

function openSummaryPage(restoring=false){
  if(!document.getElementById('weeklyEvolutionPage').hidden)closeWeeklyEvolution();
  const page=document.getElementById('summaryPage');
  if(!page) return;
  page.hidden=false;
  if(!restoring){activeSummaryFilter='days';summaryLoadGroupIndex='0';}
  renderSummaryPage();
  if(!restoring) page.scrollTop=0;
  document.body.classList.add('summary-page-open');
  if(!restoring) persistUiState();
}

function closeSummaryPage(){
  const page=document.getElementById('summaryPage');
  if(page) page.hidden=true;
  document.body.classList.remove('summary-page-open');
  persistUiState();
}


function closeHeaderMenu(){
  const menu=document.getElementById('headerMenu');
  const trigger=document.getElementById('headerMenuTrigger');
  if(menu) menu.hidden=true;
  document.documentElement.classList.remove('header-menu-scroll-locked');
  if(trigger){
    trigger.classList.remove('menu-open');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label','Abrir menu');
  }
}
function toggleHeaderMenu(){
  const menu=document.getElementById('headerMenu');
  const trigger=document.getElementById('headerMenuTrigger');
  if(!menu || !trigger) return;
  const opening=menu.hidden;
  if(opening)futureRefreshMenu();
  menu.hidden=!opening;
  document.documentElement.classList.toggle('header-menu-scroll-locked',opening);
  trigger.classList.toggle('menu-open',opening);
  trigger.setAttribute('aria-expanded',String(opening));
  trigger.setAttribute('aria-label',opening?'Fechar menu':'Abrir menu');
}
document.getElementById('headerMenuTrigger')?.addEventListener('click',toggleHeaderMenu);
// Preferência visual independente da ficha e do histórico.
(function(){
  const menu=document.getElementById('headerMenu');
  const toggle=document.getElementById('menuDescriptionsToggle');
  if(!menu||!toggle)return;
  const key='meuTreinoMenuDescriptionsExpanded';
  let expanded=false;
  try{expanded=localStorage.getItem(key)==='1';}catch(_){}
  function apply(){
    menu.classList.toggle('menu-descriptions-expanded',expanded);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.setAttribute('aria-label',expanded?'Recolher descrições':'Expandir descrições');
    toggle.title=expanded?'Recolher descrições':'Expandir descrições';
    menu.querySelectorAll('.menu-item-description').forEach(el=>{el.hidden=!expanded;});
  }
  function fit(){
    if(menu.hidden)return;
    const viewport=window.visualViewport;
    const bottom=viewport?viewport.offsetTop+viewport.height:window.innerHeight;
    const available=Math.max(0,Math.floor(bottom-menu.getBoundingClientRect().top-8));
    menu.style.setProperty('--menu-available-height',available+'px');
  }
  toggle.addEventListener('click',()=>{expanded=!expanded;apply();try{localStorage.setItem(key,expanded?'1':'0');}catch(_){}fit();});
  document.getElementById('headerMenuTrigger')?.addEventListener('click',fit);
  window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  apply();
})();
// O menu é uma camada de interação: o conteúdo atrás não recebe gestos.
function headerMenuOutside(event){
  const menu=document.getElementById('headerMenu'),trigger=document.getElementById('headerMenuTrigger');
  return !!menu&&!menu.hidden&&!menu.contains(event.target)&&!trigger?.contains(event.target);
}
function blockHeaderMenuBackground(event){
  if(!headerMenuOutside(event))return;
  if(event.cancelable&&['touchmove','wheel'].includes(event.type))event.preventDefault();
  event.stopImmediatePropagation();
}
for(const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove','touchend','wheel']){
  document.addEventListener(type,blockHeaderMenuBackground,{capture:true,passive:false});
}
document.addEventListener('click',event=>{
  if(headerMenuOutside(event)){event.preventDefault();event.stopImmediatePropagation();closeHeaderMenu();}
},true);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape') closeHeaderMenu();
});
window.addEventListener('beforeunload',()=>{
  try{state.selectedDay=day;save();persistUiState();}catch(_){}
});
window.addEventListener('pagehide',()=>{try{save();persistUiState();}catch(_){}});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){try{save();persistUiState();}catch(_){}}
});
let uiScrollSavePending=false;
window.addEventListener('scroll',()=>{
  if(uiScrollSavePending)return;
  uiScrollSavePending=true;
  requestAnimationFrame(()=>{uiScrollSavePending=false;persistUiState();});
},{passive:true});
document.getElementById('summaryPage')?.addEventListener('scroll',persistUiState,{passive:true});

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
(function openTodayWorkoutOnStartup(){
  const ui=readUiState(),mode=state.buildMode?'build':state.editRollback?'edit':null;
  const savedDraftDay=ui.draftMode===mode&&ui.draftId===state.trainingLibrary?.current?.id&&days.includes(ui.selectedDay)?ui.selectedDay:state.selectedDay;
  setResumeWorkoutDay(hasWorkoutInProgress()&&days.includes(state.selectedDay)?state.selectedDay:pendingFichaNavigation()&&days.includes(savedDraftDay)?savedDraftDay:calendarWorkoutDay());
  window.scrollTo(0,0);
  persistUiState();
})();
// Ao voltar de segundo plano, mantém o dia em edição/construção; nos demais casos, dia do calendário.
let workoutWasHidden=document.hidden;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){workoutWasHidden=true;closeHeaderMenu();return;}
  if(!workoutWasHidden)return;workoutWasHidden=false;
  if(!hasWorkoutInProgress()&&!state.buildMode&&!state.editRollback&&!unsaved110&&!tabConflict&&!workoutStorageReadBlocked){setResumeWorkoutDay(calendarWorkoutDay());persistUiState();}
});
window.addEventListener('pageshow',event=>{
  if(event.persisted&&!hasWorkoutInProgress()&&!state.buildMode&&!state.editRollback&&!unsaved110&&!tabConflict&&!workoutStorageReadBlocked){setResumeWorkoutDay(calendarWorkoutDay());persistUiState();}
});
bindExerciseDrag();
window.addEventListener('pageshow',()=>{
  if(typeof renderWorkoutButtons==='function') renderWorkoutButtons();
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && typeof renderWorkoutButtons==='function') renderWorkoutButtons();
});

