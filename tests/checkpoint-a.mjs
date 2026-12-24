import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const read = page => readFileSync('dist/'+page+'/index.html','utf8');
const staticHTML = page => read(page).replace(/<script\b[^]*?<\/script>/g,'');
const profiles = readdirSync('dist/airports').filter(code => /^[a-z]{3}$/.test(code));
const hub = staticHTML('on-time');
const board = staticHTML('airports');
assert.match(hub, /id="choices" hidden/);
assert.match(hub, /<noscript[^>]*>[^]*?href="#all-departures"[^]*?<\/noscript>/);
assert.match(board, /id="weather-filter" hidden/);
assert.equal((board.match(/<tr data-text=/g)||[]).length,15);

const months = JSON.parse(readFileSync('src/data/ontime.json')).months.slice(-12);
const codes = Object.keys(months.at(-1).airports).sort();
assert.equal(codes.length,30);
assert.equal((hub.match(/<details id="departures-[A-Z]{3}"/g)||[]).length,codes.length);
let checked = 0;
for(const code of codes) {
  const block = hub.split('id="departures-'+code+'"')[1].split('</details>')[0];
  const rows = [...block.replace(/<a [^>]+>([^<]+)<\/a>/g,'$1').matchAll(/<tr><th scope="row">([^<]+)<\/th>(.*?)<\/tr>/gs)];
  assert.equal(rows.length,13);
  for(const [index,[,name,html]] of rows.entries()) {
    const input = index ? [months[index-1]] : months;
    const label = index ? new Date(input[0].month+'-01T00:00Z').toLocaleDateString('en-US',
      {timeZone:'UTC',month:'short',year:'numeric'}) : 'Full period';
    assert.equal(name,label);
    const sum = key => input.reduce((n,m)=>n+m.airports[code][key],0);
    const percentage = key => (100*sum(key)/sum('sched')).toFixed(2)+'%';
    const expected = [percentage('ontime'),percentage('canc'),
      ...['sched','ontime','canc','late'].map(k=>sum(k).toLocaleString('en-US')),
      sum('late') ? (sum('lateMin')/sum('late')).toFixed(1)+' min' : 'N/A',
      (sum('sched')-sum('done')-sum('canc')).toLocaleString('en-US')];
    assert.deepEqual([...html.matchAll(/<td>(.*?)<\/td>/g)].map(m=>m[1]),expected,code+' '+label);
    checked++;
  }
  const slug=code.toLowerCase();
  assert.equal(block.includes('href="/airports/'+slug+'/"'),profiles.includes(slug));
  if (profiles.includes(slug)) {
    assert.ok(staticHTML('airports/'+slug).includes('href="/on-time/#departures-'+code+'"'));
  }
}
for(const page of ['airports','on-time',...profiles.map(p=>'airports/'+p)]) {
  const html=staticHTML(page);
  assert.match(html, /<html lang="en" class="airport-tool"/);
  assert.match(html, /<body>\s*<a class="skip-board" href="#main-content"/);
  assert.match(html, /<main id="main-content" tabindex="-1"/);
  for(const [tag] of html.matchAll(/<div class="table-wrap"[^>]*>/g)) {
    assert.match(tag,/tabindex="0"/);
    assert.match(tag,/aria-label="[^"]+"/);
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,page+' duplicate ID');
  for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(anchor),page+' #'+anchor);
}

// Exercise the shipped filter with the generated station search strings.
const script=[...read('airports').matchAll(/<script[^>]*>([^]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('filterAirports'));
const rows=[...board.matchAll(/<tr data-text="([^"]*)" data-notices(?:="([^"]*)")?/g)]
  .map(m=>({dataset:{text:m[1],notices:m[2]??''}}));
assert.equal(rows.length,15);
const handlers={};
const stamps=rows.map((r,i)=>({dataset:{freshness:['recent','expired','failed','unavailable'][i%4]}}));
rows.forEach((r,i)=>r.querySelector=()=>stamps[i]);
const input={value:'',addEventListener:(k,fn)=>handlers[k]=fn,focus(){this.focused=true}};
const age={value:'',addEventListener:input.addEventListener,options:['','recent','expired','failed','unavailable'].map(value=>({value,textContent:value}))};
const elements={'notice-type':{value:'',addEventListener:input.addEventListener},'report-age':age,'age-filter':{},'age-summary':{},'hub-search':input,'clear-filter':{addEventListener:input.addEventListener},'filter-count':{},'weather-filter':{hidden:true}};
runInNewContext(script,{document:{addEventListener:input.addEventListener,getElementById:id=>elements[id],querySelectorAll:()=>rows},
  window:{addEventListener:input.addEventListener}});
assert.equal(elements['weather-filter'].hidden,false);
assert.match(elements['age-summary'].textContent,/4 recent · 4 expired · 4 failed · 3 unavailable/);
age.value='recent';
handlers.change();
assert.equal(rows.filter(r=>!r.hidden).length,4);
stamps[0].dataset.freshness='expired';
handlers['weather-freshness']();
assert.equal(rows.filter(r=>!r.hidden).length,3);
age.value='failed';
handlers.change();
assert.equal(rows.filter(r=>!r.hidden).length,4);
input.value='  kAtl ';
handlers.input();
assert.equal(rows.filter(r=>!r.hidden).length,0);
age.value='expired';
handlers.input();
assert.equal(rows.filter(r=>!r.hidden).length,1);
input.value='XYZ';
handlers.pageshow();
assert.match(elements['filter-count'].textContent,/No matches/);
handlers.click();
assert.equal(input.focused,true);
assert.equal(age.value,'');
assert.equal(rows.filter(r=>!r.hidden).length,15);
console.log(checked+' static rows verified, 15 profile links, fragment targets, table labels and compiled filter passed');
const notice=elements['notice-type'];
for(const type of ['stop','delay','limited','unavailable']){
  notice.value=type;
  handlers.change();
  for(const row of rows)assert.equal(!row.hidden,row.dataset.notices.split(' ').includes(type));
  age.value='expired';
  handlers.change();
  rows.forEach((row,i)=>assert.equal(!row.hidden,row.dataset.notices.split(' ').includes(type)&&stamps[i].dataset.freshness==='expired'));
  handlers.click();
  assert.equal(notice.value,'');
  assert.ok(rows.every(r=>!r.hidden));
}
