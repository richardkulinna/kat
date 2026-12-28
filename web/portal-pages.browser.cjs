// Run after portal-build.mjs. Optional first argument is a screenshot directory.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');

const origin = 'https://tools.kulinna.art';
const paths = ['/','/toolkit/apps/','/toolkit/rundgang/','/toolkit/beispiele/','/toolkit/hilfe/','/toolkit/updates/'];
const output = process.argv[2];

async function checkPage(page,path) {
  assert.equal(page.url(),origin+path);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),origin+path);
  const title = page.locator('main h1');
  assert.equal(await title.count(),1,'One main heading on '+path);
  assert(await title.isVisible(),path+' heading visible');
  const current = page.locator('header a[aria-current=page]');
  assert.equal(await current.count(),1,'Exactly one current link on '+path);
  assert.equal(await current.evaluate(a=>a.href),origin+path);
  const links = await page.locator('#site-nav a').evaluateAll(as=>as.map(a=>a.href));
  for (const href of [...paths.slice(1),'/konto/']) {
    assert(links.includes(origin+href),path+' must link to '+href);
  }
  await page.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await page.locator('a[href^="#"]').evaluateAll(links=>
    links.filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[],path+' has a missing fragment target');
  assert(!/\bundefined\b/.test(await page.locator('main').innerText()),path+' has a missing label or icon');
  if (path === '/') {
    const cover=page.locator('.stage-demo img');
    const chosen=await cover.evaluate(async img => {
      await img.decode();
      return [img.currentSrc, img.naturalWidth, img.naturalHeight];
    });
    assert.match(chosen[0],/present-(768|1440)\.webp\?v=/);
    assert(Math.abs(chosen[1]/chosen[2]-16/9)<.01,'cover proportions');
    assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
  }
  const wide = await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
  assert(wide<=1,path+' overflows by '+wide+' pixels at '+page.viewportSize().width);
  const heading = (await title.innerText()).trim();
  assert(heading.length>0,path+' heading is empty');
  return heading;
}

async function checkPages(page,width,js) {
  const headings = new Set();
  const titles = new Set();
  const menu = page.locator('.showcase-menu');
  const nav = page.locator('#site-nav');
  for (const path of paths) {
    if (!js || path==='/') {
      const response = await page.goto(origin+path);
      assert.equal(response.status(),200,path);
    } else {
      if (await menu.isVisible()) {
        await menu[width<=390 ? 'tap' : 'click']();
        assert.equal(await menu.getAttribute('aria-expanded'),'true');
        if (path===paths[1]) {
          if (output) await page.screenshot({path:join(output,'menu-'+width+'.png')});
          await page.keyboard.press('Escape');
          assert(await nav.isHidden());
          assert(await menu.evaluate(b=>b===document.activeElement));
          await menu[width<=390 ? 'tap' : 'click']();
        }
      }
      const target = nav.locator('a[href="'+path+'"]');
      if (width<=390) await target.tap();
      else await target.press('Enter');
      await page.waitForURL(origin+path);
    }
    headings.add(await checkPage(page,path));
    titles.add(await page.title());
    if (!js) {
      assert(await nav.isVisible(),'Direct navigation without JS on '+path);
      assert(await nav.locator('a').first().isVisible());
    } else if (await menu.isVisible()) {
      assert(await nav.isHidden(),'Collapsed navigation on '+path);
    }
    if (output && js) {
      const slug = path.split('/')[2] || 'home';
      await page.screenshot({path:join(output,slug+'-'+width+'.png')});
    }
  }
  assert.equal(headings.size,paths.length,'Distinct page headings');
  assert.equal(titles.size,paths.length,'Distinct page titles');
  if (js) {
    await page.goBack();
    await checkPage(page,paths.at(-2));
    await page.locator('header .portal-brand').click();
    await page.waitForURL(origin+'/');
    await checkPage(page,'/');
  }
}

async function run() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const {default:assets} = await import('./generated/portal-assets.mjs');
  const site = withToolsSite({fetch:()=>Response.json({version:assets.captureVersion})},assets);
  if (output) await mkdir(output,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/chromium'});
  const errors = [];
  try {
    for (const [width,height] of [[320,740],[390,844],[768,1024],[1440,960]]) {
      for (const js of [true,false]) {
        const page = await browser.newPage({viewport:{width,height},hasTouch:width<=390,
          javaScriptEnabled:js,reducedMotion:'reduce'});
        page.setDefaultTimeout(7500);
        page.on('pageerror',error=>errors.push([page.url(),error.message]));
        await page.route('**/*',async route=>{
          const url = route.request().url();
          if (!url.startsWith(origin+'/')) return route.abort();
          const response = await site.fetch(new Request(url));
          await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
            body:Buffer.from(await response.arrayBuffer())});
        });
        await checkPages(page,width,js);
        await page.close();
      }
      console.log(width+' px: navigation, back, direct no-JS requests and page metadata OK');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
