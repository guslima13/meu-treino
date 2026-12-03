// Confirma que a limpeza elimina apenas regras de estilo idênticas anteriores
// no mesmo contexto. Não altera fallback, ordem das regras restantes nem CSS de outros blocos.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const oldRef='6625c08a91e023aac0a052a4da8ef593f9978028';
const old=execFileSync('git',['show',oldRef+':src/styles/base.css'],{encoding:'utf8',maxBuffer:4*1024*1024});
const current=fs.readFileSync('src/styles/base.css','utf8');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const result=await page.evaluate(({old,current})=>{
   const canonical=text=>{const sheet=new CSSStyleSheet();sheet.replaceSync(text);return [...sheet.cssRules].map(r=>({type:r.type,text:r.cssText}));};
   const before=canonical(old),after=canonical(current);
   const remove=(input,other)=>{const result=[];let j=0,removed=0;for(let i=0;i<input.length;i++){
     if(j<other.length&&input[i].type===other[j].type&&input[i].text===other[j].text){result.push(input[i]);j++;continue;}
     if(input[i].type!==1||!input.slice(i+1).some(r=>r.type===1&&r.text===input[i].text))throw Error('Regra não redundante ou ordem alterada: '+input[i].text.slice(0,200));
     removed++;
   }if(j!==other.length)throw Error('Regras adicionadas ou reordenadas');return removed;};
   return {removed:remove(before,after),before:before.length,after:after.length};
  },{old,current});
  assert.equal(result.removed,6);console.log(JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
