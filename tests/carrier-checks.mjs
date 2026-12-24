import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {reconcileCarriers} from '../src/lib/carrierChecks.ts';
const read=p=>readFileSync(p,'utf8');
const months=n=>JSON.parse(read('src/data/'+n+'.json')).months;
const issues=months('carrierChecks'),reports=months('operatorReports'),archive=months('ontime');
const names={AA:'American Airlines',AS:'Alaska Airlines',DL:'Delta Air Lines',UA:'United Airlines',WN:'Southwest Airlines',B6:'JetBlue Airways',G4:'Allegiant Air',F9:'Frontier Airlines',HA:'Hawaiian Airlines',MQ:'Envoy Air',NK:'Spirit Airlines',OH:'PSA Airlines',OO:'SkyWest Airlines',YX:'Republic Airways'};
const result=reconcileCarriers(issues,reports,archive,names);
assert.deepEqual(result.map(r=>r.links.length),[14,14,14,14,13,13,13,13,13,12,12,12,12]);
assert.equal(result.filter(r=>r.matched).reduce((n,r)=>n+r.links.length,0),157);
assert.deepEqual(result.flatMap(r=>r.differences),[{code:'YX',name:'Republic Airways',month:'2025-09',reported:23186,extract:23185,completed:27845}]);
const page=read('dist/on-time/index.html');
assert.ok(!page.includes('/watchlist/'));
for(const r of result){
 for(const {operator,code} of r.links){
  assert.equal(names[code],operator);
  const row=r.carriers[operator.toUpperCase()];
  assert.ok(row.onTime+row.cancelled+row.diverted<=row.scheduled);
 }
}
assert.match(page,/DOT reports 23,186 on-time arrivals/);
assert.match(page,/extract identifies 23,185/);
for(const mutate of [
 (d,a)=>a[0].airlines.YX.ontime++,
 (d,a)=>a[2].airlines.OO.sched++,
 (d,a)=>a[1].airlines.AS.ontime--,
 d=>d[0].total.diverted++,
 d=>delete d[3].carriers['SPIRIT AIRLINES'],
 d=>d[12].carriers['ENVOY AIR'].cancelled++,
 d=>d[1].month=d[0].month,
 d=>d.pop()
]){
 const a=structuredClone(archive),d=structuredClone(issues);
 mutate(d,a);
 assert.throws(()=>reconcileCarriers(d,reports,a,names),/Carrier evidence/);
}
console.log('169 DOT operating rows, 157 archive overlaps, one disclosed discrepancy and operator identities passed');
