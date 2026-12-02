import functools, http.server, json, subprocess, tempfile, threading, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

OLD="88d62e7910c57ace2376568b454c2c18e953f02d"
paths=["index.html","service-worker.js","manifest.json","icons/icon-512.svg","icons/icon-192-v2.png"]
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    def install_old():
        for name in paths:
            dest=root/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(subprocess.check_output(["git","show",f"{OLD}:{name}"]))
    def install_new():
        for name in paths:
            shutil.copyfile(name,root/name)
    class Handler(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("Cache-Control","no-store")
            super().end_headers()
    install_old()
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        browser=p.chromium.launch()
        ctx=browser.new_context(timezone_id="America/Sao_Paulo",viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.wait_for_function("navigator.serviceWorker.controller!==null")
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.22"
        assert page.evaluate("caches.keys().then(keys=>keys.includes('meu-treino-v32'))")
        page.evaluate("""() => {
            const e={id:'qa-old',name:'QA Antigo',muscle:'Aeróbico',equipment:'-',execution:'-',grip:'-',sets:1,loads:['00:30'],note:''};
            state.catalogs.muscle=['Aeróbico'];state.exerciseCatalog=[e];state.workouts.Segunda=[structuredClone(e)];
            delete state.emptyNewLibrary;
            const now=new Date().toISOString();
            state.completedWorkouts=[{id:'qa-old-h',day:'Segunda',trainingId:state.trainingLibrary.current.id,week:weekKey(),startedAt:now,finishedAt:now,exercises:[{exerciseId:e.id,exerciseName:e.name,muscle:e.muscle,loads:['00:30'],completedSets:[true]}]}];
            if(!save())throw Error('save anterior falhou');
        }""")
        assert page.evaluate("state.completedWorkouts[0].exercises[0].measureUnit123===undefined")
        print("versao oficial v32 e dados legados OK",flush=True)
        page.evaluate("openWeeklyEvolution()")
        install_new()
        page.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
        page.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)",timeout=30000)
        page.wait_for_function("document.getElementById('reviewUpdateNotice')?.hidden===false")
        assert page.locator("#safeUpdateDialog").count()==0
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.22"
        assert page.evaluate("caches.keys().then(keys=>keys.includes('meu-treino-v32')&&keys.includes('meu-treino-v33'))")
        print("atualizacao aguardando enquanto tela em uso OK",flush=True)
        page.evaluate("closeWeeklyEvolution()")
        page.locator("#safeUpdateDialog").wait_for(timeout=20000)
        with page.expect_navigation(wait_until="load",timeout=30000):
            page.locator("#safeUpdateDialog").get_by_role("button",name="Atualizar",exact=True).click()
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.23"
        page.wait_for_function("caches.keys().then(keys=>keys.includes('meu-treino-v33')&&!keys.includes('meu-treino-v32'))")
        assert page.evaluate("state.workouts.Segunda[0].loads[0]==='00:30' && state.completedWorkouts[0].id==='qa-old-h' && state.completedWorkouts[0].exercises[0].measureUnit123==='time'")
        print("ativacao autorizada v33 e migracao historica OK",flush=True)
        ctx.set_offline(True)
        page.reload(wait_until="load")
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.23"
        assert page.evaluate("state.completedWorkouts[0].exercises[0].loads[0]==='00:30'")
        print("recarga offline apos atualizacao e preservacao dos dados OK",flush=True)
        ctx.set_offline(False)
        page.evaluate("save()")
        assert page.evaluate("JSON.parse(localStorage.getItem(\'smartWorkoutData\')).appSchema===112")
        before=page.evaluate("localStorage.getItem(\'smartWorkoutData\')")
        install_old()
        page.evaluate("Promise.all([navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))),caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k))))])")
        page.close()
        page=ctx.new_page()
        page.goto(url,wait_until="load")
        assert page.locator(".menu-version").text_content().strip()=="Versão 1.1.22"
        assert page.evaluate("workoutStorageReadBlocked")
        assert page.evaluate("localStorage.getItem(\'smartWorkoutData\')")==before
        assert page.evaluate("save()") is False
        assert page.evaluate("localStorage.getItem(\'smartWorkoutData\')")==before
        print("versao anterior bloqueia esquema 112 sem sobrescrever dados OK",flush=True)
        assert not errors,repr(errors)
        ctx.close()
        browser.close()
    server.shutdown()
