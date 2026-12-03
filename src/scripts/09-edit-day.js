
function syncEditDayButton(){
 document.getElementById('addLocation').hidden=true;document.getElementById('editDayOverviewBtn').hidden=true;
 if(editIndex===null){fDay.value=buildAddDay||'-';fDay.disabled=true;}
 else if(catalogEditing){fDay.value=findExerciseWorkoutDay(catalogEditing);fDay.disabled=true;}
 else {fDay.disabled=!structuralEditAllowed()||lastExerciseProtected();if(fDay.disabled)fDay.value=day;}
 refreshStyledSelect(fDay);
}
function openVariationMenu(root,trigger,menu){
 const r=trigger.getBoundingClientRect(), gap=5, below=innerHeight-r.bottom-gap-10, above=r.top-gap-10;
 menu._styledSelectRoot=root;menu.dataset.portal='true';document.body.appendChild(menu);
 Object.assign(menu.style,{position:'fixed',left:r.left+'px',width:r.width+'px',zIndex:'20000',maxHeight:Math.max(70,Math.min(420,Math.max(above,below)))+'px'});
 menu.hidden=false;const h=menu.getBoundingClientRect().height;menu.style.top=(below>=h||below>=above?r.bottom+gap:Math.max(8,r.top-gap-h))+'px';
}
