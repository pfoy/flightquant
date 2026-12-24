import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {issuerQuarters} from '../src/lib/issuerQuarters.ts';
const read=f=>readFileSync(f,'utf8');
const raw=JSON.parse(read('src/data/issuerQuarters.json'));
const page=read('dist/airline-quarters/index.html');
const flat=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const companies=issuerQuarters(raw);
const expected={
 AAL:[16335,16220,115,80680,'20.25','20.10',13999,74472],
 DAL:[20186,18732,1454,79288,'25.46','23.63',16003,72946],
 UAL:[17875,16429,1446,88538,'20.19','18.56',15397,83365],
 LUV:[8422,8043,379,45393,'18.55','17.72',7442,46052]
};
for(const c of companies){
 const q=c.rows.at(-1),fy=c.rows[4];
 assert.equal(c.rows.length,8);
 assert.deepEqual([q.revenue,q.expense,q.income,q.asm,q.rasm.toFixed(2),q.casm.toFixed(2),fy.revenue,fy.asm],expected[c.ticker]);
 assert.ok(read('dist/airlines/'+c.ticker.toLowerCase()+'/index.html').includes('/airline-quarters/#'+c.ticker+'-2026-q3'));
 for(const r of c.rows){
   const id=c.ticker+'-'+r.year+'-q'+r.quarter;
   const tr=flat(page.split('id="'+id+'"')[1].split('</tr>')[0]);
   assert.ok(tr.includes(r.margin.toFixed(2)+'%'),id);
   assert.ok(tr.includes([r.rasm.toFixed(2),r.casm.toFixed(2),...[r.revenue,r.expense,r.income,r.asm].map(n=>n.toLocaleString('en-US'))].join(' ')),id);
   if(r.quarter===4){
     for(const k of ['revenue','expense','income']){
       assert.equal(r.bridge[k],r.cumulative[k]-r.base[k]);
       assert.equal(r[k],r.release[k]);
     }
     assert.equal(r.asm,r.release.asm);
   }
 }
}
for(const c of raw.issuers){
 assert.equal(Object.values(c.versions).flatMap(Object.keys).length,22);
 for(const f of Object.values(c.filings))assert.ok(page.includes('href="'+f.url+'"'),f.url);
}
assert.match(flat(page),/Exhibit 3.2 link correction only/);
assert.match(flat(page),/\$54,633 million of 2025 revenue/);
assert.match(flat(page),/AAL 0.70% -0.40 pp/);
assert.ok(read('dist/search-index.json').includes('/airline-quarters/'));
assert.ok(read('dist/sitemap-index.xml').includes('/airline-quarters/'));
const absent=structuredClone(raw);
absent.issuers[0].observations['2026-09-30'].quarterASM=null;
const missing=issuerQuarters(absent)[0].rows.at(-1);
assert.deepEqual([missing.asm,missing.rasm,missing.casm,missing.income],[null,null,null,115]);
for(const change of [
 c=>c.cik++,c=>c.observations['2026-06-30'].quarterASM=0,
 c=>c.observations['2026-09-30'].quarterASM=234533,
 c=>delete c.observations['2025-09-30'],
 c=>Object.values(c.filings)[0].url='https://example.com/',
 c=>Object.values(c.versions['2025-07-01/2025-09-30'])[1].revenue++,
 c=>delete c.versions['2026-07-01/2026-09-30'],
 c=>Object.values(c.versions['2026-01-01/2026-09-30'])[0].income+=3
]){
 const fixture=structuredClone(raw);
 change(fixture.issuers[0]);
 assert.throws(()=>issuerQuarters(fixture),/Issuer quarters/);
}
console.log('32 issuer quarters, 37 filings, missing capacity, revision and period checks passed');
