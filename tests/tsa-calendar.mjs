import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverage,dailyRows,thanksgiving,thanksgivingWeek} from '../src/lib/tsaCalendar.ts';

const raw = JSON.parse(readFileSync('src/data/tsa_daily.json'));
assert.deepEqual(dailyRows(raw.years),raw.years);
const ok=['2024-02-29',100];
for(const row of [ok, ['2024-02-28',2],['2024-02-30',2],['2025-03-01',2],['2024-03-01',0],['2024-03-01','5']])
  assert.throws(()=>dailyRows({2024:[ok,row]}));
const values = new Map(Object.values(raw.years).flat());
const latest = [...values.keys()].sort().at(-1);
const page = readFileSync('dist/tsa/index.html','utf8').replace(/<script\b[^]*?<\/script>/g,'');
const calendar = page.split('id="thanksgiving"')[1].split('</section>')[0];
const fmt = n => n.toLocaleString('en-US');
const dateText = d => new Date(d+'T00:00:00Z').toLocaleDateString('en-US',
  {month:'short',day:'numeric',weekday:'short',timeZone:'UTC'});
const shift = (date,days) => new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);
const expected = [
  [2019,'2019-11-28',16741368,'2019-12-01',2882915],
  [2024,'2024-11-28',18080093,'2024-12-01',3088836],
  [2025,'2025-11-27',18104378,'2025-11-30',3134613],
  [2026,'2026-11-26',17821676,'2026-11-29',3043874]
];
for(const [year,holiday,total,peakDay,peakCount] of expected){
  assert.equal(thanksgiving(year),holiday);
  const week = thanksgivingWeek(year, latest, d=>values.get(d));
  assert.equal(week.total,total);
  assert.deepEqual(week.peaks.map(p=>[p.date,p.count]),[[peakDay,peakCount]]);
  const block = calendar.split('id="thanksgiving-'+year+'"')[1].split('id="thanksgiving-')[0];
  assert.ok(block.includes(fmt(total)+' screenings'));
  assert.ok(block.includes('Peak on '+dateText(peakDay)+' · '+fmt(peakCount)));
  assert.equal(block.match(/data-day=/g).length,7);
  for(let i=-2; i<=4; i++){
    const date=shift(holiday,i);
    const row=block.split('data-day="'+date+'"')[1].split('</details>')[0].replace(/<[^>]*>/g,' ');
    assert.ok(row.includes(fmt(values.get(date))));
    assert.ok(row.includes(dateText(date)));
    const dates = [-35,-28,-21,-14].map(n=>shift(date,n));
    for(const d of dates) assert.ok(row.includes(dateText(d)+' · '+fmt(values.get(d))));
    const avg=dates.reduce((s,d)=>s+values.get(d),0)/4;
    assert.ok(row.includes('Average '+fmt(Math.round(avg))));
    const change=(values.get(date)-avg)*100/avg;
    assert.ok(row.includes((change>=0?'+':'')+change.toFixed(1)+'% vs weekday average'));
  }
}
assert.ok(page.includes('4 missing'));
assert.equal(thanksgiving(2029),'2029-11-22');
const leap=coverage('2024-02-28',3,latest,d=>values.get(d));
assert.deepEqual(leap.observations.map(r=>r.date),['2024-02-28','2024-02-29','2024-03-01']);
assert.equal(leap.reported,3);
const partial=thanksgivingWeek(2026,'2026-11-26',d=>values.get(d));
assert.deepEqual([partial.reported,partial.pending,partial.missing,partial.total,partial.peaks.length],[3,4,0,undefined,0]);
const gap=thanksgivingWeek(2024,latest,d=>d==='2024-11-28'?undefined:values.get(d));
assert.deepEqual([gap.missing,gap.pending,gap.total,gap.peaks.length],[1,0,undefined,0]);
assert.equal(gap.rows[2].status,'Missing');
const absent=thanksgivingWeek(2023,latest,d=>values.get(d));
assert.equal(absent.missing,7);
assert.equal(absent.peaks.length,0);
const tied=thanksgivingWeek(2025,latest,()=>100);
assert.equal(tied.peaks.length,7);
assert.equal(tied.rows[0].change,0);
for(const invalid of [undefined,0,-1,1.2,NaN]){
  const missing=thanksgivingWeek(2025,latest,d=>d==='2025-11-16'?invalid:values.get(d));
  assert.equal(missing.total,18104378);
  assert.equal(missing.rows[5].measured,3);
  assert.equal(missing.rows[5].change,undefined);
}
console.log('28 holiday dates, 112 reference counts, four peaks, ties, missing periods and leap day passed');
