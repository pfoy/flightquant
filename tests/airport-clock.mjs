import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {airportClock,hours} from '../src/lib/airportClock.ts';
const read=p=>readFileSync(p,'utf8');
const months=n=>JSON.parse(read('src/data/'+n+'.json')).months;
const csv=read('docs/flagships/departure-hours.csv');
assert.equal(createHash('sha256').update(csv).digest('hex'),'aef275628c6a175911a5fc4138797ff510a387d927cc738b49347815b7407b57');
const reports=months('operatorReports'),totals=months('airportReports');
const extra=JSON.parse(read('src/data/clockTotals.json'));
const clock=airportClock(csv,reports,totals,extra);
const html=read('dist/on-time/index.html');
assert.deepEqual(JSON.parse(html.match(/data-clock="([^"]+)"/)[1].replaceAll('&#34;','"')),clock);
assert.equal(hours.length,18);
assert.equal(hours.at(-1),'23-05');
let matches=0,zeros=0;
for(const line of csv.trim().split(/\r?\n/).slice(1)){
  const [month,page,code,...rates]=line.split(',');
  const period=clock.editions.find(r=>r.month===month);
  const row=period.rows[clock.codes.indexOf(code)];
  assert.deepEqual(row.values.map(n=>n.toFixed(1)),rates);
  assert.equal(row.page,Number(page));
  assert.equal(period.source,reports.find(r=>r.month===month).source);
  const ref=totals.find(r=>r.month===month).airports[code];
  const verified=ref??extra.find(r=>r.month===month&&r.airport===code);
  assert.equal(row.values[18],verified.departure);
  matches++;
  zeros+=row.values.slice(0,18).filter(n=>n===0).length;
}
assert.equal(matches,390);
assert.equal(zeros,23);
for(const invalid of [csv.replace('23-05','23'),csv.replace('94.4','110.0'),csv.replace('ATL','ORD'),csv.replace('09,21','09,22'),csv.trim().split('\n').slice(0,-1).join('\n')])
 assert.throws(()=>airportClock(invalid,reports,totals,extra));
assert.throws(()=>airportClock(csv,reports.slice(0,-1),totals,extra));
const bad=structuredClone(totals);
bad[0].airports.ATL.departure=1;
assert.throws(()=>airportClock(csv,reports,bad,extra));
console.log('390 Table 4 rows, 7,020 bands, 390 Table 5 matches, 23 printed zeroes and invalid inputs passed');

for(const mutate of [r=>r.pop(),r=>r[0].departure++,r=>r[0].page=1,r=>r[0]=r[1]]){
  const changed=structuredClone(extra);
  mutate(changed);
  assert.throws(()=>airportClock(csv,reports,totals,changed),/Table 5/);
}
