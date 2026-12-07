// Diagnostic coverage of the existing default-runtime integration suite.
// Original suite and production sources are not modified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const map=JSON.parse(read('src/sources.json')),template=read('src/index.template.html');
const scripts=Object.entries(map).filter(([,p])=>(Array.isArray(p)?p[0]:p).endsWith('.js')).map(([marker,p])=>{
 const files=(Array.isArray(p)?p:[p]).map(file=>({file,text:read(file)}));
 return {marker,files,text:files.map(f=>f.text).join('')};
});
function merge(ranges){const out=[];for(const r of ranges.sort((a,b)=>a.start-b.start||a.end-b.end)){const last=out.at(-1);if(last&&r.start<=last.end)last.end=Math.max(last.end,r.end);else out.push({...r});}return out;}

// V8 returns nested function/block ranges, including zero-count ranges.
// Partition at every boundary and use the most specific enclosing range.
// Never count a whole enclosing script as executed over an unexecuted function.
function executedRanges(entry,length){
 const ranges=entry.functions.flatMap(f=>f.ranges).map(r=>({start:Math.max(0,r.startOffset),end:Math.min(length,r.endOffset),count:r.count})).filter(r=>r.end>r.start);
 const points=[...new Set(ranges.flatMap(r=>[r.start,r.end]))].sort((a,b)=>a-b);
 const out=[];
 for(let i=0;i+1<points.length;i++){
  const start=points[i],end=points[i+1];let best=null;
  for(const r of ranges)if(r.start<=start&&r.end>=end&&(!best||r.end-r.start<best.end-best.start||(r.end-r.start===best.end-best.start&&r.count<best.count)))best=r;
  if(best?.count>0)out.push({start,end});
 }
 return merge(out);
}
assert.deepEqual(executedRanges({functions:[{ranges:[{startOffset:0,endOffset:20,count:1},{startOffset:4,endOffset:12,count:0}]},{ranges:[{startOffset:6,endOffset:9,count:1}]}]},20),[{start:0,end:4},{start:6,end:9},{start:12,end:20}]);


const active=new Map(),entries=[],pages=[];
async function start(page,label){
 assert.ok(!active.has(page));await page.coverage.startJSCoverage({resetOnNavigation:false,reportAnonymousScripts:true});active.set(page,label);
}
async function stop(page){
 if(!active.has(page))return;const label=active.get(page);active.delete(page);
 const measured=await page.coverage.stopJSCoverage();pages.push({label,entries:measured.length});entries.push(...measured);
}
async function stopContext(ctx){for(const p of ctx.pages())await stop(p);}
function write(suiteFailed){
 const reports=[];
 for(const script of scripts){
  const matches=entries.filter(e=>e.source===script.text&&Array.isArray(e.functions));
  const ranges=merge(matches.flatMap(e=>executedRanges(e,script.text.length)));let offset=0;
  for(const file of script.files){
   const end=offset+file.text.length;
   const covered=ranges.reduce((n,r)=>n+Math.max(0,Math.min(r.end,end)-Math.max(r.start,offset)),0);
   reports.push({file:file.file,sourceCaptured:matches.length>0,codeUnits:file.text.length,coveredCodeUnits:covered,percent:file.text.length?Math.round(10000*covered/file.text.length)/100:null});offset=end;
  }
 }
 const total=reports.reduce((n,x)=>n+x.codeUnits,0),covered=reports.reduce((n,x)=>n+x.coveredCodeUnits,0);
 const storage=reports.filter(x=>x.file.startsWith('src/storage/'));
 const report={method:'Chromium V8 union of measured default IndexedDB integrated UI scenarios, exact source match, UTF-16 units including whitespace/comments; not branch/line coverage, not all suites. Unmeasured is not dead code.',suiteFailed,pages,files:reports,totalCodeUnits:total,coveredCodeUnits:covered,percentOfAllSource:Math.round(10000*covered/total)/100,capturedFiles:reports.filter(x=>x.sourceCaptured).length,unmatchedFiles:reports.filter(x=>!x.sourceCaptured).map(x=>x.file),storageFiles:storage.map(x=>({file:x.file,percent:x.percent,sourceCaptured:x.sourceCaptured}))};
 fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports','coverage-indexeddb.json'),JSON.stringify(report,null,2)+'\n');
 console.log('INDEXEDDB_COVERAGE '+JSON.stringify({suiteFailed,pages:pages.length,coverage:report.percentOfAllSource,capturedFiles:report.capturedFiles,totalFiles:reports.length,unmatchedFiles:report.unmatchedFiles,storageFiles:report.storageFiles}));
 assert.ok(pages.length>=6,'Missing coverage pages');assert.ok(storage.every(x=>x.sourceCaptured&&x.coveredCodeUnits>0),'Storage source measurement incomplete');
}
module.exports={start,stop,stopContext,write};
