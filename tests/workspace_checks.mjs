import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app = file => fs.readFileSync(new URL('../app/'+file+'.js',import.meta.url),'utf8');
const context = vm.createContext({
  window:{addEventListener(){}},document:{addEventListener(){}},localStorage:{getItem(){return null;}},
  today:()=> '2028-02-01',dmy:s=>s,AB_COUNTRY_ALIAS:{uae:'AE'},mezMsg:()=>{},
  mezSellAmount:a=>a+250,mezPaxFromPayload:()=>({}),mezPaxText:()=>'',setTimeout:()=>1,
  S:{settings:{loanBalance:100,unknownField:'excluded'},months:{},tickets:[{id:'sample'}]}
});
const template=app('invoice-template');
vm.runInContext(template.slice(template.indexOf('function invIsoAddDays'),template.indexOf('function invArrDateInfo')),context);
for(const name of ['fare-flex','fare-desk','history']) vm.runInContext(app(name),context);
const {FareDesk:desk,OfficeHistory:history}=context;
const f={from:'KHI',to:'DXB',date:'2028-02-11',ret:'2028-02-18',trip:'round',adults:2,children:1,seat:0,lap:0,nonstop:true,airline:'PK'};
const days=desk.build(f).days;
assert.equal(new Set(days.map(d=>d.q.departure_date)).size,30);
assert.equal(days[18].q.departure_date,'2028-02-29');
assert.equal(days[18].q.return_date,'2028-03-07');
assert.ok(days.every(d=>d.q.max_stops===0 && d.q.airline==='PK' && d.q.adults===2));
assert.equal(desk.build({...f,to:'UAE'}),null);
assert.equal(desk.build({...f,trip:'multi'}),null);
const q=days[0].q;
desk.record(q,{fares:[{amount:300},{amount:200}],complete:true});
desk.record(q,{fares:[{amount:100}],stale:true});
assert.equal(desk.build(f).days[0].price,450);
for(const change of [{airline:'EK'},{nonstop:false},{ret:'2028-02-19'},{children:0}]){
  assert.equal(desk.build({...f,...change}).days[0].state,'idle');
}
const leg={origin:'LHR',destination:'CDG',date:'2028-02-12'};
assert.equal(desk.validate([leg],f.date),'');
assert.match(desk.validate([leg,{...leg,date:f.date}],f.date),/Leg 4/);
assert.match(desk.validate([{...leg,destination:'LHR'}],f.date),/Leg 3/);
const copy=JSON.parse(JSON.stringify(history.snapshot()));
assert.deepEqual(copy.settings,{loanBalance:100});
assert.equal(copy.tickets[0].id,'sample');
assert.ok(!('airlineIds' in copy));
