'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const H=require('../src/features/training-history.js');
// Reuse the real official validator, not a competing approximation.
const source=fs.readFileSync('src/scripts/core/08-exercise-edit.js','utf8');
const norm=fs.readFileSync('src/scripts/core/02-storage-and-integrity.js','utf8');
function extract(s,name){
 const start=s.indexOf('function '+name+'(');assert.ok(start>=0,name);
 const end=s.indexOf('\n}',start);assert.ok(end>=0,name);
 return s.slice(start,end+2);
}
const ctx=vm.createContext({});
vm.runInContext([extract(norm,'comparisonKey'),extract(source,'parseTimeMinutes'),extract(source,'validUnitValue123')].join('\n')+'\nthis.validate=validUnitValue123;',ctx);
const valid=ctx.validate;
const current={name:'Supino reto',muscle:'Peitoral',equipment:'Barra',execution:'Bilateral',grip:'Pronada',sets:3,loads:['20','25','30']};
const ex=(over={})=>({exerciseName:current.name,muscle:current.muscle,equipment:current.equipment,execution:current.execution,grip:current.grip,measureUnit123:'kg',loads:['20','25',''],completedSets:[true,true,false],plannedLoads:[null,null,'30'],...over});
const rec=(id,date,exercises=[ex()],extra={})=>({id,trainingId:1,trainingName:'Ficha A',calendar:{date},startedAt:date+'T10:00:00Z',finishedAt:date+'T11:00:00Z',durationMs:3600000,exercises,...extra});
const state=(...ws)=>({completedWorkouts:ws});
test('captura somente planejadas: zero preservado e realizadas intocadas',()=>{
 const e={...current,loads:['20','0','30']};const marks=[true,false,true];const before=JSON.stringify(e);
 assert.deepEqual(H.capturePlannedLoads(e,marks,'kg',valid),[null,'0',null]);assert.equal(JSON.stringify(e),before);
});
test('Corpo e tempo usam o validador oficial; ausência distinta de zero',()=>{
 assert.deepEqual(H.capturePlannedLoads({...current,sets:2,loads:['Corpo','']},[false,false],'mixed',valid),['Corpo',null]);
 assert.deepEqual(H.capturePlannedLoads({...current,sets:1,loads:['00:30']},[false],'time',valid),['00:30']);
 assert.throws(()=>H.capturePlannedLoads({...current,sets:1,loads:['-1']},[false],'kg',valid));
});
test('legado sem campo permitido; formato novo incoerente rejeitado',()=>{
 const old=ex();delete old.plannedLoads;assert.equal(H.validPlannedLoads(old,valid),true);
 assert.equal(H.validPlannedLoads(ex(),valid),true);
 for(const values of [[null,null],[null,null,-1],['20',null,'30'],[null,null,'-1'],[null,null,' 30 '],[null,null,'Corpo']])assert.equal(H.validPlannedLoads(ex({plannedLoads:values}),valid),false);
});
test('consulta última sessão inclusive exercício não realizado, outra ficha',()=>{
 const a=rec('a','2026-11-23'),b=rec('b','2026-11-30',[ex({loads:['','',''],completedSets:[false,false,false],plannedLoads:['20','25','30']}),ex({exerciseName:'Outro'})],{trainingId:2,trainingName:'Ficha arquivada'});
 const s=state(b,a),before=JSON.stringify(s);const result=H.reference(s,current,'kg');
 assert.equal(result.workoutId,'b');assert.equal(result.trainingName,'Ficha arquivada');assert.equal(result.status,'missed');assert.equal(result.series[2].value,'30');assert.equal(JSON.stringify(s),before);
});
test('variação e unidade exatas; séries e cargas atuais não interferem',()=>{
 const good=rec('a','2026-11-01'),changed=rec('b','2026-11-02',[ex({grip:'Supinada'})]),unit=rec('c','2026-11-03',[ex({measureUnit123:'mixed'})]);
 assert.equal(H.reference(state(good,changed,unit),{...current,sets:5,loads:[]},'kg').workoutId,'a');
 assert.equal(H.reference(state(changed),current,'kg'),null);
 assert.equal(H.reference(state(rec('d','2026-11-04',[ex({equipment:undefined})])),current,'kg'),null);
});
test('consulta não recria dados antigos; mantém marcação sem carga',()=>{
 const legacy=ex({loads:['0','',''],completedSets:[true,true,false]});delete legacy.plannedLoads;
 const w=rec('old','2026-11-30',[legacy]);
 const r=H.reference(state(w),current,'kg');assert.equal(r.date,'2026-11-30');assert.deepEqual(r.series.map(s=>[s.done,s.value]),[[true,'0'],[true,null],[false,null]]);
});
test('consulta usa quantidade de séries registrada; limpeza recalcula',()=>{
 const old=rec('a','2026-11-23'),four=rec('b','2026-11-30',[ex({loads:['20','25','30',''],completedSets:[true,true,true,false],plannedLoads:[null,null,null,'35']})]);
 assert.equal(H.reference(state(old,four),current,'kg').planned,4);
 assert.equal(H.reference(state(old),current,'kg').workoutId,'a');assert.equal(H.reference(state(),current,'kg'),null);
});
test('sem escolha arbitrária em empate ou múltiplas linhas incompatíveis',()=>{
 const a=rec('a','2026-11-30'),b=rec('b','2026-11-30');
 assert.equal(H.reference(state(a,b),current,'kg'),null);
 assert.equal(H.reference(state(rec('x','2026-11-30',[ex(),ex()])),current,'kg'),null);
 assert.equal(H.reference(state(a,b,rec('c','2026-12-01')),current,'kg').workoutId,'c');
});
test('sessões distintas na mesma data e percentual ponderado',()=>{
 const a=rec('a','2026-11-30'),b=rec('b','2026-11-30',[ex({loads:['10'],completedSets:[true],plannedLoads:[null]})],{trainingId:2,durationMs:1200000});
 const s=H.query(state(a,b),{year:2026,month:11});
 assert.equal(s.sessions,2);assert.equal(s.days,1);assert.equal(s.durationMs,4800000);assert.equal(s.averageDurationMs,2400000);assert.equal(s.done,3);assert.equal(s.planned,4);assert.equal(s.percent,75);
});
test('filtro por ID, não nome; ficha excluída continua consultável',()=>{
 const a=rec('a','2026-11-30'),b=rec('b','2026-12-01',[ex()],{trainingId:2,trainingName:'Ficha A'});
 assert.equal(H.query(state(a,b),{trainingId:2}).sessions,1);assert.equal(H.query(state(a,b),{year:2026,month:11}).sessions,1);
 assert.equal(H.query(state(a,b),{year:2025}).percent,null);
});
test('legado sem data original entra no total mas não inventa dia/mês',()=>{
 const old=rec('a','2026-11-30');delete old.calendar;delete old.durationMs;
 const known=rec('b','2026-12-01');const all=H.query(state(old,known));
 assert.equal(all.sessions,2);assert.equal(all.days,null);assert.equal(all.knownDays,1);assert.equal(all.durationMs,null);assert.equal(all.knownDurationMs,3600000);assert.equal(all.undated,1);
 const nov=H.query(state(old,known),{year:2026,month:11});assert.equal(nov.sessions,0);assert.equal(nov.excludedUndated,1);
});
test('data original, não weekday nem UTC; data inválida não vira falta',()=>{
 const w=rec('a','2026-12-01',undefined,{calendar:{date:'2026-11-30'},day:'Quarta'});
 assert.equal(H.query(state(w),{year:2026,month:11}).sessions,1);
 assert.equal(H.civilDate('2026-02-30'),null);
});
test('sessão cancelada vazia não conta; histórico incompleto não inventa denominador',()=>{
 const empty=rec('a','2026-11-30',[ex({loads:[''],completedSets:[false],plannedLoads:['20']})]);assert.equal(H.summarize(empty),null);
 const unknown=rec('b','2026-11-30',[ex({completedSets:undefined})]);const s=H.query(state(unknown));assert.equal(s.sessions,1);assert.equal(s.percent,null);assert.equal(s.missingSets,1);
});
test('sem registros: zero contagens e ausência de médias/percentual',()=>{
 const s=H.query(state());assert.equal(s.sessions,0);assert.equal(s.days,0);assert.equal(s.percent,null);assert.equal(s.averageDurationMs,null);
 assert.throws(()=>H.query(state(),{month:11}));assert.throws(()=>H.query(state(),{year:2026,month:13}));
});

test('reabertura mantém referência confirmada até substituição',()=>{
 const w=rec('a','2026-11-30'),s={completedWorkouts:[],sessions:{Segunda:{status:'active',actionRecovery:{record:w}}}};
 assert.equal(H.reference(s,current,'kg').workoutId,'a');
 s.completedWorkouts=[rec('b','2026-12-01')];s.sessions.Segunda={status:'finished'};
 assert.equal(H.reference(s,current,'kg').workoutId,'b');
});
test('legado com unidade incerta não se torna compatível por normalização',()=>{
 const e=ex({measureUnit123:undefined});delete e.plannedLoads;const w=rec('a','2026-11-30',[e]);delete w.calendar;
 const s=state(w);H.markUnknownHistoricalUnits(s);e.measureUnit123='kg';
 assert.equal(e.referenceUnitUncertain,true);assert.equal(H.reference(s,current,'kg'),null);assert.equal(H.query(s).sessions,1);
});
test('legado numérico sem evidência da unidade original não é confundido',()=>{
 const e=ex();delete e.plannedLoads;const w=rec('a','2026-11-30',[e]);delete w.calendar;
 assert.equal(H.reference(state(w),current,'kg'),null);
});
