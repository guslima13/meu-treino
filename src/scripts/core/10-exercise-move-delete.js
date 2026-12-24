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

function assertFichaRemoval(x,targetDay,index){
 const e=assertFichaStructure(x,targetDay,index);
 if(x.editRollback&&!x.buildMode&&x.workouts[targetDay].length<=1)throw Error('Último exercício protegido');
 return e;
}
function prepareFichaDelete(x,targetDay,index){
 assertFichaRemoval(x,targetDay,index);
 x.workouts[targetDay].splice(index,1);shiftChecksForDayAfterDelete(targetDay,index,x);
 return x;
}
function prepareFichaMove(x,sourceDay,index,targetDay){
 const e=assertFichaRemoval(x,sourceDay,index);
 if(!days.includes(targetDay)||sourceDay===targetDay||days.some(d=>d!==sourceDay&&(x.workouts[d]||[]).some(v=>sameExercise(v,e))))throw Error('Movimentação indisponível');
 x.workouts[sourceDay].splice(index,1);shiftChecksForDayAfterDelete(sourceDay,index,x);
 const target=x.workouts[targetDay],n=target.length;target.push(e);delete weekData(x)[targetDay+'_'+n];
 return x;
}
// Reordering is a permutation, not a structural edit: no exercise, load or
// history record is added, removed or moved to a different training day.
function reorderDayProgress(checks,targetDay,length,fromIndex,toIndex){
 if(!checks)return;
 const entries=Array.from({length},(_,i)=>checks[targetDay+'_'+i]);
 const [moved]=entries.splice(fromIndex,1);entries.splice(toIndex,0,moved);
 entries.forEach((value,i)=>{
  const key=targetDay+'_'+i;
  if(value===undefined)delete checks[key];else checks[key]=value;
 });
}
function prepareFichaReorder(x,targetDay,fromIndex,toIndex){
 const list=days.includes(targetDay)?x.workouts?.[targetDay]:null;
 if(!Array.isArray(list)||!Number.isInteger(fromIndex)||!Number.isInteger(toIndex)||
    fromIndex<0||toIndex<0||fromIndex>=list.length||toIndex>=list.length)throw Error('Exercício indisponível');
 if(fromIndex===toIndex)return false;
 const session=x.sessions?.[targetDay],currentWeek=weekKey();
 const weeks=new Set([currentWeek]);
 if(isWorkoutOpenStatus(session?.status)&&session.week)weeks.add(session.week);
 for(const week of weeks)reorderDayProgress(x.weeklyChecks?.[week],targetDay,list.length,fromIndex,toIndex);
 // Cancellation of a new session restores its pre-start marks in the new order.
 reorderDayProgress(session?.preStartSnapshot?.progress,targetDay,list.length,fromIndex,toIndex);
 // A resumed/restarted workout can restore the prior finalization. Keep the
 // recovery list and its positional marks paired, without changing its record.
 const recovery=session?.actionRecovery;
 if(recovery?.workouts?.length===list.length&&recovery.workouts.every((e,i)=>e.id===list[i].id)){
  reorderDayProgress(recovery.progress,targetDay,list.length,fromIndex,toIndex);
  const [prior]=recovery.workouts.splice(fromIndex,1);recovery.workouts.splice(toIndex,0,prior);
 }
 // performedLoads is already keyed by exercise ID, and history remains immutable.
 const [e]=list.splice(fromIndex,1);list.splice(toIndex,0,e);
 return x;
}

function confirmDeleteExercise(){
  if(!structuralEditAllowed()||lastExerciseProtected()){closeDeleteDialog();return;}
  const i=pendingDeleteIndex;
  const exercise=state.workouts[day]?.[i];
  closeDeleteDialog();
  if(!exercise) return;
  if(globalThis.MeuTreinoWorkoutUI?.route('fichaStructure',{action:'delete',targetDay:day,index:i,confirmed:true,selectedDay:day},null,'Exercício excluído'))return;
  recordUndo('Exercício excluído');
  prepareFichaDelete(state,day,i);
  save();
  render();
}

