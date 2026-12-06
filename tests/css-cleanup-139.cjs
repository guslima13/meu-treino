// Confirma que a limpeza elimina apenas regras de estilo idênticas anteriores
// no mesmo contexto. Não altera fallback, ordem das regras restantes nem CSS de outros blocos.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const current=fs.readFileSync('src/styles/base.css','utf8');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const result=await page.evaluate(current=>{
   const sheet=new CSSStyleSheet();sheet.replaceSync(current);
   const rules=[...sheet.cssRules].filter(r=>r.type===1);
   const undo=rules.find(r=>r.selectorText==='.undo-toast button');
   const hover=rules.find(r=>r.selectorText==='.undo-toast button:hover');
   if(!undo||!hover)throw Error('Regras dos controles de desfazer ausentes');
   return {ruleCount:rules.length,undo:{borderTopWidth:undo.style.borderTopWidth,cursor:undo.style.cursor,whiteSpace:undo.style.whiteSpace,color:undo.style.color},hover:true};
  },current);
  assert.ok(result.ruleCount>0);
  assert.equal(result.undo.borderTopWidth,'0px');
  assert.equal(result.undo.cursor,'pointer');
  assert.equal(result.undo.whiteSpace,'nowrap');
  assert.ok(result.undo.color.includes('var(--accent)'));
  assert.equal(result.hover,true);
  console.log(JSON.stringify({baseStylesheetParsed:true,undoButton:result.undo,ruleCount:result.ruleCount}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

// Etapa 10: declarações idênticas, incondicionais e de mesma especificidade,
// mantidas no bloco posterior. Preserva todas as demais declarações e sua ordem.
{
 const priorRef='9fd830837f5532352e24ae66487d5ad032b20046';
 const source='src/styles/43-weekly-evolution-finish-136.css';
 const laterSource='src/styles/44-weekly-evolution-alignment-137.css';
 const prior=execFileSync('git',['show',priorRef+':'+source],{encoding:'utf8'});
 const later=execFileSync('git',['show','b1c054fcd63632b3a217e281a7111a4d18a36c63:'+laterSource],{encoding:'utf8'});
 assert.equal(later,execFileSync('git',['show',priorRef+':'+laterSource],{encoding:'utf8'}));
 const template=fs.readFileSync('src/index.template.html','utf8');
 assert.ok(template.indexOf('<style id="weekly-evolution-finish-136">__MT_SOURCE_BLOCK_63__</style>')>=0);
 assert.ok(template.indexOf('<style id="weekly-evolution-alignment-137">__MT_SOURCE_BLOCK_64__</style>')>template.indexOf('<style id="weekly-evolution-finish-136">__MT_SOURCE_BLOCK_63__</style>'));
 const removals=[["#weeklyEvolutionPage .weekly131-overview .weekly-period-summary",["grid-template-columns:repeat(3,minmax(0,1fr))","gap:6px","align-items:stretch"]],["#weeklyEvolutionPage .weekly131-overview .weekly-period-summary>div",["box-sizing:border-box","display:grid","gap:5px","min-width:0"]],["#weeklyEvolutionPage .weekly131-overview .weekly-period-summary small",["font-size:11px","line-height:14px","overflow-wrap:anywhere"]],["#weeklyEvolutionPage .weekly131-overview .weekly-period-summary strong",["overflow-wrap:anywhere"]],["#weeklyEvolutionPage .weekly-series>.weekly-series-item",["align-items:center"]],["#weeklyEvolutionPage .weekly-series .weekly-series-value",["overflow-wrap:anywhere"]]];
 let expected=prior,removed=0;
 for(const [selector,values] of removals){
   const lines=expected.split('\n').filter(line=>line.startsWith(selector+'{'));
   const subsequent=later.split('\n').filter(line=>line.startsWith(selector+'{'));
   assert.equal(lines.length,1);assert.equal(subsequent.length,1);
   const declarations=line=>line.slice(line.indexOf('{')+1,-1).split(';');
   const previous=declarations(lines[0]),retained=declarations(subsequent[0]);
   for(const value of values){assert.equal(previous.filter(d=>d===value).length,1);assert.ok(retained.includes(value));removed++;}
   expected=expected.replace(lines[0],selector+'{'+previous.filter(d=>!values.includes(d)).join(';')+'}');
 }
 assert.equal(removed,13);assert.equal(fs.readFileSync(source,'utf8'),expected);
 console.log(JSON.stringify({redundantDeclarationsRemoved:removed}));
}
