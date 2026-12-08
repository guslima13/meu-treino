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

const cal114=date=>({date,dayStartAt:Date.parse(date+'T00:00:00Z'),cutoffAt:Date.parse(date+'T23:59:00Z'),week:'2026-11-29',zone:'UTC',noticeAt:Date.parse(date+'T23:30:00Z')});
test('observação prospectiva diária idempotente e somente no período civil original',()=>{
 const x=state(),c=cal114('2026-12-01'),meta={id:1,name:'Ficha A'},workouts={'Terça':[current]},now=Date.parse('2026-12-01T12:00:00Z');
 assert.equal(H.observeDay(x,meta,workouts,c,now),true);
 assert.equal(H.observeDay(x,meta,workouts,c,now),false);
 assert.equal(x.performanceDays114[c.date].planned,true);
 assert.equal(H.observeDay(x,{id:2,name:'Ficha B'},{Segunda:[current]},c,now),true);
 assert.equal(x.performanceDays114[c.date].trainingId,2);assert.equal(x.performanceDays114[c.date].planned,false);
 assert.equal(H.observeDay(x,meta,workouts,c,c.cutoffAt),false);
 assert.equal(Object.keys(x.performanceDays114).length,1);
 assert.equal(H.validEvidence(x.performanceDays114,(c,w)=>c.week===w),true);
 const invalid=structuredClone(x.performanceDays114);invalid[c.date].planned='false';assert.equal(H.validEvidence(invalid,()=>true),false);
 assert.equal(H.validEvidence({'2026-02-30':x.performanceDays114[c.date]},()=>true),false);
});
test('calendário distingue falta, descanso, futuro, ausência e andamento sem inferir',()=>{
 const s=state(),meta={id:1,name:'A'},now=Date.parse('2026-12-03T12:00:00Z'),today='2026-12-03';
 for(const [date,plan] of [['2026-12-01',true],['2026-12-02',false],['2026-12-03',true],['2026-12-04',true]]){
  const c=cal114(date),weekday=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][new Date(date+'T00:00Z').getUTCDay()];
  H.observeDay(s,meta,plan?{[weekday]:[current]}:{Segunda:[current]},c,c.dayStartAt+3600000);
 }
 const get=(d,f=null)=>H.dayStatus(s,d,[],f,now,today).status;
 assert.equal(get('2026-12-01'),'missed');assert.equal(get('2026-12-02'),'rest');
 assert.equal(get(today),'pending');assert.equal(get('2026-12-04'),'future');assert.equal(get('2026-11-30'),'unknown');assert.equal(get('2026-12-01',2),'unknown');
 s.trainingLibrary={current:meta,archived:[]};s.sessions={Quinta:{status:'active',calendar:cal114(today)}};
 assert.equal(get(today),'running');assert.equal(get(today,2),'unknown');
});
test('sessões no mesmo dia, agregado, andamento adicional e sem duplicar recuperação',()=>{
 const a=rec('a','2026-12-01'),b=rec('b','2026-12-01',[ex({completedSets:[true],loads:['20'],plannedLoads:[null]})],{trainingId:2});
 const s=state(a,b);s.trainingLibrary={current:{id:1,name:'Atual'},archived:[]};
 s.sessions={Terça:{status:'active',calendar:cal114('2026-12-01'),actionRecovery:{record:a}}};
 let q=H.query(s),d=H.dayStatus(s,'2026-12-01',q.records,null,Date.parse('2026-12-01T12:00Z'),'2026-12-01');
 assert.equal(q.sessions,2);assert.equal(q.days,1);assert.equal(d.status,'partial');assert.equal(d.finalized.length,2);assert.equal(d.running.length,1);
 s.completedWorkouts=[b];assert.equal(H.query(s).sessions,2);
 s.completedWorkouts=[b,rec('a','2026-12-01',[ex({completedSets:[true],loads:['20'],plannedLoads:[null]})])];s.sessions.Terça={status:'finished'};
 q=H.query(s);assert.equal(q.sessions,2);assert.equal(q.percent,100);
 assert.equal(H.dayStatus(s,'2026-12-01',q.records,null,0,'2026-12-01').status,'complete');
});
test('opções por identidade, nomes históricos de excluídas e anos disponíveis após limpeza',()=>{
 const s=state(rec('a','2025-12-01',undefined,{trainingId:3,trainingName:'Nome repetido'}),rec('b','2026-12-01',undefined,{trainingId:2,trainingName:'Nome antigo'}));
 s.trainingLibrary={current:{id:1,name:'Nome repetido'},archived:[{id:2,name:'Nome atual'}]};
 assert.deepEqual(H.fichaOptions(s).map(t=>[t.id,t.kind]),[[1,'current'],[2,'archived'],[3,'deleted']]);
 assert.deepEqual(H.years(s),[2025,2026]);assert.deepEqual(H.years(s,3),[2025]);
 s.completedWorkouts.shift();assert.deepEqual(H.fichaOptions(s).map(t=>t.id),[1,2]);assert.deepEqual(H.years(s),[2026]);
});

