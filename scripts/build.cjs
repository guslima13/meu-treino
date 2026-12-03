// Gera exatamente o HTML de execução, preservando a ordem original de CSS e scripts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
let html=read('src/index.template.html');
for(const [marker,source] of Object.entries(JSON.parse(read('src/sources.json')))){
  assert.equal(html.split(marker).length,2,'Marcador ausente ou duplicado: '+marker);
  html=html.replace(marker,()=>Array.isArray(source)?source.map(read).join(''):read(source));
}
assert.ok(!html.includes('__MT_SOURCE_'),'Marcador de compilação não resolvido');
for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(script[1]);
const target=path.join(root,'index.html');
if(process.argv.includes('--check')){
  assert.equal(Buffer.compare(Buffer.from(html),fs.readFileSync(target)),0,'index.html não corresponde às fontes. Execute node scripts/build.cjs e revise o diff.');
}else{
  fs.writeFileSync(target,html);
}
console.log('HTML validado; SHA-256 '+crypto.createHash('sha256').update(html).digest('hex'));
