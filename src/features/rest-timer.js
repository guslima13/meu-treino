/* Isolated rest timer domain. No workout data mutation, I/O or background promises. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MeuTreinoRestTimer=Object.freeze(api);})(globalThis,function(){
 'use strict';
 const intervals=Object.freeze([30,45,60,90,120,180]);
 const defaults=Object.freeze({mode:'off',seconds:60,sound:false});
 function preferences(value){if(!value||typeof value!=='object'||Array.isArray(value)||!['off','manual','auto'].includes(value.mode)||!intervals.includes(value.seconds)||typeof value.sound!=='boolean'||Object.keys(value).length!==3)throw Error('Preferências de descanso inválidas');return {mode:value.mode,seconds:value.seconds,sound:value.sound};}
 const storageKey='meuTreinoRestTimerLocalV1';
 function readLocal(storage){try{return preferences(JSON.parse(storage.getItem(storageKey)));}catch(_){return {...defaults};}}
 function writeLocal(storage,value){const safe=preferences(value);storage.setItem(storageKey,JSON.stringify(safe));return safe;}
 function create(clock=Date.now){let prefs={...defaults},session=null,status='idle',deadline=null,remaining=60000,last=null;
 function reset(){status='idle';deadline=null;remaining=prefs.seconds*1000;last=null;}
 function now(){const t=clock();if(!Number.isFinite(t)||last!==null&&t<last){reset();return null;}last=t;return t;}
 function snapshot(){if(status==='running'){const t=now();if(t!==null){remaining=Math.max(0,deadline-t);if(!remaining){status='complete';deadline=null;}}}return {status,seconds:Math.ceil(remaining/1000),enabled:session!==null&&prefs.mode!=='off',preferences:{...prefs}};}
 function bind(id){if(id!==null&&(typeof id!=='string'||!id))throw Error('Sessão inválida');if(id!==session){session=id;reset();}return snapshot();}
 function configure(value){const p=preferences(value);if(p.mode!==prefs.mode||p.seconds!==prefs.seconds){prefs=p;reset();}else prefs=p;return snapshot();}
 function start(){if(session===null||prefs.mode==='off')return snapshot();reset();const t=now();if(t!==null){status='running';deadline=t+remaining;}return snapshot();}
 function pause(){snapshot();if(status==='running'){status='paused';deadline=null;}return snapshot();}
 function resume(){if(status==='paused'&&session!==null&&prefs.mode!=='off'){const t=now();if(t!==null){status='running';deadline=t+remaining;}}return snapshot();}
 function mark(event){if(prefs.mode==='auto'&&session!==null&&event?.session===session&&event.individual===true&&event.confirmed===true&&event.done===true&&event.wasDone===false)return start();return snapshot();}
 function cancel(){reset();return snapshot();}
 return Object.freeze({bind,configure,start,pause,resume,mark,cancel,snapshot});
 }
 return {intervals,defaults,preferences,storageKey,readLocal,writeLocal,create};
});
