const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const pdfText=async p=>execFileSync('pdftotext',['-','-'],{input:await p.pdf({format:'Letter'}),encoding:'utf8'});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const dir=require('node:path').resolve('dist');
  for(const js of [true,false]){
   const p=await browser.newPage({javaScriptEnabled:js,viewport:{width:320,height:900}});
   p.setDefaultTimeout(10000);
   await p.route('**/*',r=>{
     const u=new URL(r.request().url()),path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
     return u.hostname==='test.local' && fs.existsSync(path)?r.fulfill({path}):r.abort();
   });
   await p.goto('https://test.local/airports/');
   const help=p.locator('#flight-help');
   await p.locator('tr a[href="#flight-help"]').first().press('Enter');
   assert.equal(new URL(p.url()).hash,'#flight-help');
   assert.equal(await help.locator('li a').count(),6);
   for(const width of [320,390,768,1280]){
     await p.setViewportSize({width,height:900});
     assert.ok(await help.evaluate(e=>e.scrollWidth<=e.clientWidth));
   }
   await help.locator('a[href$="#check-rights"]').click();
   await p.waitForURL('**/flight-delay-compensation/#check-rights');
   if(js){
     await p.fill('#date','2026-10-10');
     for(const [name,value] of Object.entries({itinerary:'direct',origin:'us',destination:'us',event:'cancel',choice:'decline',seller:'agent'}))
       await p.selectOption('#'+name,value);
     await p.locator('#rights-form').evaluate(f=>f.requestSubmit());
     assert.match(await p.innerText('#rights-results'),/ticket agent/);
     await p.selectOption('#itinerary','connection');
     assert.ok(await p.isHidden('#rights-output'));
     await p.locator('#rights-form').evaluate(f=>f.requestSubmit());
     assert.ok(await p.isVisible('#rights-output'));
     await p.fill('[aria-label="Original departure date"]','2026-11-09');
     await p.fill('[aria-label="Expense 1 amount"]','7834.29');
     await p.selectOption('[aria-label="Travel decision"]','Accepted rebooking');
     await p.check('.evidence input >> nth=0');
     await p.click('#review-record');
   }
   const plain=await pdfText(p);
   assert.match(plain,/Build a disruption timeline/);
   assert.doesNotMatch(plain,/7,?834\.29|2026-11-09|2026-10-10|\[x\]|What to check with the airline/);
   if(js){
     await p.evaluate(()=>{window.print=()=>{}});
     await p.click('#print-record');
     const record=await pdfText(p);
     assert.match(record,/7,?834\.29/);
     assert.match(record,/2026-11-09/);
     assert.match(record,/Accepted rebooking/);
     assert.match(record,/\[x\]/);
     assert.doesNotMatch(record,/2026-10-10|What to check with the airline|Check your trip/);
     assert.doesNotMatch(await pdfText(p),/7,?834\.29|2026-11-09/);
   }
   console.log('Verified traveler help and PDF text with JavaScript',js);
   await p.close();
  }
 }finally{await browser.close()}
})()
