import http.server, threading, json, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

server=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for name,viewport in [("desktop",{"width":1366,"height":768}),("mobile-emulado",{"width":390,"height":844})]:
        ctx=browser.new_context(viewport=viewport,accept_downloads=True,timezone_id="America/Sao_Paulo",is_mobile=name!="desktop",has_touch=name!="desktop")
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.wait_for_function("typeof state !== 'undefined' && typeof render === 'function'")
        assert page.evaluate("!workoutStorageReadBlocked"), "Inicializacao bloqueada"
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.24"
        print(name,"inicializacao OK",flush=True)
        page.evaluate("""() => {
            const e={id:'qa-carga',name:'QA Carga',muscle:'Peitoral',equipment:'-',execution:'-',grip:'-',sets:2,loads:['20','24'],note:''};
            state.catalogs.muscle=['Peitoral','Aeróbico'];
            state.exerciseCatalog=[e]; state.workouts.Segunda=[structuredClone(e)];
            delete state.emptyNewLibrary;
            ensureUnits123(state);
            const now=new Date().toISOString();
            state.completedWorkouts=[{id:'qa-h1',day:'Segunda',trainingId:state.trainingLibrary.current.id,planningCycle:planningCycle122(state.trainingLibrary.current),week:weekKey(),startedAt:now,finishedAt:now,exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,loads:['20','24'],completedSets:[true,true],measureUnit123:'kg'}]}];
            if(!save())throw Error('save falhou');
        }""")
        page.reload(wait_until="load")
        assert page.evaluate("state.workouts.Segunda[0].loads[0]==='20' && state.completedWorkouts.length===1"),"Persistencia falhou"
        print(name,"persistencia OK",flush=True)
        page.evaluate("openWeeklyEvolution(); selectWeeklyExercise(weeklyGroups()[0].key);")
        assert "22 kg" in page.locator("#weeklyEvolutionContent").inner_text(),"Media incorreta"
        page.evaluate("setWeeklyView('chart')")
        assert page.locator("#weeklyEvolutionContent svg").count()>0
        page.evaluate("closeWeeklyEvolution()")
        print(name,"evolucao e grafico OK",flush=True)
        with page.expect_download() as info:
            page.evaluate("exportData()")
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"backup.json"
            info.value.save_as(path)
            raw=json.loads(path.read_text())
            assert raw["completedWorkouts"][0]["exercises"][0]["measureUnit123"]=="kg"
            assert raw["workouts"]["Segunda"][0]["loads"][0]=="20"
            page.evaluate("state.workouts.Segunda[0].loads[0]='35'; if(!save())throw Error('save falhou')")
            page.evaluate("(raw)=>importData(new File([JSON.stringify(raw)],'qa.json',{type:'application/json'}))",raw)
            page.wait_for_function("!document.getElementById('importBackupConfirm').hidden")
            page.evaluate("confirmImportBackup()")
            assert page.evaluate("state.workouts.Segunda[0].loads[0]==='20' && state.completedWorkouts.length===1"), "Restauracao falhou"
            page.reload(wait_until="load")
            assert page.evaluate("state.workouts.Segunda[0].loads[0]==='20' && state.completedWorkouts.length===1")
        print(name,"exportacao, importacao e recarga OK",flush=True)
        page.wait_for_function("navigator.serviceWorker.controller!==null",timeout=20000)
        assert page.evaluate("caches.keys().then(keys=>keys.includes('meu-treino-v34'))")
        ctx.set_offline(True)
        page.reload(wait_until="load")
        assert page.evaluate("state.workouts.Segunda[0].loads[0]==='20' && state.completedWorkouts.length===1")
        ctx.set_offline(False)
        print(name,"cache v34 e modo offline OK",flush=True)
        assert not errors, repr(errors)
        ctx.close()
    browser.close()
server.shutdown()
