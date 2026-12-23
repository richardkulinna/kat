/* Run after portal-build.mjs with the packed stylesheet and JavaScript. */
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const app=withToolsSite({fetch:()=>Response.json({version:'0.102.0'})},assets);
  const out=process.argv[2]||'/tmp/web102';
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
    await page.goto('https://tools.kulinna.art/#kalkulation93');
    await page.waitForSelector('#compare102');
    const words=async id=>(await page.locator('#'+id).innerText()).replace(/\s/g,'');
    assert.match(await words('round102'),/31,20.*30,78.*0,42/);
    assert.equal(await words('delta102'),'78,00€');
    for(const [width,height] of [[1440,900],[390,844],[320,760],[844,390],[1920,1080]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--x'))-.016*innerWidth*innerHeight/(innerWidth+innerHeight))<.001);
      const layout=await page.locator('#kalkulation93').evaluate(e=>[e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth,parseFloat(getComputedStyle(e.querySelector('#save102')).borderTopLeftRadius)]);
      assert.ok(layout[0]<2&&layout[1]<2&&Math.abs(layout[2]-.016*width*height/(width+height))<.02,JSON.stringify({width,layout}));
      if([1440,390,320].includes(width))await page.locator('#kalkulation93').screenshot({path:path.join(out,'print'+width+'.png')});
    }
    await page.fill('#sale102','');
    assert.equal(await page.isVisible('#save102'),false);
    await page.fill('#sale102','0,80');
    await page.fill('#count93','3');
    await page.fill('#price93','1,05');
    assert.equal(await words('delta102'),'-0,75€');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save102')]);
    const csv=await fs.readFile(await download.path(),'utf8');
    assert.ok(csv.includes('Druckkosten;3;1,05;3,15;19;0,60;3,75')&&csv.includes('Differenz;;;-0,75;;-0,14;-0,89'),csv);
    await page.selectOption('#rate93','0');
    assert.match(await words('round102'),/keinRundungsunterschied/);
    assert.deepEqual(errors,[]);
    console.log('Costs, income, rounding, export, error state and viewport sizes verified');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
