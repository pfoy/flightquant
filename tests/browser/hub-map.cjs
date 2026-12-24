const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(15000);
 await p.goto('http://test.local/airports/#weather');
 const map=p.locator('#hub-map');
 const pins=map.locator('[data-hub]');
 assert.equal(await pins.count(),15);
 const verify=async()=>{
   const ids=await p.locator('#metar-table tbody tr:not([hidden])').evaluateAll(rows=>rows.map(r=>r.id.slice(8)));
   for(const name of ['hub','point'])
     assert.deepEqual(await map.locator('[data-'+name+']:not([hidden])').evaluateAll((els,n)=>els.map(el=>el.dataset[n]),name),ids);
   if(js) assert.equal(await map.locator('[data-detail]:not([hidden])').count(),ids.length?1:0);
   return ids;
 };
 await verify();
 for(const width of [1280,1024,768,390,320]){
   await p.setViewportSize({width,height:900});
   assert.ok(await map.evaluate(e=>e.scrollWidth<=e.clientWidth));
   const boxes=await pins.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
   boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>assert.ok(
     a.right<=b.left || a.left>=b.right || a.top>=b.bottom || a.bottom<=b.top)));
   if(process.env.MAP_SCREEN && js && width===1280)await map.screenshot({path:'map.png'});
 }
 await map.locator('.viewport').focus();
 for(const pin of await pins.all()){
   await p.keyboard.press('Tab');
   assert.ok(await pin.evaluate(el=>document.activeElement===el));
   const code=await pin.getAttribute('data-hub');
   if(!js)continue;
   assert.equal(await pin.getAttribute('aria-current'),'location');
   await p.keyboard.press('Enter');
   const detail=map.locator('[data-detail="'+code+'"]');
   assert.ok(await detail.isVisible());
   const row=p.locator('#station-'+code);
   assert.equal(await detail.locator('[data-report]').last().innerText(),await p.locator('.source [data-report]').first().innerText());
   assert.equal(await detail.locator('[data-report]').first().innerText(),await row.locator('[data-report]').innerText());
   assert.ok((await detail.innerText()).includes(await row.locator('td').nth(3).innerText()));
   assert.deepEqual(await detail.locator('a[href^="#faa-"]').evaluateAll(els=>els.map(e=>e.hash)),
     await row.locator('a[href^="#faa-"]').evaluateAll(els=>els.map(e=>e.hash)));
 }
 if(js){
   for(const type of ['stop','delay','limited','unavailable','']){
     await p.selectOption('#notice-type',type);
     for(const age of ['expired','recent','failed','unavailable','']){
       await p.selectOption('#report-age',age);
       await verify();
     }
   }
   await p.fill('#hub-search','JFK');
   assert.deepEqual(await verify(),['JFK']);
   assert.ok(await map.locator('[data-hub="JFK"]').evaluate(a=>{
     const v=a.closest('.viewport').getBoundingClientRect(),r=a.getBoundingClientRect();
     return r.left>=v.left && r.right<=v.right;
   }));
   await p.fill('#hub-search','ZZZ');
   assert.ok(await p.isVisible('#map-empty'));
   assert.deepEqual(await verify(),[]);
   await p.fill('#hub-search','JFK');
   assert.ok(await p.isHidden('#map-empty'));
   await map.locator('[data-hub="JFK"]').tap();
   await map.locator('[data-detail="JFK"] a').first().tap();
 }else await map.locator('[data-hub="JFK"]').tap();
 assert.equal(new URL(p.url()).hash,'#station-JFK');
 console.log('Map checks passed with JavaScript',js);
 await p.close();
}
}finally{await browser.close()}
})()
