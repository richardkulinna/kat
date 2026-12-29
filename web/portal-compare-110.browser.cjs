// Run after portal-build.mjs with playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const origin='https://tools.kulinna.art';

async function run(){
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const out=process.argv[2];
  if(out) await fs.mkdir(out,{recursive:true});
  const app=withToolsSite({fetch:()=>Response.json({version:'0.110.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.110\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#vergleich110"/);
  for(const id of ['a','b']) {
    const file='sternennacht-'+id+'.pdf';
    const url=origin+'/muster/'+file;
    const res=await app.fetch(new Request(url));
    assert.equal(res.headers.get('content-type'),'application/pdf');
    assert.match(res.headers.get('content-disposition'),/^attachment;/);
    assert(Buffer.from(await res.arrayBuffer()).equals(await fs.readFile(path.join(__dirname,'site-media',file))));
    assert.equal((await app.fetch(new Request(url,{method:'HEAD'}))).body,null);
  }
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try{
    const errors=[];
    for (const [width,js] of [[320,true],[390,true],[768,true],[1440,true],[390,false]]) {
      const page=await browser.newPage({viewport:{width,height:960},hasTouch:width<500,javaScriptEnabled:js,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await app.fetch(new Request(url));
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      await page.goto(origin+'/toolkit/beispiele/');
      await page.locator('.lesson-index [href="#vergleich110"]').click();
      const f=page.locator('#vergleich110');
      await f.waitFor();
      const radio=f.locator('[name=page110]');
      assert.equal(await radio.count(),3);
      assert.equal(await f.locator('a[download]').count(),2);
      for(const index of [0,1,2,0]){
        await radio.nth(index).check();
        const spread=f.locator('.spread110:visible');
        assert.equal(await spread.count(),1);
        assert.equal(await spread.locator('article').count(),index===1?1:2);
        assert.equal(await spread.locator('footer').count(),index===2?0:1);
        if(index===1)assert.match(await spread.innerText(),/Weg zur Kuppel/);
        if(index===2)assert.deepEqual(await spread.locator('header span').allTextContents(),['Fassung A · 2','Fassung B · 3']);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(out && js)await f.screenshot({path:path.join(out,'compare-'+width+'-'+index+'.png')});
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
