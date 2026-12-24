import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {faaStatus, freshness, label, weather, utc} from '../src/lib/status.ts';

const now = utc('2026-12-14T14:33:00Z');
const faa = {coverage:['ATL','MCO'], parseOk:true, activeCount:0, events:[],
  faaUpdateTime:'Mon Dec 14 14:32:11 2026 GMT', fetchedAt:'2026-12-14T14:32:30Z'};
const report = (changes, hub='ATL') => faaStatus({...faa,...changes},now,hub);
const empty = report({});
assert.equal(empty.available,true);
assert.match(label(empty.stamp,now),/^Snapshot/);
assert.equal(freshness(empty.stamp, empty.stamp.observed+300000),'expired');
assert.equal(report({},'ZZZ').available,false);
assert.equal(faaStatus(null,now).available,false);
for(const invalid of [{observedAt:'2026-12-14T14:32:10Z'},{events:null},{events:[null],activeCount:1},{parseOk:false},{activeCount:1},
  {faaUpdateTime:'2026-02-30T00:00:00Z'},{faaUpdateTime:'2026-12-14T14:32:31Z'},
  {fetchedAt:'2026-12-14T14:34:00Z'},{faaUpdateTime:''},{events:[{airport:'ATL'}],activeCount:1}])
  assert.equal(report(invalid).available,false);
const restriction={airport:'ATL',kind:'restriction',type:'Airport Closure',reason:'AP CLSD TO TRANSIENT ACFT'};
const closure={...restriction,kind:'closure',reason:'AP CLSD'};
const stop={airport:'MCO',kind:'delay',type:'Ground Stop',reason:'thunderstorms'};
const mixed={events:[restriction,closure,stop],activeCount:3};
assert.deepEqual(report(mixed).disruptions,[closure]);
assert.deepEqual(report(mixed).notices,[restriction]);
assert.deepEqual(report(mixed,'MCO').disruptions,[stop]);
assert.equal(report({events:[restriction],activeCount:1}).disruptions.length,0);
assert.match(label(report({failedAt:faa.fetchedAt}).stamp,now),/Last verified report/);

const hub={iata:'ATL',icao:'KATL',shortName:'Atlanta',state:'GA'};
const row={...hub,rawMetar:'METAR KATL 141352Z 10004KT',reportTime:'2026-12-14T14:00:00.000Z',flightCategory:'LIFR'};
const wx = changes => weather({hubs:[{...row,...changes}],fetchedAt:faa.fetchedAt},hub,now);
assert.equal(wx({}).stamp.observed,utc('2026-12-14T13:52:00Z'));
assert.equal(freshness(wx({}).stamp,now),'recent');
assert.equal(freshness(wx({rawMetar:'METAR KATL 141252Z',reportTime:'2026-12-14T13:00:00Z'}).stamp,now),'expired');
assert.equal(wx({flightCategory:null}).flightCategory,'Unavailable');
assert.equal(wx({}).windKt,null);
for(const changes of [{rawMetar:''},{icao:'KDEN'},{observedAt:'bad'},{observedAt:'2026-12-14T14:52:00Z',rawMetar:'METAR KATL 141452Z'}])
  assert.equal(wx(changes).flightCategory,'Unavailable');
assert.equal(weather({},hub,now).flightCategory,'Unavailable');

const html = path => readFileSync('dist/'+path+'index.html','utf8');
const profiles = readdirSync('dist/airports').filter(x=>/^[a-z]{3}$/.test(x));
assert.equal(profiles.length,15);
for(const path of ['', 'airports/', ...profiles.map(x=>'airports/'+x+'/')]){
  const source=html(path);
  const staticHTML=source.replace(/<script[^>]*>[^]*?<\/script>/g,'');
  assert.doesNotMatch(source,/Normal Ops|Live FAA|Real-time FAA|No delays or ground stops|No Active FAA|Recent report ·/i);
  assert.match(staticHTML,/data-report=/);
  assert.ok(source.includes('rel="canonical" href="https://flightquant.com/'+path+'"'));
  if(path) for(const host of ['www.fly.faa.gov','www.delta.com','www.aa.com','www.united.com','aviationweather.gov'])
    assert.ok(staticHTML.includes('https://'+host));
}
// Exercise the actual production module with a cached report and a suspended tab.
const script=[...html('airports/atl/').matchAll(/<script type="module">([^]*?)<\/script>/g)]
  .map(m=>m[1]).find(s=>s.includes('data-report'));
assert.ok(script);
let clock=now, timer, wait, changes=0;
const listeners={};
const target={addEventListener:(name,fn)=>listeners[name]=fn};
const nodes=[empty.stamp,wx({}).stamp,report({parseOk:false}).stamp].map(s=>({dataset:{report:JSON.stringify(s)}}));
runInNewContext(script,{Event, Date:class extends Date {static now(){return clock}},document:{...target,querySelectorAll:()=>nodes,
    dispatchEvent:e=>{assert.equal(e.type,'weather-freshness');changes++}},
  window:{...target,clearTimeout(){},setTimeout(fn,ms){timer=fn;wait=ms}}});
assert.match(nodes[0].textContent,/Recent report/);
assert.match(nodes[2].textContent,/unavailable/);
assert.equal(changes,1);
assert.equal(nodes[1].dataset.freshness,'recent');
clock=empty.stamp.observed+299999;
listeners.focus();
assert.equal(wait,1);
assert.equal(nodes[0].dataset.freshness,'recent');
clock++;
timer();
assert.match(nodes[0].textContent,/Expired/);
assert.match(nodes[1].textContent,/Recent report/);
assert.equal(changes,1);
clock+=5400000;
listeners.visibilitychange();
assert.match(nodes[1].textContent,/Expired/);
assert.equal(changes,2);
assert.equal(nodes[1].dataset.freshness,'expired');
nodes[0].textContent='';
listeners.pageshow();
assert.match(nodes[0].textContent,/Expired/);
console.log('Passed FAA and METAR fixtures, 17 static surfaces, timer and tab resume');
