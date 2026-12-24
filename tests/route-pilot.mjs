import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=execFileSync('python3',['-c','from scripts.route_pilot import build;print(build())'],{encoding:'utf8'});
const raw=html.match(/id="report">([^<]+)<\/script>/)[1];
const {pairs,version}=JSON.parse(raw);
assert.equal(pairs.length,60);
assert.match(html,/noindex,nofollow/);
assert.match(html,/body.has-list #current/);
assert.doesNotMatch(html,/@@|<script src/);
class Element {
  children=[];
  textContent='';
  classList={toggle:(key,v)=>{this[key]=v;}};
  append(child){this.children.push(child);child.parent=this;}
  replaceChildren(){this.children=[];this.value='';}
  get lastElementChild(){return this.children.at(-1);}
  set value(v){this.val=v;if(this.parent?.children[0]===this)this.parent.value=v;}
  get value(){return this.val;}
  get text(){return [this.textContent,...this.children.map(c=>c.text)].join(' ');}
  select(){}
  focus(){}
}
const nodes=Object.fromEntries([...html.matchAll(/ id="([a-z]+)"/g)].map(m=>[m[1],new Element()]));
nodes.report.textContent=raw;
const body=new Element();
const location={hash:'',protocol:'file:',href:'file:///private/local.html'};
let restore,prints=0;
vm.runInNewContext(html.match(/<script>([^]*?)<\/script>/)[1],{
  URLSearchParams,location,navigator:{},document:{body,createElement:()=>new Element(),getElementById:id=>nodes[id]},
  history:{replaceState:(_,__,v)=>location.hash=v},
  window:{print:()=>prints++,addEventListener:(type,fn)=>{if(type==='hashchange')restore=fn;}}
});
const {route,mode,pair,current,list,save,print,share,link}=nodes;
assert.equal(route.children.length,6);
const visited=new Set();
for(const r of route.children){
  route.value=r.value;route.onchange();
  for(const m of mode.children){
    mode.value=m.value;mode.onchange();
    for(const option of pair.children){
      pair.value=option.value;pair.onchange();
      const p=pairs[pair.value];
      visited.add(pair.value);
      assert.ok(p.group.startsWith(route.value+'/'));
      assert.equal(p.group,mode.value);
      assert.match(current.text,/Fictional schedules/);
      assert.ok(current.text.includes(p.options[0]));
      assert.doesNotMatch(current.text,/NaN|undefined/);
      for(const metric of Object.values(p.metrics)){
        if(metric.eligible)for(const rate of metric.ratesPct)assert.ok(current.text.includes(rate.toFixed(1)+'%'));
        else assert.ok(current.text.includes(metric.reasons.join(', ')));
      }
      if(p.sharedMonths.length===2)assert.doesNotMatch(current.text,/%/);
    }
  }
  save.onclick();
}
assert.equal(visited.size,60);
assert.equal(list.children.length,7);
assert.ok(body['has-list']);
print.onclick();assert.equal(prints,1);
await share.onclick();assert.equal(link.value,location.hash);
const original=location.hash;
location.hash='#v=old&p=1&s=1';restore();
assert.equal(list.children.length,0);
assert.match(nodes.message.textContent,/unavailable/);
location.hash=original;restore();
assert.equal(list.children.length,7);
while(list.children.length)list.lastElementChild.lastElementChild.onclick();
assert.equal(body['has-list'],false);
location.hash='#v='+version+'&p=__proto__&s=-2';restore();
assert.ok(pairs[pair.value].group.includes('/windows/'));
console.log('60 simulated comparison views, suppression, versioned sharing, print action and removals passed');
