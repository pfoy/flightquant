import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
const html=readFileSync('dist/calculators/flight-delay-compensation/index.html','utf8');
const tags=[...html.matchAll(/<[a-z][^>]*>/gi)].map(m=>m[0]);
const ids=tags.flatMap(tag=>tag.match(/\sid="([^"]+)"/)?.[1]??[]);
for(const id of ['check-rights','airline-care','carrier-care','trip-record','rights-sources']) {
  assert.equal(ids.filter(i=>i===id).length,1,id);
}
assert.equal(ids.length,new Set(ids).size,'Duplicate controls or sections on passenger page');
for(const tag of tags) {
  const target=tag.match(/\s(?:for|aria-labelledby|aria-describedby)="([^"]+)"/)?.[1];
  if(target) for(const id of target.split(/\s+/)) assert.ok(ids.includes(id),tag);
  const fragment=tag.match(/\shref="#([^"]+)"/)?.[1];
  if(fragment) assert.ok(ids.includes(fragment),fragment);
}
const record=html.split('id="trip-record"')[1].split('</section>')[0];
assert.doesNotMatch(record,/<form\b|\s(?:name|form|formaction)="|type="file"|<textarea\b|contenteditable/);
assert.equal((record.match(/\sdata-moment\b/g)??[]).length,10);
assert.equal((record.match(/\sdata-expense\b/g)??[]).length,4);
assert.equal((record.match(/type="checkbox"/g)??[]).length,8);
for(const [field] of record.matchAll(/<(?:select|input)\b[^>]*>/g)) {
  assert.match(field,/autocomplete="off"/);
  if (!field.includes('checkbox')) assert.match(field,/aria-label="[^"]+"/);
}
const js=[...html.matchAll(/<script\b([^>]*)>([^]*?)<\/script>/g)].flatMap(([,attrs,body])=>{
  if(!attrs.includes('type="module"')) return [];
  const src=attrs.match(/src="([^"]+)"/)?.[1];
  if(src) assert.ok(src.startsWith('/_astro/'));
  return [src ? readFileSync('dist'+src,'utf8') : body];
}).find(code=>code.includes('print-trip'));
assert.ok(js,'Missing printable record script');
assert.doesNotMatch(js,/fetch\(|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|indexedDB|document\.cookie|\.innerHTML|postMessage|URLSearchParams|WebSocket/);
for(const marker of ['beforeprint','afterprint','pagehide','aria-invalid']) assert.ok(js.includes(marker),marker);
console.log('Calculator anchors, worksheet controls and compiled print script passed static checks');

// Reproduce totals with an independent integer ledger, including a large batch
// of small expenses and mixed decimal separators. No exchange rate is implied.
const {currencies,receiptTotals}=await import('../src/lib/receiptTotals.ts');
const ledger=new Map();
const receipts=Array.from({length:400},(_,i)=>{
  const currency=currencies[i%currencies.length];
  const cents=(i*673+1)%100000;
  ledger.set(currency,(ledger.get(currency)??0)+cents);
  return {currency,amount:(cents/100).toFixed(2).replace('.',i%3?',':'.')};
});
const expected=[...ledger].map(([currency,value])=>currency+' '+(value/100).toFixed(2)).join(' · ');
assert.deepEqual(receiptTotals(receipts),{invalid:[],summary:expected});
for (const amount of ['0.0001','-1.10','1,000.50','1e9','20 USD','<b>42</b>','12345678']) {
  const result=receiptTotals([...receipts,{currency:'USD',amount}]);
  assert.deepEqual(result.invalid,[400]);
  assert.ok(!result.summary.includes('USD'));
}
console.log('Mixed-currency receipt totals matched the independent 400-line ledger');
