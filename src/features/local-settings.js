(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./rest-timer.js'):root.MeuTreinoRestTimer);if(typeof module==='object'&&module.exports)module.exports=api;else root.MeuTreinoLocalSettings=api;})(globalThis,function(T){
 const key='meuTreinoLocalSettingsV1',defaults={cards:'closed',progress:'closed',start:'today',balance:true,timer:{...T.defaults}};
 function validate(v){if(!v||!['closed','open'].includes(v.cards)||!['closed','open'].includes(v.progress)||!['today','monday','last'].includes(v.start)||typeof v.balance!=='boolean')throw Error('Preferências inválidas');return {cards:v.cards,progress:v.progress,start:v.start,balance:v.balance,timer:T.preferences(v.timer)};}
 function read(s){const raw=s.getItem(key);if(raw===null)return {...defaults,timer:T.readLocal(s)};return validate(JSON.parse(raw));}
 function safe(s){try{return read(s);}catch(_){return structuredClone(defaults);}}
 function write(s,v){const raw=JSON.stringify(validate(v)),before=s.getItem(key);try{s.setItem(key,raw);if(s.getItem(key)!==raw)throw Error('Gravação não confirmada');}catch(e){try{if(before===null)s.removeItem(key);else s.setItem(key,before);}catch(_){}throw e;}return JSON.parse(raw);}
 return Object.freeze({key,defaults,validate,read,safe,write});
});
