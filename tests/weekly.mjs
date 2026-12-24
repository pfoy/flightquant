import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {week} from '../src/lib/weekly.ts';
const read=p=>readFileSync(p,'utf8');
const data=JSON.parse(read('src/data/weeklyCounts.json'));
const editorial=JSON.parse(read('src/data/weeklyEditorial.json'));
const source=JSON.parse(read('docs/flagships/tsa-calendar-check.json'));
const archived=new Map(Object.values(JSON.parse(read('src/data/tsa_daily.json')).years).flat());
const report=week(data);
assert.deepEqual([report.total,report.previous,report.year,report.change,report.annual,report.withoutMonday],
 [15522189,15975768,16589090,-453579,-1066901,-1452]);
assert.equal(report.largest,328169);
assert.equal(report.days[6].annual,-report.largest);
const page=read('dist/weekly/index.html');
const flat=page.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
assert.equal(Object.keys(data.counts).length,21);
assert.equal(data.start,editorial.start);
assert.ok(flat.includes(editorial.headline));
for(const [year,s] of Object.entries(data.sources)){
 assert.equal(s.htmlSHA256,source.years[year].htmlSHA256);
 assert.equal(s.url,source.years[year].url);
 assert.ok(page.includes('href="'+s.url+'"'));
}
for(const [date,value] of Object.entries(data.counts))assert.equal(value,archived.get(date));
for(const [i,d] of report.days.entries()){
 assert.equal(Date.parse(d.now.date)-Date.parse(d.previous.date),7*86400000);
 assert.equal(Date.parse(d.now.date)-Date.parse(d.year.date),364*86400000);
 assert.equal(new Date(d.now.date).getUTCDay(),(i+1)%7);
 assert.ok(flat.includes([d.now.count,d.previous.count,(d.change>0?'+':'')+d.change.toLocaleString('en-US'),d.year.count].map(v=>v.toLocaleString('en-US')).join(' ')));
}
for(const label of ['99.7%','1,452 screenings','-2.8%','-6.4%','328,169 fewer'])assert.ok(flat.includes(label),label);
for(const slug of editorial.stories){
 assert.ok(page.includes('href="/news/'+slug+'/"'));
 assert.ok(read('dist/news/'+slug+'/index.html').includes('<article'));
}
for(const f of ['tsa/index.html','search-index.json','sitemap-index.xml'])assert.ok(read('dist/'+f).includes('/weekly/'));
assert.ok(!read('dist/news-sitemap.xml').includes('/weekly/'));
for(const mutate of [
 d=>d.start='2026-12-08',d=>d.reviewed='2026-12-13',d=>delete d.counts['2026-12-13'],
 d=>d.counts['2025-12-09']=0,d=>d.sources['2026'].url='https://example.org'
]){
 const broken=structuredClone(data);mutate(broken);assert.throws(()=>week(broken));
}
console.log('Weekly review passed 21 counts, aligned weekdays, headline arithmetic, source links and publication boundaries');
