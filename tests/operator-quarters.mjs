import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {issuerQuarters} from '../src/lib/issuerQuarters.ts';
import {operatorQuarters} from '../src/lib/operatorQuarters.ts';
const read=f=>readFileSync(f,'utf8');
const json=f=>JSON.parse(read('src/data/'+f+'.json'));
const reports=json('operatorReports');
const companies=issuerQuarters(json('issuerQuarters'));
const quarters=operatorQuarters(reports,companies);
const latest=quarters.at(-1);
assert.deepEqual(latest.rows.map(r=>[r.code,r.ticker,r.scheduled,r.onTime,r.cancelled,r.diverted,r.allRate.toFixed(2),r.completedRate.toFixed(2)]),[
 ['AA','AAL',254222,175975,3705,1288,'69.22','70.61'],
 ['DL','DAL',270796,207438,3645,1296,'76.60','78.03'],
 ['UA','UAL',220050,159907,2751,1314,'72.67','74.04'],
 ['WN','LUV',351966,245689,2790,1666,'69.80','70.70']
]);
const page=read('dist/airline-quarters/index.html');
const flat=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const months=json('ontime').months;
let checked=0;
for(const [i,q] of quarters.entries()){
 const id=q.end.slice(0,4)+'-q'+Number(q.end.slice(5,7))/3;
 assert.ok(page.includes('id="operations-'+id+'"'));
 assert.equal(q.reports.length,3);
 for(const r of q.rows){
   const fragment=page.split('id="'+r.code+'-'+id+'"')[1].split('</tr>')[0];
   assert.ok(fragment.includes('href="#'+r.ticker+'-'+id+'"'));
   assert.ok(flat(fragment).includes(r.allRate.toFixed(2)+'%'));
   assert.ok(flat(fragment).includes(r.completedRate.toFixed(2)+'%'));
   assert.ok(flat(fragment).includes([r.scheduled,r.onTime,r.cancelled,r.diverted].map(n=>n.toLocaleString('en-US')).join(' ')));
   if(i>=4)assert.ok(flat(fragment).includes((r.allRate-quarters[i-4].rows.find(x=>x.code===r.code).allRate).toFixed(2)+' pp'));
   if(i===7)assert.ok(read('dist/airlines/'+r.ticker.toLowerCase()+'/index.html').includes('/airline-quarters/#'+r.code+'-'+id));
   assert.ok(page.includes(r.source));
 }
 for(const m of q.reports){
   assert.ok(page.includes('href="'+m.source+'"'));
   const archived=months.find(b=>b.month===m.month);
   if(!archived)continue;
   for(const r of m.rows){
     const x=archived.airlines[r.code];
     assert.deepEqual([r.scheduled,r.onTime,r.cancelled,r.diverted,r.completed],[x.sched,x.ontime,x.canc,x.div,x.done],m.month+r.code);
     checked++;
   }
 }
}
assert.equal(checked,48);
assert.match(flat(page),/69.02% in Q3 2025 to 69.22%/);
assert.match(flat(page),/70.93% to 70.61%/);
assert.match(flat(page),/249,229 completions/);
assert.ok(read('dist/on-time/index.html').includes('/airline-quarters/#operations-2026-q3'));
for(const mutate of [
 d=>d.months.pop(),d=>d.months.reverse(),d=>d.months[1].source=d.months[2].source,
 d=>d.months[1].carriers['UNITED AIRLINES'].cancelled=-1,
 d=>d.months[1].carriers['UNITED AIRLINES'].onTimePct+=0.1,
 d=>delete d.months[1].carriers['DELTA AIR LINES'],
 d=>d.months[1].carriers['AMERICAN AIRLINES NETWORK']=d.months[1].carriers['AMERICAN AIRLINES'],
 (d,c)=>c[0].rows.reverse(),(d,c)=>c[0].rows[0].filing.url=c[2].rows[0].filing.url
]){
 const d=structuredClone(reports),c=structuredClone(companies);
 mutate(d,c);
 assert.throws(()=>operatorQuarters(d,c),/Operator results/);
}
console.log('96 DOT observations, 48 BTS overlaps, 32 paired quarters and dated profile links passed');
