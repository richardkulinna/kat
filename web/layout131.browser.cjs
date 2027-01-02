const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {withToolsSite}=await import('./tools-site.mjs');
 const assets={...(await import('./generated/portal-assets.mjs')).default,css:fs.readFileSync(__dirname+'/portal.css','utf8')};
 const worker=withToolsSite({fetch:()=>Response.json({version:'0.131.0'})},assets);
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [1440,390]){
 const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 await p.route('**/*',async r=>{
  const res=await worker.fetch(new Request(r.request().url()));
  await r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
 });
 await p.goto('https://tools.kulinna.art/',{waitUntil:'domcontentloaded'});
 const chart=p.locator('.night-chart'),grid=p.locator('.night-input table');
 const start=await chart.boundingBox(),data=await grid.innerText();
 await p.check('[name=night-layout][value=focus]',{timeout:4000});
 assert((await chart.boundingBox()).width>start.width);
 assert.equal(await grid.innerText(),data);
 assert.equal(await p.locator('[download="Sternennacht.pptx"]').count(),1);
 assert(await p.locator('.night-example').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await p.locator('.night-example').screenshot({path:'/tmp/night131-'+width+'.png'});
 await p.close();
 }
 }finally{await b.close()}
})()
