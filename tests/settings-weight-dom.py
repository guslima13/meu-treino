from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1];html=(root/'index.html').read_text()
# Test harness only: browser navigation forbidden; use actual app scripts in the legacy runtime
# with in-memory storage, without exclusive-lock acquisition. Does not test IndexedDB.
html=html.replace('<head>','<head><script>const testStore=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStore.get(k)??null,setItem:(k,v)=>testStore.set(k,String(v)),removeItem:k=>testStore.delete(k),key:i=>[...testStore.keys()][i],get length(){return testStore.size;}}});</script>',1)
html=html.replace("const legacyFixture=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).get('auditoria-legado')==='1';","const legacyFixture=true;")
html=html.replace('retry.onclick=()=>acquire(true);acquire();','boot();')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);
 for width,height in [(320,640),(390,844)]:
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(3500);page.set_content(html);page.wait_for_function('()=>typeof openSettings==="function" && typeof openMyProfile==="function"');print('boot',width,errors,flush=True)
  page.evaluate('openSettings()');assert page.locator('#settingsSave').is_disabled();assert page.locator('#restTimerSeconds').is_disabled()
  page.evaluate('''()=>{const m=document.getElementById('restTimerMode');m.value='auto';m.dispatchEvent(new Event('change',{bubbles:true}));const s=document.getElementById('restTimerSeconds');s.value='90';s.dispatchEvent(new Event('change',{bubbles:true}));}''');assert page.locator('#settingsSave').is_enabled();page.locator('#settingsSave').click();assert page.locator('#settingsSave').is_disabled();assert page.evaluate('MeuTreinoLocalSettings.read(localStorage).timer.seconds')==90
  page.locator('.settings-reset').click();page.locator('#ruleConfirmation button').last.click();assert page.locator('#restTimerMode').input_value()=='off';page.locator('#settingsPage .summary-back-btn').click();page.locator('#ruleConfirmation button').last.click();page.evaluate('closeHeaderMenu();openSettings()');assert page.locator('#restTimerMode').input_value()=='auto';assert page.locator('#settingsPage').evaluate('(x)=>x.scrollWidth<=x.clientWidth+1');page.evaluate('cancelSettings();closeHeaderMenu();openMyProfile()');
  for k,v in {'profileName':'Teste','profileBirth':'01011980','profileHeight':'1,80','profileWeight':'80'}.items():page.locator('#'+k).fill(v)
  page.locator('#profileSave').click();page.evaluate('openMyProfile()');page.locator('#weightEvolution summary').click();assert page.locator('#weightMetrics').inner_text().count('80,0 kg')==2;page.locator('#weightHistoryButton').click();assert page.locator('[data-delete]').is_disabled();page.locator('.weight-add').click();page.locator('#weightRecordDate').fill('2025-01-01');page.locator('#weightRecordValue').fill('84');page.locator('#weightRecordForm [type=submit]').click();assert page.locator('[data-edit]').count()==2;page.locator('[data-edit]').first.click();page.locator('#weightRecordValue').fill('79');page.locator('#weightRecordForm [type=submit]').click();assert page.locator('#profileWeight').input_value()=='79';page.locator('[data-delete]').last.click();page.locator('#ruleConfirmation button').last.click();assert page.locator('[data-edit]').count()==1;page.locator('.weight-close').click();page.locator('#profileReference summary').click();assert page.locator('#profileReference').evaluate('(x)=>x.open');assert page.locator('#weightEvolution').evaluate('(x)=>x.open');assert page.locator('#myProfilePage').evaluate('(x)=>x.scrollWidth<=x.clientWidth+1');assert not errors,errors
  # Startup last-page tracking only writes when explicitly selected.
  assert page.evaluate("localStorage.getItem('meuTreinoLastPageLocalV1')===null");page.evaluate('MeuTreinoSettingsNavigation.track()');assert page.evaluate("localStorage.getItem('meuTreinoLastPageLocalV1')===null");
  # Keyboard/modal background behavior and restoration of focus.
  page.locator('#weightHistoryButton').click();assert page.locator('#myProfilePage').evaluate('(x)=>x.inert');assert page.locator('html').evaluate('(x)=>x.classList.contains("modal-background-locked")');page.locator('.weight-add').click();page.keyboard.press('Escape');assert page.locator('#weightEditorDialog').count()==0;assert page.locator('#myProfilePage').evaluate('(x)=>x.inert');page.keyboard.press('Escape');assert page.locator('#weightHistoryDialog').count()==0;assert not page.locator('#myProfilePage').evaluate('(x)=>x.inert');assert page.locator('#weightHistoryButton').evaluate('(x)=>document.activeElement===x');
  # Exercise the actual export/import preparation routines on disposable data.
  result=page.evaluate('''()=>{
    const check=(v,m)=>{if(!v)throw Error(m);};const K='smartWorkoutProfileV1';
    const local=JSON.parse(localStorage.getItem(K));const history=local.weightHistoryV1;
    const raw=JSON.stringify(prepareBackupPayload(state,local,collectBackupSettings()));const payload=JSON.parse(raw);
    check(JSON.stringify(payload.backupProfile.weightHistoryV1)===JSON.stringify(history),'history exported');
    check(!Object.hasOwn(payload.backupSettings,MeuTreinoLocalSettings.key),'local preferences excluded');
    const preview=prepareBackupImport(raw);check(preview.hasProfile,'profile detected');
    const no=prepareBackupRestore(preview,state,{profile:false,layout:false});check(!Object.hasOwn(no.metadata,K),'selective profile preservation');
    const yes=prepareBackupRestore(preview,state,{profile:true,layout:false});check(JSON.stringify(JSON.parse(yes.metadata[K]).weightHistoryV1)===JSON.stringify(history),'round-trip history');
    const old=structuredClone(payload);delete old.backupProfile.weightHistoryV1;
    const oldPreview=prepareBackupImport(JSON.stringify(old));const restored=JSON.parse(prepareBackupRestore(oldPreview,state,{profile:true}).metadata[K]);
    check(restored.weightHistoryV1.length===1&&restored.weightHistoryV1[0].date===MeuTreinoWeightHistory.today(),'legacy seed');
    const invalid=structuredClone(payload);invalid.backupProfile.weightHistoryV1[0].w+=1;let rejected=false;try{prepareBackupImport(JSON.stringify(invalid));}catch(_){rejected=true;}check(rejected,'inconsistent history rejected');
    check(localStorage.getItem(K)===JSON.stringify(local),'preview did not write profile');
    return 'backup preparation OK';
  }''');print(result,width,flush=True);assert not errors,errors;print('UI harness OK',width,flush=True);page.close()
 b.close()
