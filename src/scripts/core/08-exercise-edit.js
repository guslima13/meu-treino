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

// Limite compartilhado pela digitação e pelos botões; a origem do teto é
// definida pelo chamador para manter a compatibilidade com séries legadas.
function boundedExerciseSetCount139(value,reference){
  return Math.max(1,Math.min(Math.max(5,Number(reference)||1),Math.trunc(Number(value)||1)));
}
function minimumCardSets151(source,targetDay,index){
 const session=source.sessions?.[targetDay];
 if(!isWorkoutOpenStatus(session?.status)&&actionDeadline(session)<=Date.now())return 1;
 const marks=source.weeklyChecks?.[session.week||weekKey()]?.[targetDay+'_'+index]||[];
 const recorded=session.performedLoads?.[source.workouts?.[targetDay]?.[index]?.id]||{};
 return Math.max(1,...marks.map((done,j)=>done===true?j+1:1),...Object.keys(recorded).filter(k=>/^\d+$/.test(k)).map(k=>Number(k)+1));
}
function formMinimumSets151(){return !catalogEditing&&editIndex!==null?minimumCardSets151(state,day,editIndex):1;}
function applyExerciseSetFields139(loads,count,writeValue=true){
  count=Math.max(formMinimumSets151(),count);
  if(writeValue) fSets.value=count;
  // Mantém as cargas existentes; novas séries recebem campos vazios.
  renderLoadFields(loads,count);
  document.getElementById('decreaseSetsBtn').disabled=count<=formMinimumSets151();
  document.getElementById('increaseSetsBtn').disabled=count>=5;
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

function preserveExerciseDropdownValues(exercise,source=state){
  if(!exercise) return;
  source.catalogs=source.catalogs||{muscle:[],equipment:[],execution:[],grip:[]};
  ['muscle','equipment','execution','grip'].forEach(category=>{
    source.catalogs[category]=Array.isArray(source.catalogs[category])?source.catalogs[category]:[];
    const value=String(exercise[category]??'').trim();
    if(!value || value==='-') return;
    const key=comparisonKey(value);
    if(!source.catalogs[category].some(item=>comparisonKey(item)===key)){
      source.catalogs[category].push(value);
    }
  });
}

function upsertExerciseCatalog(exercise,oldExercise=null,source=state){
 const copy=structuredClone(exercise);copy.id=oldExercise?.id||copy.id||identityForNew(copy,source);
 const index=source.exerciseCatalog.findIndex(e=>e.id===copy.id||oldExercise&&exerciseVariationSignature(e)===exerciseVariationSignature(oldExercise));
 if(index>=0){markExerciseEditedIfChanged(source,oldExercise||source.exerciseCatalog[index],copy);source.exerciseCatalog[index]=copy;}else source.exerciseCatalog.push(copy);exercise.id=copy.id;preserveExerciseDropdownValues(copy,source);return true;
}

function prepareCatalogExerciseEdit(x,id,input){
 const old=x.exerciseCatalog.find(e=>e.id===id);
 if(!old||!input||input.id!==id||!String(input.name||'').trim()||!Number.isInteger(input.sets)||input.sets<1||input.sets>Math.max(5,Number(old.sets)||1)||!Array.isArray(input.loads)||input.loads.length>input.sets||input.loads.some(v=>String(v).trim()&&!validUnitValue123(v,exerciseUnit123(input,x))))throw Error('Exercício inválido');
 const e={...structuredClone(input),id:old.id};
 const linked=Object.values(x.workouts).flat().some(v=>sameExercise(v,old));
 if(linked&&catalogProtected(x)&&(e.name!==old.name||e.sets!==Number(old.sets)||e.note!==(old.note||'')||exerciseVariationSignature(e)!==exerciseVariationSignature(old)))throw Error('Treino protegido');
 const candidates=[...(x.exerciseCatalog||[]),...Object.values(x.workouts).flat(),...cardDrafts120(x)];
 const conflict=registrationConflictIn(candidates,e,old);if(conflict||muscleCorrectionNameConflict(e,old,candidates))throw Error('Variação incompatível: '+(conflict||'muscle'));
 const countChanged=Number(old.sets)!==Number(e.sets),noteChanged=String(old.note||'')!==String(e.note||'');
 const loadChanged=j=>isAerobicExercise(old,x)!==isAerobicExercise(e,x)||String(old.loads?.[j]??'')!==String(e.loads?.[j]??'');
 preserveExerciseDropdownValues(old,x);upsertExerciseCatalog(e,old,x);
 for(const d of days)(x.workouts[d]||[]).forEach((item,i)=>{if(sameExercise(item,old)){const previous=Number(item.sets)||1;for(const k of ['id','name','muscle','equipment','execution','grip'])if(!Array.isArray((x.editRollback||x.buildRollback)?.cardCatalogDrafts)||!eq(old[k],e[k]))item[k]=e[k];if(noteChanged)item.note=e.note;if(countChanged)item.sets=e.sets;const len=Number(item.sets)||1;item.loads=Array.from({length:len},(_,j)=>isAerobicExercise(item,x)!==isAerobicExercise(e,x)?item.loads?.[j]??'':loadChanged(j)||j>=previous?e.loads?.[j]??'':item.loads?.[j]??'');if(previous!==Number(item.sets)){const data=weekData(x),key=d+'_'+i;if(Array.isArray(data[key]))data[key]=Array.from({length:item.sets},(_,j)=>data[key][j]===true);}}});
 return x;
}
function updateCanonicalExerciseFromAdd(selectedVariant,updatedExercise){
 if(!selectedVariant||!updatedExercise)return false;
 try{prepareCatalogExerciseEdit(state,selectedVariant.id,updatedExercise);return true;}catch(e){if(e.message.startsWith('Variação incompatível: '))variationCollision(e.message.slice(22));else showCatalogNotice('Editar exercício',e.message);return false;}
}

function getCatalogValues(category,includeDash=false,source=state){
  const unique=new Map();
  const add=value=>{
    const item=String(value??'').trim();
    if(!item || (item==='-' && !includeDash)) return;
    const key=comparisonKey(item);
    if(!unique.has(key)) unique.set(key,item);
  };
  (source.catalogs?.[category]||[]).forEach(add);
  Object.values(source.workouts||{}).flat().forEach(ex=>{if(!libraryMissing(ex,source).includes(category))add(ex?.[category]);});
  (source.exerciseCatalog||[]).forEach(ex=>add(ex?.[category]));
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
 const editingCard=editIndex!==null&&!catalogEditing;const loadsOnly=editingCard&&!structuralEditAllowed();
 for(const field of [fName,fMuscle,fEquipment,fEquipmentEdit,fExecution,fGrip]){field.disabled=blocked||(editingCard&&(field===fName||!structuralEditAllowed()));field.setAttribute('aria-disabled',String(field.disabled));if(field.tagName==='SELECT')refreshStyledSelect(field);}
 fDay.disabled=!!catalogEditing||editIndex===null||!structuralEditAllowed();if(fDay.disabled)fDay.value=catalogEditing?findExerciseWorkoutDay(catalogEditing):editIndex===null?(buildAddDay||findExerciseWorkoutDay(source)):day;refreshStyledSelect(fDay);syncEditDayButton();
 fNameSelect.disabled=false;refreshStyledSelect(fNameSelect);fSets.disabled=blocked&&!editingCard;
 fSets.min=String(formMinimumSets151());
 document.getElementById('decreaseSetsBtn').disabled=fSets.disabled||Number(fSets.value)<=formMinimumSets151();document.getElementById('increaseSetsBtn').disabled=fSets.disabled||Number(fSets.value)>=5;
 fNote.disabled=blocked||loadsOnly;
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

// Modern construction/editing drafts keep changes separate from the master catalog.
function prepareFichaCard(source,targetDay,input,{adding=false,index=null}={}){
 if(!days.includes(targetDay)||!Array.isArray((source.editRollback||source.buildRollback)?.cardCatalogDrafts)||Object.values(source.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status)||actionDeadline(s)>Date.now()))throw Error('Ficha indisponível para edição');
 const list=source.workouts[targetDay],old=adding?source.exerciseCatalog.find(e=>e.id===input.id):list[index];
 if(!old||old.id!==input.id||!Number.isInteger(input.sets)||input.sets<1||input.sets>Math.max(5,Number(old.sets)||1)||!Array.isArray(input.loads)||input.loads.length>input.sets||input.loads.some(v=>String(v).trim()&&!validUnitValue123(v,exerciseUnit123(input,source))))throw Error('Exercício inválido');
 if(adding&&Object.values(source.workouts).flat().some(e=>sameExercise(e,old)))throw Error('Exercício já vinculado');
 if(adding&&['muscle','equipment','execution'].some(k=>exerciseAttributeKey(old,k)!==exerciseAttributeKey(input,k)))throw Error('Atributos exigem nova variação');
 const candidates=[...(source.exerciseCatalog||[]),...Object.values(source.workouts).flat(),...cardDrafts120(source)];
 if(registrationConflictIn(candidates,input,old)||muscleCorrectionNameConflict(input,old,candidates))throw Error('Variação incompatível');
 const e=structuredClone(input);
 if(adding){stageCard120(source,e,old,true);list.push(e);}
 else{
  list[index]=e;stageCard120(source,e,old);
  const data=(source.weeklyChecks||={})[weekKey()]||={},k=targetDay+'_'+index;
  if(Array.isArray(data[k]))data[k]=Array.from({length:e.sets},(_,j)=>data[k][j]===true);
  for(const d of days)(source.workouts[d]||[]).forEach(other=>{if(other!==e&&sameExercise(other,old))for(const key of ['id','name','muscle','equipment','execution','grip'])other[key]=e[key];});
 }
 return source;
}

// Atomic edits to planned series and loads; never change completed records,
// performedLoads, catalog defaults, notes or identity.
function prepareFichaLoads151(source,targetDay,index,input){
 const old=source.workouts?.[targetDay]?.[index],count=input?.sets;
 if(!old||!Number.isInteger(index)||!input||input.id!==old.id||source.buildMode||source.editRollback||source.buildRollback||!Number.isInteger(count)||count<1||count>Math.max(5,Number(old.sets)||1)||!Array.isArray(input.loads)||input.loads.length!==count||input.loads.some(v=>typeof v!=='string'||v.trim()&&!validUnitValue123(v,exerciseUnit123(old,source))))throw Error('Séries ou cargas inválidas');
 const session=source.sessions?.[targetDay];
 if(isWorkoutOpenStatus(session?.status)&&Date.now()>=+workoutDeadline(session))throw Error('Treino indisponível');
 if(count<minimumCardSets151(source,targetDay,index))throw Error('Não é possível retirar uma série já realizada. Desmarque-a antes, se necessário.');
 const next=Array.from({length:count},(_,j)=>{const prior=String(old.loads?.[j]??'');const value=input.loads[j];return value===prior?old.loads?.[j]??'':value;});
 if(count===Number(old.sets)&&eq(next,old.loads||[]))return false;
 // In-flight/reopenable session uses its original week. Never touch past
 // weekly data for ordinary plan changes; finalized history stays immutable.
 const live=isWorkoutOpenStatus(session?.status)||actionDeadline(session)>Date.now();
 const wk=live?(session.week||weekKey()):weekKey(),data=source.weeklyChecks?.[wk],k=targetDay+'_'+index;
 if(Array.isArray(data?.[k])&&count!==Number(old.sets)){
  if(live||session?.status!=='finished')data[k]=Array.from({length:count},(_,j)=>data[k][j]===true);
 }
 old.sets=count;old.loads=next;return true;
}

function saveExercise(ev){
 ev.preventDefault();if(!validateDurationFields())return;if(catalogEditing){saveSharedCatalogExercise();return;}
 const old=formOriginal();if(!old)return;
 const adding=editIndex===null;
 if(!adding&&!structuralEditAllowed()){
  const e={id:old.id,sets:Number(fSets.value),loads:readLoadFields()};
  const done=()=>{hideUndo();closeModal();auditRenderNavigation();};
  if(globalThis.MeuTreinoWorkoutUI?.active){globalThis.MeuTreinoWorkoutUI.route('editCard',{targetDay:day,destination:day,exercise:e,index:editIndex,confirmed:true,selectedDay:day},done);return;}
  try{if(prepareFichaLoads151(state,day,editIndex,e)!==false&&!save('card'))return;done();}catch(err){showCatalogNotice('Editar exercício',err.message);}return;
 }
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
 if(globalThis.MeuTreinoWorkoutUI?.active){
  if(Array.isArray((state.editRollback||state.buildRollback)?.cardCatalogDrafts)){
   globalThis.MeuTreinoWorkoutUI.route('editCard',{targetDay:adding?buildAddDay:day,destination:adding?buildAddDay:fDay.value,exercise:e,adding,index:editIndex,confirmed:true,selectedDay:day},()=>{hideUndo();closeModal();renderAllCatalogLists();refreshAllStyledSelects();renderEquipmentOptions();auditRenderNavigation();});
  }else showCatalogNotice('Editar exercício','Operação ainda não disponível neste ambiente de auditoria.');
  return;
 }
 hideUndo();
 if(Array.isArray((state.editRollback||state.buildRollback)?.cardCatalogDrafts)&&(adding||fDay.value===day)){try{prepareFichaCard(state,adding?buildAddDay:day,e,{adding,index:editIndex});}catch(err){showCatalogNotice('Editar exercício',err.message);return;}}
 else if(adding){if(!stageCard120(state,e,old,true))upsertExerciseCatalog(e,old);state.workouts[buildAddDay].push(structuredClone(e));}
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

