import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:['src/lib/passengerRights.ts'],bundle:true,format:'esm',write:false}).outputFiles[0].text;
const {assess,links}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const paris={date:'2026-10-10',origin:'eu',destination:'us',operator:'other',choice:'fly',
  cause:'carrier',itinerary:'direct',event:'delay',km:'5800',arrival:'255',departure:'125'};
const trip=edits=>assess({...paris,...edits});
const eu=edits=>trip(edits).results.find(r=>r.scope==='EU261');
const uk=edits=>trip({origin:'us',destination:'uk',operator:'uk',...edits}).results.find(r=>r.scope==='UK261');
const us=edits=>trip({origin:'us',choice:'decline',change:'none',earlier:'0',seller:'airline',...edits}).results[0];
assert.equal(trip({}).results.length,2);
assert.match(eu({}).compensation,/EUR 600/);
assert.match(eu({}).care,/Below the 4-hour/);
assert.match(eu({}).refund,/selected travel/);
for(const [km,amount,wait] of [['1500',250,120],['1500.1',400,180],['3500',400,180],['3501',600,240]]){
  assert.match(eu({km}).compensation,new RegExp('EUR '+amount));
  assert.match(eu({km,departure:String(wait-1)}).care,/Below/);
  assert.match(eu({km,departure:String(wait)}).care,/meals/);
}
assert.match(eu({destination:'eu'}).compensation,/EUR 400/);
assert.match(eu({destination:'eu',departure:'180'}).care,/meals/);
assert.match(eu({arrival:'179'}).compensation,/Below/);
for(const arrival of ['180','239'])assert.match(eu({arrival}).compensation,/EUR 300/);
assert.match(eu({arrival:'240'}).compensation,/EUR 600/);
assert.match(uk({arrival:'210'}).compensation,/GBP 260/);
assert.match(uk({arrival:'240'}).compensation,/boundary/);
assert.match(uk({arrival:'241'}).compensation,/GBP 520/);
assert.match(uk({km:'1500'}).compensation,/GBP 220/);
assert.match(uk({km:'3500'}).compensation,/GBP 350/);
assert.equal(uk({operator:'other'}),undefined);
assert.equal(uk({operator:'unknown'}),undefined);
assert.ok(uk({operator:'eu'}));
assert.ok(uk({destination:'eu'}));
assert.equal(eu({origin:'us',destination:'eu',operator:'other'}),undefined);
assert.ok(eu({origin:'us',destination:'eu',operator:'eu'}));
for(const [key,unknown] of Object.entries({arrival:['','-1','1e3','1.2'],km:['','0','NaN','-5','25000'],
  choice:['reroute','credit','decline','waiting',''],cause:['unknown','external',''],event:['cancel']})){
  for(const value of unknown)assert.doesNotMatch(eu({[key]:value}).compensation,/EUR/);
}
assert.match(eu({departure:'299',choice:'decline'}).refund,/not been reached/);
assert.match(eu({departure:'300',choice:'decline'}).refund,/unused travel/);
assert.match(eu({cause:'external',departure:'300'}).care,/meals/);
for(const check of [eu,uk])for(const [notice,early,late] of [['week',120,240],['short',60,120]]){
  const cancel={event:'cancel',notice,choice:'decline'};
  const compare=(offerEarlier,offerLater,choice='decline')=>check({...cancel,choice,offerEarlier:String(offerEarlier),offerLater:String(offerLater)});
  const base=check(cancel);
  for(const [a,b] of [[early,late-1],[0,0],[early-1,late-1]]){
    const result=compare(a,b);
    assert.match(result.compensation,/meets both/);
    assert.equal(result.refund,base.refund);
    assert.equal(result.care,base.care);
  }
  assert.match(compare(early+1,0).compensation,/exception for departure\./);
  assert.match(compare(early,late).compensation,/exception for arrival\./);
  assert.match(compare(early+1,late+1).compensation,/departure and arrival/);
  assert.match(compare(0,0,'noOffer').compensation,/no rerouting/);
  for(const invalid of ['','-1','1.5','1e2','NaN']){
    assert.match(compare(0,invalid).compensation,/written alternative/);
    assert.match(compare(invalid,0).compensation,/written alternative/);
  }
}
assert.match(eu({event:'cancel',notice:'early'}).compensation,/14 days/);
assert.match(eu({event:'cancel',notice:'late'}).compensation,/alternative/);
assert.equal(uk({event:'cancel'}).url,links.ukCancel);
for(const edits of [{itinerary:'connection'},{itinerary:'separate'},{origin:'review'},{date:'2026-02-29'},
  {date:'2024-05-15'},{date:'2026-12-15'},{event:'other'}]){
  assert.equal(trip(edits).results.length,0);
  assert.ok(trip(edits).notes.length);
}
for(const [destination,limit] of [['us',180],['other',360]]){
  assert.match(us({destination,schedule:String(limit-1)}).refund,/Below/);
  assert.match(us({destination,schedule:String(limit),date:'2024-05-16'}).refund,/automatic refund/);
}
for(const choice of ['fly','reroute','credit'])assert.doesNotMatch(us({event:'cancel',choice}).refund,/automatic/);
assert.match(us({arrival:'600'}).refund,/alone/);
assert.match(us({change:'qualifying',schedule:'1'}).refund,/automatic/);
assert.match(us({seller:'agent',event:'cancel'}).refund,/merchant/);
assert.match(us({choice:'waiting',event:'cancel'}).refund,/Confirm/);
assert.match(us({event:'cancel'}).refund,/automatic/);

