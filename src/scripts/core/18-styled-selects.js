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


