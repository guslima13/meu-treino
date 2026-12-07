
function auditRenderNavigation(){auditNavigationOnly=true;try{render();if(typeof renderPerformance114==='function')renderPerformance114();}finally{auditNavigationOnly=false;}}
var auditFormBaselines=new Map();
function auditFormSnapshot(id){const form=document.getElementById(id);return JSON.stringify([...form.querySelectorAll('input:not([type=button]),select,textarea')].map(e=>[e.id||e.name,e.value,e.checked]));}
function auditRememberForm(id){auditFormBaselines.set(id,auditFormSnapshot(id));const form=document.getElementById(id);form.dataset.auditOpening=String((Number(form.dataset.auditOpening)||0)+1);}
function auditDiscardForm(id,close){if(auditFormBaselines.has(id)&&auditFormBaselines.get(id)!==auditFormSnapshot(id)){ruleConfirm('Alterações não salvas','Existem alterações que ainda não foram salvas. Ao sair, essas informações serão descartadas.',close,()=>{},['Continuar','Descartar']);}else close();}
function auditMeaningfulDifference(a,b){const strip=x=>{const n=structuredClone(x);delete n.selectedDay;for(const [d,v] of Object.entries(n.sessions||{}))if(v.status==='idle'&&!v.startedAt&&!v.finishedAt&&!v.restartCount)delete n.sessions[d];return n;};return !eq(strip(a),strip(b));}
function auditInvalidBackupLoads(raw){const found=new Set();for(const e of categoryExercises123(raw))for(let j=0;j<(e.loads||[]).length;j++){const val=String(e.loads[j]??'').trim();if(val&&!validLoad110(e,j,raw))found.add(e.name+' (série '+(j+1)+')');}return [...found];}
function auditDialog(id,title,message,actions){const previous=document.activeElement;let restore=()=>{};document.getElementById(id)?.remove();const overlay=document.createElement('div');overlay.id=id;overlay.className='confirm-backdrop';overlay.style.zIndex='2147483646';const section=document.createElement('section');section.className='confirm-dialog';section.setAttribute('role','dialog');section.setAttribute('aria-modal','true');const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=message;const row=document.createElement('div');row.className='confirm-actions';for(const [label,fn,cls] of actions){const b=document.createElement('button');b.type='button';b.className='btn '+cls;b.textContent=label;b.onclick=()=>{overlay.remove();restore();fn();};row.append(b);}section.append(h,p,row);overlay.append(section);document.body.append(overlay);restore=auditDialogFocus138(overlay,section,h,previous);return ()=>{if(overlay.isConnected){overlay.remove();restore();}};}
function auditDownloadEmergency(payload,name){let url=null;try{url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;}catch(e){if(url)URL.revokeObjectURL(url);showCatalogNotice('Falha na exportação','Não foi possível solicitar o arquivo. Nenhum dado foi alterado.');return false;}}
function auditInstallResetOption(){
 const menu=document.querySelector('#dataBackupMenu .backup-options');if(!menu||document.getElementById('auditResetAllBtn'))return;
 const b=document.createElement('button');b.type='button';b.id='auditResetAllBtn';b.className='btn danger';b.textContent='Redefinir aplicativo';b.onclick=auditRequestReset;menu.append(b);
}
async function auditRequestReset(){
 const ui=globalThis.MeuTreinoWorkoutUI;if(!ui?.active||ui.busy)return;
 let preview;try{preview=await ui.previewReset();}catch(e){showCatalogNotice('Redefinição indisponível','Conclua o treino, a edição ou as operações pendentes antes de redefinir.');return;}
 auditDialog('auditResetFirst','Redefinir aplicativo','Todos os dados do Meu Treino, incluindo perfil, fichas, histórico, ajustes e cópias internas, serão apagados. A operação é irreversível. Recomendamos exportar um backup antes de continuar.',[['Exportar backup',()=>exportData(),''],['Voltar',()=>{},''],['Continuar',()=>auditConfirmReset(preview),'danger']]);
}
function auditConfirmReset(preview){
 auditDialog('auditResetSecond','Confirmação final','Digite APAGAR TUDO para confirmar a exclusão definitiva de todos os dados do Meu Treino.',[['Voltar',()=>{},''],['Apagar tudo',()=>{uiReset();},'danger']]);
 const panel=document.querySelector('#auditResetSecond .confirm-dialog'),input=document.createElement('input'),button=panel.querySelector('.danger');input.type='text';input.id='auditResetText';input.autocomplete='off';input.setAttribute('aria-label','Digite APAGAR TUDO');panel.insertBefore(input,panel.querySelector('.confirm-actions'));button.disabled=true;input.addEventListener('input',()=>button.disabled=input.value!=='APAGAR TUDO');
 function uiReset(){if(input.value!=='APAGAR TUDO')return;MeuTreinoWorkoutUI.resetAll({expectedRevision:preview.revision,expectedLegacyFingerprint:preview.legacyFingerprint,confirmed:true,confirmationText:input.value});}
}
function auditExportPending(){if(globalThis.MeuTreinoWorkoutUI?.active){
 let draft; if(typeof futureEditor!=='undefined'&&futureEditor){const text=document.getElementById('futureEditorText').value;draft=text.trim()===futureEditor.original.trim()?null:{ficha:futureEditor.ficha,exerciseId:futureEditor.exerciseId,day:futureEditor.day,id:futureEditor.id,text};}
 try{return auditDownloadEmergency(MeuTreinoWorkoutUI.emergencyPayload(draft),'backup-meu-treino-pendente');}catch(e){MeuTreinoWorkoutUI.emergencyEvidence().then(data=>auditDownloadEmergency(data,'meu-treino-evidencias-emergenciais')).catch(()=>showCatalogNotice('Exportação indisponível','Não foi possível ler os dados para exportar. Não limpe os dados do navegador.'));return false;}
 }const candidate=structuredClone(unsaved110||state);if(typeof futureEditor!=='undefined'&&futureEditor){const text=document.getElementById('futureEditorText').value;if(text.trim()!==futureEditor.original.trim())candidate.futureDraft={ficha:futureEditor.ficha,exerciseId:futureEditor.exerciseId,day:futureEditor.day,id:futureEditor.id,text};}delete candidate.auditDraftGeneration138;candidate.futureAdjustments||=[];let profile=null;try{profile=JSON.parse(observedProfileRaw||'null');}catch(_){}const blob=new Blob([JSON.stringify({...candidate,backupProfile:profile,backupSettings:collectBackupSettings(),backupExportedAt:new Date().toISOString()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='backup-meu-treino-pendente-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
// Shared reminder policy, with injectable clock and measured capacity.
function backupReminderDue(values,now,busy=false){
 if(busy||!Number.isFinite(now))return false;
 const exported=Date.parse(values.meuTreinoLastExport||'');
 const first=Number(values.meuTreinoBackupFirstUse||0);
 const last=Number.isFinite(exported)?exported:first;
 return last>0&&now-last>=90*86400000&&now>=Number(values.meuTreinoBackupSnooze||0);
}
function storageAlertPolicy(estimate,values,now,busy=false){
 const used=estimate?.usage,limit=estimate?.quota;
 if(!Number.isFinite(used)||used<0||!Number.isFinite(limit)||limit<=0)return {known:false,due:false,level:'unknown',percent:null};
 const percent=100*used/limit,level=percent>=90?'critical':percent>=75?'attention':'normal';
 // The legacy timestamp has no severity. Treat it as attention only; a critical alert must not inherit an attention snooze.
 const at=Number(values.meuTreinoStorageAlertAt||0),storedLevel=values.meuTreinoStorageAlertLevelV1;
 const until=Number.isFinite(at)&&at>=0&&(level!=='critical'||storedLevel==='critical')?at:0;
 return {known:true,percent,level,due:!busy&&level!=='normal'&&now>=until,snoozeDays:level==='critical'?1:30,used,limit};
}
function auditStorageEstimate(){let used=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);used+=2*(k.length+(localStorage.getItem(k)||'').length);}}catch(_){}const limit=5*1024*1024;return {used,limit,percent:Math.round(100*used/limit)};}
function auditBusy(except=null){return !!globalThis.MeuTreinoStartupPending||!!globalThis.MeuTreinoWorkoutUI?.busy||workoutStorageReadBlocked||tabConflict||!!unsaved110||hasWorkoutInProgress()||!!protectedWorkoutDay()||state.buildMode||editingWorkout||!!document.querySelector('#modal.open')||[...document.querySelectorAll('.confirm-backdrop:not([hidden]),#myProfilePage:not([hidden]),#settingsPage:not([hidden]),#infoCatalogModal:not([hidden]),#backupMenuConfirm:not([hidden]),#weeklyEvolutionPage:not([hidden]),#performancePage114:not([hidden]),#summaryPage:not([hidden]),#futurePage:not([hidden]),#storageDetails:not([hidden])')].some(el=>el!==except&&getComputedStyle(el).display!=='none');}
function auditCheckIndexedDBReminder(){
 const ui=globalThis.MeuTreinoWorkoutUI;if(!ui?.active)return false;
 if(auditBusy())return true;
 if(!Number(ui.readSetting('meuTreinoBackupFirstUse'))){ui.route('initializeBackupReminder',undefined);return true;}
 if(ui.reminderDue())auditDialog('auditBackupReminder','Backup de segurança','Já se passaram 90 dias sem uma solicitação de exportação de backup. Recomendamos guardar uma cópia fora deste dispositivo.',[['Agora não',()=>ui.route('postponeBackupReminder',undefined),''],['Exportar backup',()=>exportData(),'primary']]);
 return true;
}
(function(){const DAY=86400000;const read=k=>{try{return localStorage.getItem(k)}catch(_){return null}};const write=(k,v)=>{try{localStorage.setItem(k,String(v))}catch(_){}};let lastDate=localDateKey();if(!globalThis.MeuTreinoStartupPending&&!read('meuTreinoBackupFirstUse'))write('meuTreinoBackupFirstUse',Date.now());
function reminder(){if(globalThis.MeuTreinoStartupPending||auditCheckIndexedDBReminder())return;const values=Object.fromEntries(['meuTreinoLastExport','meuTreinoBackupFirstUse','meuTreinoBackupSnooze'].map(k=>[k,read(k)]));if(!backupReminderDue(values,Date.now(),auditBusy()))return;auditDialog('auditBackupReminder','Backup de segurança','Já se passaram 90 dias sem uma solicitação de exportação de backup. Recomendamos guardar uma cópia fora deste dispositivo.',[['Agora não',()=>write('meuTreinoBackupSnooze',Date.now()+7*DAY),''],['Exportar backup',()=>exportData(),'primary']]);}
function rollover(){if(clockUnsafe110())return;const today=localDateKey();if(today!==lastDate){if(auditBusy())return;lastDate=today;if(MeuTreinoLocalSettings.safe(localStorage).start==='today')day=days[new Date().getDay()===0?0:new Date().getDay()-1];exerciseCollapseOverrides.clear();render();persistUiState();}reminder();}
setTimeout(checkClock110,2500);
// Only resume a draft that actually existed at startup, never a newly opened edit.
globalThis.auditScheduleStartupResume=(immediate=false)=>{const startupDraft=state.buildRollback||state.editRollback||null;
const resume=()=>{if(globalThis.MeuTreinoStartupPending)return;if(startupDraft&&(state.buildRollback===startupDraft||state.editRollback===startupDraft)&&(editingWorkout||state.buildMode)&&!workoutStorageReadBlocked){const build=!!state.buildMode;if(build?!fichaHasExercises():!fichaEditingChanged()){if(build)cancelBuild();else exitUnchangedEditing();if(!state.buildMode&&!state.editRollback){setResumeWorkoutDay(calendarWorkoutDay());persistUiState();}return;}auditDialog('auditResume',build?'Construção não concluída':'Edição não concluída',build?'Existe uma construção de treino não concluída. Você pode continuar de onde parou ou cancelar a construção.':'Existe uma edição de treino não concluída. Você pode continuar de onde parou ou cancelar as alterações realizadas.',[['Cancelar',()=>build?cancelBuild():restoreWorkoutEditing(),''],['Continuar',()=>{},'primary']]);}else reminder();};if(immediate)resume();else setTimeout(resume,900);};
if(!globalThis.MeuTreinoStartupPending)auditScheduleStartupResume();
setInterval(rollover,30000);window.addEventListener('pageshow',rollover);document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});document.addEventListener('input',e=>{if(e.target.matches('.edit-load-input'))auditLoadMessage(e.target)});
document.getElementById('exerciseForm').addEventListener('invalid',e=>{
  const input=e.target;if(!input.matches('.edit-load-input'))return;
  const msg=auditLoadMessage(input);if(!msg)return;
  e.preventDefault();
  if(auditLoadInvalidBatch)return;
  auditLoadInvalidBatch=true;showAuditLoadToast(input,msg);
  queueMicrotask(()=>{auditLoadInvalidBatch=false;if(input.isConnected&&input.validationMessage)input.focus({preventScroll:true});});
},true);
window.visualViewport?.addEventListener('resize',positionAuditLoadToast);
window.visualViewport?.addEventListener('scroll',positionAuditLoadToast);

})();
