// Lista explícita de arquivos públicos. Preserva URLs PWA legadas nesta fase.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist');
fs.rmSync(out,{recursive:true,force:true});
for(const file of ['index.html','service-worker.js','sw.js','manifest.json','manifest.webmanifest','icons/icon-192-v2.png','icons/icon-512.svg']){
 const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);
}