test('sessão legada possivelmente no dia observado impede falsa falta',()=>{
 const w=rec('legacy','2026-12-01');delete w.calendar;const x=state(w),c=cal114('2026-12-01');
 H.observeDay(x,{id:1,name:'A'},{'Terça':[current]},c,c.dayStartAt+3600000);
 assert.equal(H.dayStatus(x,c.date,[],null,Date.parse('2026-12-03T12:00Z'),'2026-12-03').status,'unknown');
});

test('balanço usa exclusivamente a finalização manual confirmada correspondente',()=>{
 const w=rec('balance','2026-12-01',undefined,{day:'Terça',week:'2026-11-29'});
 const x=state(w);x.trainingLibrary={current:{id:1,name:'Atual'}};x.sessions={Terça:{status:'finished',week:w.week,startedAt:w.startedAt,finishedAt:w.finishedAt,returnExpiresAt:Date.parse(w.finishedAt)+600000}};
 const receipt={day:w.day,week:w.week,startedAt:w.startedAt,trainingId:1,cutoffAt:Date.parse('2026-12-01T23:59Z')};
 const before=JSON.stringify(x);assert.deepEqual(H.manualFinishSummary(x,receipt),H.summarize(w));assert.equal(JSON.stringify(x),before);
 for(const patch of [{automatic:true},{cancellation:true},{startedAt:'wrong'},{trainingId:2},{replacementId:'wrong'},{cutoffAt:Date.parse(w.finishedAt)}])assert.equal(H.manualFinishSummary(x,{...receipt,...patch}),null);
 x.sessions.Terça.returnExpiresAt=null;assert.equal(H.manualFinishSummary(x,receipt),null);
 x.sessions.Terça.returnExpiresAt=Date.parse(w.finishedAt)+600000;x.sessions.Terça.status='active';assert.equal(H.manualFinishSummary(x,receipt),null);
 x.sessions.Terça.status='finished';x.completedWorkouts.push({...w,id:'ambiguous'});assert.equal(H.manualFinishSummary(x,receipt),null);
 assert.equal(H.manualFinishSummary(x,{...receipt,replacementId:w.id}).id,w.id);
});

test('legacy exact recorded variation can be consulted without claiming an unverified unit',()=>{const e=ex({variationSignature:JSON.stringify(['supino reto','peitoral','barra','bilateral','pronada'])});delete e.plannedLoads;const w=rec('legacy','2026-11-30',[e]);delete w.calendar;const s=state(w),before=JSON.stringify(s);const r=H.reference(s,current,'kg');assert.equal(r.workoutId,'legacy');assert.equal(r.unitVerified,false);assert.equal(r.series[0].value,'20');assert.equal(H.reference(s,current,'time'),null);assert.equal(H.reference(s,{...current,grip:'Supinada'},'kg'),null);assert.equal(JSON.stringify(s),before);});
test('undated sessions remain consultable, without assigning a calendar date',()=>{const w=rec('legacy','2026-11-30');delete w.calendar;const x=state(w),before=JSON.stringify(x);const q=H.query(x,{year:2026,month:12});assert.equal(q.sessions,0);assert.equal(q.undatedRecords.length,1);assert.equal(q.undatedRecords[0].finishedAt,w.finishedAt);assert.equal(q.undatedRecords[0].date,null);assert.equal(JSON.stringify(x),before);});

 test('UI policy uses permanent identity, historical unit and last performed record without mutation',()=>{const e=ex({exerciseId:current.id||'same',exerciseName:'Nome anterior',grip:'Supinada'});const a=rec('old','2026-11-30',[e]);delete a.calendar;const b=rec('new-empty','2026-12-01',[{...e,completedSets:[false,false],loads:['',''],plannedLoads:[null,null]}]);const x=state(a,b),before=JSON.stringify(x);const r=H.reference(x,{...current,id:e.exerciseId},'kg',{identity:v=>v.exerciseId||v.id,unitFor:()=> 'kg',dateFor:w=>w.finishedAt.slice(0,10)});assert.equal(r.workoutId,'old');assert.equal(r.unit,'kg');assert.equal(JSON.stringify(x),before);});

