import http.server, threading
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in [320,360,390,412,480,768,1366]:
        ctx=browser.new_context(viewport={"width":width,"height":844},is_mobile=width<600,has_touch=width<600,timezone_id="America/Sao_Paulo")
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.evaluate("openInfoCatalog()")
        assert page.locator("#newMuscleUnit123").count()==0
        g=page.evaluate("""() => {const p=document.getElementById('infoCatalogModal'),r=p.querySelector('h1').getBoundingClientRect();return {scroll:p.scrollWidth,client:p.clientWidth,left:r.left,right:r.right,viewport:innerWidth}}""")
        assert g["scroll"]<=g["client"]+1 and g["left"]>=0 and g["right"]<=g["viewport"]+1,g
        page.locator("#newMuscle").fill("QA Grupo")
        page.locator("[data-catalog-add=muscle]").click()
        assert page.locator("#catalogEditTitle").inner_text()=="Novo grupo muscular"
        assert page.locator("#catalogEditInput").input_value()=="QA Grupo"
        assert page.locator("#catalogEditUnit123").input_value()==""
        page.locator("#saveCatalogEditBtn").click()
        assert page.locator("#catalogNoticeTitle").inner_text()=="Tipo de registro obrigatório"
        page.evaluate("closeCatalogNotice()")
        field=page.locator("#catalogEditUnitField123")
        trigger=field.locator(".styled-select-trigger")
        a,b=field.bounding_box(),trigger.bounding_box()
        assert a and b and b["width"]>=a["width"]-2 and b["x"]>=0 and b["x"]+b["width"]<=width+1,(a,b)
        trigger.click()
        field.locator(".styled-select-menu").get_by_text("KG + Texto",exact=True).click()
        page.wait_for_timeout(450)
        page.locator("#saveCatalogEditBtn").click()
        assert page.evaluate("categoryUnit123('QA Grupo',state)==='mixed'")
        page.locator("[data-catalog-list=muscle]").click()
        assert page.locator("#catalogList-muscle .catalog-list-item").filter(has_text="QA Grupo").locator("span").first.inner_text()=="QA Grupo"
        page.evaluate("openCatalogEdit('muscle','QA Grupo')")
        assert page.locator("#catalogEditUnit123").input_value()=="mixed"
        page.evaluate("closeCatalogEdit();closeInfoCatalog()")
        print(width,"layout, cadastro obrigatório e edição OK",flush=True)
        page.evaluate("""() => {
          const make=(id)=>({id,name:id,muscle:'QA Grupo',equipment:'-',execution:'-',grip:'-',sets:4,loads:['10','10','10','10'],note:''});
          state.exerciseCatalog=[make('qa-one'),make('qa-two'),make('qa-three')];
          state.workouts.Segunda=structuredClone(state.exerciseCatalog);
          delete state.emptyNewLibrary;
          day='Segunda';state.selectedDay=day;
          state.sessions[day]={status:'active',startedAt:new Date().toISOString(),week:weekKey()};
          state.weeklyChecks[weekKey()]={Segunda_0:[true,true,true,true],Segunda_1:[true,false,false,false],Segunda_2:[false,false,false,false]};
          render();
        }""")
        buttons=page.locator("#exerciseList .exercise-done-btn")
        assert buttons.count()==3
        def status():
            return page.evaluate("""() => [...document.querySelectorAll('#exerciseList .exercise-done-btn')].map(b=>({state:b.getAttribute('aria-pressed'),bg:getComputedStyle(b).backgroundImage,color:getComputedStyle(b).backgroundColor,mark:getComputedStyle(b.querySelector('svg')).visibility,opacity:getComputedStyle(b.parentElement).opacity}))""")
        before=status()
        assert [x["state"] for x in before]==["true","mixed","false"],before
        assert "linear-gradient" in before[1]["bg"] and before[2]["mark"]=="hidden",before
        assert page.locator("#exerciseProgress").inner_text()=="1/3"
        assert page.locator("#setProgress").inner_text()=="5/12"
        page.evaluate("state.sessions[day].status='finished';render()")
        after=status()
        # Compare state and intrinsic colors, preserving the original parent dimming.
        assert [{k:v for k,v in x.items() if k!="opacity"} for x in after]==[{k:v for k,v in x.items() if k!="opacity"} for x in before],(before,after)
        assert all(abs(float(x["opacity"])-0.56)<0.01 for x in after),after
        assert all(abs(float(x["opacity"])-1)<0.01 for x in before[1:]),before
        print(width,"opacidade original preservada",before,after,flush=True)
        assert page.locator("#exerciseProgress").inner_text()=="1/3"
        assert page.locator("#setProgress").inner_text()=="5/12"
        assert not errors,repr(errors)
        print(width,"checks e contadores idênticos durante e após treino OK",flush=True)
        ctx.close()
    browser.close()
server.shutdown()
