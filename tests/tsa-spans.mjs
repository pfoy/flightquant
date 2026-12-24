import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {screeningSpan, throughDate} from '../src/lib/tsaSpans.ts';

const {years} = JSON.parse(readFileSync('src/data/tsa_daily.json'));
const rows = new Map(Object.values(years).flat());
const get = date => rows.get(date);
const year = Object.keys(years).sort().at(-1);
const end = years[year].at(-1)[0];
const observed = throughDate(end, get);
assert.equal(observed.total, years[year].reduce((s,[,n]) => s+n,0));
assert.equal(observed.previous.reported, observed.days);
const leap = throughDate('2024-02-29', () => 10);
assert.equal(leap.days,60);
assert.equal(leap.total,600);
assert.equal(leap.previous.start,'2023-01-02');
assert.equal(leap.previous.end,'2023-03-02');
assert.equal(leap.yoy,0);
for (const missing of ['2024-02-29','2024-01-01','2023-01-20']) {
  const sample = throughDate('2024-02-29', d => d === missing ? undefined : 10);
  assert.equal(sample.yoy,undefined);
  assert.equal(sample.current.reported + sample.previous.reported,119);
}
for (const invalid of [undefined,0,NaN,-1,0.2]) {
  const span = screeningSpan('2026-01-02',7,d=>d==='2025-12-31'?invalid:42);
  assert.equal(span.reported,6);
  assert.equal(span.total,undefined);
}
const page = readFileSync('dist/tsa/index.html','utf8');
assert.doesNotMatch(page,/NaN|Infinity|undefined/);
for (const days of [7,28,91]) {
  const sum = years[year].slice(-days).reduce((s,[,n]) => s+n,0);
  assert.ok(page.includes(Math.round(sum/days).toLocaleString('en-US')));
}
console.log('TSA spans passed through',end,observed.days,'days',observed.total,'vs',observed.prior);

// Verify the reviewed daily snapshot and cross-page figures independently.
import {createHash} from 'node:crypto';
const check=JSON.parse(readFileSync('docs/flagships/tsa-daily-check.json'));
const daily=readFileSync('src/data/tsa_daily.json');
const summary=JSON.parse(readFileSync('src/data/tsa_volumes.json'));
assert.equal(createHash('sha256').update(daily).digest('hex'),check.snapshotSHA256);
assert.equal(summary.fetchedAt,check.fetchedAt);
assert.equal(summary.fetchedAt,JSON.parse(daily).fetchedAt);
for(const [y,series] of Object.entries(years)){
  assert.equal(check.years[y].matched,series.length);
  assert.equal(check.years[y].latestMatched,series.at(-1)[0]);
  assert.deepEqual(check.years[y].officialOnly,[]);
}
assert.equal(summary.ytdTotal,observed.total);
assert.equal(summary.ytdPriorYear,observed.prior);
assert.equal(summary.avg7Day,Math.round(years[year].slice(-7).reduce((s,[,n])=>s+n,0)/7));
assert.equal(summary.latest.passengers,get(end));
assert.equal(summary.totalDaysTracked,observed.days);
const home=readFileSync('dist/index.html','utf8');
assert.ok(home.includes((get(end)/1e6).toFixed(2)+'M Screened ('+summary.latest.date+')'));
