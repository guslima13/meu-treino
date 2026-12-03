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