test('ordinary card series edits in paused sessions preserve executed series and historical records',()=>{
 const scope=vm.createContext({Date,weekKey:()=> '2026-11-29',actionDeadline:()=>0,isWorkoutOpenStatus:s=>s==='active'||s==='paused',workoutDeadline:()=>new Date(Date.now()+3600000),validUnitValue123:()=>true,exerciseUnit123:()=> 'kg',eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b)});
 vm.runInContext(extract(source,'minimumCardSets151')+'\n'+extract(source,'prepareFichaLoads151')+'\nthis.apply=prepareFichaLoads151;',scope);
 const snapshot={workouts:{Quinta:[{id:'a',sets:4,loads:['20','25','30','35'],note:'original'}]},sessions:{Quinta:{status:'paused',week:'2026-11-29',performedLoads:{a:{0:'20',2:'30'}}}},weeklyChecks:{'2026-11-29':{Quinta_0:[true,false,true,false]}},completedWorkouts:[rec('previous','2026-11-20')],exerciseCatalog:[{id:'a',sets:4,loads:['20','25','30','35']}]};
 const before=JSON.stringify(snapshot);assert.throws(()=>scope.apply(snapshot,'Quinta',0,{id:'a',sets:2,loads:['21','25']}),/série já realizada/);assert.equal(JSON.stringify(snapshot),before);
 assert.equal(scope.apply(snapshot,'Quinta',0,{id:'a',sets:3,loads:['21','25','30']}),true);
 assert.equal(snapshot.workouts.Quinta[0].sets,3);assert.equal(snapshot.workouts.Quinta[0].note,'original');assert.deepEqual(JSON.parse(JSON.stringify(snapshot.weeklyChecks['2026-11-29'].Quinta_0)),[true,false,true]);assert.deepEqual(snapshot.sessions.Quinta.performedLoads,{a:{0:'20',2:'30'}});assert.deepEqual(snapshot.completedWorkouts,JSON.parse(before).completedWorkouts);assert.deepEqual(snapshot.exerciseCatalog,JSON.parse(before).exerciseCatalog);
});

test('contagem histórica compartilhada inclui planejamento pareado e não inventa cargas',()=>{
 const e=ex({completedSets:[true],loads:['20'],plannedLoads:[null]});const w=rec('paired','2026-11-26',[e]);const before=JSON.stringify(w);
 const r=H.summarize(w,{counts:new Map([[e,3]]),missed:[2]});assert.equal(r.done,1);assert.equal(r.planned,5);assert.equal(r.exercisesPlanned,2);assert.equal(r.exercisesDone,0);assert.equal(r.status,'partial');assert.equal(JSON.stringify(w),before);
 assert.equal(H.recordedSeriesCount(['20',''],[true],3),3);
});

// Decisions 50 and 52: last valid plan, not deletion of completed sessions.
test('decisão 50: última ficha válida substitui planejamento sem apagar sessões',()=>{
 const date='2026-12-01',c=cal114(date),now=c.dayStartAt+3600000,x=state();
 H.observeDay(x,{id:1,name:'A'},{Terça:[current]},c,now);
 H.observeDay(x,{id:2,name:'B'},{Segunda:[current]},c,now+1);
 const read=(f=null)=>H.dayStatus(x,date,H.query(x,{trainingId:f}).records,f,c.cutoffAt+1,'2026-12-02');
 assert.equal(read().status,'rest');assert.equal(read(1).status,'unknown');assert.equal(read(2).status,'rest');
 const completed=rec('a',date,[ex({completedSets:[true],loads:['20'],plannedLoads:[null]})]);x.completedWorkouts=[completed];
 const before=JSON.stringify(x.completedWorkouts);assert.equal(read().status,'complete');assert.equal(read(1).status,'complete');assert.equal(JSON.stringify(x.completedWorkouts),before);
});
test('decisão 52: sessões completas e parciais agregadas como parcial',()=>{
 const date='2026-12-01',a=rec('a',date,[ex({completedSets:[true],loads:['20'],plannedLoads:[null]})]),b=rec('b',date,[ex()],{trainingId:2}),x=state(a,b),q=H.query(x);
 assert.equal(q.sessions,2);assert.equal(q.days,1);assert.equal(H.dayStatus(x,date,q.records,null,Date.parse('2026-12-02T12:00Z'),'2026-12-02').status,'partial');
});