const unanswered={event:'cancel',choice:'waiting',silence:'departed'};
assert.match(us(unanswered).refund,/departure of the changed or alternative flight without you/);
assert.match(us({...unanswered,silence:'voucher'}).refund,/original scheduled departure date/);
assert.match(us({...unanswered,event:'delay',schedule:'180',silence:'voucher'}).refund,/day the changed flight departed/);
assert.match(us({event:'cancel',choice:'noOffer'}).refund,/cancellation with no offer/);
assert.match(us({schedule:'180'}).refund,/rejection of the offer/);
assert.match(us(unanswered).refund,/7 business days.*20 calendar days for debit/);
for(const edits of [{silence:'pending'},{seller:'agent'},{seller:'unknown'},{choice:'credit'},
 {choice:'reroute'},{date:'2024-10-27'},{event:'delay',schedule:'179'},{event:'delay',change:'access'}])
  assert.doesNotMatch(us({...unanswered,...edits}).refund,/Count from/);
const html=readFileSync('dist/calculators/flight-delay-compensation/index.html','utf8');
for(const url of Object.values(links))assert.ok(html.includes('href="'+url+'"'),url);
assert.doesNotMatch(html,/out-cash|Automatic Cash Refund Eligible|Required Regardless of Cause/);
assert.match(html,/FAQPage/);
const scripts=[...html.matchAll(/<script type="module"([^>]*)>([^]*?)<\/script>/g)].map(([,attr,text])=>{
  const file=attr.match(/src="(\/_astro\/[^"]+)"/);
  return file?readFileSync('dist'+file[1],'utf8'):text;
});
const runtime=scripts.find(s=>s.includes('rights-form'));
assert.ok(runtime);
assert.doesNotMatch(runtime,/localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
class Element {
  children=[];
  append(e){this.children.push(e);}
  replaceChildren(){this.children=[];}
  focus(){this.focused=true;}
  querySelector(key){return node(key);}
  get text(){return [this.textContent,...this.children.map(e=>e.text)].join(' ');}
}
const nodes=new Map();
function node(k){if(!nodes.has(k))nodes.set(k,new Element());return nodes.get(k);}
let values=paris;
const document={getElementById:node,querySelector:k=>node(k.slice(1)),createElement:()=>new Element()};
class FormData {entries(){return Object.entries(values);} [Symbol.iterator](){return this.entries()[Symbol.iterator]();}}
runInNewContext(runtime,{document,FormData,queueMicrotask:fn=>fn()});
const form=node('rights-form'),output=node('rights-output'),results=node('rights-results');
assert.equal(form.hidden,false);
assert.equal(output.hidden,true);
form.onsubmit({preventDefault(){}});
assert.match(results.text,/EUR 600/);
assert.equal(output.focused,true);
values={...paris,origin:'us',choice:'decline',seller:'airline',schedule:'180'};
form.oninput();
assert.equal(output.hidden,true);
assert.doesNotMatch(results.text,/EUR 600/);
form.onsubmit({preventDefault(){}});
assert.match(results.text,/automatic refund/);
values={...paris,origin:'us',seller:'airline',...unanswered};
form.onchange();
const question=node('[data-input="silence"]');
assert.equal(question.hidden,false);
form.onsubmit({preventDefault(){}});
assert.match(results.text,/without you/);
assert.match(results.text,/14 CFR 260.6/);
values.seller='agent';
form.onchange();
assert.equal(question.hidden,true);
form.onsubmit({preventDefault(){}});
assert.doesNotMatch(results.text,/Count from/);
values={...paris,event:'cancel',choice:'reroute',notice:'short',offerEarlier:'60',offerLater:'120'};
form.onchange();
for(const key of ['offerEarlier','offerLater'])assert.equal(node('[data-input="'+key+'"]').hidden,false);
form.onsubmit({preventDefault(){}});
assert.match(results.text,/exception for arrival/);
values.notice='week';
form.onchange();
assert.equal(output.hidden,true);
form.onsubmit({preventDefault(){}});
assert.match(results.text,/meets both/);
values.choice='noOffer';
form.onchange();
for(const key of ['offerEarlier','offerLater'])assert.equal(node('[data-input="'+key+'"]').hidden,true);
form.onreset();
assert.equal(output.hidden,true);
console.log('US, UK and EU boundaries, alternatives, overlaps, unsupported trips, compiled form and reset passed');
