// Cobertura de execução de cenários representativos; não mede cobertura de ramos.
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const map=JSON.parse(read('src/sources.json')),template=read('src/index.template.html');
const scripts=Object.entries(map).filter(([,p])=>(Array.isArray(p)?p[0]:p).endsWith('.js')).map(([marker,p])=>{
 const files=(Array.isArray(p)?p:[p]).map(file=>({file,text:read(file)}));
 return {marker,files,text:files.map(f=>f.text).join('')};
});
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 try{res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'application/octet-stream'});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}
});
function merge(ranges){const out=[];for(const r of ranges.sort((a,b)=>a.start-b.start||a.end-b.end)){const last=out.at(-1);if(last&&r.start<=last.end)last.end=Math.max(last.end,r.end);else out.push({...r});}return out;}
(async()=>{
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'UTC'});
 await page.clock.setFixedTime(new Date('2026-12-03T15:00:00Z'));
 await page.coverage.startJSCoverage({resetOnNavigation:false,reportAnonymousScripts:true});
 await page.goto(url);await page.locator('#mtSessionGate').waitFor({state:'hidden',timeout:15000});
 assert.equal(await page.evaluate(()=>{day='Segunda';return futureCommit(x=>{const e={id:'coverage-a',name:'Supino A',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',note:'',sets:2,loads:['20','25']};x.exerciseCatalog=[e];x.workouts=Object.fromEntries(days.map(d=>[d,[]]));x.workouts.Segunda=[structuredClone(e)];x.selectedDay=day;delete x.emptyNewLibrary;x.futureAdjustments=[];});}),true);
 await page.evaluate(()=>{startWorkout();toggleSet(0,0,true);finishWorkout({automatic:true});});
 assert.equal(await page.evaluate(()=>state.sessions.Segunda.status),'finished');
 await page.evaluate(()=>{openSummaryPage();closeSummaryPage();openWeeklyEvolution();closeWeeklyEvolution();openFuturePage();futureOpenEditor({ficha:state.trainingLibrary.current.id,exerciseId:null,day:'Segunda'});});
 await page.locator('#futureEditorText').fill('Rascunho de cobertura');
 const entries=await page.coverage.stopJSCoverage();
 const reports=[];
 for(const script of scripts){
   const matches=entries.filter(e=>e.text===script.text);
   const ranges=merge(matches.flatMap(e=>e.ranges).map(r=>({start:Math.max(0,r.start),end:Math.min(script.text.length,r.end)})).filter(r=>r.end>r.start));
   let offset=0;
   for(const file of script.files){
      const end=offset+file.text.length;
      const covered=ranges.reduce((n,r)=>n+Math.max(0,Math.min(r.end,end)-Math.max(r.start,offset)),0);
      reports.push({file:file.file,sourceCaptured:matches.length>0,codeUnits:file.text.length,coveredCodeUnits:covered,percent:file.text.length?Math.round(10000*covered/file.text.length)/100:null});offset=end;
   }
 }
 const total=reports.reduce((n,x)=>n+x.codeUnits,0),covered=reports.reduce((n,x)=>n+x.coveredCodeUnits,0);
 const captured=reports.filter(x=>x.sourceCaptured).length;
 const report={method:'Chromium JS coverage, exact source match; UTF-16 code units, includes whitespace/comments; not line, function or branch coverage. Unmatched source is counted as not measured, not proof of dead code.',scenarios:['startup','seed disposable sheet','start workout','mark set','finish workout','summary','weekly evolution','future adjustment draft'],files:reports,totalCodeUnits:total,coveredCodeUnits:covered,percentOfAllSource:Math.round(10000*covered/total)/100,capturedFiles:captured,unmatchedFiles:reports.filter(x=>!x.sourceCaptured).map(x=>x.file)};
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports/coverage.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({coverage:report.percentOfAllSource,capturedFiles:captured,totalFiles:reports.length,unmatchedFiles:report.unmatchedFiles}));
 assert.ok(reports.some(x=>x.file.includes('/core/')&&x.coveredCodeUnits>0),'Não foi possível medir o núcleo; conferir correspondência das fontes.');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
