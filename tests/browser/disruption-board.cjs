const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
for(const js of [true,false]){
 const p=await browser.newPage({javaScriptEnabled:js,hasTouch:true});
 const dir=require('node:path').resolve('dist');
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.hostname!='test.local')return r.abort();let path=dir+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()})
 p.setDefaultTimeout(5000);
 const data=JSON.parse(fs.readFileSync('src/data/faa_status.json','utf8'));
 const cutoff=Date.parse(data.observedAt)+300000;
 assert.ok(Date.parse(data.fetchedAt)<cutoff);
 if(js){
   await p.clock.install({time:new Date(cutoff-2000)});
   await p.clock.pauseAt(new Date(cutoff-500));
 }
 await p.goto('http://test.local/airports/');
 const board=p.locator('section[aria-label="FAA report"]');
 const status=board.locator('.source [data-report]');
 if(js){
   assert.equal(await status.getAttribute('data-freshness'),'recent');
   await p.clock.runFor(499);
   assert.match(await status.innerText(),/Recent report/);
   await p.clock.runFor(1);
   assert.match(await status.innerText(),/Expired/);
   assert.equal(await board.locator('[data-freshness="recent"]').count(),0);
 }else assert.doesNotMatch(await status.innerText(),/Recent report/);
 const links=board.locator('nav a');
 const grouped=new Map();
 for(const event of data.events){
   const group=['scheduled','restriction'].includes(event.kind)?2:
     event.kind==='closure'||event.type==='Ground Stop'?0:1;
   const key=group+event.airport;
   grouped.set(key,(grouped.get(key)||0)+1);
 }
 assert.equal(await links.count(),grouped.size);
 for(const width of [1280,768,390,320]){
   await p.setViewportSize({width,height:900});
   assert.ok(await board.evaluate(e=>e.scrollWidth<=e.clientWidth),String(width));
 }
 for(const [key,count] of grouped){
   const code=key.slice(1);
   const link=board.locator('nav > div').nth(Number(key[0])).getByText(code+' · '+count,{exact:true});
   const id=await link.getAttribute('href');
   const cell=board.locator(id+' td').first();
   assert.equal(await cell.innerText(),code+'\nFlight help');
   assert.equal(await cell.getByText('Flight help',{exact:true}).getAttribute('href'),'#flight-help');
 }
 if(js){
   // Simulate resuming a suspended page after the weather window.
   const query=p.locator('#hub-search'),age=p.locator('#report-age');
   await query.fill('atl');
   await age.selectOption('recent');
   const shown=p.locator('#metar-table tbody tr:not([hidden])');
   assert.equal(await shown.count(),1);
   await p.clock.setSystemTime(new Date(cutoff+90*60000));
   await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   assert.equal(await shown.count(),0);
   await age.selectOption('expired');
   assert.equal(await shown.count(),1);
   await p.locator('#clear-filter').tap();
   assert.equal(await shown.count(),15);
   assert.ok(await query.evaluate(e=>document.activeElement===e));
 }
 if(grouped.size){
   const first=links.first();
   const target=await first.getAttribute('href');
   if(js) await first.press('Enter'); else await first.tap();
   assert.equal(new URL(p.url()).hash,target);
 }
 console.log('Board navigation and report labels passed with JavaScript',js);
 await p.close();
}
}finally{await browser.close()}
})()
