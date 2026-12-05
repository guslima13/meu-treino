const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium',root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();try{res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});res.end(fs.readFileSync(p));}catch{res.writeHead(404).end();}});
(async()=>{let b;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));b=await require('playwright')[engine].launch();const p=await b.newPage({serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:390,height:844}});
await p.goto('http://127.0.0.1:'+server.address().port+'/?auditoria-legado=1');await p.locator('#mtSessionGate').waitFor({state:'hidden',timeout:20000});await p.evaluate(()=>openWeeklyEvolution());
const cases=[{v:[0,0,0,0]},{v:[10,20,30,40]},{v:[40,30,20,10]},{v:[0,100,0,100]},{v:[14.17,14.63,14.17,14.63]},{v:[0,1234.56,20,1000]},{v:[12345.67,12346,12347,12348]},{v:[null,0,null,15]},{v:[30,null,45,null]},{v:[10,15,null,20]},{v:[null,10,20,null]},{v:[null,null,null,20]},{v:[15,60,120,180],time:true},{v:[0,600,1200,59999],time:true}];
let checked=0;const minimum=8;
for(const [width,height] of [[320,640],[360,640],[390,844],[450,844],[844,390],[1280,800]]){
 await p.setViewportSize({width,height});
 for(const scenario of cases){
  const report=await p.evaluate(({v,time})=>{const host=document.getElementById('weeklyEvolutionContent');host.innerHTML='<div class="weekly-chart-wrap weekly131-chart"><div class="weekly131-section-heading"><h3>Média por semana</h3></div>'+weeklyChartSvg(v.map((average,i)=>({average,current:i===3})),!!time)+'</div>';const svg=host.querySelector('svg'),vb=svg.viewBox.baseVal;
   const box=e=>{const r=e.getBBox();return {l:r.x,r:r.x+r.width,t:r.y,b:r.y+r.height,text:e.textContent};};
   const ys=[...svg.querySelectorAll('.weekly-axis-y')].map(box),xs=[...svg.querySelectorAll('.weekly-axis-x')].map(box),labels=[...svg.querySelectorAll('.weekly-point-label')].map(box),points=[...svg.querySelectorAll('circle.dot')];
   const grid=[...svg.querySelectorAll('line.gridline')].map(e=>Number(e.getAttribute('y1'))),weekBaseline=Number(svg.querySelector('.weekly-axis-x').getAttribute('y')),heading=host.querySelector('.weekly131-section-heading'),headingGap=svg.getBoundingClientRect().top-heading.getBoundingClientRect().bottom;
   return {width:vb.width,height:vb.height,topSpace:grid[0],plotHeight:grid.at(-1)-grid[0],bottomSpace:weekBaseline-grid.at(-1),headingGap,ys,xs,labels,points:points.length,titles:points.map(p=>p.querySelector('title').textContent),expected:v.filter(x=>x!==null).map(x=>weeklyFmtAvg(x,!!time)),segments:svg.querySelectorAll('line.trend').length,areas:svg.querySelectorAll('.weekly-chart-area').length,chips:[...svg.querySelectorAll('.weekly-latest-chip')].map(box),latest:[...svg.querySelectorAll('.weekly-latest-value')].map(box),current:svg.querySelector('.weekly-axis-current')?.textContent,scroll:document.documentElement.scrollWidth,viewport:innerWidth};
  },scenario);
  const msg=JSON.stringify({width,scenario,report});assert.equal(report.topSpace,40,msg);assert.equal(report.bottomSpace,45,msg);assert.equal(report.plotHeight,width<=600?212:282,msg);assert.ok(Math.abs(report.headingGap-10)<=1,msg);assert.equal(report.points,report.expected.length,msg);assert.equal(report.ys.length,5,msg);assert.equal(report.xs.length,4,msg);
  assert.ok(report.titles.every((t,i)=>t.endsWith(': '+report.expected[i])),msg);
  assert.equal(report.segments,scenario.v.slice(1).filter((x,i)=>x!==null&&scenario.v[i]!==null).length,msg);
  assert.equal(report.labels.length,report.expected.length,msg);
  assert.equal(report.areas,report.segments,msg);assert.equal(report.chips.length,1,msg);assert.equal(report.latest.length,1,msg);assert.equal(report.latest[0].text,report.expected.at(-1),msg);assert.equal(report.current,'Atual',msg);
  if(!scenario.time)assert.ok(report.ys.every(a=>a.text.endsWith(' kg')),msg);
  for(const b of report.chips){assert.ok(report.ys.every(a=>b.l-a.r>=minimum)&&report.xs.every(a=>a.t-b.b>=minimum),msg);assert.ok(b.l>=0&&b.r<=report.width&&b.t>=0&&b.b<=report.height,msg);}
  assert.deepEqual(report.labels.map(x=>x.text),report.expected,msg);
  for(const b of [...report.ys,...report.xs,...report.labels])assert.ok(b.l>=-0.5&&b.r<=report.width+0.5&&b.t>=-0.5&&b.b<=report.height+0.5,msg);
  for(const b of report.labels){assert.ok(report.ys.every(a=>b.l-a.r>=minimum),msg);assert.ok(report.xs.every(a=>a.t-b.b>=minimum),msg);}
  for(let i=0;i<report.labels.length;i++)for(let j=i+1;j<report.labels.length;j++){const a=report.labels[i],b=report.labels[j];assert.ok(a.r+2<=b.l||b.r+2<=a.l||a.b+2<=b.t||b.b+2<=a.t,msg);}
  assert.ok(report.scroll<=report.viewport+1,msg);checked++;
 }
}
console.log(JSON.stringify({engine,chartSpacing:checked,viewports:6,axisClearanceSvgUnits:minimum,topSpace:40,bottomSpace:45,plotHeightPreserved:true,headingGap:10,allDataLabels:true,gapsPreserved:true}));await p.close();
}finally{await b?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
