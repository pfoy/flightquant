import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {months}=JSON.parse(readFileSync('src/data/ontime.json'));
const year=months.slice(-12);
let checked=0;
for(const slug of readdirSync('dist/airports').filter(c=>/^[a-z]{3}$/.test(c))){
  const code=slug.toUpperCase();
  const page=readFileSync('dist/airports/'+slug+'/index.html','utf8');
  for(let i=1;i<year.length;i++){
    const [a,b]=[year[i-1].airports[code],year[i].airports[code]];
    const cells=page.split('data-delta="'+i+'"')[1].split('</tr>')[0];
    const valid=[a,b].every(r=>r && r.sched>=5000 && r.sched===r.canc+r.late+r.ontime);
    if(valid){
      for(const field of ['ontime','canc']){
        const delta=100*(b[field]/b.sched-a[field]/a.sched);
        const label=Math.abs(delta)<.005?'0.00':(delta>0?'+':'')+delta.toFixed(2);
        assert.ok(cells.includes(label+' pts'),code+' '+i+' '+field);
      }
    }else assert.equal(cells.match(/N\/A/g)?.length,2);
    if(i===11) assert.equal(page.includes('href="/on-time/#departure-changes"'),valid);
    checked++;
  }
}
assert.equal(checked,165);
console.log(checked+' profile month pairs and hub links passed');
