import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const source = JSON.parse(readFileSync(new URL('../../src/data/ontime.json',import.meta.url)))
const fields = ['sched','done','ontime','late','canc','lateMin']
export function aggregate(rows) {
  const sums = Object.fromEntries(fields.map(k=>[k,0]))
  for (const r of rows) {
    if (!r || fields.some(k=>!Number.isSafeInteger(r[k]) || r[k]<0) ||
        r.ontime+r.late!==r.done || r.done+r.canc!==r.sched || r.lateMin<15*r.late ||
        (!r.late && r.lateMin)) throw Error('Incomplete or inconsistent airport counts')
    for (const k of fields) sums[k]+=r[k]
  }
  const {sched,done,ontime,canc,late,lateMin} = sums
  if (!sched) throw Error('No scheduled flights')
  return {...sums, scheduledShare:100*ontime/sched, departedShare:done?100*ontime/done:null,
    cancelShare:100*canc/sched, severity:late?lateMin/late:null}
}
export function prepare(months) {
  const year=months.slice(-12)
  if (year.length!==12) throw Error('Need 12 months')
  const labels=year.map(m=>m.month)
  labels.forEach((s,i)=>{
    const date=new Date(labels[0]+'-01T00:00:00Z')
    date.setUTCMonth(date.getUTCMonth()+i)
    if(date.toISOString().slice(0,7)!==s) throw Error('Missing or duplicate month')
  })
  const airports={}
  for(const code of Object.keys(year.at(-1).airports).sort()){
    if(!/^[A-Z]{3}$/.test(code)) throw Error('Invalid airport')
    const rows=year.map(m=>m.airports[code])
    airports[code]=[aggregate(rows),...rows.map(r=>aggregate([r]))]
  }
  return {labels,airports}
}
export function render({labels,airports}){
  const codes=Object.keys(airports)
  const options=codes.map(k=>'<option>'+k+'</option>').join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Airport departures | FlightQuant pilot</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f8;color:#142942;font:16px/1.5 system-ui}main{max-width:820px;margin:auto;padding:5vw 16px}header{border-top:5px solid #007769;padding:16px 0;font-weight:750;letter-spacing:.07em}h1{font-size:clamp(28px,6vw,48px);line-height:1.1;margin:.3em 0}p,summary{max-width:68ch}form,div{display:flex;flex-wrap:wrap;gap:12px;margin:22px 0}select,button{padding:10px;border:1px solid #acbac8;background:white;border-radius:4px;color:inherit;font:inherit;cursor:pointer}select{display:block;width:100%}label{flex:auto;font-size:14px;font-weight:650}button:hover,button:focus{border-color:teal}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;background:white}td,th{text-align:right;padding:12px 8px;border-bottom:1px solid #d5dee6}th:first-child{text-align:left;font-weight:500;width:49%}thead{background:#12304c;color:white}td{background:linear-gradient(to right,#d4efe9 var(--bar,0%),transparent 0)}details{margin-top:24px}summary{cursor:pointer;font-weight:bold;margin-bottom:12px}footer{margin-top:28px;font-size:14px}a{color:#00615a}@media(max-width:500px){table{font-size:14px}td,th{padding:10px 4px}}
</style><main><header>FLIGHTQUANT &nbsp; / &nbsp; RESEARCH PILOT</header>
<h1>Which airport works for you?</h1>
<p>Compare domestic departures in the US reporting-carrier sample. Airline mix, routes and schedules differ. These historical figures cannot predict your flight.</p>
<div><button data-pair="ORD MDW">Chicago</button><button data-pair="EWR JFK">New York</button><button data-pair="DFW DAL">Dallas</button><button data-pair="MIA FLL">South Florida</button></div>
<form><label>Airport A<select id="a">${options}</select></label><label>Airport B<select id="b">${options}</select></label>
<label>Period<select id="period"><option>${labels[0]} to ${labels.at(-1)}</option>${labels.map(s=>'<option>'+s+'</option>').join('')}</select></label></form>
<section aria-live="polite" id="output"></section>
<details open><summary>How to read the numbers</summary>
<p>On time means leaving the gate less than 15 minutes late. The first share includes cancellations in the denominator. The second uses only measured departures. Average delay covers departures at least 15 minutes late. A dash means no qualifying observations.</p>
<p>Bars show percentages on a 0–100 scale. The full period pools counts across months. Departures can still divert or arrive late. Coverage follows the latest sample’s busiest airports.</p></details>
<footer>Source &nbsp; <a href="https://www.transtats.bts.gov/DL_SelectFields.aspx?QO_fu146_anzr=b0-gvzr&amp;gnoyr_VQ=FGJ">BTS Reporting Carrier On-Time Performance</a> · Local snapshot</footer>
</main><script>
const data=${JSON.stringify(airports)}, labels=${JSON.stringify(labels)}
const [left,right,period]=document.querySelectorAll('select')
const metrics=[['On time / scheduled','scheduledShare'],['On time / departed','departedShare'],['Cancelled / scheduled','cancelShare'],['Average delay when late','severity'],['Scheduled','sched'],['On time','ontime'],['Late','late'],['Cancelled','canc']]
function draw(){
 const codes=[left.value,right.value], out=document.querySelector('#output')
 if(codes[0]===codes[1]){out.textContent='Choose two different airports.';return}
 const head=title=>'<table><thead><tr><th scope="col">'+title+'</th>'+codes.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'
 function row(name,key,index){
  return '<tr><th scope="row">'+name+'</th>'+codes.map(c=>{
    const v=data[c][index][key]
    if(v===null)return '<td>—</td>'
    if(key.endsWith('Share'))return '<td style="--bar:'+v+'%">'+v.toFixed(2)+'%</td>'
    return '<td>'+(key==='severity'?v.toFixed(1)+' min':v.toLocaleString('en-US'))+'</td>'
  }).join('')+'</tr>'
 }
 out.innerHTML=head('Departure history')+metrics.map(([n,k])=>row(n,k,period.selectedIndex)).join('')+'</tbody></table><h2>Monthly history</h2>'+head('On time / scheduled')+labels.map((s,i)=>row(s,'scheduledShare',i+1)).join('')+'</tbody></table>'
}
function pair(s){[left.value,right.value]=s.split(' ');draw()}
document.querySelector('form').onchange=draw
document.querySelectorAll('button').forEach(b=>b.onclick=()=>pair(b.dataset.pair))
pair('ORD MDW')
</script></html>`
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(render(prepare(source.months)))
