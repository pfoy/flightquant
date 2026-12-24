import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {boeingSeries} from '../src/lib/boeingQuarterly.ts';
const read=p=>readFileSync(p,'utf8');
const data=JSON.parse(read('src/data/boeingQuarterly.json'));
const {rows,orders,delivered,internal,totals,changes}=boeingSeries(data);
assert.deepEqual([orders,delivered,internal],[686,475,19]);
assert.deepEqual(totals,{'737':367,'767':26,'777':20,'787':62});
assert.deepEqual(changes.map(r=>r.delta),[-5,0,-2,-3]);
assert.deepEqual(rows.map(r=>[r.netOrders,r.deliveries,r.transfers,r.backlogUsdMillions,r.cancellationsYtdUsdMillions]),[
  [140,143,4,575583,933],[246,171,8,596724,2777],[300,161,7,611833,3164]
]);
assert.deepEqual(rows.map(r=>[r.openingUnits,r.closingUnits,...r.movements.map(m=>m.net)]),[
  [6130,6127,78,6,0,8,48],[6127,6202,158,0,4,23,61],[6202,6341,264,0,2,-21,55]
]);
assert.equal(rows.at(-1).closingUnits,rows[0].openingUnits+orders-delivered);
for(const mutation of [
  d=>d.opening.undelivered['737']++,d=>d.quarters[1].cumulativeFirm['777X']--,
  d=>d.quarters[0].netOrders++,d=>d.quarters[2].undelivered['787']++,
  d=>delete d.quarters[0].undelivered['767'],d=>d.opening.cumulativeFirm['777X']=null,
  d=>d.opening.end='2025-11-30',
  d=>d.quarters.reverse(),d=>d.quarters.pop(),d=>d.quarters[1].released='2026-02-29',
  d=>d.quarters[0].byProgram['737']++,d=>d.quarters[2].ytdByProgram['777']--,
  d=>d.quarters[1].intercompany['767']=11,d=>d.quarters[0].netOrders=null,
  d=>d.quarters[1].results=d.quarters[2].results,d=>d.quarters[0].filing='https://example.com',
  d=>d.quarters[2].backlogUsdMillions=null,d=>d.quarters[2].ytd=476
]){
  const simulated=structuredClone(data);
  mutation(simulated);
  assert.throws(()=>boeingSeries(simulated),/Boeing quarterly/);
}
const page=read('dist/aircraft/index.html');
const flat=page.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
assert.match(flat,/737 114 129 124 -5 367/);
assert.match(flat,/All programs 143 171 161 -10 475/);
assert.match(flat,/2026-09-30 2026-10-27 300 475 611,833 3,164/);
assert.match(flat,/19 intercompany/);
assert.match(flat,/737 4,397 \+264 124 4,537/);
assert.match(flat,/777X 591 -21 0 570/);
assert.match(flat,/All programs 6,202 \+300 161 6,341/);
assert.match(flat,/30 more as options/);
assert.ok(page.includes('https://news.delta.com/mediakit/boeing-787-10'));
assert.match(flat,/456 after excluding/);
assert.doesNotMatch(flat,/Boeing and other manufacturers are outside/);
for(const row of rows)for(const url of [row.results,row.filing])assert.ok(page.includes('href="'+url+'"'));
const path='/news/16-boeing-777-freighters-for-fedex-make-it-first-us-777-8f-buyer/';
assert.ok(page.includes('href="'+path+'"'));
assert.ok(read('dist'+path+'index.html').includes('href="/aircraft/#fedex-order"'));
assert.equal(page.split('id="fedex-order"').length,2);
assert.ok(read('dist/search-index.json').includes('Boeing aircraft orders'));
console.log('Boeing Q1–Q3 SEC releases, 12 program totals, cumulative checks, disclosures and FedEx links passed');
