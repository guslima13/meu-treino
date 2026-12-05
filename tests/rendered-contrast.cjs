// Rendered contrast diagnostics, in disposable Playwright pages only.
// No production CSS is modified. Four captures of the same element:
// original, transparent text fill, black fill, white fill. Black/white
// difference identifies glyph pixels and guards against sampling empty space.
// The measured original pixel includes anti-aliasing, opacity and compositing;
// it is a conservative sample, not an exhaustive WCAG verdict.
const assert=require('node:assert/strict');
const attr='data-mt-rendered-contrast-audit';
async function sample(page,target){
 if(target.length!==1||typeof target[0]!=='string')return {target,status:'manual',reason:'nested selector'};
 const el=page.locator(target[0]);
 if(await el.count()!==1)return {target,status:'manual',reason:'ambiguous selector'};
 if(!await el.isVisible())return {target,status:'manual',reason:'not rendered in tested state'};
 const info=await el.evaluate(e=>{
  const cs=getComputedStyle(e),direct=[...e.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
  const text=direct.map(n=>n.textContent.trim()).join(' ');
  return {text:text.slice(0,100),fontSize:cs.fontSize,fontWeight:cs.fontWeight,foreground:cs.color,disabled:!!e.closest(':disabled'),hidden:e.getAttribute('aria-hidden')==='true',html:e.namespaceURI==='http://www.w3.org/1999/xhtml',shadow:cs.textShadow,threshold:parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.6667&&Number(cs.fontWeight)>=700)?3:4.5};
 });
 const base={target,...info};
 if(info.disabled)return {...base,status:'exempt',reason:'native disabled control'};
 if(!info.html||!info.text||info.hidden)return {...base,status:'manual',reason:'SVG, symbol or nested text; non-text meaning requires separate review'};
 if(info.shadow!=='none')return {...base,status:'manual',reason:'text shadow may affect mask'};
 let marked=false;
 try{
  await el.scrollIntoViewIfNeeded({timeout:10000});
  const geom=await el.evaluate((e,attr)=>{
   const b=e.getBoundingClientRect(),ranges=[];
   for(const n of e.childNodes){if(n.nodeType!==Node.TEXT_NODE||!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const rect of r.getClientRects())ranges.push({x:rect.left-b.left,y:rect.top-b.top,w:rect.width,h:rect.height});}
   e.setAttribute(attr,'1');return {w:b.width,h:b.height,ranges};
  },attr);marked=true;
  if(!geom.ranges.length||geom.w<=0||geom.h<=0)return {...base,status:'manual',reason:'no text rectangle'};
  const shots=[];
  for(const fill of [null,'transparent','#000','#fff']){
   const opts={animations:'disabled',caret:'hide',scale:'css',timeout:10000};
   if(fill!==null)opts.style='['+attr+'="1"]{-webkit-text-fill-color:'+fill+' !important;}';
   shots.push((await el.screenshot(opts)).toString('base64'));
  }
  const pixels=await page.evaluate(async({shots,geom,threshold})=>{
   async function decode(raw){
    const img=new Image();img.src='data:image/png;base64,'+raw;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    return {w:canvas.width,h:canvas.height,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
   }
   const [original,bg,black,white]=await Promise.all(shots.map(decode));
   const {w,h}=original;if([bg,black,white].some(x=>x.w!==w||x.h!==h)||Math.abs(w-geom.w)>2||Math.abs(h-geom.h)>2)return {status:'manual',reason:'capture geometry changed'};
   const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
   const lum=(data,i)=>.2126*linear(data[i])+.7152*linear(data[i+1])+.0722*linear(data[i+2]);
   const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   const mask=new Map();
   for(const r of geom.ranges){
    const x0=Math.max(0,Math.floor(r.x)),x1=Math.min(w,Math.ceil(r.x+r.w)),y0=Math.max(0,Math.floor(r.y)),y1=Math.min(h,Math.ceil(r.y+r.h));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
     const i=(y*w+x)*4;
     const diffs=[0,1,2].map(c=>white.data[i+c]-black.data[i+c]);
     // Require neutral black/white response; reject unstable or colored masks.
     if(Math.min(...diffs)<0||Math.max(...diffs)-Math.min(...diffs)>15)continue;
     const coverage=Math.min(...diffs)/255;
     if(coverage>.2)mask.set(i,coverage);
    }
   }
   const maxCoverage=Math.max(0,...mask.values());
   // Samples near the glyph core; even a low result can be caused by
   // anti-aliasing, so it is a review flag, not a confirmed violation.
   const cutoff=Math.max(.65,.95*maxCoverage),ratios=[];
   for(const [i,coverage] of mask)if(coverage>=cutoff)ratios.push(contrast(lum(original.data,i),lum(bg.data,i)));
   if(ratios.length<3)return {status:'manual',reason:'insufficient glyph-core pixels',maxCoverage:Math.round(maxCoverage*1000)/1000,corePixels:ratios.length};
   ratios.sort((a,b)=>a-b);const min=ratios[0],median=ratios[Math.floor(ratios.length/2)],max=ratios[ratios.length-1];
   return {status:min>=threshold?'rendered-pass':'rendered-review',minRatio:Math.round(min*100)/100,medianRatio:Math.round(median*100)/100,maxRatio:Math.round(max*100)/100,maxCoverage:Math.round(maxCoverage*1000)/1000,corePixels:ratios.length};
  },{shots,geom,threshold:info.threshold});
  return {...base,...pixels};
 }catch(error){return {...base,status:'manual',reason:'capture unavailable: '+String(error.message||error).slice(0,180)};}
 finally{if(marked)await el.evaluate((e,attr)=>e.removeAttribute(attr),attr).catch(()=>{});}
}
async function runRenderedContrast(page,targets){
 // Preserve scroll positions, since individual locators may be below fold.
 await page.evaluate(()=>{window.__mtContrastScroll={x:scrollX,y:scrollY,nodes:[...document.querySelectorAll('*')].filter(e=>e.scrollTop||e.scrollLeft||e.scrollHeight>e.clientHeight&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>[e,e.scrollLeft,e.scrollTop])};});
 try{const results=[];for(const target of targets)results.push(await sample(page,target));return results;}
 finally{await page.evaluate(()=>{const old=window.__mtContrastScroll;if(old){for(const [e,x,y] of old.nodes)if(e.isConnected){e.scrollLeft=x;e.scrollTop=y;}window.scrollTo(old.x,old.y);delete window.__mtContrastScroll;}});}
}
async function calibrate(page){
 // Synthetic high and low contrast controls: verify this browser's capture
 // and text-fill method actually detects both known cases.
 await page.evaluate(()=>{const d=document.createElement('div');d.id='mtContrastCalibration';d.style.cssText='position:fixed;z-index:2147483647;left:10px;top:10px;width:260px;background:#000;pointer-events:none;';for(const [id,fg,bg] of [['high','#fff','#000'],['low','#777','#888']]){const s=document.createElement('div');s.id='mtContrast-'+id;s.style.cssText='font:700 22px Arial,sans-serif;color:'+fg+';background:'+bg+';padding:4px;';s.textContent='Contraste 123';d.append(s);}document.body.append(d);});
 try{
  const high=await sample(page,['#mtContrast-high']),low=await sample(page,['#mtContrast-low']);
  assert.equal(high.status,'rendered-pass',JSON.stringify(high));
  assert.equal(low.status,'rendered-review',JSON.stringify(low));
  return {high,low};
 }finally{await page.evaluate(()=>document.getElementById('mtContrastCalibration')?.remove());}
}
module.exports={runRenderedContrast,calibrate};
