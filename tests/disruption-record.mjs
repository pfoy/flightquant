import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {parse} from 'parse5';
import {receiptTotals} from '../src/lib/receiptTotals.ts';

const raw=readFileSync('dist/calculators/flight-delay-compensation/index.html','utf8');
const scripts=[...raw.matchAll(/<script type="module"([^>]*)>([^]*?)<\/script>/g)].map(([,attr,text])=>{
  const file=attr.match(/src="(\/_astro\/[^"]+)"/);
  return file?readFileSync('dist'+file[1],'utf8'):text;
});
const styles=raw+[...raw.matchAll(/href="(\/_astro\/[^"]+\.css)"/g)].map(([,file])=>readFileSync('dist'+file,'utf8')).join('');
assert.match(styles,/body\.print-trip main\s*>\s*\.container\s*>\s*:not\(#trip-record\)/);
assert.match(raw,/<main id="main-content" tabindex="-1">\s*<div class="container">/);
assert.match(raw,/id="rights-output"[^]*?href="#trip-record"/);
const runtime=scripts.find(s=>s.includes('record-actions'));
assert.ok(runtime);
assert.doesNotMatch(runtime,/localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|XMLHttpRequest|location\.|cookie|innerHTML/);
const html=raw.split('id="trip-record"')[1].split('</section>')[0];
assert.doesNotMatch(html,/<form|\sname=|type="file"|textarea/);
assert.match(raw,/href="#trip-record"/);
assert.match(raw,/href="#airline-care"/);
const table=raw.split('id="airline-care"')[1].split('</table>')[0];
const cells=[...table.matchAll(/<tr[^>]*>\s*<th scope="row"[^>]*><a href="([^"]+)"[^>]*>([^<]+)<\/a><\/th>\s*<td[^>]*>([^<]+)<\/td>\s*<td[^>]*>([^<]+)<\/td>/g)];
assert.equal(cells.length,9);
for(const [,url,name,partner,night] of cells){
  assert.match(url,/^https:\/\//);
  assert.equal(partner,/Frontier|Southwest|Allegiant/.test(name)?'No commitment':'Listed');
  assert.equal(night,name==='Frontier'?'No commitment':'Listed');
}
const totals=(...amounts)=>receiptTotals(amounts.map(amount=>({currency:'USD',amount})));
assert.equal(totals('0.1','0.2','10,50').summary,'USD 10.80');
for(const invalid of ['-2','1e2','1.111','10,000','ABC123','12345678',' ','$15'])assert.deepEqual(totals(invalid).invalid,[0]);
assert.deepEqual(receiptTotals([{currency:'UNKNOWN',amount:'1'}]).invalid,[0]);

// A small DOM adapter uses the built controls and the exact client bundle.
class Element {
  constructor(node,parent){
    this.parentElement=parent;
    this.tagName=node.tagName?.toUpperCase();
    this.attrs=Object.fromEntries((node.attrs||[]).map(a=>[a.name,a.value]));
    this.children=(node.childNodes||[]).filter(n=>n.tagName).map(n=>new Element(n,this));
    this.type=this.attrs.type;
    this.defaultSelected='selected' in this.attrs;
    this.textContent=node.childNodes?.find(n=>n.nodeName==='#text')?.value||'';
    this.source=node;
    this.options=this.children;
    this.hidden='hidden' in this.attrs;
    this.listeners={};
    this.value='';
    if(this.tagName==='SELECT')this.selectedIndex=Math.max(0,this.options.findIndex(o=>o.defaultSelected));
  }
  set selectedIndex(n){this.value=this.options[n].textContent;}
  get all(){return this.children.flatMap(c=>[c,...c.all]);}
  getAttribute(k){return this.attrs[k];}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(type,fn){this.listeners[type]=fn;}
  append(el){el.parentElement=this;this.children.push(el);}
  remove(){this.parentElement.children=this.parentElement.children.filter(c=>c!==this);}
  focus(){this.focused=true;}
  cloneNode(){return new Element(this.source);}
  querySelectorAll(q){
    if(q==='input,select')return this.all.filter(n=>['INPUT','SELECT'].includes(n.tagName));
    if(q==='input[type=checkbox]')return this.all.filter(n=>n.type==='checkbox');
    if(q==='label span')return this.all.filter(n=>n.tagName==='SPAN'&&n.parentElement.tagName==='LABEL');
    return this.all.filter(n=>q.slice(1,-1) in n.attrs);
  }
  querySelector(q){return this.querySelectorAll(q)[0];}
}
const tree=new Element(parse(raw));
const get=id=>tree.all.find(n=>n.attrs.id===id);
const bodyClasses=new Set();
const document={getElementById:get,body:{classList:{add:k=>bodyClasses.add(k),remove:k=>bodyClasses.delete(k)}}};
const listeners={};
let printed=0,confirm=false;
const window={addEventListener:(k,fn)=>listeners[k]=fn,confirm:()=>confirm,print:()=>{
  listeners.beforeprint();assert.ok(bodyClasses.has('print-trip'));printed++;
}};
runInNewContext(runtime,{document,window});
const root=get('trip-record'),events=root.querySelectorAll('[data-moment]');
assert.equal(events.length,10);
assert.equal((html.match(/____________ · _______ · (Origin|Destination)/g)||[]).length,10);
const review=get('review-record');
assert.equal(review.hidden,false);
assert.equal(review.attrs['aria-controls'],'record-inputs');
const fields=row=>row.querySelectorAll('input,select');
const copy=row=>row.querySelector('[data-copy]').textContent;
const receipts=()=>root.querySelectorAll('[data-expense]');
const checks=root.querySelectorAll('input[type=checkbox]');
assert.equal(checks.length,8);
assert.equal(get('record-actions').hidden,false);
assert.ok(fields(root).every(f=>f.attrs.autocomplete==='off'));
fields(events[0])[0].value='2026-12-07';
fields(events[0])[1].value='23:30';
fields(events[1])[0].value='2026-12-08';
fields(events[1])[1].value='02:00';
checks[2].checked=true;
fields(receipts()[0])[3].value='19.99';
fields(receipts()[1])[2].value='EUR';
fields(receipts()[1])[3].value='12,50';
root.listeners.input();
assert.equal(get('expense-total').textContent,'USD 19.99 · EUR 12.50');
assert.equal(copy(events[0]),'2026-12-07 · 23:30 · Origin');
assert.equal(copy(events[1]),'2026-12-08 · 02:00 · Destination');
assert.equal(checks[2].parentElement.querySelector('[data-check]').textContent,'[x]');
fields(receipts()[2])[0].value='Ground transport';
fields(receipts()[3])[2].value='CAD';
fields(events[2])[2].value='UTC';
review.onclick();
assert.equal(get('record-inputs').attrs['data-review'],'true');
assert.equal(review.textContent,'Return to editing');
assert.match(copy(events[2]),/UTC$/);
assert.equal(copy(receipts()[2]),'Ground transport · ____________ · USD · ______');
assert.equal(copy(receipts()[3]),'Meal · ____________ · CAD · ______');
assert.equal(get('expense-total').textContent,'USD 19.99 · EUR 12.50');
review.onclick();
assert.equal(get('record-inputs').attrs['data-review'],'false');
get('add-expense').onclick();
assert.equal(receipts().length,5);
const fifth=fields(receipts()[4])[3];
assert.equal(fifth.value,'');
assert.equal(fifth.attrs['aria-label'],'Expense 5 amount');
fifth.value='BAD123';
review.onclick();
assert.equal(get('record-inputs').attrs['data-review'],'false');
assert.ok(fifth.focused);
assert.match(copy(receipts()[4]),/Invalid amount/);
assert.equal(fifth.attrs['aria-describedby'],'receipt-help');
get('print-record').onclick();
assert.equal(printed,0);
assert.ok(fifth.focused);
assert.ok(!copy(receipts()[4]).includes('BAD123'));
fifth.value='0.01';
review.onclick();
assert.equal(get('record-inputs').attrs['data-review'],'true');
get('print-record').onclick();
assert.equal(printed,1);
assert.equal(get('expense-total').textContent,'USD 20.00 · EUR 12.50');
listeners.afterprint();
assert.equal(bodyClasses.size,0);
get('clear-record').onclick();
assert.equal(receipts().length,5);
confirm=true;
get('clear-record').onclick();
assert.equal(receipts().length,4);
assert.ok(receipts().every(row=>copy(row)===''));
assert.equal(get('record-inputs').attrs['data-review'],'false');
assert.equal(review.textContent,'Review print entries');
assert.ok(checks.every(c=>!c.checked));
assert.ok(!copy(events[0]).includes('2026'));
fields(receipts()[0])[3].value='21';
listeners.pagehide();
assert.equal(fields(receipts()[0])[3].value,'');
assert.equal(get('expense-total').textContent,'No expenses entered');
console.log('Nine DOT rows, ten timeline events, currency isolation, printed values, privacy and reset passed');
