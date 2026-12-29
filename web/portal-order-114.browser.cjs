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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.114.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.114\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#protokoll114"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const width of [320,390,768,1440]) {
      const touch=width<500;
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await app.fetch(new Request(url));
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      await page.goto(origin+'/toolkit/beispiele/');
      await page.locator('.lesson-index a[href="#protokoll114"]').click();
      const demo=page.locator('#protokoll114');
      const create=demo.locator('[data-create114]');
      const cards=demo.locator('[data-origin114]');
      const result=demo.locator('[data-result114]');
      const moved=demo.locator('[data-moved114]');
      const run=demo.locator('[data-run114]');
      const checkLayout=async()=>assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      const initial=['Den Lageplan prüfen · Nora','Die Einladungen verschicken · Ali','Die Adresse bestätigen · Lou'];
      const expected=[initial[0],initial[2],initial[1]];
      assert(await result.isHidden());
      await create.click();
      await checkLayout();
      assert.deepEqual(await cards.allTextContents(),initial);
      assert(await demo.locator('[data-move114="-1"]').first().isDisabled());
      assert(await demo.locator('[data-move114="1"]').last().isDisabled());
      if (touch) await demo.locator('[data-move114="-1"]').last().tap();
      else await cards.last().press('ArrowUp');
      assert.deepEqual(await cards.allTextContents(),expected);
      assert.equal(await moved.count(),2);
      await cards.nth(1).click();
      assert(await demo.locator('[data-source114]').last().evaluate(el=>el===document.activeElement));
      await run.click();
      await checkLayout();
      assert.deepEqual(await result.locator('li').allTextContents(),expected);
      assert.equal(await moved.count(),0);
      await demo.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
      if(out) await demo.screenshot({path:path.join(out,'order-'+width+'.png')});
      const [download]=await Promise.all([page.waitForEvent('download'),demo.locator('[data-save114]').click()]);
      assert.equal(download.suggestedFilename(),'Sternwarte-Aufgaben.txt');
      assert.equal(await fs.readFile(await download.path(),'utf8'),expected.map((x,i)=>(i+1)+'. '+x).join('\r\n'));
      await cards.first().press('ArrowDown');
      assert(await result.isHidden());
      assert.equal(await moved.count(),2);
      await run.click();
      assert.deepEqual(await result.locator('li').allTextContents(),[initial[2],initial[0],initial[1]]);
      await demo.locator('[data-reset114]').click();
      assert(await result.isHidden());
      await create.press('Enter');
      assert.deepEqual(await cards.allTextContents(),initial);
      assert.equal(await moved.count(),0);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
