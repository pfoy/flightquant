import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {compare,selection} from '../src/lib/travelWindows.ts';

const page=readFileSync('dist/tsa/index.html','utf8');
const raw=page.match(/data-holidays="([^"]+)"/)[1].replaceAll(/&(?:quot|#34);/g,'"');
const holidays=JSON.parse(raw);
const daily=new Map(Object.values(JSON.parse(readFileSync('src/data/tsa_daily.json')).years).flat());
const dates={
  memorial:['2019-05-24','2024-05-24','2025-05-23','2026-05-22'],
  labor:['2019-08-30','2024-08-30','2025-08-29','2026-09-04'],
  thanksgiving:['2019-11-26','2024-11-26','2025-11-25','2026-11-24'],
  'year-end':['2019-12-18','2024-12-18','2025-12-18','2026-12-18']
};
assert.match(page,/<link rel="canonical" href="https:\/\/flightquant.com\/tsa\/"/);
for(const host of ['www.flydenver.com','www.dfwairport.com','www.portseattle.org','www.phl.org'])
  assert.ok(page.includes('href="https://'+host+'/'));
let windows=0;
for(const h of holidays){
  assert.deepEqual(h.years.map(y=>y.days[0].date).sort(),dates[h.id]);
  const n=h.years[0].days.length;
  for(let i=0;i<n;i++)for(let j=i;j<n;j++){
    const result=compare(h,i,j-i+1);
    const parsed=selection(holidays,result.key);
    assert.deepEqual([parsed.holiday.id,parsed.start,parsed.length,parsed.invalid],[h.id,i,j-i+1,false]);
    const prior=[];
    for(const row of [...result.rows].sort((a,b)=>a.year-b.year)){
      const start=dates[h.id].find(d=>d.startsWith(String(row.year)));
      const counts=[];
      for(let k=i;k<=j;k++){
        const d=new Date(Date.parse(start)+86400000*k).toISOString().slice(0,10);
        assert.equal(row.span[k-i].date,d);
        counts.push(daily.get(d));
      }
      const high=prior.length?Math.max(...prior):undefined;
      assert.equal(row.high,high);
      if(counts.includes(undefined)){
        assert.equal(row.total,undefined);
        assert.equal(row.change,undefined);
        assert.equal(row.peak,'Withheld');
      }else{
        const total=counts.reduce((a,b)=>a+b,0);
        assert.equal(row.total,total);
        assert.equal(row.max,Math.max(...counts));
        assert.equal(row.change,high?(total-high)*100/high:undefined);
        prior.push(total);
      }
    }
    windows++;
  }
}
assert.equal(windows,219);
for(const key of ['labor.0.5','memorial.-1.1','year-end.01.2','thanksgiving.0.0','bogus.0.1','__proto__.0.2']){
  assert.ok(selection(holidays,key).invalid);
}
const tied=compare({id:'year-end',name:'test',years:[2024,2025,2026].map(year=>({year,days:[1,2].map(n=>({date:year+'-12-0'+n,status:'Reported',count:10}))}))},0,2);
assert.equal(tied.rows[2].benchmark,'20 (2024, 2025)');
assert.equal(tied.rows[2].delta,'Same total');
assert.match(tied.rows[2].peak,/ and /);
const initial=selection(holidays,null);
const example=compare(initial.holiday,4,3);
const staticHtml=page.split('id="travel-windows"')[1].split('</section>')[0];
for(const r of example.rows) for(const key of ['screenings','delta','peak','benchmark'])assert.ok(staticHtml.includes(r[key]));
const scripts=[...page.matchAll(/<script type="module"([^>]*)>([^]*?)<\/script>/g)].map(([,attr,text])=>{
  const file=attr.match(/src="(\/_astro\/[^"]+)"/);
  return file?readFileSync('dist'+file[1],'utf8'):text;
});
const code=scripts.find(s=>s.includes('travel-title'));
assert.ok(code);
const nodes=new Map();
function element(key){
  if(!nodes.has(key))nodes.set(key,{dataset:{holidays:raw},querySelector:k=>element(key+k),replaceChildren(...args){this.children=args;}});
  return nodes.get(key);
}
let restore;
const location={href:'https://flightquant.com/tsa/?travel=bad'};
const window={location,addEventListener:(type,fn)=>{if(type==='popstate')restore=fn;},
  history:{replaceState:(_,__,url)=>location.href=url}};
const document={getElementById:element,querySelector:key=>element(key.slice(1)),createElement:()=>({})};
runInNewContext(code,{document,window,URL});
assert.ok(element('travel-notice').textContent);
assert.equal(element('travel-title').textContent,example.title);
const change=(key,value)=>{const el=element('travel-'+key);el.value=value;el.onchange();};
change('holiday','year-end');
change('start','14');
change('end','16');
assert.equal(location.href,'https://flightquant.com/tsa/?travel=year-end.14.3#travel-windows');
assert.equal(element('travel-link').href,location.href);
assert.match(element('travel-title').textContent,/Jan 1 through Jan 3/);
assert.equal(element('data-ledger="2025"]').children[0].textContent.slice(0,10),'2026-01-01');
assert.equal(element('data-period="2019"][data-field="screenings"]').textContent,'Incomplete');
change('start','17');
assert.equal(element('travel-end').value,'17');
location.href='https://flightquant.com/tsa/?travel=labor.0.1';
restore();
assert.equal(element('travel-title').textContent,'Labor Day weekend · Friday');
window.history.replaceState=()=>{throw Error('disabled')};
change('holiday','memorial');
assert.match(element('travel-notice').textContent,/link/);
console.log('219 travel windows, 876 year samples, static fallback, compiled controls and link recovery passed');
