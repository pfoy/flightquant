import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {departures,movements} from '../src/lib/departures.ts';

const {months}=JSON.parse(readFileSync('src/data/ontime.json'));
const board=departures(months);
const rows=movements(board);
assert.equal(rows.length,30);
assert.equal(rows[0].code,'ATL');
assert.equal(rows[0].change.toFixed(2),'9.34');
assert.equal(rows.at(-1).code,'SAN');
assert.equal(rows.at(-1).change.toFixed(2),'-3.45');
const page=readFileSync('dist/on-time/index.html','utf8');
const section=page.split('id="departure-changes"')[1].split('</section>')[0];
for(const {code,change,cancelChange} of rows){
  const row=section.split('data-change="'+code+'"')[1].split('</tr>')[0];
  for(const month of months.slice(-2)){
    const r=month.airports[code];
    for(const k of ['sched','canc','ontime']) assert.ok(row.includes(r[k].toLocaleString('en-US')));
  }
  for(const n of [change,cancelChange]) assert.ok(row.includes(n.toFixed(2)+' pts'));
}
assert.ok(page.includes('31,630') && page.includes('6,895,985'));
assert.match(page,/id="operations-reporting"[^]*?href="\/news\//);
assert.deepEqual(movements(board,1),[]);
board.airports.ATL[11]=null;
board.airports.SAN[12].unknown=1;
board.airports.DEN[11].sched=4999;
assert.equal(movements(board).length,27);
console.log('Verified all 30 movement rows, denominators, coverage and reporting links');
