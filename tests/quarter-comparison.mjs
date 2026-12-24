import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {issuerQuarters} from '../src/lib/issuerQuarters.ts';
import {operatorQuarters,quarterComparison} from '../src/lib/operatorQuarters.ts';
const read=n=>JSON.parse(readFileSync('src/data/'+n+'.json'));
const companies=issuerQuarters(read('issuerQuarters'));
const reports=read('operatorReports');
const ops=operatorQuarters(reports,companies);
const result=quarterComparison(companies,ops);
const page=readFileSync('dist/airline-quarters/index.html','utf8');
assert.equal(result.length,8);
assert.equal(page.match(/data-match=/g).length,32);
assert.deepEqual(quarterComparison([...companies].reverse(),[...ops].reverse()),result);
const codes={AAL:'AA',DAL:'DL',UAL:'UA',LUV:'WN'};
for(const [i,p] of result.entries()){
  assert.equal(p.rows.length,4);
  for(const row of p.rows){
    assert.equal(row.code,codes[row.ticker]);
    const f=companies.find(c=>c.ticker===row.ticker).rows.find(f=>f.end===p.end);
    const months=reports.months.filter(m=>Number(m.month.slice(0,4))===p.year&&Math.ceil(Number(m.month.slice(5))/3)===p.quarter);
    assert.equal(months.length,3);
    const sum=k=>months.reduce((total,m)=>total+m.carriers[row.operator.toUpperCase()][k],0);
    const v=row.values;
    assert.deepEqual(v,{margin:100*f.income/f.revenue,onTime:100*sum('onTime')/sum('scheduled'),
      cancel:100*sum('cancelled')/sum('scheduled'),scheduled:sum('scheduled')});
    const html=page.split('data-match="'+p.id+'-'+row.ticker+'"')[1].split('</article>')[0];
    for(const id of [row.ticker,row.code])assert.ok(html.includes('href="#'+id+'-'+p.id+'"'));
    for(const k of ['margin','onTime','cancel']){
      assert.ok(html.includes(v[k].toFixed(2)+'%'));
      if(i<4)assert.equal(row.change[k],v[k]-result[i+4].rows.find(r=>r.code===row.code).values[k]);
      else assert.equal(row.change,null);
    }
  }
}
assert.match(page,/Southwest Airlines \(LUV\) · Operating margin \+4.00 pp · Domestic on-time share -6.72 pp/);
for(const corrupt of [
 (c,o)=>o[7].reports.pop(),(c,o)=>o[7].reports[1].month='2025-08',
 (c,o)=>o[7].rows[0].code='DL',(c,o)=>o[7].rows[0].cik=27904,
 (c,o)=>o[7].reports[0].rows[0].scheduled++,
 (c,o)=>o[7].reports[0].rows[0].operator+=' NETWORK',
 (c,o)=>o.push(o[7]),(c,o)=>o[7].rows.push(o[7].rows[0]),
 c=>c[0].rows[7].filing.end='2026-03-31',c=>c[0].rows[7].quarter=1,
 c=>c[0].rows.pop(),c=>c[0].rows[7].ticker='UAL'
]){
  const c=structuredClone(companies),o=structuredClone(ops);
  corrupt(c,o);
  const a=quarterComparison(c,o)[0].rows[0];
  assert.equal(a.values,null);
  assert.equal(a.change,null);
}
const missing=structuredClone(ops);
missing[3].rows.shift();
const latest=quarterComparison(companies,missing)[0];
assert.ok(latest.rows[0].values);
assert.equal(latest.rows[0].change,null);
assert.ok(latest.rows[1].change);
console.log('32 matched quarters, 16 prior-year comparisons, missing, duplicate and mismatched inputs passed');
