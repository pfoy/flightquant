import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {airlineDashboard} from '../src/lib/airlineDashboard.ts';
const read=p=>readFileSync(p,'utf8');
const data=JSON.parse(read('src/data/issuerQuarters.json'));
const ops=JSON.parse(read('src/data/operatorReports.json'));
const page=read('dist/airline-quarters/index.html');
const panel=page.split('id="dashboard"')[1].split('</section>')[0];
const rows=airlineDashboard(data,ops);
const annual={
 AAL:[299411,54633,53166,1467],DAL:[298045,63364,57542,5822],
 UAL:[330284,59070,54356,4713],LUV:[180046,28063,27635,428]
};
const gaps={AAL:[1,0,0,0],DAL:[1,0,0,0],UAL:[0,1,1,0],LUV:[1,0,0,0]};
assert.equal(rows.length,4);
for(const a of rows){
 assert.deepEqual(a.bridge.map(b=>b.total),annual[a.ticker]);
 assert.deepEqual(a.bridge.map(b=>b.gap),gaps[a.ticker]);
 assert.ok(panel.includes('href="'+a.filing.url+'"'));
 if(a.amendment) assert.ok(panel.includes('href="'+a.amendment.url+'"'));
 const raw=data.issuers.find(c=>c.ticker===a.ticker);
 for(const [i,w] of [a.before,a.after].entries()){
   const months=ops.months.slice(i*12,i*12+12).map(m=>m.carriers[a.operator.toUpperCase()]);
   const sum=k=>months.reduce((s,r)=>s+r[k],0);
   assert.equal(w.scheduled,sum('scheduled'));
   assert.equal(w.punctuality,100*sum('onTime')/sum('scheduled'));
   assert.equal(w.cancellation,100*sum('cancelled')/sum('scheduled'));
   const sep=(2025+i)+'-09-30',dec=(2024+i)+'-12-31';
   const nine=raw.versions[(2025+i)+'-01-01/'+sep][raw.observations[sep].accession];
   assert.ok(Math.abs(w.asm-raw.december[dec].asm-raw.observations[sep].cumulativeASM)<=1);
   assert.ok(Math.abs(w.expense-raw.december[dec].expense-nine.expense)<=1);
   assert.equal(w.casm,100*w.expense/w.asm);
   for(const k of ['asm','casm','punctuality','cancellation']){
     const block=panel.split('data-airline="'+a.ticker+'" data-metric="'+k+'"')[1].split('data-airline=')[0];
     assert.ok(block.includes(k==='asm'?w.asm.toLocaleString('en-US'):w[k].toFixed(2)));
   }
 }
}
for(const [,anchor] of panel.matchAll(/href="#([^"]+)"/g))assert.ok(page.includes('id="'+anchor+'"'));
const missing=structuredClone(data);
missing.issuers[0].observations['2025-03-31'].quarterASM=null;
const first=airlineDashboard(missing,ops)[0];
assert.equal(first.before.casm,null);
assert.equal(first.bridge[0].gap,null);
assert.ok(first.after.casm>0);
for(const mutate of [
 d=>delete d.issuers[3].filings['0000092380-26-000006'],
 d=>d.issuers[3].filings['0000092380-26-000006'].note='Financial restatement',
 d=>d.issuers[0].observations['2025-03-31'].quarterASM++,
 (_,o)=>o.months.splice(1,1)
]){
 const d=structuredClone(data),o=structuredClone(ops);
 mutate(d,o);
 assert.throws(()=>airlineDashboard(d,o));
}
console.log('Verified four annual filings, 16 bridges, eight rolling windows and 32 displayed measures');
