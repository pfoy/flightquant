import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {activity} from '../src/lib/aircraftActivity.ts';

const raw=JSON.parse(readFileSync('src/data/aircraftActivity.json','utf8'));
const {calendar,quarters}=activity(raw);
const observations=[[3,331,60,null],[4,28,67,39],[6,71,89,49],[7,204,67,39],[8,67,57,31],[9,17,72,37],[10,202,74,45],[11,23,88,54]];
assert.deepEqual(calendar.filter(m=>m.current).map(({current:r})=>[+r.period.slice(5),r.gross,r.deliveries,r.customers]),observations);
assert.deepEqual(calendar.filter(m=>!m.current).map(m=>+m.period.slice(5)),[1,2,5]);
assert.deepEqual(quarters.map(q=>[q.gross,q.cancellations,q.net,q.deliveries,q.adjustment,q.report.backlog,q.coverage]),[
 [408,10,398,114,-1,9037,1],[478,55,423,237,-1,9222,2],[288,4,284,196,0,9310,3]
]);
assert.deepEqual(quarters.map(q=>q.units),[[19,81,3,11],[25,190,7,15],[24,157,3,12]]);
for(const q of quarters)assert.equal(q.opening+q.net-q.deliveries+q.adjustment,q.report.backlog);
for(const mutate of [
 d=>d.months[1].source='https://x.com/Imposter/status/2052413497158316302',
 d=>d.months[3].published=null,d=>d.months[3].post='https://x.com/Airbus/',
 d=>d.months[0].gross=-1,d=>d.months[0].gross=410,d=>d.months[3].gross++,d=>d.months[4].deliveries--,
 d=>d.months[3].order.units=205,d=>d.months[1].customers=90,d=>d.months[2].source='',
 d=>d.months[1].period='2026-13',d=>d.months.push({...d.months[0]}),d=>d.reports.reverse(),
 d=>d.months[3].published='2026-06-01',d=>d.reports[2].published='2026-10-32',
 d=>d.reports[1].families.A320++,d=>d.reports[0].backlog++,d=>d.reports[2].net--,d=>d.reports[1].adjustment=0
]){
  const input=structuredClone(raw);
  mutate(input);
  assert.throws(()=>activity(input),/Aircraft activity/);
}
const fixture=structuredClone(raw);
fixture.months[0].checked='2026-12-13';
fixture.months.push({...fixture.months[0],checked:'2026-12-14',gross:332,revision:'Test correction'});
const corrected=activity(fixture).calendar[2];
assert.equal(corrected.current.gross,332);
assert.equal(corrected.earlier[0].gross,331);
fixture.months[3].order.customer=null;
assert.equal(activity(fixture).calendar[6].current.order.customer,null);
const page=readFileSync('dist/aircraft/index.html','utf8');
const flat=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
for(const m of calendar){
 const row=page.split('data-month="'+m.period+'"')[1].split('data-month=')[0].split('</section>')[0];
 if(!m.current){assert.ok(row.includes('Monthly statement unverified'));continue;}
 assert.ok(row.includes('href="'+m.current.source+'"'));
 assert.ok(flat(row).includes(m.current.gross+' gross orders'));
 assert.ok(flat(row).includes(m.current.deliveries+' delivered'));
}
for(const r of [raw.opening,...raw.reports]) assert.ok(page.includes('href="'+r.source+'"'));
assert.match(flat(page),/8 of 11 months checked/);
assert.match(flat(page),/May has a calculated balance of 379 gross orders and 81 deliveries/);
assert.match(flat(page),/Apr 436 181 Calculated from monthly statements/);
assert.ok(page.includes('href="https://www.aircanada.com/media/'));
assert.ok(page.includes('href="https://www.aerotime.aero/articles/airbus-deliveries-orders-april-2026"'));
for(const [i,id,date] of [[4,'2052413497158316302','2026-05-07'],[7,'2085611492628468148','2026-08-07'],
 [8,'2096987132317302864','2026-09-07'],[9,'2108221229672849563','2026-10-08'],
 [10,'2118603408923844997','2026-11-06'],[11,'2129979891130986978','2026-12-07']]){
 const row=page.split('data-month="'+calendar[i-1].period+'"')[1].split('data-month=')[0].split('</section>')[0];
 assert.ok(row.includes('href="https://x.com/Airbus/status/'+id+'"'));
 assert.ok(row.includes(date));
}
assert.match(flat(page),/Q3 288 4 284 196 0 9,310 3\/3 matched/);
assert.match(flat(page),/A320 81 190 157 428/);
assert.ok(page.includes('80.1%'));
assert.ok(!page.includes('mediaassets.airbus.com'));
assert.ok(readFileSync('dist/sitemap-index.xml','utf8').includes('https://flightquant.com/aircraft/'));
assert.ok(readFileSync('dist/search-index.json','utf8').includes('/aircraft/'));
assert.ok(readFileSync('dist/airlines/index.html','utf8').includes('href="/aircraft/"'));
console.log('Airbus monthly coverage, three quarterly bridges, four families, corrections and discovery passed');

