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

