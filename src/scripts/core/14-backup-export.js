// ========================================
// EXPORTAR BACKUP
// ========================================

const backupProfileKey='smartWorkoutProfileV1';
function validateBackupProfile(profile){
  if(profile===null)return;
 const fields=['profileName','profileBirth','profileHeight','profileWeight'];
  if(!profile||typeof profile!=='object'||Array.isArray(profile)||!fields.every(k=>typeof profile[k]==='string'&&profile[k].trim()))throw new Error('Perfil inválido');
  const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(profile.profileBirth);
  if(!m)throw new Error('Data inválida');
  const d=+m[1],mo=+m[2],y=+m[3],birth=new Date(y,mo-1,d);
  if(y<1900||birth>new Date()||birth.getFullYear()!==y||birth.getMonth()!==mo-1||birth.getDate()!==d)throw new Error('Data inválida');
  const number=v=>/^\d+(?:[,.]\d+)?$/.test(v.trim())?Number(v.trim().replace(',','.')):NaN;
  let h=number(profile.profileHeight);if(h>=50&&h<=250){h/=100;profile.profileHeight=String(h).replace('.',',');}const w=number(profile.profileWeight),b=w/(h*h);
  if(!(h>0&&w>0&&b>0&&Number.isFinite(b)))throw new Error('Altura ou peso inválido');
  MeuTreinoWeightHistory.validate(profile);
}
function prepareBackupPayload(source,profile,settings,now=new Date()){
 const x=structuredClone(source),p=structuredClone(profile);
 validateBackupProfile(p);validateBackupSettings(settings);
 if(!isValidWorkoutData(x)||auditIntegrity138(x).length)throw Error('Dados inconsistentes');
 for(const {exercise,index} of missingHistoricalLoads(x)){exercise.legacyMissingLoads||=[];if(!exercise.legacyMissingLoads.includes(index))exercise.legacyMissingLoads.push(index);}
 return {...x,appSchema:114,backupFormat:2,futureAdjustments:x.futureAdjustments||[],futureDraft:undefined,auditDraftGeneration138:undefined,backupProfile:p,backupSettings:structuredClone(settings),backupExportedAt:now.toISOString()};
}
function requestIndexedDBBackupDownload(raw){
 let url=null;
 try{
  url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=document.createElement('a'),now=new Date(),pad=v=>String(v).padStart(2,'0');
  a.href=url;a.download=`backup-meu-treino_${pad(now.getDate())}-${pad(now.getMonth()+1)}-${now.getFullYear()}_${pad(now.getHours())}h${pad(now.getMinutes())}.json`;
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
 }catch(e){if(url)URL.revokeObjectURL(url);showCatalogNotice('Falha na exportação','Não foi possível solicitar o arquivo de backup. Nenhum dado foi alterado.');return false;}
}
function exportData(){
if(globalThis.MeuTreinoWorkoutUI?.active)return globalThis.MeuTreinoWorkoutUI.route('requestBackupExport',requestIndexedDBBackupDownload,updateLastBackupExport);
if(tabConflict||localStorage.getItem('smartWorkoutData')!==observedWorkoutRaw||localStorage.getItem(backupProfileKey)!==observedProfileRaw){showTabConflict();return;}
if(workoutStorageReadBlocked){showCatalogNotice('Backup indisponível','Os dados salvos não puderam ser lidos. Importe um backup válido para recuperá-los.');return;}
let profile;
try{
  profile=JSON.parse(localStorage.getItem(backupProfileKey)||'null');
  validateBackupProfile(profile);
}catch(error){showCatalogNotice('Backup indisponível','Não foi possível ler o perfil para exportar o backup. Nenhum dado foi alterado.');return;}

let url=null;try{const blob=new Blob(

[JSON.stringify(prepareBackupPayload((unsaved110)||state,profile,collectBackupSettings()),null,2)],

{type:'application/json'}

);

url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;

const now=new Date(),pad=v=>String(v).padStart(2,'0');a.download=`backup-meu-treino_${pad(now.getDate())}-${pad(now.getMonth()+1)}-${now.getFullYear()}_${pad(now.getHours())}h${pad(now.getMinutes())}.json`;

a.click();
try{localStorage.setItem('meuTreinoLastExport',now.toISOString());localStorage.removeItem('meuTreinoBackupSnooze');updateLastBackupExport();}catch(e){console.warn('Data da exportação não armazenada',e);}

setTimeout(
()=>URL.revokeObjectURL(url),
1000
);return true;
}catch(e){if(url)URL.revokeObjectURL(url);showCatalogNotice('Falha na exportação','Não foi possível solicitar o arquivo de backup. Nenhum dado foi alterado.');return false;}
}

