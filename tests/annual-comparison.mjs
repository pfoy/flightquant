import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airlineDashboard as annualComparison} from '../src/lib/airlineDashboard.ts';
const read=p=>JSON.parse(readFileSync('src/data/'+p+'.json'));
const data=read('issuerQuarters'),reports=read('operatorReports');
const rows=annualComparison(data,reports);
const html=readFileSync('dist/airline-quarters/index.html','utf8');
const expected={
 AAL:[309005,60008,60981,973,992337,'72.47','2.10'],
 DAL:[300091,66514,71800,5286,1040112,'78.99','1.77'],
 UAL:[336881,60628,65553,4924,834807,'77.24','1.06'],
 LUV:[180587,30161,31546,1385,1392043,'74.01','0.93']
};
assert.equal(rows.length,4);
for(const {ticker,operator,before:prior,after:w,amendment} of rows){
 const detail=html.split('id="audit-'+ticker+'"')[1].split('</details>')[0];
 const [asm,expense,revenue,income,scheduled,arrival,cancel]=expected[ticker];
 assert.deepEqual(w.reconciled.map(r=>r.value),[revenue,expense,income,asm]);
 assert.deepEqual([w.scheduled,w.punctuality.toFixed(2),w.cancellation.toFixed(2)],[scheduled,arrival,cancel]);
 assert.equal(Number(!!amendment),ticker==='LUV'?1:0);
 assert.equal(new Set([...prior.months,...w.months].map(m=>m.month)).size,24);
 for(const period of [prior,w]){
   const [rev,cost,profit,capacity]=period.reconciled.map(r=>r.sum);
   assert.deepEqual([period.casm,period.rasm,period.margin],[100*cost/capacity,100*rev/capacity,100*profit/rev]);
   for(const field of period.reconciled)assert.equal(field.sum-field.gap,field.value);
   for(const src of [period.fy,period.before,period.after])assert.ok(detail.includes(src.filing.url));
   const months=reports.months.filter(m=>m.month>=(period.year-1)+'-10'&&m.month<=period.year+'-09');
   assert.equal(months.length,12);
   for(const m of months)assert.ok(detail.includes(m.source+'#page='+m.page));
   for(const key of ['scheduled','onTime','cancelled']){
     assert.equal(period[key],months.reduce((n,m)=>n+m.carriers[operator.toUpperCase()][key],0));
   }
 }
}
for(const mutate of [
 (d)=>delete d.issuers.find(i=>i.ticker==='LUV').filings['0000092380-26-000006'],
 (d)=>d.issuers.find(i=>i.ticker==='LUV').filings['0000092380-26-000006'].note='Revised statements',
 (d)=>d.issuers[0].observations['2025-12-31'].cumulativeASM=-1,
 (d,r)=>r.months.splice(8,1),
 (d,r)=>r.months[1]=r.months[0]
]){
 const d=structuredClone(data),r=structuredClone(reports);
 mutate(d,r);
 assert.throws(()=>annualComparison(d,r));
}
console.log('Eight twelve-month windows, annual bridges, scope, source links and incomplete inputs passed');
