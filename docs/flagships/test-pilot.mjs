import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {prepare,aggregate,source,render} from './airport-pilot.mjs'
const data=prepare(source.months)
const {labels,airports}=data
const codes=Object.keys(airports)
assert.equal(codes.length,30)
const x={sched:10,done:9,ontime:7,canc:1,late:2,lateMin:40}
const y={sched:1,done:1,ontime:1,canc:0,late:0,lateMin:0}
assert.equal(aggregate([x,y]).scheduledShare,800/11)
assert.equal(aggregate([x,y]).departedShare,80)
assert.equal(aggregate([y]).severity,null)
assert.equal(aggregate([{...y,canc:1,done:0,ontime:0}]).departedShare,null)
for (const bad of [undefined,{...x,done:8},{...x,lateMin:29},{...x,canc:-1},{...x,late:NaN}])
  assert.throws(()=>aggregate([bad]))
const months=source.months.slice(-12)
assert.throws(()=>prepare(months.slice(1)))
assert.throws(()=>prepare([months[0],...months.slice(0,11)]))
assert.throws(()=>prepare([{...months[0],airports:{}},...months.slice(1)]))
if(labels.at(-1)==='2026-08'){
  for(const [code,expected] of [['ORD',[363008,257625,10172,95211,7747058]],['MDW',[73750,51296,1121,21333,1139923]]]){
    const r=airports[code][0]
    assert.deepEqual([r.sched,r.ontime,r.canc,r.late,r.lateMin],expected)
  }
}
const html=render(data)
const selects=[{},{},{selectedIndex:0}], form={}, output={}
const buttons=Array.from(html.matchAll(/data-pair="([^"]+)"/g),m=>({dataset:{pair:m[1]}}))
const document={querySelectorAll:s=>s==='select'?selects:buttons,querySelector:s=>s==='form'?form:output}
runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],{document})
assert.equal(buttons.length,4)
if(labels.at(-1)==='2026-08')for(const s of ['70.97%','69.55%','81.4 min','53.4 min'])assert(output.innerHTML.includes(s))
for(const b of buttons) b.onclick()
for(let i=0;i<codes.length;i++){
  selects[0].value=codes[i]
  selects[1].value=codes[(i+1)%codes.length]
  for(let j=0;j<=12;j++){
    selects[2].selectedIndex=j
    form.onchange()
    assert(!/NaN|undefined|Infinity/.test(output.innerHTML))
    assert(output.innerHTML.includes(airports[codes[i]][j].sched.toLocaleString('en-US')))
    assert.equal(output.innerHTML.match(/<tr>/g).length,22)
  }
}
selects[0].value=selects[1].value
form.onchange()
assert.match(output.textContent,/different/)
console.log('Passed 390 airport-period renders in simulated DOM, presets, count checks and edge cases')
