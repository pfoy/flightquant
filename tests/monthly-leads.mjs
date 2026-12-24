import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {departures,monthlyLeads} from '../src/lib/departures.ts';
import {checkDepartures} from '../src/lib/departureChecks.ts';
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json')).months;
const months=read('ontime'), board=departures(months);
const checked=checkDepartures(read('departureChecks'),months,read('operatorReports')).map(r=>r.month);
assert.deepEqual(checked,board.labels);
let pairs=0;
for(const [i,a] of board.codes.entries()) for(const b of board.codes.slice(i+1)){
  const result=monthlyLeads(board,[a,b],checked);
  const reverse=monthlyLeads(board,[b,a],checked);
  const expected=months.map(({airports})=>{
    const rate=code=>Math.round(10000*airports[code].ontime/airports[code].sched);
    return rate(a)===rate(b)?'Tie':rate(a)>rate(b)?a:b;
  });
  assert.deepEqual(result.leaders,expected);
  assert.deepEqual(reverse.leaders,expected);
  assert.equal(result.left,expected.filter(c=>c===a).length);
  assert.equal(result.right,reverse.left);
  assert.equal(result.left+result.right+result.tied,12);
  pairs++;
}
const pair=['ORD','MDW'], chicago=monthlyLeads(board,pair,checked);
const html=readFileSync('dist/on-time/index.html','utf8');
assert.ok(html.includes(chicago.summary));
assert.equal((html.match(/<td data-leader/g)||[]).length,12);
assert.equal(monthlyLeads(board,pair,[]).count,0);
assert.equal(monthlyLeads(board,['ORD','ORD'],checked).count,0);
const sample=structuredClone(board);
sample.airports.ORD[1]=null;
sample.airports.MDW[2].unknown=1;
sample.airports.ORD[3].scheduledShare=70.001;
sample.airports.MDW[3].scheduledShare=70.004;
const partial=monthlyLeads(sample,pair,checked.slice(0,11));
assert.equal(partial.count,9);
assert.deepEqual(partial.leaders.slice(0,3),['N/A','N/A','Tie']);
console.log(pairs,'pairs checked both ways.',chicago.summary);
