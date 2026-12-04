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

// Structural operations are valid only in a protected ficha draft.
function assertFichaStructure(x,targetDay,index){
 if(!days.includes(targetDay)||!(x.buildMode||x.editRollback)||Object.values(x.sessions||{}).some(s=>isWorkoutOpenStatus(s?.status)||actionDeadline(s)>Date.now()))throw Error('Ficha indisponível');
 const e=x.workouts[targetDay]?.[index];if(!Number.isInteger(index)||!e)throw Error('Exercício indisponível');
 return e;
}
function prepareFichaReplace(x,targetDay,index,masterId){
 assertFichaStructure(x,targetDay,index);
 const master=x.exerciseCatalog.find(e=>e.id===masterId);
 const selected=master&&x.buildMode?(cardDrafts120(x).find(e=>e.id===master.id)||master):master;
 if(!selected||Object.values(x.workouts).flat().some(e=>sameExercise(e,selected)))throw Error('Exercício já vinculado ou indisponível');
 x.workouts[targetDay][index]=structuredClone(selected);
 if(isAerobicExercise(selected,x))x.workouts[targetDay][index].type='aerobico';
 weekData(x)[targetDay+'_'+index]=[];
 return x;
}
function prepareFichaSwap(x,targetDay,targetIndex,sourceDay,sourceIndex){
 const target=assertFichaStructure(x,targetDay,targetIndex),source=assertFichaStructure(x,sourceDay,sourceIndex);
 if(targetDay===sourceDay||duplicateLinks(x.workouts).length)throw Error('Troca indisponível');
 x.workouts[targetDay][targetIndex]=structuredClone(source);
 x.workouts[sourceDay][sourceIndex]=structuredClone(target);
 const checks=weekData(x);delete checks[targetDay+'_'+targetIndex];delete checks[sourceDay+'_'+sourceIndex];
 return x;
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
  if(globalThis.MeuTreinoWorkoutUI?.route('fichaStructure',{action:'swap',targetDay,index:targetIndex,sourceDay,sourceIndex,confirmed:true,selectedDay:day},()=>closeReplaceModal(),'Exercícios trocados entre treinos'))return;
  recordUndo('Exercícios trocados entre treinos');
  prepareFichaSwap(state,targetDay,targetIndex,sourceDay,sourceIndex);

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

  if(globalThis.MeuTreinoWorkoutUI?.route('fichaStructure',{action:'replace',targetDay:day,index:i,exerciseId:master.id,confirmed:true,selectedDay:day},()=>closeReplaceModal(),'Exercício substituído'))return;
  recordUndo('Exercício substituído');
  prepareFichaReplace(state,day,i,master.id);
  closeReplaceModal();
  save();
  render();
}

