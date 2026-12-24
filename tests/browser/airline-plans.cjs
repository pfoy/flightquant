const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(15000);
 const report=JSON.parse(fs.readFileSync('src/data/faa_status.json','utf8'));
 const example=report.events.find(e=>report.coverage.includes(e.airport)&&e.kind==='restriction'&&!report.events.some(d=>d.airport===e.airport&&d.kind==='delay'));
 const code=example?.airport??report.coverage[0];
 if(js) await p.clock.install({time:new Date(Date.parse(report.fetchedAt)+86400000)});
 await p.goto('http://test.local/airports/');
 for(const width of [320,390,768,1280]){
   await p.setViewportSize({width,height:820});
   if(js){
     await p.fill('#hub-search',code);
     await p.selectOption('#notice-type',example?'limited':'');
     await p.selectOption('#report-age','expired');
     assert.equal(await p.locator('#metar-table tbody tr:visible').count(),1);
     await p.selectOption('#notice-type',example?'delay':'unavailable');
     assert.equal(await p.locator('#metar-table tbody tr:visible').count(),0);
     await p.selectOption('#notice-type',example?'limited':'');
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width);
 }
 await p.locator('a[href="#flight-help"]').first().click();
 assert.ok(p.url().endsWith('#flight-help'));
 await p.locator('#flight-help a[href$="#airline-care"]').click();
 const plans=p.locator('#airline-care ul a');
 assert.equal(await plans.count(),9);
 assert.deepEqual(await plans.evaluateAll(as=>as.map(a=>new URL(a.href).hostname)),
 ['www.alaskaair.com','www.allegiantair.com','www.aa.com','www.delta.com','www.flyfrontier.com',
 'www.hawaiianairlines.com','www.jetblue.com','www.southwest.com','www.united.com']);
 await p.setViewportSize({width:320,height:820});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(js){
   await p.fill('#date','2026-12-10');
   for(const [id,value] of Object.entries({itinerary:'direct',origin:'us',destination:'us',event:'cancel',choice:'decline',seller:'airline'}))
     await p.selectOption('#'+id,value);
   const check=async pattern=>{
     await p.click('#rights-form button[type=submit]');
     assert.match(await p.innerText('#rights-output'),pattern);
   };
   await check(/automatic refund/);
   await p.selectOption('#itinerary','separate');
   await check(/each ticket separately/);
   await p.fill('[aria-label="Original departure date"]','2026-11-29');
   await p.fill('[aria-label="Expense 1 amount"]','736.52');
   await p.locator('.evidence input').first().check();
   await p.click('#review-record');
   const pdf=async()=>require('node:child_process').execFileSync('pdftotext',['-','-'],{input:await p.pdf(),encoding:'utf8'});
   const blank=await pdf();
   assert.match(blank,/Build a disruption timeline/);
   assert.doesNotMatch(blank,/736\.52|2026-11-29|\[x\]|each ticket separately/);
   await p.evaluate(()=>{window.print=()=>{}});
   await p.click('#print-record');
   const record=await pdf();
   for(const word of ['736.52','2026-11-29','[x]']) assert.ok(record.includes(word),word);
   assert.doesNotMatch(record,/each ticket separately|Check your trip|Official guidance and legal texts/);
   assert.doesNotMatch(await pdf(),/736\.52|2026-11-29/);
 }
 await p.close();
}
console.log('Notice, airline plans, hub filters, trip checks and PDF privacy passed');
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