import {fleetStories} from '../src/lib/fleetStories.ts';
assert.deepEqual(quarters.map(q=>q.unallocated),[
 {missing:['2026-01','2026-02'],gross:77,deliveries:54},
 {missing:['2026-05'],gross:379,deliveries:81},null
]);
const {cumulative}=activity(raw);
assert.deepEqual(cumulative.map(r=>r.total&&[r.total.gross,r.total.deliveries]),[
 null,null,[408,114],[436,181],null,[886,351],[1090,418],[1157,475],[1174,547],[1376,621],[1399,709]
]);
assert.deepEqual(cumulative.filter(r=>r.matched).map(r=>r.period),['2026-09']);
const interrupted=activity({...raw,months:raw.months.filter(m=>!['2026-07','2026-10'].includes(m.period))}).cumulative;
assert.equal(interrupted[7].total,null);
assert.equal(interrupted[8].matched,false);
assert.equal(interrupted[8].total.deliveries,547);
assert.equal(interrupted[10].total,null);
const revised=structuredClone(raw);
const oct=revised.months.find(m=>m.period==='2026-10');
oct.checked='2026-12-13';
revised.months.push({...oct,checked:'2026-12-14',revision:'Fixture only',deliveries:73});
assert.equal(activity(revised).cumulative.at(-1).total.deliveries,708);
assert.match(flat(page),/Nov 1,399 709 Calculated from monthly statements/);
assert.match(flat(page),/Jan and Feb together account for 77 gross orders and 54 deliveries/);
for(const {slug,anchor} of fleetStories){
 assert.ok(page.includes('id="'+anchor+'"'));
 assert.ok(page.includes('href="/news/'+slug+'/"'));
 const article=readFileSync('dist/news/'+slug+'/index.html','utf8');
 assert.ok(article.indexOf('href="/aircraft/#'+anchor+'"')>article.indexOf('</article>'));
}
for(const token of ['VT-JRP','D-AIFA','KL0691','airindia.com/','newsroom.lufthansagroup.com/','news.klm.com/'])assert.ok(page.includes(token));
console.log('Aircraft cumulative gaps, recovery, revisions and reciprocal newsroom links passed');

import {customerOrders} from '../src/lib/aircraftActivity.ts';
assert.deepEqual(customerOrders(calendar).map(o=>[o.period,o.units,o.gross,o.share,o.remaining]),[
 ['2026-03',20,331,'6.0',311],['2026-06',18,71,'25.4',53],['2026-07',100,204,'49.0',104]
]);
for(const change of [{units:200},{customer:null},{family:'737 MAX'}]){
 const edited=structuredClone(raw);
 Object.assign(edited.months.find(m=>m.period==='2026-07').order,change);
 assert.throws(()=>customerOrders(activity(edited).calendar),/review customer evidence for 2026-07/);
}
const buyers=page.split('id="buyers"')[1].split('</section>')[0];
assert.match(flat(buyers),/Jul SMBC Aviation Capital A320neo Family 100 204 49.0% 104/);
assert.match(flat(buyers),/change of \+133 aircraft/);
assert.match(flat(buyers),/May remains unverified/);
for(const host of ['smbc.aero','www.atlasairworldwide.com','newsroom.airasia.com','www.sasgroup.net'])
 assert.ok(buyers.includes('href="https://'+host+'/'));
console.log('Buyer scope, options, gross shares and customer correction guards passed');

import {adjustmentExample} from '../src/lib/aircraftActivity.ts';
const adjustment=JSON.parse(readFileSync('src/data/airbusAdjustment.json','utf8'));
assert.deepEqual(adjustmentExample(adjustment),{december:98,before:663,novemberNet:15});
assert.deepEqual([adjustment.november.deliveries,adjustment.november.backlog],[68,7344]);
assert.equal(adjustment.annual.gross-adjustment.annual.net,258);
for(const mutate of [
 d=>d.november.ytdAdjusted++, d=>d.november.reversal.units=0, d=>d.annual.backlog+=2,
 d=>d.annual.families.A350-=2, d=>d.annual.adjustedDeliveries-=2,
 d=>d.november.reversal.customer='',d=>d.annual.source=d.november.source,
 d=>d.annual.published='2022-12-01', d=>d.november.orders=13
]){
 const copy=structuredClone(adjustment);
 mutate(copy);
 assert.throws(()=>adjustmentExample(copy),/Aircraft activity/);
}
const historical=page.split('id="airbus-adjustment"')[1].split('</section>')[0];
for(const release of [adjustment.november,adjustment.annual])
 assert.ok(historical.includes('href="'+release.source+'"'));
assert.match(flat(historical),/Before adjustment 565 663 \(calculated\) 98 After adjustment 563 661 98/);
assert.match(flat(historical),/2 A350-900s recorded in December 2021/);
assert.match(flat(historical),/transfer to Aeroflot/);
console.log('Airbus delivery adjustment, family totals and 2022 backlog reconciled');
