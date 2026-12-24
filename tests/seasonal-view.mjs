import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {departures,seasonalView} from '../src/lib/departures.ts';
import {checkDepartures} from '../src/lib/departureChecks.ts';
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json')).months;
const months=read('ontime'), board=departures(months);
const verified=checkDepartures(read('departureChecks'),months,read('operatorReports')).map(r=>r.month);
let checked=0;
for(const a of board.codes)for(const b of board.codes){
  if(a===b)continue;
  const view=seasonalView(board,[a,b],verified);
  for(const [i,row] of view.rows.entries()){
    const raw=months[i].airports;
    const rate=c=>Math.round(10000*raw[c].ontime/raw[c].sched);
    const gap=(rate(a)-rate(b))/100;
    const [left,width]=row.bar.match(/[\d.]+/g).map(Number);
    assert.ok(left>=0&&left+width<=100);
    assert.ok(Math.abs(width*view.scale/50-Math.abs(gap))<1e-8);
    assert.ok(Math.abs((gap>0?left+width:left)-50)<1e-8);
    assert.equal(row.label,gap?(gap>0?a:b)+' +'+Math.abs(gap).toFixed(2):'Tie · 0.00');
    assert.deepEqual(row.counts,[a,b].map(c=>[raw[c].ontime,raw[c].sched].map(n=>n.toLocaleString('en-US')).join(' / ')));
    checked++;
  }
}
const pair=['ORD','MDW'];
assert.match(seasonalView(board,pair,verified).context,/ORD led across.*MDW/);
assert.match(seasonalView(board,['DFW','DAL'],verified).context,/DFW led both/);
const html=readFileSync('dist/on-time/index.html','utf8');
assert.equal((html.match(/data-gap/g)||[]).length,12);
assert.ok(html.includes('MDW +3.56'));
assert.ok(html.includes('22,589 / 28,867'));
const broken=structuredClone(board);
broken.airports.ORD[1]=null;
broken.airports.MDW[2].unknown=1;
broken.airports.MDW[3].scheduledShare=broken.airports.ORD[3].scheduledShare;
const partial=seasonalView(broken,pair,verified.slice(0,11));
assert.equal(partial.context,'');
assert.equal(partial.rows[0].counts[0],'N/A');
for(const i of [0,1,11]){
  assert.equal(partial.rows[i].label,'N/A');
  assert.match(partial.rows[i].bar,/width:0%/);
}
assert.equal(partial.rows[2].label,'Tie · 0.00');
console.log(checked,'monthly gaps, bar directions and counts verified, including reversed pairs');

const chicago=seasonalView(board,pair,verified).context;
assert.ok(html.includes(chicago));
assert.match(chicago,/ORD led across the full period by 1.42 percentage points, but MDW/);
for(const order of [pair,[...pair].reverse()]){
  const text=seasonalView(board,order,verified).context;
  assert.ok(text.includes('ORD’s widest lead was 11.43 percentage points in Jul 2026.'));
  assert.ok(text.includes('MDW’s widest lead was 11.90 percentage points in Jan 2026.'));
}
assert.match(seasonalView(board,['EWR','JFK'],verified).context,/EWR led both across the full period by 2.87 percentage points/);
// Synthetic equal rates and repeated maxima exercise wording and deterministic month selection.
const fixture=structuredClone(board);
for(const r of fixture.airports.ORD)r.scheduledShare=75;
for(const r of fixture.airports.MDW)r.scheduledShare=75;
assert.equal(seasonalView(fixture,pair,verified).context,'The full-period shares tied at the displayed precision.');
for(const r of fixture.airports.ORD)r.scheduledShare=76;
const sweep=seasonalView(fixture,pair,verified).context;
assert.ok(sweep.includes('ORD’s widest lead was 1.00 percentage point in Sep 2025.'));
assert.ok(!sweep.includes('MDW’s widest'));
