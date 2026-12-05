
let futureDay='Segunda',futureFilter='all',futureExpanded=new Set(),futureEditor=null;
const futureIcons={note:'<path d="M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5M7 1v4M15 1v4M7 9h7M7 13h4M14 19l1-4 6-6 3 3-6 6-4 1Z"/>',chevron:'<path d="m6 9 6 6 6-6"/>',down:'<path d="m6 5 6 5 6-5M6 13l6 5 6-5"/>',up:'<path d="m6 10 6-5 6 5M6 18l6-5 6 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',edit:'<path d="m4 16 4 4 12-12-4-4L4 16v4h4"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>'};
function futureSvg(k,cls=''){return `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${futureIcons[k]}</svg>`;}
function futurePageNotes(x=state){const p=futureCurrent(x);return p?(x.futureAdjustments||[]).filter(t=>t.ficha===p.meta.id&&futureTargetValid(x,t)):[];}
function futureRefreshMenu(){const badge=document.getElementById('futureMenuCount');if(!badge)return;const n=futurePageNotes().filter(t=>!t.done).length;badge.hidden=!n;badge.textContent=n>99?'99+':String(n);badge.setAttribute('aria-label',n+' ajustes pendentes');}
function futureCommit(update,quiet=false){if(globalThis.MeuTreinoWorkoutUI?.active)return false; // Do not bypass the IndexedDB session.
if(workoutStorageReadBlocked||tabConflict||unsaved110||storageRollbackPending){if(!quiet)showCatalogNotice('Salvamento indisponível','Resolva a pendência de armazenamento antes de alterar as anotações.');return false;}const candidate=structuredClone(state);candidate.futureAdjustments||=[];try{update(candidate);if(!persistWorkoutTransaction(candidate))return false;state=candidate;futureRefreshMenu();return true;}catch(e){console.warn(e);if(!quiet)showCatalogNotice('Falha no salvamento','Não foi possível salvar a anotação. Tente novamente. Nenhuma alteração foi confirmada.');return false;}}
// Shared future-note operations. Only the current ficha is editable.
function prepareFutureAction(x,operation){
 const p=futureCurrent(x);if(!p||!operation)throw Error('Ficha indisponível');
 x.futureAdjustments||=[];
 const find=id=>x.futureAdjustments.find(n=>n.id===id&&n.ficha===p.meta.id&&futureTargetValid(x,n));
 switch(operation.action){
  case 'save':{
   const t=operation.target,text=String(operation.text??'').trim();
   if(!t||t.ficha!==p.meta.id||!text||!futureTargetValid(x,t))throw Error('Ajuste inválido');
   if(t.id!==null){
    const n=find(t.id);if(!n||n.exerciseId!==t.exerciseId||n.day!==t.day)throw Error('Ajuste indisponível');
    n.text=text;
   }else{
    x.futureAdjustments.push({id:newExerciseId('adjustment'),ficha:t.ficha,exerciseId:t.exerciseId,day:t.day,text,done:false});
   }
   delete x.futureDraft;break;
  }
  case 'toggle':{
   const n=find(operation.id);if(!n||typeof operation.done!=='boolean')throw Error('Ajuste indisponível');
   n.done=operation.done;break;
  }
  case 'delete':{
   if(operation.confirmed!==true||!find(operation.id))throw Error('Exclusão indisponível');
   x.futureAdjustments=x.futureAdjustments.filter(n=>n.id!==operation.id);
   if(x.futureDraft?.id===operation.id)delete x.futureDraft;break;
  }
  case 'delete-completed':{
   if(operation.confirmed!==true||operation.ficha!==p.meta.id)throw Error('Exclusão indisponível');
   x.futureAdjustments=x.futureAdjustments.filter(n=>n.ficha!==p.meta.id||!n.done);
   if(x.futureDraft?.id&&!x.futureAdjustments.some(n=>n.id===x.futureDraft.id))delete x.futureDraft;break;
  }
  case 'discard-draft':
   if(operation.confirmed!==true)throw Error('Confirmação obrigatória');
   delete x.futureDraft;break;
  default:throw Error('Operação inválida');
 }
 return x;
}
function futureKey(t){return t.exerciseId===null?'day:'+t.day:'exercise:'+t.exerciseId;}
function futureDayFor(t,p=futureCurrent()){return t.exerciseId===null?t.day:days.find(d=>(p.workouts[d]||[]).some(e=>e.id===t.exerciseId));}
function futureTarget(ex=null){return {ficha:futureCurrent().meta.id,exerciseId:ex?ex.id:null,day:ex?null:futureDay};}
function futureTargetNotes(t){return futurePageNotes().filter(n=>n.exerciseId===t.exerciseId&&n.day===t.day);}
function futureMatches(n){return futureFilter==='all'||(futureFilter==='done'?n.done:!n.done);}
function futureGroups(){const p=futureCurrent();return [...(p.workouts[futureDay]||[]).map((e,i)=>({e,i,t:futureTarget(e)})),{e:null,i:-1,t:futureTarget()}].filter(g=>futureFilter==='all'||futureTargetNotes(g.t).some(futureMatches));}
function futureGoDay(d){if(!days.includes(d)||futureEditor)return;futureDay=d;futureExpanded=new Set();if(futureFilter!=='all')futureGroups().forEach(g=>futureExpanded.add(futureKey(g.t)));renderFuturePage();}
function futureSetFilter(f){if(!['all','pending','done'].includes(f))return;futureFilter=f;futureExpanded=new Set();if(f!=='all')futureGroups().forEach(g=>futureExpanded.add(futureKey(g.t)));renderFuturePage();}
function futureToggleAll(){const keys=futureGroups().map(g=>futureKey(g.t));const collapse=keys.every(k=>futureExpanded.has(k));futureExpanded=new Set(collapse?[]:keys);renderFuturePage();}
function futureUpdateExpand(){const b=document.getElementById('futureExpand'),keys=futureGroups().map(g=>futureKey(g.t));const all=keys.length>0&&keys.every(k=>futureExpanded.has(k));b.innerHTML=futureSvg(all?'up':'down');b.disabled=!keys.length;b.setAttribute('aria-label',all?'Recolher todos os ajustes':'Expandir todos os ajustes');}
function futureAttr(label,val){return val!==undefined&&val!==null&&String(val).trim()?`<div><b>${label}:</b> ${esc(val)}</div>`:'';}
function futureAttrs(e){const sets=Number(e.sets)||1;const times=isAerobicExercise(e)?(e.loads||[]).map(v=>parseTimeMinutes(v)).filter(v=>Number.isFinite(v)&&v>0):[];const series=String(sets)+(times.length?' ('+times.map(v=>v+' min.').join(' / ')+')':'');let h=futureAttr('Equipamento',e.equipment||'-')+futureAttr('Pegada',e.grip||'-')+futureAttr('Execução',e.execution||'-')+futureAttr(sets===1?'Série':'Séries',series);if(String(e.note||'').trim())h+=`<div class="future-original-note"><b>Observações:</b> ${esc(e.note)}</div>`;return h;}
function renderFuturePage(){const page=document.getElementById('futurePage');if(page.hidden)return;const p=futureCurrent(),notes=futurePageNotes(),pending=notes.filter(t=>!t.done).length,done=notes.length-pending;document.getElementById('futureTotals').innerHTML=[['all',notes.length,'Total de ajustes','#ffffff'],['pending',pending,'Pendentes','#d7ff00'],['done',done,'Realizados','#56c98c']].map(([f,n,label,color])=>`<button type="button" class="${futureFilter===f?'active':''}" data-filter="${f}" aria-pressed="${futureFilter===f}"><strong style="color:${color}">${n}</strong><small>${label}</small></button>`).join('');const tabs=document.getElementById('futureDays');tabs.innerHTML=days.map(d=>`<button type="button" data-fday="${esc(d)}" class="${futureDay===d?'active':''}" aria-pressed="${futureDay===d}">${esc(d.slice(0,3).toUpperCase())}${notes.some(t=>!t.done&&futureDayFor(t,p)===d)?'<span class="future-dot" aria-label="Com pendências"></span>':''}</button>`).join('');document.getElementById('futureDayTitle').textContent=weekdayFull(futureDay).toUpperCase();const groups=futureGroups();const root=document.getElementById('futureCards');root.innerHTML=groups.map((g,i)=>{const a=futureTargetNotes(g.t),n=a.filter(t=>!t.done).length,k=futureKey(g.t),shown=a.filter(futureMatches);return `<article class="future-card ${g.e?'':'future-general'}">${g.e?`<div class="future-kicker">Exerc. ${String(g.i+1).padStart(2,'0')} · ${esc(g.e.muscle||'')}</div><h3>${esc(g.e.name)}</h3><div class="future-attrs">${futureAttrs(g.e)}</div>`:''}<details class="future-section" data-key="${esc(k)}" ${futureExpanded.has(k)?'open':''}><summary>${futureSvg('note')}${g.e?'<span>Ajustes futuros</span>':`<span class="future-general-label"><span>AJUSTES GERAIS DO DIA</span><span class="future-general-day">${esc(weekdayFull(g.t.day))}</span></span>`}<span class="future-count ${n?'has-pending':''}">${n} ${n===1?'pendente':'pendentes'}</span>${futureSvg('chevron','future-chevron')}</summary><div class="future-note-list">${shown.map(t=>`<div class="future-note-row ${t.done?'done':''}"><label class="future-note-check"><input type="checkbox" data-note-check="${esc(t.id)}" ${t.done?'checked':''}><span>${esc(t.text)}</span></label><button type="button" class="future-icon-btn" data-note-edit="${esc(t.id)}" aria-label="Editar ajuste">${futureSvg('edit')}</button><button type="button" class="future-icon-btn future-delete" data-note-delete="${esc(t.id)}" aria-label="Excluir ajuste">${futureSvg('trash')}</button></div>`).join('')}</div><button type="button" class="future-add" data-add="${i}">${futureSvg('plus')}Adicionar ajuste</button></details></article>`;}).join('')||'<p class="future-empty">Nenhum ajuste nesta visualização.</p>';if(futureFilter==='all'&&!(p.workouts[futureDay]||[]).length)root.insertAdjacentHTML('afterbegin','<p class="future-empty">Nenhum exercício cadastrado neste dia.</p>');root.querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{if(!el.isConnected)return;if(el.open)futureExpanded.add(el.dataset.key);else futureExpanded.delete(el.dataset.key);futureUpdateExpand();}));document.getElementById('futureClear').innerHTML=futureFilter==='done'&&done?`<button type="button" class="future-clear" onclick="futureDeleteCompleted()">${futureSvg('trash')}Excluir ajustes realizados</button>`:'';futureUpdateExpand();}
function futureContext(t){const p=futurePlans(state).find(p=>p.meta.id===t.ficha);if(t.exerciseId===null)return 'AJUSTES GERAIS · '+weekdayFull(t.day).toUpperCase();return Object.values(p?.workouts||{}).flat().find(e=>e.id===t.exerciseId)?.name||'Exercício';}
function openFuturePage(){if(!futureCurrent())return;const page=document.getElementById('futurePage');futureDay=editingWorkout&&days.includes(day)?day:calendarWorkoutDay();futureFilter='all';futureExpanded=new Set();page.hidden=false;document.body.classList.add('summary-page-open');page.scrollTop=0;renderFuturePage();const d=state.futureDraft;if(d&&d.ficha===futureCurrent().meta.id&&futureTargetValid(state,d)){const n=(state.futureAdjustments||[]).find(t=>t.id===d.id);if(d.id===null||n){futureDay=futureDayFor(d)||futureDay;futureExpanded.add(futureKey(d));renderFuturePage();futureOpenEditor(d,n,d.text);}}}
function closeFuturePage(){if(futureEditor){futureCloseEditor();return;}document.getElementById('futurePage').hidden=true;document.body.classList.remove('summary-page-open');futureRefreshMenu();}
function futureFitEditor(){
 const overlay=document.getElementById('futureEditor');if(!overlay||overlay.hidden)return;
 const vp=window.visualViewport;
 const height=vp?vp.height:window.innerHeight,width=vp?vp.width:window.innerWidth;
 if(!(height>0&&width>0))return;
 overlay.style.setProperty('--future-vp-top',(vp?vp.offsetTop:0)+'px');
 overlay.style.setProperty('--future-vp-left',(vp?vp.offsetLeft:0)+'px');
 overlay.style.setProperty('--future-vp-width',width+'px');
 overlay.style.setProperty('--future-vp-height',height+'px');
 overlay.classList.toggle('future-vp-short',height<400);
}
window.addEventListener('resize',futureFitEditor);
window.visualViewport?.addEventListener('resize',futureFitEditor);
window.visualViewport?.addEventListener('scroll',futureFitEditor);
function futureOpenEditor(t,n=null,recovered=null){if(!futureTargetValid(state,t)||t.ficha!==futureCurrent().meta.id)return;futureEditor={ficha:t.ficha,exerciseId:t.exerciseId,day:t.day,id:n?n.id:null,original:n?n.text:'',returnFocus:document.activeElement};const el=document.getElementById('futureEditorText');el.value=recovered===null?futureEditor.original:recovered;document.getElementById('futureEditorTitle').textContent=n?'Editar ajuste':'Adicionar ajuste';document.getElementById('futureEditorContext').textContent=futureContext(t).toUpperCase();document.getElementById('futureEditorSave').textContent=n?'Salvar':'Adicionar';document.getElementById('futureEditorError').textContent='';document.getElementById('futureEditor').hidden=false;futureEditorUpdate(false);futureFitEditor();el.focus({preventScroll:true});requestAnimationFrame(futureFitEditor);}
function futureEditorUpdate(persist=true){if(!futureEditor)return;const text=document.getElementById('futureEditorText').value,changed=text.trim()!==futureEditor.original.trim();const save=document.getElementById('futureEditorSave');save.disabled=!text.trim()||!changed||!!globalThis.MeuTreinoWorkoutUI?.draftBusy;if(!persist)return;const editor=futureEditor;const desired=changed?{ficha:editor.ficha,exerciseId:editor.exerciseId,day:editor.day,id:editor.id,text}:null;const report=ok=>{if(futureEditor!==editor)return;document.getElementById('futureEditorError').textContent=ok?'':'Não foi possível proteger o rascunho. Mantenha a janela aberta e tente salvar.';futureEditorUpdate(false);};if(globalThis.MeuTreinoWorkoutUI?.protectDraft(desired,report)){save.disabled=true;return;}report(auditDraftWrite138(desired));}
function futureHideEditor(){const previous=futureEditor?.returnFocus;futureEditor=null;const overlay=document.getElementById('futureEditor');document.getElementById('futureEditorText').blur();overlay.hidden=true;requestAnimationFrame(()=>{if(futureEditor||document.getElementById('futurePage').hidden)return;const target=previous?.isConnected&&previous.getClientRects().length?previous:document.querySelector('#futurePage [data-fday].active');target?.focus({preventScroll:true});});}
function futureApply(operation,onCommit){if(globalThis.MeuTreinoWorkoutUI?.route('futureAction',operation,onCommit))return; if(futureCommit(x=>prepareFutureAction(x,operation)))onCommit();}
function futureCloseEditor(){if(!futureEditor||globalThis.MeuTreinoWorkoutUI?.busy)return;const changed=document.getElementById('futureEditorText').value.trim()!==futureEditor.original.trim();const close=()=>{if(state.futureDraft){futureApply({action:'discard-draft',confirmed:true},futureHideEditor);return;}futureHideEditor();};if(changed)ruleConfirm('Descartar alterações','As alterações realizadas nesta anotação serão descartadas.',close);else close();}
function futureSaveEditor(){const ed=futureEditor;if(!ed||globalThis.MeuTreinoWorkoutUI?.busy||!futureTargetValid(state,ed))return;const text=document.getElementById('futureEditorText').value.trim();if(!text||text===ed.original.trim())return;const target={ficha:ed.ficha,exerciseId:ed.exerciseId,day:ed.day,id:ed.id};futureApply({action:'save',target,text},()=>{futureExpanded.add(futureKey(ed));futureHideEditor();if(!ed.id&&futureFilter==='done')futureFilter='pending';renderFuturePage();});}
function futureDeleteNote(id){ruleConfirm('Excluir ajuste','A anotação selecionada será excluída definitivamente.',()=>{futureApply({action:'delete',id,confirmed:true},renderFuturePage);});}
function futureDeleteCompleted(){const ficha=futureCurrent().meta.id;ruleConfirm('Excluir ajustes realizados','Todos os ajustes realizados da ficha atual serão excluídos definitivamente. Os ajustes pendentes serão preservados.',()=>{futureApply({action:'delete-completed',ficha,confirmed:true},renderFuturePage);});}
(function initFuture(){const page=document.getElementById('futurePage');document.getElementById('futureEditor').addEventListener('keydown',e=>{if(e.key!=='Tab'||!futureEditor)return;const list=[...e.currentTarget.querySelectorAll('textarea,button:not([disabled])')].filter(el=>el.getClientRects().length);const i=list.indexOf(document.activeElement);if(list.length&&(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===list.length-1)){e.preventDefault();list[e.shiftKey?list.length-1:0].focus({preventScroll:true});}});document.getElementById('futureEditorText').addEventListener('input',()=>futureEditorUpdate());page.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.fday)futureGoDay(b.dataset.fday);else if(b.dataset.filter)futureSetFilter(b.dataset.filter);else if(b.dataset.add!==undefined){const g=futureGroups()[Number(b.dataset.add)];if(g)futureOpenEditor(g.t);}else if(b.dataset.noteEdit){const n=futurePageNotes().find(t=>t.id===b.dataset.noteEdit);if(n)futureOpenEditor(n,n);}else if(b.dataset.noteDelete)futureDeleteNote(b.dataset.noteDelete);});page.addEventListener('change',ev=>{const id=ev.target.dataset.noteCheck;if(!id)return;const checked=ev.target.checked;ev.target.checked=!checked;futureApply({action:'toggle',id,done:checked},renderFuturePage);});let start=null;page.addEventListener('touchstart',ev=>{if(ev.touches.length===1&&!ev.target.closest('button,input,textarea'))start=[ev.touches[0].clientX,ev.touches[0].clientY];else start=null;},{passive:true});page.addEventListener('touchend',ev=>{if(!start)return;const t=ev.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];start=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.4){const i=days.indexOf(futureDay)+(dx<0?1:-1);if(days[i])futureGoDay(days[i]);}},{passive:true});futureRefreshMenu();})();
