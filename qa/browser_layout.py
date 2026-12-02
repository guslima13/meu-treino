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
        page.clock.set_fixed_time(__import__('datetime').datetime.fromisoformat('2026-12-02T14:00:00-03:00'))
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
        assert field.locator(".styled-select-menu .styled-select-option").all_text_contents()==["KG","Tempo","KG + Texto"]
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
        assert "linear-gradient" in before[1]["bg"] and before[2]["mark"]=="visible",before
        assert page.locator("#exerciseProgress").inner_text()=="1/3"
        assert page.locator("#setProgress").inner_text()=="5/12"
        page.evaluate("state.sessions[day].status='finished';render()")
        after=status()
        # Compare state and intrinsic colors, preserving the original parent dimming.
        assert [x["state"] for x in after]==["true","mixed","false"],after
        assert before[0]["color"]==after[0]["color"] and before[1]["bg"]==after[1]["bg"],(before,after)
        assert after[2]["color"]=="rgb(65, 75, 67)" and all(x["mark"]=="visible" for x in after),after
        assert all(abs(float(x["opacity"])-0.56)<0.01 for x in after),after
        assert all(abs(float(x["opacity"])-1)<0.01 for x in before[1:]),before
        print(width,"opacidade original preservada",before,after,flush=True)
        assert page.locator("#exerciseProgress").inner_text()=="1/3"
        assert page.locator("#setProgress").inner_text()=="5/12"
        # Exercise-level check must preserve the actual expanded/collapsed state.
        page.evaluate("""() => {
          state.sessions[day]={status:'active',startedAt:new Date().toISOString(),week:weekKey()};
          state.weeklyChecks[weekKey()][day+'_2']=[false,false,false,false];
          exerciseCollapseOverrides.set(day+'_2',false);
          render();
        }""")
        card=page.locator("#exerciseList .exercise[data-exercise-index='2']")
        check=card.locator(".exercise-done-btn")
        for collapsed in [False,True]:
            page.evaluate("(v)=>{exerciseCollapseOverrides.set(day+'_2',v);render()}",collapsed)
            for marked in [True,False]:
                page.wait_for_timeout(450)
                check.click()
                assert check.get_attribute("aria-pressed")==("true" if marked else "false")
                assert ("is-collapsed" in card.get_attribute("class").split())==collapsed
        # Today's cancelled session restores the notice, including a previously suppressed notice.
        page.evaluate("""() => {
          const today={1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado'}[new Date().getDay()];
          if(!today) throw Error('Use a weekday clock for this QA');
          const exercises=structuredClone(state.workouts.Segunda);
          state.workouts.Segunda=[]; state.workouts[today]=exercises;
          state.sessions={};state.weeklyChecks[weekKey()]={};
          day=today; state.selectedDay=day;
          state.todayNoticeDismissedDate=localDateKey();
          state.todayNoticeResumeAt=Date.now()+3600000;
          render();
        }""")
        page.evaluate("startWorkout()")
        assert page.evaluate("getWorkoutStatus().status")=="active"
        count=page.evaluate("state.completedWorkouts.length")
        page.evaluate("finishWorkout()")
        page.locator("#ruleConfirmation button.primary").click()
        assert page.evaluate("getWorkoutStatus().status")=="idle"
        assert page.evaluate("state.completedWorkouts.length")==count
        assert page.locator(".daybtn.today-notice").count()==1
        assert page.locator("#setProgress").inner_text()=="0/12"
        print(width,"check preserva abertura e cancelamento restaura aviso OK",flush=True)
        assert not errors,repr(errors)
        print(width,"checks e contadores idênticos durante e após treino OK",flush=True)
        ctx.close()
    browser.close()
server.shutdown()
