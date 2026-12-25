/* Run after portal-build.mjs with the packed stylesheet and JavaScript. */
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const app=withToolsSite({fetch:()=>Response.json({version:'0.107.0'})},assets);
  const out=process.argv[2]||'/tmp/web106';
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if(!url.startsWith('https://tools.kulinna.art/'))return r.abort();
      const response=await app.fetch(new Request(url));
      await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
    });
    await page.goto('https://tools.kulinna.art/#umzug106');
    const move=page.locator('#umzug106');
    for (const width of [1440,390,320]) {
      await page.setViewportSize({width,height:920});
      for (const i of [1,2,0]) {
        await move.locator('button').nth(i).click();
        assert.equal(await move.locator('article:visible').count(),1);
        assert.equal(await move.locator('article:visible').getAttribute('id'),'move106-'+i);
      }
      await move.locator('details').evaluate(d=>d.open=true);
      await move.screenshot({path:path.join(out,'umzug-'+width+'.png')});
      assert(await move.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    }
    for (const k of ['defekt','intakt']){
      const [download]=await Promise.all([page.waitForEvent('download'),move.locator('a[href*="'+k+'"]').click()]);
      assert.equal(download.suggestedFilename(),'sternwarte-'+k+'.kproject');
      const href=await move.locator('a[href*="'+k+'"]').getAttribute("href");
      const response=await app.fetch(new Request("https://tools.kulinna.art"+href));
      assert.equal(response.status,200);
      assert(response.headers.get("content-disposition").includes(download.suggestedFilename()));
      await fs.writeFile(path.join(out,download.suggestedFilename()),Buffer.from(await response.arrayBuffer()));
    }
    assert.deepEqual(errors,[]);
    console.log("Transferwahl, schmale Fenster, Download beider Projektpakete OK");
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
