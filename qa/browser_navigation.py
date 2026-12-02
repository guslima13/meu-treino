import http.server, threading
from datetime import datetime
from playwright.sync_api import sync_playwright
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in [320,360,390,412,480,768,1366]:
        ctx=browser.new_context(viewport={"width":width,"height":844},is_mobile=width<600,has_touch=width<600,timezone_id="America/Sao_Paulo")
        page=ctx.new_page()
        page.clock.set_fixed_time(datetime.fromisoformat("2026-12-02T14:00:00-03:00"))
        page.goto(url,wait_until="load")
        page.evaluate("""() => {
          const make=(id)=>({id,name:id,muscle:'Peito',equipment:'-',execution:'-',grip:'-',sets:4,loads:['10','10','10','10'],note:''});
          state.workouts.Segunda=['complete','partial','none'].map(make);
          state.workouts.Terca=[make('other')];
          state.workouts['Terça']=[make('other')];
          state.sessions.Segunda={status:'finished',startedAt:'2026-11-30T12:00:00-03:00',finishedAt:'2026-11-30T13:00:00-03:00',week:weekKey(),resetExpiresAt:null,returnExpiresAt:null};
          state.weeklyChecks[weekKey()]={Segunda_0:[true,true,true,true],Segunda_1:[true,false,false,false],Segunda_2:[false,false,false,false]};
          day='Terça';render();
          window.samples126=[];
          const original=alignExerciseDragHandles;
          alignExerciseDragHandles=function(...args){
            if(day==='Segunda'){
              const cards=[...document.querySelectorAll('#exerciseList .exercise')];
              if(cards.length===3)window.samples126.push(cards.map(c=>({closed:c.classList.contains('exercise-week-closed'),opacity:getComputedStyle(c.querySelector('.exercise-head-controls')).opacity,head:getComputedStyle(c.querySelector('.exhead>div:first-child')).opacity,background:getComputedStyle(c.querySelector('.exercise-done-btn')).backgroundColor,mark:getComputedStyle(c.querySelector('.exercise-done-btn svg')).visibility,disabled:c.querySelector('.exercise-done-btn').disabled})));
            }
            return original.apply(this,args);
          };
        }""")
        for _ in range(4):
            page.locator('.daybtn[data-day="Segunda"]').click()
            page.wait_for_timeout(30)
            sample=page.evaluate("samples126.at(-1)")
            assert sample and len(sample)==3,sample
            assert all(x["closed"] and x["opacity"]=="0.56" and x["head"]=="0.56" and x["mark"]=="visible" and x["disabled"] for x in sample),sample
            assert sample[0]["background"]=="rgb(36, 155, 40)" and sample[2]["background"]=="rgb(65, 75, 67)",sample
            assert page.locator("#exerciseProgress").inner_text()=="1/3"
            assert page.locator("#setProgress").inner_text()=="5/12"
            page.locator('.daybtn[data-day="Terça"]').click()
            assert page.locator("#exerciseList .exercise-week-closed").count()==0
        print(width,"estado fechado correto desde primeira medição, quatro navegações OK",flush=True)
        ctx.close()
    browser.close()
server.shutdown()
