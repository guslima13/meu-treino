
(function(){
 const key='meuTreinoStoragePersistenceRequestedV1';
 async function protectStorage(){
  if(!navigator.storage?.persist||!navigator.storage?.persisted)return;
  try{if(globalThis.MeuTreinoStartupPending||globalThis.MeuTreinoWorkoutUI?.active||localStorage.getItem(key))return;const persisted=await navigator.storage.persisted();if(globalThis.MeuTreinoStartupPending||globalThis.MeuTreinoWorkoutUI?.active||localStorage.getItem(key))return;localStorage.setItem(key,'1');if(!persisted&&localStorage.getItem(key)==='1')await navigator.storage.persist();}catch(_){}
 }
 if(document.readyState==='complete')protectStorage();else window.addEventListener('load',protectStorage,{once:true});
 // Suppress rapid repeats of the same critical action, not exercise gestures or ordinary navigation.
 const recent=new Map();const interval=400;
 // Cada diálogo dinâmico representa uma confirmação independente.
 const dialogInstances=new WeakMap();let dialogSequence=0;
 function scopeKey(scope){if(!scope)return 'workout';if(scope.id!=='ruleConfirmation')return scope.id||'workout';if(!dialogInstances.has(scope))dialogInstances.set(scope,++dialogSequence);return scope.id+':'+dialogInstances.get(scope);}
 const criticalIds=new Set(['startWorkoutBtn','finishWorkoutBtn','resetBtn','pauseWorkoutBtn','buildFinishBtn','editWorkoutFinishBtn','futureEditorSave','chooseExportBtn','chooseImportBtn','confirmExportBackupBtn','confirmImportBackupBtn','confirmResetBtn','confirmDeleteBtn','confirmCatalogDeleteBtn','saveCatalogEditBtn','saveCatalogDependencyBtn','saveEquipmentPrepositionBtn','historyReviewDelete','storageBackup']);
 const actionPattern=/^(?:startWorkout|finishWorkout|resetDay|returnDay|concludeBuild|concludeWorkoutEditing|confirm\w+|deleteExercise|replaceExercise|requestLibrary|beginWorkoutEditing|addExerciseCatalogValue|futureSaveEditor|futureDeleteCompleted|exportData)\s*\(/;
 const forms=new Set(['exerciseForm','libraryRenameForm','myProfileForm']);
 const normalize=v=>String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
 function keyFor(btn){
  if(!btn||btn.disabled)return null;
  if(btn.type==='submit'&&forms.has(btn.form?.id))return null; // submit event is the single guard for these forms
  const scope=btn.closest('.confirm-backdrop,.replace-modal-backdrop,#modal,.catalog-page,.summary-page');
  const inline=btn.getAttribute('onclick')||'',label=normalize(btn.textContent);
  if(criticalIds.has(btn.id)||actionPattern.test(inline)||btn.matches('[data-note-delete],[data-add]')||((scope?.matches('.confirm-backdrop,.replace-modal-backdrop')||btn.closest('.library-actions,.catalog-entry,.catalog-list'))&&/^(salvar|adicionar|confirmar|excluir|substituir|criar|concluir|atualizar|importar backup|exportar backup|baixar backup|definir como treino atual)$/.test(label)))return [scopeKey(scope),btn.id||inline||label,btn.dataset.noteDelete||btn.dataset.add||'',btn.closest('[data-exercise-index]')?.dataset.exerciseIndex||''].join('|');
  return null;
 }
 function allow(key){if(!key)return true;const now=performance.now(),last=recent.get(key);if(last!==undefined&&now-last<interval)return false;recent.set(key,now);for(const [k,t] of recent)if(now-t>=interval)recent.delete(k);return true;}
 function prevent(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
 window.addEventListener('click',e=>{const btn=e.target instanceof Element?e.target.closest('button'):null;if(!allow(keyFor(btn)))prevent(e);},{capture:true});
 // A newly opened form is a new user action. Keep duplicate protection within that opening.
 window.addEventListener('submit',e=>{if(forms.has(e.target.id)&&!allow('form:'+e.target.id+':'+(e.target.dataset.auditOpening||'0')))prevent(e);},{capture:true});
})();
