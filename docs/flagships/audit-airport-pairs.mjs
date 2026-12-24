import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json','utf8')).months;
const months=read('ontime'), checks=read('departureChecks');
assert.equal(months.length,12);
assert.deepEqual(months.map(m=>m.month),checks.map(m=>m.month));
const first = new Date(months[0].month+'-01T00:00:00Z');
months.forEach(({month},i)=>assert.equal(month,new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+i,1)).toISOString().slice(0,7)));
const codes=Object.keys(months.at(-1).airports).sort();
assert.equal(codes.length,30);
const pct=(n,d)=>Number((100*n/d).toFixed(2));
const stats=codes.map(code=>{
  let scheduled=0, onTime=0;
  const rates=months.map(({airports},i)=>{
    const {sched,ontime,canc,done,late}=airports[code];
    const [,count,rate]=checks[i].airports[code];
    assert.equal(sched,count);
    assert.equal(done+canc,sched);
    assert.equal(ontime+late,done);
    assert.ok(Math.abs(100*ontime/sched-rate)<=0.050001);
    scheduled+=sched;
    onTime+=ontime;
    return pct(ontime,sched);
  });
  return {code,rates,pooled:pct(onTime,scheduled),scheduled,onTime};
});
const pairs=[];
for(const [i,a] of stats.entries())for(const b of stats.slice(i+1)){
  const signs=a.rates.map((x,j)=>Math.sign(x-b.rates[j]));
  const wins=signs.filter(x=>x===1).length,losses=signs.filter(x=>x===-1).length;
  pairs.push({a:a.code,b:b.code,wins,losses,ties:12-wins-losses,pooledGap:+(a.pooled-b.pooled).toFixed(2)});
}
const reversals=pairs.filter(r=>(r.wins-r.losses)*r.pooledGap<0);
console.log(JSON.stringify({period:[months[0].month,months.at(-1).month],pairs:pairs.length,
  bothLed:pairs.filter(r=>r.wins&&r.losses).length,
  oppositeLeaders:reversals.length,monthlyDraws:pairs.filter(r=>r.wins===r.losses).length,
  examples:reversals.sort((a,b)=>Math.abs(b.pooledGap)-Math.abs(a.pooledGap)).slice(0,3),
  chicago:pairs.find(r=>r.a==='MDW'&&r.b==='ORD')},null,2));
