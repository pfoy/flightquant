import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {operatorWindow,operatorResult} from '../src/lib/operatorComparison.ts';
const html=readFileSync('dist/on-time/index.html','utf8');
const data=JSON.parse(html.match(/data-window="([^"]+)"/)[1].replaceAll('&#34;','"').replaceAll('&amp;','&'));
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json')).months;
const archive=read('ontime'),issues=read('carrierChecks').slice(0,12).map(m=>({...m,matched:true,
  links:Object.entries(data.names).filter(([,n])=>m.carriers[n.toUpperCase()]).map(([code,operator])=>({code,operator}))}));
assert.deepEqual(operatorWindow(archive,issues),data);
assert.equal(data.labels.length,12);
assert.equal(data.labels.at(-1),'2026-08');
const codes=Object.keys(data.names);
assert.equal(codes.length,14);
assert.equal(data.names.YX,'Republic Airways');
assert.equal(operatorResult(data,'American Eagle','YX'),null);
assert.equal(operatorResult(data,'YX','YX'),null);
assert.equal(operatorResult(data,'HA','DL','2026-08'),null);
assert.equal(operatorResult(data,'NK','DL').indexes.length,9);
assert.equal(operatorResult(data,'HA','DL').indexes.length,4);
const yx=operatorResult(data,'YX','AA','2025-09');
assert.deepEqual(yx.columns[0].slice(2,10),['28,284','27,845','23,185','4,659','1','393','46','23,186']);
assert.ok(yx.uncertainty.includes('YX'));
let pairs=0,months=0;
for(const [i,a] of codes.entries())for(const b of codes.slice(i+1)){
  const r=operatorResult(data,a,b);
  const both=archive.filter(m=>m.airlines[a]&&m.airlines[b]);
  assert.equal(r.indexes.length,both.length);
  assert.deepEqual(operatorResult(data,b,a).columns,r.columns.slice().reverse());
  for(const [j,c] of [a,b].entries()){
    const total=k=>both.reduce((n,m)=>n+m.airlines[c][k],0);
    for(const k of ['sched','done','canc','div','ontime','late'])assert.equal(r.totals[j][k],total(k));
    assert.equal(r.columns[j][0],(100*total('ontime')/total('done')).toFixed(2)+'%');
    assert.equal(r.columns[j][1],(100*total('canc')/total('sched')).toFixed(2)+'%');
  }
  for(const m of archive){
    const row=operatorResult(data,a,b,m.month);
    assert.equal(!!row,both.includes(m));
    if(row)months++;
  }
  pairs++;
}
for(const change of [
  d=>d[0].links[1].code=d[0].links[0].code,
  d=>d[1].links[0].operator='American Eagle',
  d=>d[2].matched=false,
  d=>d[3].carriers['AMERICAN AIRLINES'].scheduled++,
  d=>d[0].carriers['REPUBLIC AIRWAYS'].onTime++,
  d=>d.pop()
]){
  const copy=structuredClone(issues);change(copy);
  assert.equal(operatorWindow(archive,copy),null);
}
const sample=structuredClone(data);
const row=sample.rows[0];
row.AA={...row.YX,unknown:0,late:4660};
const check=()=>operatorResult(sample,'AA','YX',data.labels[0]).lead;
assert.match(check(),/No clear lead/);
row.AA.ontime++;
assert.match(check(),/No clear lead/);
row.AA.ontime+=10;
assert.match(check(),/^AA/);
console.log(pairs,'pairs,',months,'shared monthly comparisons, unknown bounds and invalid evidence passed');
