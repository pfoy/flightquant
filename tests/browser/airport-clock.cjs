const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(5000);
 await p.goto('http://test.local/on-time/#airport-clock');
 const panel=p.locator('#airport-clock'),rates=panel.locator('[data-rate]');
 assert.equal(await rates.count(),18);
 assert.equal(await rates.first().innerText(),'86.7%');
 assert.equal(await rates.last().innerText(),'80.1%');
 for(const width of [1280,768,390,320]){
   await p.setViewportSize({width,height:900});
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth));
 }
 if(js){
   const code=panel.locator('select').first();
   await code.selectOption('LGA');
   await panel.locator('#clock-controls select').last().press('a');

   assert.match(p.url(),/clock=LGA.*flightMonth=2026-08/);
   await p.reload();
   assert.equal(await rates.last().innerText(),'0.0%*');
   assert.match(await panel.locator('[data-source]').getAttribute('href'),/#page=20$/);
   const series=panel.locator('#band-history');
   await series.locator('summary').tap();
   await series.locator('select').selectOption('23-05');
   assert.match(p.url(),/band=23-05/);
   await p.reload();
   assert.equal(await series.locator('tbody tr').count(),13);
   assert.equal(await series.locator('[data-history-month="2026-08"] td').first().innerText(),'0.0%*');
   assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth));
   await panel.getByText('All monthly reports',{exact:true}).tap();
   assert.ok(await panel.locator('li').first().isVisible());
   await p.goto('http://test.local/on-time/?clock=BAD#airport-clock');
   assert.match(await panel.locator('.overall').innerText(),/unavailable/);
 }else assert.ok(await panel.locator('#clock-controls').isHidden());
 console.log('passed JS',js);
 await p.close()
}
}finally{await browser.close()}
})()
