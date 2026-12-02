import http.server, threading, json, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for label,viewport in [("desktop",{"width":1366,"height":768}),("mobile-emulado",{"width":390,"height":844})]:
        ctx=browser.new_context(viewport=viewport,accept_downloads=True,timezone_id="America/Sao_Paulo",is_mobile=label!="desktop",has_touch=label!="desktop")
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.evaluate("openInfoCatalog()")
        page.locator("#newMuscle").fill("QA Forca")
        page.locator("[data-catalog-add=muscle]").click()
        assert page.locator("#catalogNoticeTitle").inner_text()=="Tipo de registro obrigatório"
        assert page.evaluate("!state.catalogs.muscle.includes('QA Forca')")
        page.evaluate("closeCatalogNotice()")
        def choose(id,value):
            page.locator("#"+id).evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));}",value)
        def add(name,unit):
            page.locator("#newMuscle").fill(name)
            choose("newMuscleUnit123",unit)
            page.locator("[data-catalog-add=muscle]").click()
            assert page.evaluate("([n,u])=>state.catalogs.muscle.includes(n)&&categoryUnit123(n,state)===u",[name,unit])
            assert page.locator("#newMuscleUnit123").input_value()==""
        add("QA Forca","kg")
        add("QA Resistência","time")
        add("QA Core","mixed")
        print(label,"cadastro obrigatório e três classificações OK",flush=True)
        page.evaluate("openCatalogEdit('muscle','QA Resistência')")
        assert page.locator("#catalogEditUnit123").input_value()=="time"
        page.locator("#catalogEditInput").fill("QA Cardio Renomeado")
        page.locator("#saveCatalogEditBtn").click()
        page.locator("#ruleConfirmation").get_by_role("button",name="Confirmar",exact=True).click()
        assert page.evaluate("categoryUnit123('QA Cardio Renomeado',state)==='time'")
        assert page.evaluate("!state.catalogs.muscle.includes('QA Resistência')")
        page.evaluate("closeInfoCatalog()")
        print(label,"edição com classificação selecionada e renomeação OK",flush=True)
        page.evaluate("""() => {
          const make=(id,muscle,loads)=>({id,name:id,muscle,sets:loads.length,loads,equipment:'-',execution:'-',grip:'-',note:''});
          const e=make('qa-mixed','QA Core',['Corpo','10','15']);
          const k=make('qa-kg','QA Forca',['20']);
          const t=make('qa-time','QA Cardio Renomeado',['00:30']);
          state.exerciseCatalog=[e,k,t];state.workouts.Segunda=[structuredClone(e),structuredClone(k),structuredClone(t)];
          delete state.emptyNewLibrary;
          const now=new Date().toISOString();
          state.completedWorkouts=[{id:'qa-mixed-h',day:'Segunda',trainingId:state.trainingLibrary.current.id,planningCycle:planningCycle122(state.trainingLibrary.current),week:weekKey(),startedAt:now,finishedAt:now,exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,loads:e.loads.slice(),completedSets:[true,true,true],measureUnit123:'mixed'}]}];
          if(!save())throw Error('save falhou');
        }""")
        page.evaluate("editExercise(-1,null,state.exerciseCatalog[0])")
        assert page.locator("#editLoad0").get_attribute("data-mixed-field")=="true"
        assert page.locator(".load-control").first.locator("button").first.is_disabled()
        page.locator("#editLoad0").fill("Elástico")
        assert page.evaluate("!!auditLoadMessage(document.getElementById('editLoad0'))")
        page.locator("#editLoad0").fill("corpo")
        assert page.evaluate("!auditLoadMessage(document.getElementById('editLoad0'))&&readLoadFields()[0]==='Corpo'")
        page.locator("#editLoad1").fill("10")
        page.locator(".load-control").nth(1).locator("button").first.click()
        assert page.locator("#editLoad1").input_value()=="11,25"
        page.evaluate("closeModal();editExercise(-1,null,state.exerciseCatalog[1])")
        assert page.locator("#editLoad0").get_attribute("inputmode")=="decimal"
        page.locator("#editLoad0").fill("Corpo")
        assert page.evaluate("!!auditLoadMessage(document.getElementById('editLoad0'))")
        page.locator("#editLoad0").fill("0")
        assert page.evaluate("!auditLoadMessage(document.getElementById('editLoad0'))")
        page.evaluate("closeModal();editExercise(-1,null,state.exerciseCatalog[2])")
        assert page.locator("#editLoad0").get_attribute("data-time-field")=="true"
        page.locator(".load-control").first.locator("button").first.click()
        assert page.evaluate("parseTimeMinutes(document.getElementById('editLoad0').value)===35")
        page.evaluate("closeModal()")
        print(label,"campos KG, tempo, Corpo e setas OK",flush=True)
        page.evaluate("openWeeklyEvolution();selectWeeklyExercise(weeklyGroups().find(e=>e.group.name==='qa-mixed').key)")
        assert page.evaluate("weeklyMean120([{aerobic:false,loads:['Corpo','10','15'],done:[true,true,true]}],false)===12.5")
        assert "Corpo" in page.locator("#weeklyEvolutionContent").inner_text() or "12,5 kg" in page.locator("#weeklyEvolutionContent").inner_text()
        page.evaluate("closeWeeklyEvolution();openInfoCatalog();openCatalogEdit('muscle','QA Core')")
        choose("catalogEditUnit123","kg")
        print("ANTES DA CONFIRMACAO",page.evaluate("""() => ({pending:pendingCatalogEdit,rename:pendingExerciseRename,old:categoryUnit123('QA Core',state),newUnit:document.getElementById('catalogEditUnit123').value,editing:!!state.editRollback,building:!!state.buildMode,active:hasWorkoutInProgress(),protected:protectedWorkoutDay(),dialog:document.getElementById('catalogEditDialog').hidden})"""),flush=True)
        # Respeita a proteção existente contra repetição de ações críticas (400 ms).
        page.wait_for_timeout(450)
        page.locator("#saveCatalogEditBtn").click()
        print("DEPOIS DA CONFIRMACAO",page.evaluate("""() => ({pending:pendingCatalogEdit,old:categoryUnit123('QA Core',state),newUnit:document.getElementById('catalogEditUnit123').value,rule:document.getElementById('ruleConfirmation')?.innerText,notice:document.getElementById('catalogNotice').hidden?null:document.getElementById('catalogNotice').innerText})"""),"errors",errors,flush=True)
        assert page.locator("#ruleConfirmation").count()==1, "Diálogo de confirmação não apareceu"
        page.locator("#ruleConfirmation").get_by_role("button",name="Voltar",exact=True).click()
        assert page.evaluate("categoryUnit123('QA Core',state)==='mixed'&&state.exerciseCatalog[0].loads[0]==='Corpo'")
        page.wait_for_timeout(450)
        page.locator("#saveCatalogEditBtn").click()
        page.locator("#ruleConfirmation").get_by_role("button",name="Confirmar",exact=True).click()
        assert page.evaluate("categoryUnit123('QA Core',state)==='kg'&&state.exerciseCatalog[0].loads[0]===''&&state.exerciseCatalog[0].loads[1]==='10'")
        assert page.evaluate("state.completedWorkouts[0].exercises[0].measureUnit123==='mixed'&&state.completedWorkouts[0].exercises[0].loads[0]==='Corpo'")
        page.evaluate("closeInfoCatalog()")
        print(label,"cancelamento, reclassificação e histórico preservado OK",flush=True)
        with page.expect_download() as download:
            page.evaluate("exportData()")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"backup.json";download.value.save_as(path)
            data=json.loads(path.read_text())
            assert data["appSchema"]==112
            assert data["muscleUnits123"]["qa core"]=="kg"
            assert data["completedWorkouts"][0]["exercises"][0]["loads"][0]=="Corpo"
            page.evaluate("(data)=>importData(new File([JSON.stringify(data)],'qa.json',{type:'application/json'}))",data)
            page.wait_for_function("!document.getElementById('importBackupConfirm').hidden")
            page.evaluate("confirmImportBackup()")
        page.reload(wait_until="load")
        assert page.evaluate("categoryUnit123('QA Core',state)==='kg'&&state.completedWorkouts[0].exercises[0].loads[0]==='Corpo'")
        print(label,"backup esquema 112 e persistência OK",flush=True)
        assert not errors,repr(errors)
        ctx.close()
    browser.close()
server.shutdown()
