import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {departures,selection,value} from '../src/lib/departures.ts';
import {source} from '../docs/flagships/airport-pilot.mjs';

const read=path=>readFileSync('dist/'+path+'/index.html','utf8').replaceAll('&#38;','&');
const story=read('news/faa-logs-increasing-departure-delays-at-laguardia-and-san-diego-as-hub-winds-gust-to-27kt');
assert.match(story, /href="[/]airports[/]"[^>]*>dated FAA notices/);
const directory=read('airports');
const board=departures(source.months);
const profiles=readdirSync('dist/airports').filter(c=>/^[a-z]{3}$/.test(c));
assert.equal(profiles.length,15);
let links=0;
for(const slug of profiles){
  const c=slug.toUpperCase();
  assert.ok(directory.includes('href="/airports/'+slug+'/"'));
  const page=read('airports/'+slug);
  const history=page.split('id="history"')[1].split('</section>')[0];
  const [annual,...monthly]=board.airports[c];
  assert.ok(history.includes(value(annual,'sched')));
  assert.ok(history.includes(value(annual,'severity')));
  const rows=history.split('<tbody')[1].split('</tbody>')[0].match(/<tr\b.*?<\/tr>/gs);
  assert.equal(rows.length,12);
  for(const [i,row] of rows.entries()){
    const data=[...row.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map(m=>m[1]);
    assert.deepEqual(data,['sched','ontime','scheduledShare','late','canc','cancelShare','unknown','severity']
      .map(k=>value(monthly[i],k)));
  }
  const targets=[...history.matchAll(/href="(\/on-time\/\?[^"]+)"/g)];
  assert.deepEqual(targets.map(m=>m[1]).filter(h=>h.includes('clock=')),['/on-time/?clock='+c+'#airport-clock']);
  assert.ok(targets.length>1);
  for(const [,target] of targets){
    const url=new URL(target,'https://flightquant.com');
    if(url.hash==='#airport-clock') continue;
    const {pair,invalid,index}=selection(board,url.searchParams);
    assert.ok(!invalid && index===0 && pair[0]===c && url.hash==='#compare');
    links++;
  }
  if(c==='LGA') assert.ok(history.includes('from=LGA&vs=JFK'));
  if(c==='ORD') assert.ok(history.includes('from=ORD&vs=MDW'));
}
console.log('Story to board, 15 profiles, 180 months and '+links+' comparison links passed');
