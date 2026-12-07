
(()=>{
 const root=document.documentElement, gate=document.getElementById('mtSessionGate'), msg=document.getElementById('mtSessionMessage'), retry=document.getElementById('mtSessionRetry');
 const name='meu-treino-exclusive-session-v1'; // All paths on this origin share the same localStorage keys.
 let starting=false,started=false;
 // IndexedDB is the default on the audit branch. Only local automated
 // migration fixtures can request the old runtime, and never over a migrated DB.
 const legacyFixture=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).get('auditoria-legado')==='1';
 const cutover=!legacyFixture;
 if(cutover)globalThis.MeuTreinoStartupPending=true;
 function rescueButton(repository){
  if(document.getElementById('mtSessionRescue'))return;
  const b=document.createElement('button');b.type='button';b.id='mtSessionRescue';b.className='btn';b.textContent='Exportar dados para recuperação';b.style.marginTop='12px';
  b.onclick=async()=>{try{const data=await MeuTreinoStorageSession.emergencyEvidence({repository,storage:localStorage});const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='meu-treino-evidencias-emergenciais-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(_){msg.textContent+=' Não foi possível solicitar a exportação. Não limpe o armazenamento.';}};
  retry.parentNode.append(b);
 }
 // The gate stays closed until the user explicitly restores a validated external backup.
 async function offerMissingRestore(repository){
  const rules=MeuTreinoAppRules.create(),migration=MeuTreinoMigration;
  const initial=await migration.resetPreview({repository,storage:localStorage});
  if(initial.revision!==null||!migration.guardPresent(localStorage))return;
  const panel=document.createElement('div');panel.id='mtMissingRestore';panel.style.marginTop='12px';
  const label=document.createElement('label');label.htmlFor='mtMissingBackup';label.textContent='Restaurar um backup JSON válido';
  const input=document.createElement('input');input.type='file';input.id='mtMissingBackup';input.accept='.json,application/json';input.style.maxWidth='100%';
  const info=document.createElement('p');info.setAttribute('role','status');
  const choices=document.createElement('div');choices.hidden=true;
  const options={};for(const [key,title] of [['profile','Restaurar perfil'],['layout','Restaurar preferências visuais'],['future','Restaurar Ajustes Futuros']]){const line=document.createElement('label'),cb=document.createElement('input');cb.type='checkbox';cb.id='mtMissingChoice-'+key;line.style.display='block';line.append(cb,document.createTextNode(' '+title));choices.append(line);options[key]=cb;}
  const confirm=document.createElement('button');confirm.type='button';confirm.id='mtMissingRestoreConfirm';confirm.className='btn primary';confirm.textContent='Confirmar restauração';confirm.disabled=true;
  let raw=null,selection=0;
  input.onchange=async()=>{const id=++selection;raw=null;confirm.disabled=true;choices.hidden=true;info.textContent='';const file=input.files?.[0];if(!file)return;
   try{const candidate=await file.text(),preview=rules.backupImport(candidate);if(id!==selection)return;
    options.profile.disabled=!preview.hasProfile;options.profile.checked=false;
    options.layout.disabled=!Object.hasOwn(preview.settings,'smartWorkoutUiState_v1')&&!Object.hasOwn(preview.settings,'meuTreinoMenuDescriptionsExpanded');options.layout.checked=!options.layout.disabled;
    options.future.disabled=!preview.hasFuture;options.future.checked=!options.future.disabled;
    const parsed=JSON.parse(candidate),date=Date.parse(parsed.backupExportedAt);
    info.textContent='Backup válido · '+(Number.isFinite(date)?'Exportado em '+new Date(date).toLocaleString('pt-BR')+' · ':'')+(preview.imported.completedWorkouts||[]).length+' treinos registrados. Alterações posteriores ao backup podem não ser recuperadas. Os dados antigos locais serão preservados.';
    if(preview.missingLegacyCount)info.textContent+=' Atenção: '+preview.missingLegacyCount+' série(s) legada(s) sem carga ou tempo. Marcações preservadas; valores ausentes não entram nas médias.';
    if(preview.ignoredSettings?.length)info.textContent+=' Configurações antigas não reconhecidas: '+preview.ignoredSettings.join(', ')+'.';
    choices.hidden=false;raw=candidate;confirm.disabled=false;
   }catch(_){if(id===selection)info.textContent='Backup inválido ou incompatível. Nenhum dado foi alterado.';}
  };
  confirm.onclick=async()=>{if(confirm.disabled||raw===null)return;confirm.disabled=true;input.disabled=true;retry.disabled=true;Object.values(options).forEach(x=>x.disabled=true);
   try{const preview=rules.backupImport(raw),chosen=Object.fromEntries(Object.entries(options).map(([k,v])=>[k,v.checked]));const {imported,metadata}=rules.backupRestore(preview,rules.fresh(),chosen);
    imported.auditDraftGeneration138=rules.newGeneration();if(!rules.validateWorkout(imported)||imported.futureDraft!=null&&!rules.validateDraft(imported,imported.futureDraft))throw Error('Backup inválido');
    const serialized=JSON.stringify(imported);
    await migration.restoreMissing({repository,storage:localStorage,values:{...metadata,smartWorkoutData:serialized,smartWorkoutRecoveryV2:serialized},expectedLegacyFingerprint:initial.legacyFingerprint,validateWorkout:rules.classifyWorkout,validateMetadata:rules.validateMetadata,confirmed:true});
    panel.remove();msg.textContent='Backup restaurado. Reabra o aplicativo para verificar os dados.';retry.textContent='Reabrir aplicativo';
   }catch(_){info.textContent='Não foi possível confirmar a restauração. Reabra o aplicativo para verificar os dados; não limpe o armazenamento.';raw=null;}
   finally{retry.disabled=false;}
  };
  panel.append(label,input,info,choices,confirm);retry.parentNode.append(panel);
 }
 // Keep the confirmation inside the startup gate: the normal application
 // dialogs are deliberately hidden while the storage session is blocked.
 async function offerCorruptionReset(repository,error){
  if(!['NO_VALID_RECOVERY','EXISTING_INVALID'].includes(error?.code)||MeuTreinoWorkoutUI.active)return;
  const opts={repository,storage:localStorage,validateWorkout:MeuTreinoAppRules.create().classifyWorkout};
  const preview=await MeuTreinoMigration.corruptionResetPreview(opts);
  const parent=retry.parentNode,button=document.createElement('button');
  button.type='button';button.id='mtSessionReset';button.className='btn danger';button.textContent='Reiniciar do zero';button.style.marginTop='12px';
  parent.append(button);
  button.onclick=()=>{
   button.hidden=true;
   const panel=document.createElement('div');panel.id='mtSessionResetConfirm';
   const warning=document.createElement('p');warning.textContent='Todos os dados do Meu Treino, inclusive fichas, histórico, perfil, ajustes e cópias internas, serão apagados definitivamente. Recomendamos exportar os dados para recuperação antes de continuar. Essa exportação não equivale a um backup válido.';
   const label=document.createElement('label');label.htmlFor='mtSessionResetText';label.textContent='Digite APAGAR TUDO para confirmar.';
   const input=document.createElement('input');input.id='mtSessionResetText';input.type='text';input.autocomplete='off';input.style.width='100%';input.style.margin='12px 0';
   const cancel=document.createElement('button');cancel.type='button';cancel.className='btn';cancel.textContent='Voltar';
   const confirm=document.createElement('button');confirm.type='button';confirm.id='mtSessionResetConfirmButton';confirm.className='btn danger';confirm.textContent='Apagar tudo';confirm.disabled=true;
   input.addEventListener('input',()=>confirm.disabled=input.value!=='APAGAR TUDO');
   cancel.onclick=()=>{panel.remove();button.hidden=false;button.focus();};
   confirm.onclick=async()=>{
    if(confirm.disabled||input.value!=='APAGAR TUDO')return;
    confirm.disabled=true;cancel.disabled=true;input.disabled=true;retry.disabled=true;
    const rescue=document.getElementById('mtSessionRescue');if(rescue)rescue.disabled=true;
    try{
     const now=await MeuTreinoMigration.corruptionResetPreview(opts);
     if(now.revision!==preview.revision||now.legacyFingerprint!==preview.legacyFingerprint)throw Error('RESET_PREVIEW_STALE');
     await MeuTreinoStorageSession.reset({repository,storage:localStorage,expectedRevision:preview.revision,expectedLegacyFingerprint:preview.legacyFingerprint,confirmed:true,confirmationText:input.value});
     panel.remove();button.remove();rescue?.remove();
     msg.textContent='Dados do Meu Treino apagados. Reabra o aplicativo para iniciar uma nova configuração.';
     retry.textContent='Reabrir aplicativo';
    }catch(e){
     console.warn('Redefinição de recuperação não confirmada:',e?.code||e?.message);
     panel.remove();button.remove();if(rescue)rescue.disabled=false;
     msg.textContent='Não foi possível confirmar a redefinição. Reabra o aplicativo para verificar os dados. Não limpe o armazenamento.';
    }finally{retry.disabled=false;retry.focus();}
   };
   panel.append(warning,label,input,cancel,confirm);parent.append(panel);input.focus();
  };
 }
 function block(message,canRetry=true){
  root.classList.add('mt-session-pending');gate.dataset.blocked='true';gate.hidden=false;document.getElementById('mtSessionTitle').textContent=message.includes('já está aberto')?'APLICATIVO JÁ ABERTO':'MEU TREINO';msg.textContent=message;retry.hidden=!canRetry;retry.disabled=false;
  if(canRetry)retry.focus({preventScroll:true});
 }
 function boot(keepGate=false){
  // Classic scripts retain their original order and global lexical bindings.
  let failed=false;
  if(!keepGate){gate.hidden=true;root.classList.remove('mt-session-pending');}
  const onError=()=>{failed=true;};
  window.addEventListener('error',onError);
  for(const old of document.querySelectorAll('script[type="text/x-meu-treino"]')){
   const script=document.createElement('script');
   for(const a of old.attributes)if(a.name!=='type')script.setAttribute(a.name,a.value);
   script.textContent=old.textContent;old.replaceWith(script);
   if(failed)break;
  }
  window.removeEventListener('error',onError);
  if(failed){block('Não foi possível inicializar o aplicativo. Recarregue a página para tentar novamente.',true);retry.onclick=()=>location.reload();return false;}
  if(!keepGate){gate.hidden=true;root.classList.remove('mt-session-pending');}return true;
 }
 function acquire(manual=false){
  if(starting||started)return;
  if(!navigator.locks?.request){block('Este navegador não oferece a proteção necessária para salvar os dados. Abra o Meu Treino em um navegador compatível.',false);return;}
  starting=true;retry.disabled=true;
  const occupied='O Meu Treino já está aberto em outra aba ou janela. Feche a outra sessão e tente novamente.';
  // A solicitação inicial não espera. Na nova tentativa explícita, aguarda-se
  // uma concessão nativa por até três segundos, sem roubar ou contornar a trava.
  // A espera é cancelada se a sessão anterior ainda estiver ativa.
  const controller=manual?new AbortController():null;
  const timer=controller?setTimeout(()=>controller.abort(),3000):null;
  const options=controller?{mode:'exclusive',signal:controller.signal}:{mode:'exclusive',ifAvailable:true};
  navigator.locks.request(name,options,lock=>{
   clearTimeout(timer);starting=false;
   if(!lock){block(occupied);return;}
   started=true;
   // Never release on visibilitychange: an inactive/minimized workout still owns the session.
   // The browser releases the lock when this document is destroyed.
   // While migration remains in audit, refuse to start the synchronous
   // localStorage runtime over an existing IndexedDB base. The same Web
   // Lock covers this check and the entire application session.
   return (async()=>{
    let repository,retain=false;
    try{
     repository=await MeuTreinoIndexedDB.open();
     const current=await repository.readRaw();
     if(cutover){
      if(!boot(true))throw Error('BOOT_FAILED');
      const result=await MeuTreinoStorageSession.open({repository,legacyStorage:localStorage,rules:MeuTreinoAppRules.create()});
      const session=result.session;
      MeuTreinoMigration.armGuard(localStorage); // Fail closed before any new user data can be saved.
      clockLastWrite110=Number(session.storage.readValue('meuTreinoLastWriteAt'))||0;
      if(session.storage.readValue('smartWorkoutData')==null)await session.mutate(session.confirmed().selectedDay,()=>{});
      // Resolve expired sessions against their original calendar day before
      // exposing controls. Never finish an unexpired session automatically.
      if(!clockUnsafe110()){
       let recovered=session.confirmed();
       for(const [targetDay,s] of Object.entries(recovered.sessions||{})){
        if(!isWorkoutOpenStatus(s?.status))continue;
        const cutoff=workoutDeadline(s);
        if(Number.isFinite(+cutoff)&&Date.now()>=+cutoff)await session.finish({targetDay,automatic:true,finishedAt:cutoff.toISOString(),selectedDay:recovered.selectedDay});
       }
       recovered=session.confirmed();
       // Preserve changed drafts; resolve empty construction or unchanged edit
       // through the same durable domain operation as the normal UI.
       if(recovered.buildMode&&!fichaHasExercises(recovered))await session.fichaMode({action:'cancel-build',confirmed:true,selectedDay:recovered.selectedDay});
       else if(recovered.editRollback&&!fichaEditingChanged(recovered))await session.fichaMode({action:'exit-edit',confirmed:true,selectedDay:recovered.selectedDay});
      }
      await session.refreshWeeklyPlan();
      if(!clockUnsafe110())await session.refreshWeeklyPlan();
      await session.initializeBackupReminder();
      const profileRaw=session.storage.readValue('smartWorkoutProfileV1');
      if(profileRaw){const old=JSON.parse(profileRaw),seed=MeuTreinoWeightHistory.seed(old);if(JSON.stringify(old)!==JSON.stringify(seed))await session.saveProfile(seed);}

      clockLastWrite110=Number(session.storage.readValue('meuTreinoLastWriteAt'))||0;
      MeuTreinoWorkoutUI.attachForAudit(session);
      retain=true;globalThis.MeuTreinoStartupPending=false;
      openTodayWorkoutOnStartup();
      gate.hidden=true;root.classList.remove('mt-session-pending');
      refreshHistoryReferences114();globalThis.MeuTreinoRestUI?.sync();
      void MeuTreinoMigration.requestPersistence(localStorage,navigator.storage);
      auditScheduleStartupResume(true);
      auditCheckForgottenWorkouts();
      if(result.events.some(e=>e==='recovered'||e==='recovered-indexeddb'||e==='draft-preserved-for-rescue'||e==='interrupted-import'))showCatalogNotice('Dados recuperados','A última base válida foi recuperada. Alterações mais recentes podem não ter sido preservadas. Exporte um backup para sua segurança.');
      return new Promise(()=>{});
     }
     if(current!==null||MeuTreinoMigration.guardPresent(localStorage)){
      block('Existe uma base IndexedDB do Meu Treino neste navegador. A abertura no modo anterior foi bloqueada para proteger os dados.',false);
      return new Promise(()=>{});
     }
    }catch(error){
     console.warn('Inicialização bloqueada:',error?.code||error?.message);
     if(cutover){globalThis.MeuTreinoStartupPending=true;retain=!!repository;block(error?.code==='MIGRATED_SNAPSHOT_MISSING'?'A base atual do Meu Treino não foi encontrada. Para evitar recuperar dados desatualizados, o acesso foi bloqueado. Exporte os dados para recuperação ou restaure um backup válido. Não limpe o navegador.':error?.code==='NEWER_SCHEMA'?'Os dados pertencem a uma versão mais recente. Atualize o aplicativo. Nenhum dado foi alterado.':error?.name==='QuotaExceededError'?'Espaço insuficiente para inicializar com segurança. Os dados armazenados foram preservados. Recomendamos exportar os dados para recuperação, quando disponível, e liberar espaço no dispositivo sem apagar os dados do Meu Treino. Tente novamente.':'Não foi possível inicializar com segurança. Os dados armazenados foram preservados. Não limpe o navegador.',true);if(repository){rescueButton(repository);try{if(error?.code==='MIGRATED_SNAPSHOT_MISSING')await offerMissingRestore(repository);else await offerCorruptionReset(repository,error);}catch(_){/* Unknown or recoverable storage: no destructive action. */}}}
     else block('Não foi possível verificar o armazenamento do Meu Treino. Recarregue a página para tentar novamente.',true);
     retry.onclick=()=>location.reload();
     return new Promise(()=>{});
    }finally{if(!retain)repository?.close();}
    boot();
    return new Promise(()=>{});
   })();
  }).catch(error=>{
   clearTimeout(timer);starting=false;
   block(controller?.signal.aborted&&error?.name==='AbortError'?occupied:'Não foi possível obter a proteção de armazenamento. Tente novamente.');
  });
 }
 // A restored document must never resume stale data.
 window.addEventListener('pageshow',e=>{if(e.persisted&&started){e.stopImmediatePropagation();root.classList.add('mt-session-pending');location.reload();}},{capture:true});
 retry.onclick=()=>acquire(true);acquire();
})();
