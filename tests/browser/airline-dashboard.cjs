const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(15000);
 await p.goto('http://test.local/airline-quarters/#dashboard');
 const panel=p.locator('#dashboard'),select=panel.locator('select');
 for(const width of [1280,768,390,320]){
   await p.setViewportSize({width,height:900});
   assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth));
   if(width===390&&js&&process.env.VISUAL)await panel.locator('article').first().screenshot({path:'chart.png'});
 }
 assert.equal(await select.isVisible(),js);
 for(const ticker of ['AAL','DAL','LUV','UAL']){
   if(js)await select.selectOption(ticker);
   assert.equal(await panel.locator('[data-metric]:visible').count(),js?4:16);
   const audit=panel.locator('#audit-'+ticker);
   if(js)await panel.locator('[data-airline="'+ticker+'"] a').first().press('Enter');
   else await audit.locator('summary').tap();
   await audit.locator('table').first().waitFor();
   if(js)await audit.locator('summary:focus').waitFor();
   assert.equal(await audit.locator('table:visible').count(),5);
   assert.equal(await audit.locator('.months a').count(),24);
   if(js){
     await audit.locator('summary').press('Enter');
     await panel.locator('[data-airline="'+ticker+'"] a').first().press('Enter');
     await audit.locator('summary:focus').waitFor();
     assert.ok(await audit.evaluate(e=>e.open));
   }
   assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth));
   assert.equal(await audit.locator('.quarters a').count(),16);
 }
 if(js){
   await select.selectOption('');
   assert.equal(await panel.locator('[data-metric]:visible').count(),16);
 }
 console.log('Dashboard navigation and layout passed with JavaScript',js);
 await p.close();
}
}finally{await browser.close()}
})()
