import {readdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {checkDepartures} from '../src/lib/departureChecks.ts';
const read=p=>readFileSync(p,'utf8');
const months=n=>JSON.parse(read('src/data/'+n+'.json')).months;
const refs=months('departureChecks'),bts=months('ontime'),reports=months('operatorReports');
const result=checkDepartures(refs,bts,reports);
assert.deepEqual(result.map(r=>r.month),bts.map(b=>b.month));
assert.equal(result.length,12);
assert.equal(result.reduce((n,r)=>n+r.scheduled,0),4551564);
assert.ok(result.every(r=>r.count===30));
for(const [i,m] of refs.entries()){
  const expected=reports.find(r=>r.month===m.month);
  for(const [code,[page,total,share]] of Object.entries(m.airports)){
    assert.ok(page>=expected.page-10 && page<=expected.page-4);
    const actual=bts[i].airports[code];
    assert.equal(total,actual.sched);
    assert.ok(Math.abs(100*actual.ontime-total*share)<=total*0.05+1e-6);
  }
}
for(const [code,sum,rate] of [['ORD',363008,'70.97'],['MDW',73750,'69.55']]){
  assert.equal(refs.reduce((n,r)=>n+r.airports[code][1],0),sum);
  assert.equal((bts.reduce((n,r)=>n+r.airports[code].ontime,0)*100/sum).toFixed(2),rate);
}
assert.equal(checkDepartures(refs,bts.slice(1),reports).length,11);
for(const mutate of [
 d=>d[0].airports.ORD[1]++,d=>d[2].airports.LGA[2]+=1,d=>d[0].airports.ORD[0]=0,
 d=>delete d[3].airports.SEA,d=>d[1].month=d[0].month,d=>d.reverse()
]){
 const copy=structuredClone(refs);
 mutate(copy);
 assert.throws(()=>checkDepartures(copy,bts,reports));
}
const page=read('dist/on-time/index.html');
assert.match(page,/12 monthly reports cover/);
assert.match(page,/4,551,564 scheduled departures/);
for(const {url} of result)assert.ok(page.includes('href="'+url+'"'));
const overview='https://www.bts.gov/explore-topics-and-geography/topics/airline-time-performance-and-causes-flight-delays';
assert.ok(page.includes(overview));
const profiles=readdirSync('dist/airports').filter(c=>/^[a-z]{3}$/.test(c));
assert.equal(profiles.length,15);
let links=0;
function verifyLinks(block,code){
  const anchors=[...block.matchAll(/<a href="([^"]+)" aria-label="([^"]+ DOT Table 5 \(PDF\))">([^<]+)<\/a>/g)];
  assert.equal(anchors.length,12,code);
  for(const [i,[,url,label,text]] of anchors.entries()){
    const m=refs[i];
    const expected=reports.find(r=>r.month===m.month).source+'#page='+m.airports[code][0];
    const month=new Date(m.month+'-01T00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'});
    assert.equal(url,expected);
    assert.equal(text,month);
    assert.equal(label,month+' · '+code+' DOT Table 5 (PDF)');
    links++;
  }
}
for(const code of Object.keys(refs[0].airports)){
  verifyLinks(page.split('id="departures-'+code+'"')[1].split('</details>')[0],code);
}
for(const slug of profiles){
  const profile=read('dist/airports/'+slug+'/index.html');
  const code=slug.toUpperCase();
  assert.ok(profile.includes(overview));
  assert.ok(profile.includes('href="https://forecast.weather.gov/data/obhistory/K'+code+'.html"'));
  verifyLinks(profile.split('id="history"')[1].split('</section>')[0],code);
}
assert.equal(links,540);
console.log('360 DOT Table 5 rows, 4,551,564 departures, 540 page links and 15 weather histories passed');
