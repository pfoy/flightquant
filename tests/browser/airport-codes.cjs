const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(5000);
 await p.goto('http://test.local/airport-codes/');
 assert.equal(await p.locator('.airport').count(),435);
 for (const width of [320,390,1280]) {
   await p.setViewportSize({width,height:820});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
 }
 assert.equal(await p.isVisible('#lookup'),js);
 if(js){
   await p.setViewportSize({width:320,height:820});
   for(const [term,code] of [['KLAX','LAX'],['jfk','JFK'],["O’Hare",'ORD'],['1G4','1G4']]){
     await p.fill('#query',term);
     assert.deepEqual(await p.locator('.airport:visible').evaluateAll(rows=>rows.map(r=>r.id)),['code-'+code]);
   }
   await p.fill('#query','Chicago');
   assert.ok(await p.isVisible('#code-ORD')&&await p.isVisible('#code-MDW'));
   await p.selectOption('#state','NY');
   assert.match(await p.textContent('#results'),/No matches/);
   await p.click('#reset');
   assert.equal(await p.locator('.airport:not([hidden])').count(),435);
 }
 await p.goto('http://test.local/on-time/');
 assert.equal(await p.locator('#all-departures [data-place]').count(),30);
 if(js){
   if(!await p.isVisible('#departure-search'))await p.locator('#all-departures > summary').click();
   await p.fill('#departure-search','Chicago');
   assert.deepEqual((await p.locator('#all-departures [data-place]:not([hidden])').evaluateAll(rows=>rows.map(r=>r.id))).sort(),['departures-MDW','departures-ORD']);
   await p.click('#airport-finder button');
   assert.equal(await p.locator('#all-departures [data-place]:not([hidden])').count(),30);
 }
 await p.close();
}
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
