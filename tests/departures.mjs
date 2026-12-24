import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {source,prepare} from '../docs/flagships/airport-pilot.mjs';
import {departures,pool,selection,value,takeaway} from '../src/lib/departures.ts';

const board=departures(source.months), pilot=prepare(source.months);
assert.equal(board.codes.length,30);
assert.deepEqual(board.labels,pilot.labels);
for(const c of board.codes) for(const [i,row] of board.airports[c].entries()){
  const {unknown,...known}=row;
  assert.equal(unknown,0);
  assert.deepEqual(known,pilot.airports[c][i]);
}
const [ord,mdw]=['ORD','MDW'].map(c=>board.airports[c][0]);
assert.deepEqual([ord.sched,ord.ontime,ord.canc,ord.late,ord.lateMin],[363008,257625,10172,95211,7747058]);
assert.deepEqual([mdw.sched,mdw.ontime,mdw.canc,mdw.late,mdw.lateMin],[73750,51296,1121,21333,1139923]);
const raw={sched:3,done:1,ontime:0,late:1,lateMin:15,canc:1};
assert.equal(pool([raw]).unknown,1);
for(const row of [{lateMin:14},{sched:1},{done:2},{late:-1},{canc:0.1},{lateMin:NaN}])
  assert.equal(pool([{...raw,...row}]),null);
const none=pool([{...raw,done:0,late:0,lateMin:0,canc:3}]);
assert.equal(value(none,'severity'),'N/A');
assert.equal(none.departedShare,null);
const months=structuredClone(source.months);
delete months[2].airports.ORD;
let partial=departures(months);
assert.equal(partial.airports.ORD[0],null);
assert.equal(partial.airports.ORD[3],null);
assert.deepEqual(partial.airports.MDW[0],mdw);
assert.match(takeaway(partial,['ORD','MDW'],0),/Incomplete/);
months[2]=months[3];
partial=departures(months);
assert.equal(partial.airports.MDW[0],null);
assert.equal(partial.airports.MDW[4],null);
delete months.at(-1).airports.ORD;
months.at(-1).airports.XYZ=raw;
partial=departures(months);
assert.ok(!partial.codes.includes('ORD') && partial.codes.includes('XYZ'));
assert.ok(selection(partial,new URLSearchParams()).pair.every(c=>partial.codes.includes(c)));

const html=readFileSync('dist/on-time/index.html','utf8');
assert.ok(html.includes('<link rel="canonical" href="https://flightquant.com/on-time/">'));
const section=html.split('id="compare"')[1].split('</section>')[0];
for(const v of ['70.97%','69.55%','73.02%','70.63%','2.80%','1.52%','81.4 min','53.4 min',
  '7,747,058','1,139,923','/airports/ord/',source.sourceUrl]) assert.ok(section.includes(v),v);
assert.ok(!section.includes('/airports/mdw/'));
assert.equal((section.match(/data-month=/g)||[]).length,12);
assert.equal((section.match(/data-profile=/g)||[]).length,30);
const script=[...html.matchAll(/<script type="module"(?: src="(\/_astro\/[\w.-]+\.js)")?>([^]*?)<\/script>/g)]
  .map(([,src,inline])=>src?readFileSync('dist'+src,'utf8'):inline)
  .find(s=>s.includes('share-pair')&&s.includes('pair-title'));
assert.ok(script);
const selects=[{}, {}, {selectedIndex:0}];
for(const select of selects) Object.defineProperty(select,'selectedOptions',{get(){return [{dataset:{},text:'period'}]}});
const nodes={},buttons=['ORD MDW','EWR JFK','DFW DAL','MIA FLL'].map(pair=>({dataset:{pair}}));
const cells=['0','1'].map(side=>({dataset:{side,key:'scheduledShare'}}));
const root={dataset:{board:JSON.stringify(board)},querySelector:s=>nodes[s]??={...root},
  querySelectorAll:s=>({'select':selects,'[data-pair]':buttons,'[data-side]':cells}[s]??[]),
  addEventListener:(name,fn)=>nodes[name]=fn};
const location={origin:'https://flightquant.com',search:'?from=INVALID&vs=ORD&month=bad'};
let url;
runInNewContext(script,{URLSearchParams,URL,location,document:{querySelector:()=>root},window:root,
  history:{replaceState:(_,__,u)=>url=u}});
assert.match(nodes['#interpretation'].textContent,/unavailable/);
for(const b of buttons){
  b.onclick();
  assert.equal(url.searchParams.get('from'),b.dataset.pair.split(' ')[0]);
}
nodes['#reverse'].onclick();
assert.equal(url.searchParams.get('from'),'FLL');
selects[1].value='FLL';
nodes.change();
assert.equal(nodes['#numbers'].hidden,true);
for(const c of board.codes) for(let i=0;i<13;i++){
  selects[0].value=c;
  selects[1].value=c==='ORD'?'MDW':'ORD';
  selects[2].selectedIndex=i;
  selects[2].value=i?board.labels[i-1]:'year';
  nodes.change();
  assert.equal(cells[0].textContent,value(board.airports[c][i],'scheduledShare'));
  assert.equal(nodes['#share-pair'].href,url.href);
  location.search=url.search;
  nodes.pageshow();
  assert.equal(selects[0].value,c);
  assert.equal(selects[2].selectedIndex,i);
}
console.log('390 cells and share round trips, production controls, Chicago HTML, coverage and denominator checks passed');