function moveExerciseToPosition(fromIndex,toIndex){
  if(!canReorderExercises())return;
  const list=state.workouts[day]||[];
  if(!Number.isInteger(fromIndex)||!Number.isInteger(toIndex)||
     fromIndex<0||fromIndex>=list.length||toIndex<0||toIndex>=list.length||
     fromIndex===toIndex) return;

  const selected=day;
  const collapseEntries=list.map((_,i)=>exerciseCollapseOverrides.get(selected+'_'+i));
  const [movedCollapse]=collapseEntries.splice(fromIndex,1);collapseEntries.splice(toIndex,0,movedCollapse);
  const afterCommit=()=>{
   collapseEntries.forEach((value,i)=>{const key=selected+'_'+i;if(value===undefined)exerciseCollapseOverrides.delete(key);else exerciseCollapseOverrides.set(key,value);});
  };
  if(globalThis.MeuTreinoWorkoutUI?.route('fichaStructure',{action:'reorder',targetDay:selected,index:fromIndex,toIndex,confirmed:true,selectedDay:selected},()=>{
   afterCommit();auditRenderNavigation();
  }))return;
  hideUndo();
  prepareFichaReorder(state,selected,fromIndex,toIndex);
  if(save()){afterCommit();render();}
}

// Reordenação por pressão longa, em cards abertos ou recolhidos.
// A prévia é independente do card real e não copia controles, campos ou ícones.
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

  const floating=document.createElement('div');
  floating.className='exercise-drag-floating';
  floating.setAttribute('aria-hidden','true');
  const number=document.createElement('small');
  number.textContent=card.querySelector('.exnum')?.textContent.trim()||'';
  const title=document.createElement('strong');
  title.textContent=card.querySelector('h3')?.textContent.trim()||'';
  floating.append(number,title);
  const offsetY=Math.min(Math.max(0,startY-rect.top),36);
  floating.style.width=rect.width+'px';
  floating.style.left=rect.left+'px';
  floating.style.top=(startY-offsetY)+'px';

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
    offsetY,
    handle,scrollFrame:0,pointerY:startY
  };
}

function cancelPendingExercisePress(){
  const press=pendingExercisePress;
  if(!press) return;
  clearTimeout(press.timer);
  press.handle.classList.remove('press-pending');
  pendingExercisePress=null;
}

function canReorderExercises(){
 return days.includes(day)&&(state.workouts[day]?.length||0)>1&&!clockUnsafe110()&&!workoutStorageReadBlocked&&!storageRollbackPending&&!unsaved110&&!tabConflict;
}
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
    // Importante: não cancelar o pointerdown. Um deslize antes de 400ms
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

    drag.pointerY=event.clientY;
    updateDragPlaceholder(drag);
    if(!drag.scrollFrame)drag.scrollFrame=requestAnimationFrame(()=>scrollDrag(drag));
  }

  function updateDragPlaceholder(drag){
    const cards=[...drag.listElement.querySelectorAll(':scope > .exercise:not(.exercise-drag-source)')];
    const next=cards.find(card=>{
      const r=card.getBoundingClientRect();
      return drag.pointerY<r.top+r.height/2;
    });
    const anchor=next||drag.listElement.querySelector('.build-add-card');
    if(drag.placeholder.nextElementSibling!==anchor)drag.listElement.insertBefore(drag.placeholder,anchor);
  }

  // Permite alcançar cards fora da tela sem soltar o dedo. Só rola após a
  // pressão longa e apenas ao aproximar o ponteiro dos limites da tela.
  function scrollDrag(drag){
    drag.scrollFrame=0;
    if(activeExerciseDrag!==drag)return;
    if(!canReorderExercises()||drag.workoutDay!==day||!drag.card.isConnected){finishDrag(null,true);return;}
    const edge=80,y=drag.pointerY,viewport=window.innerHeight;
    const speed=y<edge?-Math.ceil((edge-y)/5):y>viewport-edge?Math.ceil((y-viewport+edge)/5):0;
    if(!speed)return;
    const prior=window.scrollY;
    window.scrollBy({top:Math.max(-24,Math.min(24,speed)),behavior:'instant'});
    if(window.scrollY!==prior)updateDragPlaceholder(drag);
    drag.scrollFrame=requestAnimationFrame(()=>scrollDrag(drag));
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
    if(drag.scrollFrame)cancelAnimationFrame(drag.scrollFrame);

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
  if(globalThis.MeuTreinoWorkoutUI?.route('fichaStructure',{action:'move',targetDay,sourceDay:day,index,confirmed:true,selectedDay:day},()=>closeMoveDayDialog()))return;
  hideUndo();
  prepareFichaMove(state,day,index,targetDay);
  closeMoveDayDialog();
  save();
  render();
}

