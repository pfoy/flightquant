import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {build} from 'esbuild';

const bundle = await build({entryPoints:['src/lib/passengerRights.ts'],bundle:true,format:'esm',write:false});
const {assess} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const ticket = {date:'2026-12-10',itinerary:'direct',origin:'us',destination:'us',event:'delay',
  change:'none',seller:'airline',choice:'decline',schedule:'0',earlier:'0'};
const check = x => assess({...ticket,...x}).results[0]?.refund;
for(const [destination,limit] of [['us',180],['other',360]]) {
  assert.match(check({destination,schedule:String(limit-1),arrival:'900'}),/Below/);
  assert.match(check({destination,schedule:String(limit)}),/automatic refund/);
  assert.match(check({destination,earlier:String(limit)}),/automatic refund/);
  assert.match(check({destination,earlier:'',schedule:'0'}),/Check the revised/);
  assert.match(check({destination,earlier:String(limit-1),schedule:String(limit-1)}),/Below/);
}
for (const change of ['qualifying','downgrade','stops','access']) {
  assert.match(check({change}),/automatic refund/);
  for (const choice of ['fly','reroute','credit','waiting','']) {
    assert.doesNotMatch(check({change,choice}),/automatic refund/);
  }
}
assert.match(check({change:'downgrade',choice:'fly'}),/difference/);
assert.match(check({change:'access'}),/companions/);
assert.match(check({choice:'credit'}),/affirmatively/);
assert.match(check({event:'cancel',choice:'noOffer'}),/automatic refund/);
assert.equal(check({choice:'noOffer'}),undefined);
assert.match(check({event:'cancel',seller:'agent'}),/ticket agent/);
assert.match(check({date:'2024-05-16',event:'cancel'}),/automatic refund/);
assert.match(check({date:'2024-10-27',event:'cancel',seller:'agent'}),/stages/);
assert.match(check({date:'2024-10-27',earlier:'180'}),/stages/);
assert.match(check({date:'2024-10-28',event:'cancel'}),/automatic refund/);
assert.equal(check({itinerary:'separate'}),undefined);
const html=readFileSync('dist/calculators/flight-delay-compensation/index.html','utf8');
const section=html.split('id="carrier-care"')[1].split('</section>')[0];
const entries=[...section.matchAll(/<details[^>]*>(.*?)<\/details>/gs)].map(m=>m[1]);
assert.equal(entries.length,6);
for(const [name,host,condition] of [
  ['American','www.aa.com','home city'],['Delta','www.delta.com','contracted'],
  ['JetBlue','www.jetblue.com','10 days'],['Allegiant','www.allegiantair.com','scheduled departure'],
  ['Southwest','www.southwest.com','same-day'],['Frontier','www.flyfrontier.com','replacement Frontier']
]) {
  const plan=entries.find(e=>e.includes('https://'+host+'/'));
  assert.ok(plan?.includes(name) && plan.includes(condition),name);
}
assert.ok(!html.includes('EUR 600</div>') && !html.includes('id="out-cash"'));
assert.match(html,/value="noOffer"/);
console.log('US schedule boundaries, accessibility, choices, date gates and six airline plans passed');

// Cross-check overlapping routes and boundary conditions independently of the UI.
let checked=0;
for(const origin of ['us','eu','uk','other']) {
  for(const destination of ['us','eu','uk','other']) {
    for(const operator of ['eu','uk','other','unknown']) {
      const expected=[];
      if([origin,destination].includes('us')) expected.push('US DOT');
      if(origin==='eu'||(destination==='eu'&&operator==='eu')) expected.push('EU261');
      if(origin==='uk'||(destination==='uk'&&['uk','eu'].includes(operator))||
        (destination==='eu'&&operator==='uk')) expected.push('UK261');
      const actual=assess({...ticket,origin,destination,operator}).results.map(r=>r.scope.split(' · ')[0]);
      assert.deepEqual(actual,expected);
      checked++;
    }
  }
}
for(const origin of ['eu','uk']) {
  for(const km of [1500,1501,3500,3501]) {
    const threshold=km===1500?120:km===3501?240:180;
    for(const departure of [threshold-1,threshold]) {
      for(const arrival of [179,180,239,240,241]) {
        const {care,compensation}=assess({...ticket,origin,km:String(km),choice:'fly',cause:'carrier',
          departure:String(departure),arrival:String(arrival)}).results.at(-1);
        assert.equal(care.startsWith('Below'),departure<threshold);
        const amount=compensation.match(/(?:EUR|GBP) (\d+)/)?.[1];
        const expected=arrival<180||origin==='uk'&&km===3501&&arrival===240 ? undefined :
          (origin==='uk'?[220,350,260,520]:[250,400,300,600])[km===1500?0:km<=3500?1:arrival<240?2:3];
        assert.equal(amount,expected?.toString());
        checked++;
      }
    }
  }
}
console.log(checked,'route, operator, care and compensation boundary combinations passed');
