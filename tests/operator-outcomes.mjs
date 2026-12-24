import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {operatorResult,measures} from '../src/lib/operatorComparison.ts';

const html=readFileSync('dist/on-time/index.html','utf8');
const raw=html.match(/data-window="([^"]+)"/)[1].replaceAll('&#34;','"').replaceAll('&amp;','&');
const data=JSON.parse(raw);
const codes=Object.keys(data.names);
const script=[...html.matchAll(/<script type="module"[^>]*>([^]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('operator-controls'));
assert.ok(script);
assert.match(html,/Why American and Allegiant trade places/);
const elements=n=>Array.from({length:n},()=>({textContent:''}));
const outcome=elements(4),cells=elements(2*measures.length),headers=elements(2);
const link={},swap={},table={querySelectorAll:s=>s==='td'?cells:headers};
const select=values=>({value:'',options:values.map(text=>({text})),get selectedOptions(){return [{text:this.value}]}});
const selects=[select(codes),select(codes),select(['all',...data.labels])];
const events={};
const controls={querySelectorAll:()=>selects,querySelector:s=>s==='a'?link:swap,addEventListener:(k,fn)=>events[k]=fn};
let highlight;
const panel={dataset:{window:raw},classList:{toggle:(key,state)=>highlight=state},
  querySelector:s=>s==='table'?table:controls,querySelectorAll:()=>outcome};
const location=new URL('https://flightquant.com/on-time/?operator=AA&against=G4&period=all#operators');
runInNewContext(script,{URL,URLSearchParams,location,document:{querySelector:()=>panel},
  history:{replaceState:(_,__,url)=>location.href=url.href},window:{addEventListener:(k,fn)=>events[k]=fn}});
assert.equal(highlight,true);
assert.match(outcome[0].textContent,/^AA /);
assert.match(outcome[1].textContent,/G4 had/);
assert.equal(cells[0].textContent,'74.73%');
assert.equal(cells[1].textContent,'73.87%');
swap.onclick();
assert.equal(new URL(link.href).searchParams.get('against'),'AA');
assert.equal(cells[0].textContent,'73.87%');
let views=0, flips=0;
for(const a of codes)for(const b of codes)for(const period of ['all',...data.labels]){
  [selects[0].value,selects[1].value,selects[2].value]=[a,b,period];
  events.change();
  const result=operatorResult(data,a,b,period);
  assert.equal(table.hidden,!result);
  assert.equal(link.hidden,!result);
  if(!result){assert.equal(outcome[1].textContent,'');continue}
  assert.equal(link.href,location.href);
  assert.equal(highlight,result.reversal);
  const [x,y]=result.totals;
  for(const [key,field] of [['completed','done'],['scheduled','sched']]){
    const pct=(r,add)=>Math.round(10000*(r.ontime+(add?r.unknown:0))/r[field]);
    const lead=pct(x,false)>pct(y,true)?a:pct(y,false)>pct(x,true)?b:null;
    assert.equal(result[key],lead);
  }
  if(period==='all'&&result.indexes.length===12&&highlight)flips++;
  assert.deepEqual(cells.map(c=>c.textContent),result.columns[0].flatMap((s,i)=>[s,result.columns[1][i]]));
  views++;
}
assert.equal(flips,6);
assert.equal(views,2086);
location.search='?operator=YX&against=DL&period=2025-09';
events.pageshow();
assert.match(outcome[3].textContent,/1 unclassified arrival/);
assert.equal(cells.at(-2).textContent,'27,844 of 27,845');
location.search='?operator=American+Eagle&against=AA';
events.pageshow();
assert.match(outcome[0].textContent,/Selection unavailable/);
assert.equal(outcome[3].textContent,'');
console.log(views,'valid views, three full-year reversals, share links and recovery passed');
const uncertain=structuredClone(data);
const first=uncertain.rows[0];
first.AA={...first.YX,unknown:0,late:4659,ontime:23186,reported:23186};
const possibleTie=operatorResult(uncertain,'AA','YX',data.labels[0]);
assert.equal(possibleTie.completed,null);
assert.equal(possibleTie.scheduled,null);
assert.equal(possibleTie.reversal,false);
