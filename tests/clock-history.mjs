import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {clockHistory,hours} from '../src/lib/airportClock.ts';
const html=readFileSync('dist/on-time/index.html','utf8');
const data=JSON.parse(html.match(/data-clock="([^"]+)"/)[1].replaceAll('&#34;','"'));
const script=[...html.matchAll(/<script type="module"(?: src="(\/_astro\/[^"]+)")?>([^]*?)<\/script>/g)]
  .map(([,path,body])=>path?readFileSync('dist'+path,'utf8'):body).find(s=>s.includes('band-history'));
assert.ok(script);
const section=html.split('id="band-history"')[1].split('</details>')[0];
assert.ok(section.includes('ORD · 06:00–06:59'));
assert.equal(section.match(/data-history-month=/g).length,13);
const events={},nodes={};
const mock=()=>({style:{},querySelector:k=>nodes[k]??=mock(),addEventListener(k,f){this[k]=f}});
const panel=mock(),controls=panel.querySelector('#clock-controls'),history=panel.querySelector('#band-history');
const airport={},month={get selectedOptions(){return [{text:this.value}]}};
const band=history.querySelector('[data-band-picker]').querySelector('select');
const rates=hours.map(mock),meters=hours.map(mock);
const rows=data.editions.map(()=>{const a={};return {querySelector:()=>a,cells:[{},{},{}],classList:{toggle(){}}}});
panel.dataset={clock:JSON.stringify(data)};
panel.querySelectorAll=k=>k==='.meter i'?meters:rates;
controls.querySelectorAll=()=>[airport,month];
history.querySelectorAll=()=>rows;
const location={search:'?clock=LGA&flightMonth=2026-08&band=23-05'};
let saved;
runInNewContext(script,{document:{querySelector:()=>panel},location,URLSearchParams,window:{addEventListener:(k,fn)=>events[k]=fn},
  history:{replaceState:(_,__,url)=>saved=url}});
assert.equal(history.open,true);
assert.equal(rows[1].cells[1].textContent,'0.0%*');
let checked=0;
for(const [i,code] of data.codes.entries()){
  airport.value=code;
  for(const [j,h] of hours.entries()){
    band.value=h;
    band.change();
    assert.ok(saved.includes('band='+h+'#airport-clock'));
    for(const [k,row] of rows.entries()){
      const edition=data.editions.at(-1-k),ref=edition.rows[i],v=ref.values[j];
      assert.equal(row.cells[1].textContent,v.toFixed(1)+'%'+(v===0?'*':''));
      assert.equal(row.cells[2].textContent,ref.values[18].toFixed(1)+'%');
      assert.equal(row.querySelector('a').href,edition.source+'#page='+ref.page);
      checked++;
    }
  }
}
location.search='?clock=ZZZ&band=03';
events.pageshow();
assert.equal(history.open,false);
assert.equal(airport.value,'ORD');
assert.equal(band.value,'06');
assert.throws(()=>clockHistory(data,'ORD','23'));
console.log(checked,'historical cells, airport-specific sources, overnight zero and shared views passed');
