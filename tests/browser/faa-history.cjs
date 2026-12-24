const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(5000);
 for(const path of ['','mia/','atl/','lax/']){
   await p.goto('http://test.local/airports/'+path);
   const archive=p.locator('details.archive');
   await archive.locator('summary').first().press('Enter');
   assert.ok(await archive.locator('dl').isVisible());
   await archive.locator('.observations summary').tap();
   assert.ok(await archive.locator('.observations li').first().isVisible());
   await archive.locator('.comparisons summary').tap();
   assert.ok(await archive.locator('details article').first().isVisible());
   for(const width of [1280,768,390,320]){
     await p.setViewportSize({width,height:900});
     assert.ok(await archive.evaluate(e=>e.scrollWidth<=e.clientWidth),path+width);
   }
   if(path==='mia/') assert.match(await archive.innerText(),/MIA · Ground Stop/);
   if(path==='atl/') assert.match(await archive.innerText(),/No listing/);
 }
 await p.close();
 console.log('FAA archive passed with JavaScript',js);
}
}finally{await browser.close()}
})()
