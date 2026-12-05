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
  if(newExercisePickerSignatures.has(signature)&&globalThis.MeuTreinoWorkoutUI?.route('clearCatalogMarker',{signature,selectedDay:day},()=>renderExerciseCatalogList()))return;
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
// Register a variation on a candidate without mutating the interface or global state.
function prepareCatalogRegistration(x,input){
 const variation={name:String(input.name??'').trim(),muscle:normalizeVariationValue(input.muscle),equipment:normalizeVariationValue(input.equipment),execution:normalizeVariationValue(input.execution),grip:normalizeVariationValue(input.grip),sets:4,loads:[],note:''};
 if(!variation.name)throw Error('Nome obrigatório');
 const conflict=registrationConflictIn([...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat(),...cardDrafts120(x)],variation);
 if(conflict)throw Error('Variação incompatível: '+conflict);
 x.exerciseCatalog=Array.isArray(x.exerciseCatalog)?x.exerciseCatalog:[];
 variation.id=identityForNew(variation,x);x.exerciseCatalog.push(variation);
 const markers=new Set(x.newExercisePickerSignatures||[]);
 markers.add(exerciseVariationSignature(variation));x.newExercisePickerSignatures=[...markers];
 preserveExerciseDropdownValues(variation,x);
 return variation;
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
    if(globalThis.MeuTreinoWorkoutUI?.route('renameCatalogExercise',{signature:pendingExerciseRename.signature,newName:pendingExerciseRename.newName,variation,confirmed:true,selectedDay:day},()=>{pendingExerciseRename=null;closeExerciseVariation();auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${variation.name}" com atributos atualizados.`;}))return;
    hideUndo();
    prepareCatalogExerciseRename(state,pendingExerciseRename.signature,pendingExerciseRename.newName,variation);
    pendingExerciseRename=null;closeExerciseVariation();save();renderAllCatalogLists();refreshAllStyledSelects();render();
    document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${variation.name}" com atributos atualizados.`;return;
  }
  const conflict=registrationConflictIn(registrationCandidates(),variation);
  if(conflict==='muscle'){requestDistinctExerciseName(variation,null,name=>{pendingExerciseVariationName=name;saveExerciseVariation();});return;}
  if(conflict){variationCollision(conflict);return;}
  const registeredName=pendingExerciseVariationName;
  if(globalThis.MeuTreinoWorkoutUI?.route('registerExercise',{exercise:variation,selectedDay:day},()=>{const search=document.getElementById('exerciseCatalogSearch');if(search)search.value='';auditRefreshCatalog();document.getElementById('newExercise').value='';document.getElementById('catalogFeedback').textContent=existing.length?`Variação de "${registeredName}" cadastrada com sucesso.`:`Exercício "${registeredName}" cadastrado com sucesso.`;closeExerciseVariation();}))return;
  hideUndo();
  state.newExercisePickerSignatures=[...newExercisePickerSignatures];
  const registered=prepareCatalogRegistration(state,variation);
  markNewExerciseForPicker(registered);
  if(!save())return;
  const search=document.getElementById('exerciseCatalogSearch'); if(search) search.value='';
  renderAllCatalogLists();
  refreshAllStyledSelects();
  document.getElementById('newExercise').value='';
  document.getElementById('catalogFeedback').textContent=existing.length?`Variação de "${pendingExerciseVariationName}" cadastrada com sucesso.`:`Exercício "${pendingExerciseVariationName}" cadastrado com sucesso.`;
  closeExerciseVariation();
}

function auditRefreshCatalog(){renderAllCatalogLists();refreshAllStyledSelects();auditRenderNavigation();}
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
  const message=`${catalogLabels[pending.category]} ${['execution','grip'].includes(pending.category)?'substituída e excluída':'substituído e excluído'} do cadastro`;
  if(globalThis.MeuTreinoWorkoutUI?.route('catalogAttribute',{action:'delete',category:pending.category,value:pending.value,replacements:Object.fromEntries(replacements),confirmed:true,selectedDay:day},()=>{closeCatalogDependencyDialog();auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`Opção "${pending.value}" excluída com sucesso.`;},message))return;
  recordUndo(message);
  const category=pending.category,value=pending.value;
  prepareCatalogAttributeDelete(state,category,value,Object.fromEntries(replacements));
  closeCatalogDependencyDialog();
  if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`Opção "${value}" excluída com sucesso.`;
}
function prepareCatalogAttributeDelete(x,category,value,replacements={}){
 assertCatalogCategory(category);const normalized=comparisonKey(value);
 if(!normalized||!getCatalogValues(category,false,x).some(v=>comparisonKey(v)===normalized))throw Error('Atributo indisponível');
 const linked=e=>comparisonKey(e[category])===normalized;
 if([...protectedRollbackExercises110(x),...cardDrafts120(x)].some(linked)||catalogProtected(x)&&Object.values(x.workouts).flat().some(linked))throw Error('Atributo protegido');
 const items=[...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat()];
 const allowed=getCatalogValues(category,true,x).filter(v=>comparisonKey(v)!==normalized);
 for(const e of items.filter(linked)){const v=replacements[exerciseVariationSignature(e)];if(!v||!allowed.some(a=>comparisonKey(a)===comparisonKey(v)))throw Error('Substituição necessária');}
 const proposed=e=>linked(e)?{...e,[category]:replacements[exerciseVariationSignature(e)]}:e;
 assertCatalogTransform(x,proposed);
 for(const e of x.exerciseCatalog||[])markExerciseEditedIfChanged(x,e,proposed(e));
 for(const e of items){if(!linked(e))continue;const v=replacements[exerciseVariationSignature(e)];if(category==='muscle')reclassifyExercise123(e,v,x);else e[category]=v;}
 forgetCatalogEdited(x,category,normalized);x.catalogs[category]=(x.catalogs[category]||[]).filter(v=>comparisonKey(v)!==normalized);
 return x;
}

function performDeleteCatalogValue(category,value,skipUndo=false){
  if(protectedAttr110(category,value))return;
  if(!catalogLabels[category]) return;
  const normalized=comparisonKey(value);
  if(!normalized) return;
  if(workoutEditProtected()&&Object.values(state.workouts).flat().some(e=>comparisonKey(e[category])===normalized)){ruleBusy();return;}
  const message=`${catalogLabels[category]} ${['execution','grip'].includes(category)?'excluída':'excluído'} do cadastro`;
  if(globalThis.MeuTreinoWorkoutUI?.route('catalogAttribute',{action:'delete',category,value,confirmed:true,selectedDay:day},()=>{auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`Opção "${value}" excluída com sucesso.`;},skipUndo?null:message))return;
  if(!skipUndo) recordUndo(message);
  prepareCatalogAttributeDelete(state,category,value);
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
function catalogProtected(x){return Object.values(x.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status)||actionDeadline(s)>Date.now());}
function assertCatalogCategory(category){if(!['muscle','equipment','execution','grip'].includes(category))throw Error('Categoria inválida');}
function assertCatalogTransform(x,transform){
 const list=x.exerciseCatalog||[],effective=effectiveCatalog120(x);
 const conflict=registrationChangeConflict(list,list.map(transform))||registrationChangeConflict(effective,effective.map(transform));
 if(conflict)throw Error('Variação incompatível: '+conflict);
 if(catalogProtected(x)&&Object.values(x.workouts).flat().some(e=>exerciseVariationSignature(transform(e))!==exerciseVariationSignature(e)))throw Error('Treino protegido');
}
function prepareCatalogAttributeEdit(x,category,oldValue,newValue,newUnit=null){
 assertCatalogCategory(category);newValue=String(newValue??'').trim();
 if(!newValue||!getCatalogValues(category,false,x).some(v=>comparisonKey(v)===comparisonKey(oldValue)))throw Error('Atributo indisponível');
 if(catalogProtected(x)&&Object.values(x.workouts).flat().some(e=>comparisonKey(e[category])===comparisonKey(oldValue)))throw Error('Treino protegido');
 const oldUnit=category==='muscle'?categoryUnit123(oldValue,x):null,unitChanged=category==='muscle'&&oldUnit!==newUnit;
 if(category==='muscle'&&(!validMeasureType123(newUnit)||(comparisonKey(newValue)!==comparisonKey(oldValue)&&reservedCategory123(x,newValue))))throw Error('Tipo ou nome incompatível');
 if(unitChanged&&(catalogProtected(x)||x.buildMode||x.editRollback))throw Error('Alteração de tipo indisponível');
 if(getCatalogValues(category,false,x).some(v=>comparisonKey(v)===comparisonKey(newValue)&&comparisonKey(v)!==comparisonKey(oldValue)))throw Error('Atributo duplicado');
 assertCatalogTransform(x,e=>comparisonKey(e[category])===comparisonKey(oldValue)?{...e,[category]:newValue}:e);
  if(oldValue!==newValue){forgetCatalogEdited(x,category,comparisonKey(oldValue));markCatalogEdited(x,category,comparisonKey(newValue));for(const ex of x.exerciseCatalog||[])if(comparisonKey(ex[category])===comparisonKey(oldValue))markExerciseEditedIfChanged(x,ex,{...ex,[category]:newValue});}
  x.catalogs[category]=(x.catalogs[category]||[]).map(v=>comparisonKey(v)===comparisonKey(oldValue)?newValue:v);
  [...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat()].forEach(ex=>{if(comparisonKey(ex?.[category])===comparisonKey(oldValue))ex[category]=newValue;});
  renameAttribute110(x,category,oldValue,newValue);
  if(unitChanged)changeMuscleUnit123(x,newValue,newUnit);
  if(category==='equipment'&&x.equipmentPrepositions){const oldKey=Object.keys(x.equipmentPrepositions).find(k=>comparisonKey(k)===comparisonKey(oldValue));if(oldKey){x.equipmentPrepositions[newValue]=x.equipmentPrepositions[oldKey];delete x.equipmentPrepositions[oldKey];}}

 return x;
}

function saveCatalogEdit(confirmed=false){
  if(!pendingCatalogEdit)return;
  if(pendingCatalogEdit.creating){
   const name=document.getElementById('catalogEditInput').value.trim(),unit=document.getElementById('catalogEditUnit123').value;
   if(!name){showCatalogNotice('Nome obrigatório','Digite um nome para continuar.');return;}
   if(!validMeasureType123(unit)){showCatalogNotice('Tipo de registro obrigatório','Selecione KG, Tempo ou KG + Texto.');return;}
   if(getCatalogValues('muscle',true).some(v=>comparisonKey(v)===comparisonKey(name))){showCatalogNotice('Opção já cadastrada','Já existe um grupo muscular com esse nome.');return;}
   if(finishAddCatalogValue('muscle',name,unit,null,closeCatalogEdit))closeCatalogEdit();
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
  if(globalThis.MeuTreinoWorkoutUI?.route('catalogAttribute',{action:'edit',category,value:oldValue,newValue,unit:newUnit,confirmed:true,selectedDay:day},()=>{closeCatalogEdit();auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`${catalogLabels[category]} ${['execution','grip'].includes(category)?'atualizada':'atualizado'} para "${newValue}".`;}))return;
  hideUndo();
  prepareCatalogAttributeEdit(state,category,oldValue,newValue,newUnit);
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
 if(globalThis.MeuTreinoWorkoutUI?.route('editCatalogExercise',{id:old.id,exercise:e,confirmed:true,selectedDay:day},()=>{closeModal();auditRefreshCatalog();renderEquipmentOptions();}))return;
 hideUndo();preserveExerciseDropdownValues(old);
 if(!updateCanonicalExerciseFromAdd(old,e))return;
 if(!save('direct-exercise'))return;closeModal();renderAllCatalogLists();refreshAllStyledSelects();renderEquipmentOptions();render();
}
function prepareCatalogExerciseRename(x,signature,newName,variation=null){
 const original=x.exerciseCatalog.find(e=>exerciseVariationSignature(e)===signature);
 newName=String(newName??'').trim();
 if(!original||!newName)throw Error('Exercício indisponível');
 if(catalogProtected(x)&&Object.values(x.workouts).flat().some(e=>exerciseVariationSignature(e)===signature))throw Error('Treino protegido');
 const next=variation?{...original,name:newName,muscle:variation.muscle,equipment:variation.equipment,execution:variation.execution,grip:variation.grip}:{...original,name:newName};
 const candidates=[...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat(),...cardDrafts120(x)];
 if(registrationConflictIn(candidates,next,original))throw Error('Variação incompatível');
 if(!variation&&candidates.some(e=>comparisonKey(e.name)===comparisonKey(newName)&&exerciseVariationSignature(e)!==signature))throw Error('Confirmação de variação necessária');
 for(const e of x.exerciseCatalog||[])if(exerciseVariationSignature(e)===signature)markExerciseEditedIfChanged(x,e,{...e,...next});
 for(const e of [...(x.exerciseCatalog||[]),...Object.values(x.workouts||{}).flat()])if(exerciseVariationSignature(e)===signature){
  if(variation){reclassifyExercise123(e,next.muscle,x);Object.assign(e,{equipment:next.equipment,execution:next.execution,grip:next.grip});}
  e.name=newName;
 }
 return x;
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
  if(globalThis.MeuTreinoWorkoutUI?.route('renameCatalogExercise',{signature:pendingExerciseRename.signature,newName,confirmed:true,selectedDay:day},()=>{closeCatalogEdit();pendingExerciseRename=null;auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${newName}".`;}))return true;
  hideUndo();
  prepareCatalogExerciseRename(state,pendingExerciseRename.signature,newName);
  closeCatalogEdit();pendingExerciseRename=null;if(!save())return;renderAllCatalogLists();refreshAllStyledSelects();render();
  document.getElementById('catalogFeedback').textContent=`Exercício renomeado para "${newName}".`;return true;
}
function shiftChecksForDayAfterDelete(dayName,index,source=state){
 const data=weekData(source);const next={};Object.keys(data).forEach(key=>{if(!key.startsWith(dayName+'_')){next[key]=data[key];return;}const n=Number(key.slice(dayName.length+1));if(!Number.isInteger(n)||n<index)next[key]=data[key];else if(n>index)next[dayName+'_'+(n-1)]=data[key];});source.weeklyChecks[weekKey()]=next;
}
function deleteExerciseFromGlobalCatalog(indexValue){
  const variants=getAllExerciseVariants();
  const index=Number(indexValue);
  const exercise=Number.isInteger(index)?variants[index]:null;
  if(!exercise) return;
  const label=getExerciseDisplayNames(variants)[index];
  requestCatalogDelete('exercise',{signature:exerciseVariationSignature(exercise),label});
}
// A catalog entry can be deleted only if not linked to the current or recoverable ficha.
function prepareCatalogDelete(x,signature){
 const master=x.exerciseCatalog.find(e=>exerciseVariationSignature(e)===signature);
 if(!master)throw Error('Exercício indisponível');
 const matches=e=>exerciseVariationSignature(e)===signature||e.id===master.id;
 if(Object.values(x.workouts).flat().some(matches)||protectedRollbackExercises110(x).some(matches))throw Error('Exercício vinculado à ficha');
 x.exerciseCatalog.filter(e=>exerciseVariationSignature(e)===signature).forEach(e=>{preserveExerciseDropdownValues(e,x);forgetCatalogEdited(x,'exercise',e.id);(x.exerciseIdentity.retired||={})[exerciseVariationSignature(e)]=e.id;});
 x.exerciseCatalog=x.exerciseCatalog.filter(e=>exerciseVariationSignature(e)!==signature);
 x.newExercisePickerSignatures=(x.newExercisePickerSignatures||[]).filter(s=>s!==signature);
 return x;
}

function performDeleteExerciseFromGlobalCatalog(signature,label){
  if(!signature || ruleLinkedNotice(signature)) return;
  const master=state.exerciseCatalog.find(e=>exerciseVariationSignature(e)===signature);if(master&&Object.values(state.workouts).flat().some(e=>e.id===master.id)){showCatalogNotice('Excluir exercício','Este exercício está vinculado à ficha atual. Retire-o da ficha antes de excluí-lo do cadastro.');return;}
  if(protectedRollbackExercises110().some(e=>exerciseVariationSignature(e)===signature||master&&e.id===master.id)){showCatalogNotice("Excluir exercício","Este exercício está vinculado à ficha que poderá ser restaurada. Conclua ou cancele o modo em andamento antes de excluí-lo.");return;}
  if(globalThis.MeuTreinoWorkoutUI?.route('deleteCatalogExercise',{signature,confirmed:true,selectedDay:day},()=>{auditRefreshCatalog();document.getElementById('catalogFeedback').textContent=`Exercício "${label||'variação'}" excluído com sucesso.`;},'Exercício excluído do cadastro geral'))return;
  recordUndo('Exercício excluído do cadastro geral');
  state.newExercisePickerSignatures=[...newExercisePickerSignatures];
  prepareCatalogDelete(state,signature);
  newExercisePickerSignatures.delete(signature);persistNewExercisePickerSignatures(true);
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
  const value=pendingEquipmentPrepositionValue,preposition=document.getElementById('equipmentPrepositionChoice').value;
  if(globalThis.MeuTreinoWorkoutUI?.active){finishAddCatalogValue('equipment',value,null,preposition,closeEquipmentPrepositionDialog);return;}
  state.equipmentPrepositions=state.equipmentPrepositions||{};
  state.equipmentPrepositions[value]=preposition;
  closeEquipmentPrepositionDialog();
  finishAddCatalogValue('equipment',value);
}
function prepareCatalogAttributeAdd(x,category,value,unit=null,preposition=null){
 assertCatalogCategory(category);value=String(value??'').trim();
 if(!value||getCatalogValues(category,true,x).some(v=>comparisonKey(v)===comparisonKey(value)))throw Error('Atributo inválido ou duplicado');
 if(category==='muscle'&&(!validMeasureType123(unit)||reservedCategory123(x,value)&&categoryUnit123(value,x)!==unit))throw Error('Tipo de registro incompatível');
 if(preposition!==null&&(category!=='equipment'||!['na','no','com'].includes(preposition)))throw Error('Preposição inválida');
 x.catalogs[category]||=[];x.catalogs[category].push(value);
 if(category==='muscle')setCategoryUnit123(x,value,unit);
 if(preposition!==null){x.equipmentPrepositions||={};x.equipmentPrepositions[value]=preposition;}
 return x;
}

function finishAddCatalogValue(category,value,selectedUnit=null,preposition=null,onCommit=null){
  const inputIds={muscle:'newMuscle',equipment:'newEquipment',execution:'newExecution',grip:'newGrip'};
  const input=document.getElementById(inputIds[category]);
  const unit=category==='muscle'?selectedUnit:null;
  if(category==='muscle'&&(!validMeasureType123(unit)||reservedCategory123(state,value)&&categoryUnit123(value,state)!==unit)){showCatalogNotice('Tipo de registro incompatível','Selecione um tipo válido. Categorias ainda presentes em fichas arquivadas devem conservar sua classificação.');return;}
  if(globalThis.MeuTreinoWorkoutUI?.route('catalogAttribute',{action:'add',category,value,unit,preposition,confirmed:true,selectedDay:day},()=>{if(input)input.value='';document.getElementById('catalogFeedback').textContent=`${catalogLabels[category]} "${value}" cadastrado com sucesso.`;auditRefreshCatalog();if(onCommit)onCommit();}))return;
  prepareCatalogAttributeAdd(state,category,value,unit);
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

