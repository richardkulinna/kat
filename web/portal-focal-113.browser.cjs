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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.113.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.113\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#ausschnitt113"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const width of [320,390,768,1440]) {
      const touch=width<500;
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:touch,reducedMotion:'reduce'});
      const demo=page.locator('#ausschnitt113');
      const img=demo.locator('img');
      const fields=demo.locator('input');
      const previews=demo.locator('canvas');
      const frames=()=>previews.evaluateAll(c=>c.map(x=>x.toDataURL()));
      const wait=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      let requests=0;
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        if (url.endsWith('sternenhimmel.svg')) requests++;
        const response=await app.fetch(new Request(url));
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      await page.goto(origin+'/toolkit/beispiele/');
      assert.equal(requests,0);
      assert(await page.evaluate(()=>[...document.styleSheets].some(sheet=>
        [...sheet.cssRules].some(rule=>rule.selectorText==='::highlight(fall109)'))));
      await page.locator('.lesson-index a[href="#ausschnitt113"]').click();
      await previews.first().waitFor();
      assert.equal(requests,1);
      const initial=await frames();
      assert.equal(initial.length,3);
      assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      if(out) await demo.screenshot({path:path.join(out,'focal-'+width+'.png')});
      await img.scrollIntoViewIfNeeded();
      const p=await img.boundingBox();
      if(touch) await page.touchscreen.tap(p.x+p.width*.16,p.y+p.height*.21);
      else {
        await page.mouse.move(p.x+p.width*.82,p.y+p.height*.7);
        await page.mouse.down();
        await page.mouse.move(p.x+p.width*.16,p.y+p.height*.21,{steps:4});
        await page.mouse.up();
      }
      await wait();
      assert(Math.abs(Number(await fields.first().inputValue())-16)<=1);
      const moved=await frames();
      assert(moved.every((f,i)=>f!==initial[i]));
      await fields.last().press('End');
      await wait();
      assert((await frames()).every((f,i)=>f!==moved[i]));
      await demo.locator('.focal113-controls button').click();
      await wait();
      assert.deepEqual(await frames(),initial);
      if (width===1440) {
        for(const [name,w,h] of [['Querformat',1920,1080],['Hochformat',1080,1350],['Quadrat',1080,1080]]) {
          const btn=demo.locator('[data-focal113="'+name+'"]');
          const [download]=await Promise.all([page.waitForEvent('download'),btn.click()]);
          assert.equal(download.suggestedFilename(),'Sternwarte-'+name+'.png');
          const bytes=await fs.readFile(await download.path());
          assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
          assert.equal(bytes.readUInt32BE(16),w);
          assert.equal(bytes.readUInt32BE(20),h);
          // Decode the saved file and compare colour samples against the on-screen crop.
          assert(await btn.evaluate(async(button,b64)=>{
            const data=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
            const bitmap=await createImageBitmap(new Blob([data],{type:'image/png'}));
            const source=button.closest('figure').querySelector('canvas');
            const copy=source.cloneNode(false);
            copy.getContext('2d').drawImage(bitmap,0,0,copy.width,copy.height);
            const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            const a=pixels(source),b=pixels(copy);
            let sum=0;
            for(let i=0;i<a.length;i++) sum+=Math.abs(a[i]-b[i]);
            return sum/a.length<3 && a[3]===255;
          },bytes.toString('base64')));
          if(out)await download.saveAs(path.join(out,download.suggestedFilename()));
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
