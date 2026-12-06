// Inventário de fontes e referências textuais. Não é um analisador de escopo AST.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sources=JSON.parse(read('src/sources.json')),template=read('src/index.template.html');
const paths=Object.values(sources).flat();
assert.equal(new Set(paths).size,paths.length,'Fonte repetida no mapa');
for(const marker of Object.keys(sources))assert.equal(template.split(marker).length,2,'Marcador ausente ou duplicado: '+marker);
function walk(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);}
const all=[...walk('src/styles'),...walk('src/scripts'),...walk('src/storage'),...walk('src/features')].filter(p=>/\.(css|js)$/.test(p)).sort();
assert.deepEqual(paths.slice().sort(),all,'Fonte sem referência no mapa ou arquivo ausente');
const js=paths.filter(p=>p.endsWith('.js')).map(file=>({file,text:read(file)}));
const css=paths.filter(p=>p.endsWith('.css')).map(file=>({file,text:read(file)}));
const declared=new Map();
for(const {file,text} of js)for(const m of text.matchAll(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)){
 const name=m[1];if(!declared.has(name))declared.set(name,new Set());declared.get(name).add(file);
}
const dependencies=js.map(({file,text})=>{
 const tokens=new Set(text.match(/[A-Za-z_$][\w$]*/g)||[]);
 const matches=new Map();
 for(const token of tokens)for(const owner of declared.get(token)||[])if(owner!==file){
   if(!matches.has(owner))matches.set(owner,[]);matches.get(owner).push(token);
 }
 return {file,lines:text.split('\n').length,codeUnits:text.length,references:[...matches].map(([target,names])=>({target,names:names.sort()})).sort((a,b)=>a.target.localeCompare(b.target))};
});
const styleInventory=css.map(({file,text})=>({file,lines:text.split('\n').length,important:(text.match(/!important\b/gi)||[]).length}));
const fingerprints=paths.map(file=>({file,sha256:crypto.createHash('sha256').update(read(file)).digest('hex')}));
const report={method:'Heuristic identifier references; comments, strings, local declarations and shadowing may create false positives. Not a dead-code detector.',files:{javascript:js.length,css:css.length},functionNames:declared.size,repeatedNames:[...declared].filter(([,owners])=>owners.size>1).map(([name,owners])=>({name,files:[...owners]})),dependencies,styleInventory,importantOccurrences:styleInventory.reduce((n,x)=>n+x.important,0),fingerprints};
fs.mkdirSync(path.join(root,'reports'),{recursive:true});
fs.writeFileSync(path.join(root,'reports/structure.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sourceFiles:paths.length,functionNames:report.functionNames,importantOccurrences:report.importantOccurrences,repeatedNames:report.repeatedNames}));
