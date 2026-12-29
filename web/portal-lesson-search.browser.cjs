// Run after portal-build.mjs.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const origin = 'https://tools.kulinna.art';
const examples = origin + '/toolkit/beispiele/';

async function run() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const {default:assets} = await import('./generated/portal-assets.mjs');
  const site = withToolsSite({fetch:()=>Response.json({version:assets.captureVersion})}, assets);
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/chromium'});
  const errors = [];
  try {
    for (const [width,javaScriptEnabled] of [[1440,true],[320,true],[390,false]]) {
      const page = await browser.newPage({viewport:{width,height:820},javaScriptEnabled,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', async route => {
        const url = route.request().url();
        if (!url.startsWith(origin + '/')) return route.abort();
        const response = await site.fetch(new Request(url));
        await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
          body:Buffer.from(await response.arrayBuffer())});
      });
      await page.goto(examples);
      const index = page.locator('.lesson-index');
      const input = index.locator('input');
      const links = index.locator('nav a:visible');
      const count = await links.count();
      assert(count >= 20);
      assert.equal(await input.isVisible(),javaScriptEnabled);
      if (javaScriptEnabled) {
        await input.fill('PRUEFEN Quelle');
        assert.equal(await links.count(),1);
        assert.equal(await links.first().getAttribute('href'),'#wechsel128');
        await input.press('Enter');
        await page.waitForURL(examples + '#wechsel128');
        assert(await page.locator('#wechsel128').isVisible());
        await page.goBack();
        assert.equal(page.url(),examples);
        assert.equal(await input.inputValue(),'PRUEFEN Quelle');
        assert.equal(await links.count(),1);
        await input.fill('pdf');
        assert.equal(await links.count(),2);
        await input.press('ArrowDown');
        assert.equal(await page.locator(':focus').getAttribute('href'),'#kommentare122');
        await page.keyboard.press('Escape');
        assert.equal(await links.count(),count);
        assert(await input.evaluate(el=>el === document.activeElement));
        await input.fill('xxxyyyzzz');
        assert.equal(await links.count(),0);
        assert.match(await index.getByRole('status').textContent(),/Keine passende Übung/);
        await input.press('Enter');
        assert.equal(page.url(),examples);
        assert(await index.evaluate(el=>el.scrollWidth <= el.clientWidth + 1));
        await index.getByRole('button',{name:'Suche löschen'}).click();
        assert.equal(await input.inputValue(),'');
        assert.equal(await links.count(),count);
      } else {
        await links.first().click();
        await page.waitForURL(examples + '#wechsel128');
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Exercise search passed on desktop, mobile and without JavaScript.');
  } finally { await browser.close(); }
}
run().catch(error => {console.error(error);process.exitCode = 1;});
