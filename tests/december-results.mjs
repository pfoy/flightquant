import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {issuerQuarters} from '../src/lib/issuerQuarters.ts';

const raw=JSON.parse(readFileSync('src/data/issuerQuarters.json'));
const page=readFileSync('dist/airline-quarters/index.html','utf8');
const review=JSON.parse(readFileSync('scripts/issuer_december.json'));
const expected={
  AAL:[[13660,12526,1134,71503],[13999,13548,451,74472]],
  DAL:[[15559,13842,1717,72035],[16003,14536,1467,72946]],
  UAL:[[14695,13192,1503,78298],[15397,14011,1386,83365]],
  LUV:[[6931,6653,278,43533],[7442,7051,391,46052]]
};
const diffs=[];
for(const company of issuerQuarters(raw)){
  for(const row of company.rows){
    if(row.quarter!==4){
      assert.equal(row.release,undefined);
      continue;
    }
    const {release,ticker,end,year}=row;
    const source=review.releases.find(r=>r.ticker===ticker && r.end===end);
    assert.deepEqual(release,{...source,checked:review.checked});
    assert.ok(page.includes('href="'+release.source+'"') && page.includes(release.accession));
    assert.deepEqual([row.revenue,row.expense,row.income,row.asm],expected[ticker][year-2024]);
    const residual=row.residuals.slice(0,4);
    if(residual.some(v=>v!==0))diffs.push([ticker,end,...residual]);
  }
}
assert.deepEqual(diffs.sort(),[
 ['AAL','2025-12-31',0,-1,1,0],
 ['DAL','2024-12-31',0,0,0,-1],
 ['LUV','2024-12-31',-1,-1,0,0],
 ['UAL','2025-12-31',0,0,-1,0]
]);
assert.doesNotMatch(page,/Derived fourth quarter/);
const flat=page.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
assert.match(flat,/income · annual less nine months 452 · reported 451/);
assert.match(flat,/ASM · annual less nine months 72,034 · reported 72,035/);
for(const mutate of [
  r=>r.cik++,r=>r.ticker='LUV',r=>r.asm=0,r=>r.income+=2,r=>r.source='https://example.com/',
  r=>r.accession='missing',r=>r.filed='2024-12-30',r=>r.revenue=null,r=>r.expense+=3
]){
  const altered=structuredClone(raw);
  mutate(altered.issuers[0].december['2025-12-31']);
  assert.throws(()=>issuerQuarters(altered),/Issuer quarters/);
}
console.log('Eight original December releases and four independent rounding differences reconciled');
