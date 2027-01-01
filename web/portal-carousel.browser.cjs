const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright-core');

const origin = 'https://tools.kulinna.art';
const assetFile = (name, encoding) => readFile(join(__dirname, name), encoding);

async function run() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const {portalApps, portalCaptures} = await import('./portal-apps.mjs');
  const {version:captureVersion} = JSON.parse(await assetFile('site-media/apps/manifest.json', 'utf8'));
  const [major, minor] = captureVersion.split('.').map(Number);
  const realPlanning = major > 0 || minor >= 83;
  const captures = realPlanning ? portalCaptures : portalApps;
  const showcase = Object.fromEntries(await Promise.all(captures.map(async ({asset}) => [asset, {
    screenshot: await assetFile(`site-media/apps/${asset}.webp`, 'base64'),
    icon: await assetFile(`../toolkit/app-icons/glass/${asset==="documents"?"kulinna-toolkit":asset==="explorer"?"documents":asset}.svg`, 'utf8'),
  }])));
  const assets = {
    css: await assetFile('portal.css', 'utf8'), motion: [await assetFile('../toolkit/fall129.js','utf8'),await assetFile('portal-motion.mjs','utf8')].join('\n'),
    logo: await assetFile('site-media/toolkit-logo.svg', 'utf8'), previewBase64: await assetFile('site-media/apps/write.webp', 'base64'),
    showcase, captureVersion,
  };
  const bundle = process.env.KULINNA_PREVIEW_HTML && await readFile(process.env.KULINNA_PREVIEW_HTML, 'utf8');
  const version = bundle ? /<meta name="kulinna-version" content="([0-9.]+)">/.exec(bundle)[1] : '0.76.0';
  const starterHelp = +version.split('.')[0] > 0 || +version.split('.')[1] >= 74;
  const flow = +version.split('.')[0] > 0 || +version.split('.')[1] >= 73;
  const forms = flow && +version.split('.')[0]===0 && +version.split('.')[1]<76;
  const team = starterHelp && forms;
  const gallery = +version.split('.')[0] > 0 || +version.split('.')[1] >= 72;
  const research = +version.split('.')[0] > 0 || +version.split('.')[1] >= 71;
  const planning = +version.split('.')[0] > 0 || +version.split('.')[1] >= 70;
  const worker = withToolsSite({fetch: request => request.url.endsWith('kulinna-toolkit.html')
    ? new Response(null, {headers:{'content-type':'text/html'}}) : Response.json({version})}, assets);
  async function preview(route) {
    if (!bundle) return route.fulfill({contentType:'text/html', body:'<!doctype html><body>Vorschau</body>'});
    // Mirror the production HTMLRewriter in Node and retain the actual CSP and iframe sandbox.
    const headers = await worker.fetch(new Request(route.request().url(), {method:'HEAD'}));
    const db = await assetFile('site-media/vendor/fake-indexeddb.js','utf8');
    const bridge = await assetFile('portal-preview-bridge.js','utf8');
    const styles = await assetFile('portal-original-preview.css','utf8');
    const body = bundle.replace('<html ', '<html data-toolkit-website-preview data-portal-visuals ')
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/gi,'')
      .replace('<head>', () => `<head><script>${db}</script><script>${bridge}</script>`)
      .replace('</head>', () => `<style>${styles}</style></head>`);
    return route.fulfill({headers:Object.fromEntries(headers.headers),body});
  }
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  const errors = [];
  try {
    async function open(preferences) {
      const context = await browser.newContext(preferences);
      await context.route('**/*', async route => {
        if (!route.request().url().startsWith(origin)) return route.abort();
        if (route.request().url().includes('/toolkit/vorschau/')) {
          return preview(route);
        }
        const result = await worker.fetch(new Request(route.request().url()));
        await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
      });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      return {context,page};
    }

    {
      const {page,context}=await open({viewport:{width:390,height:844},reducedMotion:'reduce'});
      const frame=page.locator('.portal-preview-screen iframe');
      assert.equal(await page.locator('.product-story,[data-tour-app]').count(),0);
      assert(await page.locator('.observatory-tour:has(> #zusammenspiel) + section#sicherheit')
        .getByRole('heading',{name:'Sicherheit',exact:true}).isVisible());
      assert.equal(await frame.getAttribute('src'),null);
      assert.equal(await page.locator('[data-chart-total]').textContent(),'');
      assert.equal(await page.locator('#marke').isVisible(),false);
      assert.equal(await page.locator('#projekte97 [aria-invalid]').count(),0);
      await page.locator('.portal-hero a[href="#vorschau"]').click();
      assert.match(await frame.getAttribute('src'),/toolkit\/vorschau/);
      await page.goto(origin+'/#diagramm');
      const chart=page.locator('#diagramm');
      await chart.locator('[data-chart-demo]').waitFor();
      assert.notEqual(await chart.locator('[data-chart-total]').textContent(),'');
      assert.equal(await page.locator('#marke').isVisible(),false);
      const value=chart.getByRole('spinbutton',{name:'Freitag',exact:true});
      await value.fill('57');
      const summary=page.locator('#beispiel-grid > summary');
      await summary.click();
      await summary.click();
      assert.equal(await value.inputValue(),'57');
      await context.close();
    }

    // Exercise the product page as a visitor would, including returning from a
    // deep link. Opening a menu or example must never download the editor.
    {
      const {page,context}=await open({viewport:{width:390,height:844},reducedMotion:'reduce'});
      const menu=page.locator('.showcase-menu');
      const nav=page.locator('#site-nav');
      assert(await nav.isHidden());
      await menu.click();
      assert(await nav.isVisible());
      await page.keyboard.press('Escape');
      assert(await nav.isHidden());
      assert(await menu.evaluate(e=>document.activeElement===e));
      await menu.click();
      await nav.locator('[href="/toolkit/beispiele/"]').click();
      await page.waitForURL(origin+'/toolkit/beispiele/');
      assert(await nav.isHidden());
      for (const hash of ['projekte97','sternwarte94','zeitsteuerung','kommentare92','kalkulation93','arbeit91','formate96']) {
        await page.locator('#entdecken a[href="#'+hash+'"]').click();
        await page.locator('#'+hash).waitFor();
        assert.equal(await page.locator('.spotlight-page:visible').count(),1);
        assert(await page.locator('.portal-hero').isHidden());
        if (hash==='sternwarte94') {
          await page.locator('#sternwarte94 a[href="#vorlage95"]').click();
          await page.locator('#vorlage95').waitFor();
          await page.goBack();
          await page.locator('#sternwarte94').waitFor();
        }
        await page.locator('.spotlight-back:visible').click();
        await page.locator('#entdecken').waitFor();
        assert.equal(await page.locator('.spotlight-page:visible').count(),0);
      }
      assert.equal(await page.locator('iframe[src*="/toolkit/vorschau/"]').count(),0);
      await page.setViewportSize({width:980,height:800});
      assert(await nav.isVisible());
      assert(await menu.isHidden());
      await context.close();
    }

    for (const width of [320,390,1280]) {
      const {page,context}=await open({viewport:{width,height:900},reducedMotion:'reduce'});
      await page.goto(origin+'/#projekte97');
      const section=page.locator('#projekte97');
      await section.locator('.trial107 summary').click();
      await section.locator('[data-consent107]').click();
      await section.locator('.trial107 summary').click();
      for(const [i,name,value,expected] of [
        [0,'Klassenbesuch.txt','9a','Liebe Klasse 9a,'],
        [1,'Lesekarte.md','Licht und Schatten','Licht und Schatten'],
        [2,'Kostenplan.csv','300','Rest;;;20,00']
      ]){
        const current = section.locator('.choose97 button').nth(i);
        await current.click();
        const active=page.locator('#case97-'+i);
        const first=active.locator('input,textarea').first();
        const button=active.locator('[data-export97]');
        await first.fill('');
        assert(await button.isDisabled());
        await first.fill(value);
        await active.locator('summary').first().click();
        assert(await active.locator('[data-miss97]').isHidden());
        await active.locator('.metrics97 summary').click();
        await active.locator('[data-miss97]').click();
        assert.equal(await section.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
        const download=page.waitForEvent('download');
        await button.click();
        const file=await download;
        assert.equal(file.suggestedFilename(),name);
        const data=await readFile(await file.path(),'utf8');
        assert(data.includes(expected));
        const metric=await active.locator('.metrics97 p').textContent();
        await active.locator('.metrics97 summary').click();
        await active.locator('summary').first().click();
        assert.match(metric,/s · 1 Fehlklick · 1 Hinweis$/);
        await current.click();
        assert(await active.isHidden());
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }

    for (const reducedMotion of ['reduce','no-preference']) {
      const {page,context}=await open({viewport:{width:375,height:812}, reducedMotion});
      await page.goto(origin+'/#zeitsteuerung');
      const slide=page.locator('.timing-slide');
      await slide.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('Enter');
      assert.equal(await slide.locator('span:visible').count(),3);
      assert.equal(await slide.evaluate(e=>e.getAnimations({subtree:true}).length),reducedMotion==='reduce'?0:2);
      await page.locator('.timing-demo [data-replay]').click();
      assert.equal(await slide.locator('span:visible').count(),1);
      await context.close();
    }

    for (const [width,reducedMotion] of [[390,'reduce'],[1280,'no-preference']]) {
      const {page,context}=await open({viewport:{width,height:900},reducedMotion});
      await page.goto(origin+'/#formate96');
      const guide = page.locator('#formate96');
      const search = guide.locator('input');
      await search.waitFor();
      assert.equal(await guide.locator('details:visible').count(),5);
      assert.equal(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
      await search.fill(".CSV");
      assert.equal(await guide.locator('details:visible').count(),1);
      assert.equal(await guide.locator('details[open] b').textContent(),'CSV');
      await search.fill('Write Word');
      assert.equal(await guide.locator('details[open] b').textContent(),'DOCX');
      await search.fill('unbekannt');
      assert.equal(await guide.locator('details:visible').count(),0);
      assert.match(await guide.locator('[role=status]').textContent(),/Kein Treffer/);
      await search.fill('');
      assert.equal(await guide.locator('details:visible').count(),5);
      assert.deepEqual(errors,[]);
      await page.goto(origin+'/#vorlage95');
      const sec=page.locator('#vorlage95');
      if (flow) {
        const nav=page.locator('.steps95');
        assert.equal(await nav.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
        assert.equal(await nav.locator('a').evaluateAll(links=>links.filter(a=>document.getElementById(a.hash.slice(1))).length),4);
      }
      const stage=sec.locator('.stage95');
      await sec.scrollIntoViewIfNeeded();
      const bounds=await stage.boundingBox();
      for(const name of ['letter95','film95','slide95']) {
        await sec.locator('[aria-controls='+name+']').click();
        assert.equal(await sec.locator('#'+name).isVisible(),true);
        assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),reducedMotion==='reduce'||name!=='film95'?0:3);
        assert.deepEqual(await stage.boundingBox(),bounds);
        assert.equal(await sec.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      }
      assert.equal(await sec.locator('video').count(),0);
      assert.deepEqual(errors,[]);
      await context.close();
    }

    if (flow) {
      const {page,context}=await open({viewport:{width:390,height:844}});
      await page.goto(origin+'/#sternwarte94');
      const sec=page.locator('#sternwarte94');
      await sec.scrollIntoViewIfNeeded();
      const note=sec.locator('#text94'),link=sec.locator('#linked94');
      const card=sec.locator('[data-card94]'),step=sec.locator('[data-step94]');
      const copy=sec.locator('[data-copy105]'),live=sec.locator('[data-linked105]');
      const initial=await copy.textContent();
      await sec.locator('[data-edit105]').click();
      assert.notEqual(await live.textContent(),initial);
      assert.equal(await copy.textContent(),initial);
      await sec.locator('[data-freeze105]').click();
      assert.equal(await copy.textContent(),await live.textContent());
      await note.fill('Test A');
      assert.equal(await card.textContent(),'Test A');
      assert.equal(await step.textContent(),'Test A');
      await link.uncheck();
      await note.fill('Test B');
      assert.equal(await card.textContent(),'Test A');
      await link.check();
      assert.equal(await step.textContent(),'Test B');
      await sec.locator('[data-reset94]').click();
      assert.match(await card.textContent(),/Eingang/);
      assert.equal(await copy.textContent(),initial);
      assert.equal(await live.textContent(),initial);
      assert.equal(await sec.evaluate(e=>e.scrollWidth<=e.clientWidth),true);
      assert.deepEqual(await sec.locator('a').evaluateAll(as=>as.map(a=>a.hash)),['#notiz94','#vorlage95','#kalkulation93','#kommentare92','#app=notes','#app=boards','#app=flow']);
      assert.deepEqual(errors,[]);
      assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
      await context.close();
    }

    if (bundle && +version.split('.')[1]>=89) {
      const {page,context}=await open({viewport:{width:375,height:812}});
      const query=page.locator('#help-query89');
      await query.fill('Diagramm');
      await query.fill('ZIP');
      const result=page.locator('#help-results89 a[href="#geraetewechsel"]');
      await result.click();
      assert(await page.locator('#geraetewechsel').evaluate(e=>e.open));
      await query.fill('Bildfluss');
      assert.equal(await result.count(),0);
      assert.equal(await page.locator('#help-results89 a').first().getAttribute('href'),'#bildfluss');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await context.close();
    }
    if (bundle) {
      const {page,context} = await open({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      await page.locator('.stage-demo').scrollIntoViewIfNeeded();
      assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
      await page.locator('[data-portal-demo-nav]').click();
      const frame = page.frameLocator('.portal-preview-screen iframe');
      await frame.locator('#at-rail [data-at="writer"]').waitFor({timeout:30000});
      await frame.locator('body[data-active-workspace=slides] #slides-stage .slide-object:visible').first().waitFor();
      await page.locator('[data-example=slides][aria-pressed=true]').waitFor();
      assert.equal(await frame.locator('#at-search').isVisible(),false);
      for (const [area,selector] of [['slides','#slides-stage .slide-object'],['references','#refs-form'],['data','#data-workspace .data-grid-cell'],['writer','#writer-workspace .ProseMirror']]) {
        await page.locator('[data-example='+area+']').click();
        await frame.locator('body[data-active-workspace='+area+'] '+selector+':visible').first().waitFor();
        await page.locator('[data-example='+area+'][aria-pressed=true]').waitFor();
      }
      await context.close();
      console.log('Checked isolated release preview and all four samples in Toolkit '+version);
    }

    {
      const {page,context}=await open({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
      const title=page.locator('#toolkit-title em');
      assert.deepEqual(await title.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundImage]),['rgb(251, 12, 127)','none']);
      for(const area of ['writer','slides','references','data']) {
        const button=page.locator('[data-cover='+area+']');
        await button.tap();
        await page.locator('[data-cover='+area+'][aria-pressed=true]').waitFor();
        assert.equal(await page.locator('.stage-demo img').evaluate(img=>img.src),new URL(await button.getAttribute('data-cover-src'),origin).href);
        assert.equal(await page.locator('.stage-demo img').evaluate(img=>img.getAnimations().length),0);
      }
      // Rapid selection must never display a stale decode or load the full editor.
      await page.evaluate(()=>['slides','writer','references'].forEach(area=>document.querySelector('[data-cover='+area+']').click()));
      await page.locator('[data-cover=references][aria-pressed=true]').waitFor();
      assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
      if(bundle) {
        await page.locator('.stage-demo').tap();
        await page.locator('[data-example=references][aria-pressed=true]').waitFor({timeout:30000});
        await page.locator('.spotlight-back:visible').click();
        await page.locator('[data-cover=data]').tap();
        await page.locator('[data-cover=data][aria-pressed=true]').waitFor();
        await page.locator('.stage-demo').tap();
        await page.locator('[data-example=data][aria-pressed=true]').waitFor();
      }
      await context.close();
    }

    if (bundle) {
      const {page,context}=await open({viewport:{width:1280,height:840},reducedMotion:'reduce'});
      const finder=page.locator('#werkzeuge');
      await finder.locator('input[type=search]').fill('Projektbudget');
      await finder.locator('.store-shelf a[href*="#app=data"]').click();
      await finder.locator('dialog[open] iframe[data-area=data]:not([aria-busy])').waitFor({timeout:35000});
      assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
      await page.keyboard.press('Escape');
      await finder.locator('dialog').waitFor({state:'hidden'});
      assert.equal(await finder.locator('input[type=search]').inputValue(),'Projektbudget');
      await page.goto(origin+'/toolkit/apps/');
      assert.equal(await page.locator('.product-story,[data-tour-app]').count(),0);
      await page.locator('#werkzeuge input[type=search]').fill('Quellen zitieren');
      await page.locator('#werkzeuge a[href*="#app=references"]').click();
      await page.locator('dialog[open] iframe[data-area=references]:not([aria-busy])').waitFor({timeout:35000});
      await page.keyboard.press('Escape');
      await page.locator('dialog').waitFor({state:'hidden'});
      await page.goto(origin+'/toolkit/rundgang/');
      assert.equal(await page.locator('section.product-story [data-tour-app]').count(),4);
      const host=page.locator('#vorschau .portal-preview-screen iframe');
      assert.equal(await host.getAttribute('src'),null);
      for (const [area,asset] of [['data','data'],['writer','write'],['slides','present'],['references','references']]) {
        await page.locator('[data-tour-app='+area+']').click();
        await page.waitForURL(origin+'/toolkit/rundgang/#vorschau');
        assert.equal(await page.locator('dialog[open]').count(),0);
        await page.locator('#vorschau [data-example='+area+'][aria-pressed=true]').waitFor({timeout:30000});
        assert(await host.isVisible());
        await page.frameLocator('#vorschau .portal-preview-screen iframe')
          .locator('body[data-active-workspace='+area+']').waitFor();
        await page.locator('.spotlight-back:visible').click();
        await page.waitForURL(origin+'/toolkit/rundgang/#tour-'+asset);
      }
      await context.close();
    }

    if(bundle && process.env.KULINNA_ALL_DEMOS==='1') {
      const waits = {
        boards:'.boards70:not([inert]) [data-b="name"]', notes:'.kt-notes70 textarea', flow:'.kt-flow73 [name="text"]',
        documents: '#home-workspace[data-docs-explorer] #docs-back', home: '#home-workspace #docs-template', writer: '#writer-workspace .writer-document.ProseMirror',
        slides: '#slides-stage .slide-object', data: '#data-workspace .data-grid-cell:not(.data-current-cell)',
        pdf: '#pdf-viewer canvas', text: '#text-workspace .cm-content', references: '#refs-form',
        design: '#design-viewport', motion: '#motion-viewport', invoice: '#invoice-editor .invoice-editorial-paper text',
      };

      const {page,context}=await open({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      for(const {area} of captures){
        await page.locator('.store-shelf [href*="#app='+area+'"]').click();
        const host=page.locator('dialog[open] .demo-screen iframe');
        await page.locator('dialog[open] .demo-screen iframe:not([aria-busy])').waitFor({timeout:35000});
        assert.equal(await host.getAttribute('sandbox'),'allow-scripts allow-forms');
        const app=page.frameLocator('dialog[open] .demo-screen iframe');
        await app.locator(waits[area]+':visible').first().waitFor();
        if(area==='boards')assert.equal(await app.locator('[data-card]').count(),3);
        if(area==='notes'){
          await app.locator('.kt-notes70 textarea').fill('Testnotiz');
          assert.equal(await app.locator('.kt-notes70 textarea').inputValue(),'Testnotiz');
        }
        await page.locator('dialog form button').click();
        await host.waitFor({state:'detached'});
        console.log('Demo ready: '+area);
      }
      await context.close();
    }

    // Exercise the standalone bundle behind the real portal link on an isolated origin.
    // Opt in with KULINNA_WRITE_EXPORT=1 when jszip and a release HTML file are available.
    if (process.env.KULINNA_WRITE_EXPORT==='1') {
      assert(bundle,'KULINNA_PREVIEW_HTML must point to a complete Toolkit release');
      const {page,context}=await open({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      await page.route(origin+'/toolkit/studio/',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:bundle}));
      await page.keyboard.press('Tab');
      assert(await page.locator('.portal-skip').evaluate(link=>link===document.activeElement));
      await page.keyboard.press('Enter');
      const search=page.getByRole('searchbox');
      await search.fill('Aktenvermerk schreiben');
      await search.press('Enter');
      await page.waitForURL('**/studio/#app=writer&editor=1');
      const editor=page.locator('#writer-workspace .ProseMirror:visible').first();
      await editor.waitFor();
      const skip=page.getByText('Alles überspringen',{exact:true});
      if(await skip.isVisible()) await skip.click();
      await editor.click();
      const text='Vermerk zur Sitzung am Freitag\nVorlage für die Abteilungsleitung';
      await page.keyboard.insertText(text);
      await page.keyboard.press('Control+s');
      await page.locator('input[name=title]:visible').fill('Vermerk-Sitzung');
      await page.locator('select[name=format]:visible').selectOption({label:'Word-Dokument (.docx)'});
      await page.locator('select[name=destination]:visible').selectOption('browser');
      const [file]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Speichern',exact:true}).click()]);
      assert.equal(file.suggestedFilename(),'Vermerk-Sitzung.docx');
      const docx=await require('jszip').loadAsync(await readFile(await file.path()));
      const xml=await docx.file('word/document.xml').async('text');
      for(const line of text.split('\n')) assert(xml.includes(line));
      await context.close();
      console.log('Verified Write export and both paragraphs in the downloaded DOCX.');
    }
    const teamFixture = {
      device:'0123456789abcdef'.repeat(4),projects:2,updated:Date.now(),
      grants:['read','edit'].map((role,i)=>({
        role,device:String(i+1).repeat(64),id:'ef58845a-a554-4b14-a1db-d240c61100f'+i,
        project:'3dd875d7-deb7-4ee9-9898-c4e2f09b523'+i,
      })),
    };
    if (team) {
      const {page,context}=await open({viewport:{width:1280,height:850}});
      await page.addInitScript(data=>{
        localStorage.setItem('kt-team74-status',JSON.stringify(data));
        window.teamReads=0;
        const read = Storage.prototype.getItem;
        Storage.prototype.getItem=function(key){
          if(key==='kt-team74-status') window.teamReads++;
          return read.call(this,key);
        };
      },teamFixture);
      await page.reload();
      await page.goto(origin+'/#team');
      const section=page.locator('#team');
      const read=section.locator('[data-team-read]');
      const rows=section.locator('li');
      const status=section.getByRole('status');
      await read.waitFor();
      await read.evaluate(button=>button.click());
      assert.equal(await page.evaluate(()=>window.teamReads),0);
      assert.equal(await rows.count(),0);
      const requests=[];
      page.on('request',req=>requests.push(req.url()));
      await read.press('Enter');
      assert.equal(await page.evaluate(()=>window.teamReads),1);
      assert.match(await status.textContent(),/2 Projekte · 2 aktive Freigaben/);
      assert.deepEqual(await rows.locator('strong').allTextContents(),['Lesen','Bearbeiten']);
      for(const [i,grant] of teamFixture.grants.entries()) {
        assert.equal(await rows.nth(i).locator('a').getAttribute('href'),'/toolkit/studio/#app=team&id='+grant.project);
        assert.equal((await rows.nth(i).locator('code').textContent()).replaceAll(' ',''),grant.device);
        assert((await rows.nth(i).innerText()).includes(grant.id));
      }
      if(process.env.KULINNA_TEAM_SCREENSHOT) await section.screenshot({path:process.env.KULINNA_TEAM_SCREENSHOT+'desktop.png'});
      await section.locator('[data-team-hide]').click();
      assert.equal(await rows.count(),0);
      assert.equal(await section.locator('code').textContent(),'');
      const write = data=>page.evaluate(value=>localStorage.setItem('kt-team74-status',JSON.stringify(value)),data);
      await write({...teamFixture,grants:teamFixture.grants.slice(1)});
      await read.click();
      assert.equal(await rows.count(),1);
      assert.equal(await rows.locator('strong').textContent(),'Bearbeiten');
      for(const bad of [{project:'javascript:alert(1)'},{role:'owner'},{device:'<img>'},{id:null}]) {
        await write({...teamFixture,grants:[{...teamFixture.grants[0],...bad}]});
        await read.click();
        assert.equal(await rows.count(),0);
        assert.match(await status.textContent(),/unvollständig/);
      }
      await page.evaluate(()=>localStorage.removeItem('kt-team74-status'));
      await read.click();
      assert.match(await status.textContent(),/Noch kein/);
      await page.evaluate(()=>{Storage.prototype.getItem=()=>{throw new Error('blocked')}});
      await read.click();
      assert.match(await status.textContent(),/blockiert/);
      assert.deepEqual(requests.filter(url=>!url.startsWith(origin+'/assets/')),[]);
      await context.close();
    }
    async function openLesson(page, selector) {
      await page.goto(origin+'/#beispiele');
      const row = page.locator('.portal-lesson').filter({has:page.locator(selector)});
      const summary = row.locator(':scope > summary');
      assert(!await row.evaluate(el=>el.open));
      await summary.click();
      assert(await page.locator(selector).isVisible());
    }
    const finderPage = await open({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    if (flow) {
      const page = finderPage.page;
      await openLesson(page, '.portal-flow');
      const lab = page.locator('.portal-flow');
      const input = lab.locator('textarea');
      const preview = lab.locator('[data-flow-preview]');
      const run = lab.locator('[data-flow-run]');
      const download = lab.locator('a[download]');
      await input.fill(' Mira\nTom\n\nMira\n<svg>');
      assert(await run.isHidden());
      await preview.click();
      assert.equal(await lab.locator('pre').textContent(),'Mira\nTom\n<svg>');
      assert.equal(await lab.locator('pre svg').count(),0);
      assert(await download.isHidden());
      await run.click();
      assert.equal(await download.getAttribute('download'),'Helferliste.txt');
      await input.fill('Lea');
      assert(await download.isHidden());
      assert.equal(await download.getAttribute('href'),null);
      await lab.locator('[data-recipe=json]').click();
      await input.fill('A,A\n1,2');
      await preview.click();
      assert(await run.isHidden());
      await lab.locator('[data-flow-reset]').click();
      await preview.click();
      await run.click();
      const [file] = await Promise.all([page.waitForEvent('download'),download.click()]);
      assert.equal(file.suggestedFilename(),'Schichten.json');
      assert.equal(JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8'))[0].Name,'Mira');
      if(process.env.KULINNA_FLOW_SCREENSHOT) await lab.screenshot({path:process.env.KULINNA_FLOW_SCREENSHOT+'desktop.png'});
      await lab.locator('[data-recipe=list]').click();
      assert.equal(await input.inputValue(),'Lea');
    }
    if (gallery) {
      const page = finderPage.page;
      await openLesson(page, '.portal-gallery');
      const player = page.locator('.portal-gallery');
      const screen = player.locator('canvas');
      const slider = player.getByRole('slider');
      const play = player.locator('[data-play]');
      const mediaCount = ()=>page.evaluate(()=>performance.getEntriesByType('resource').filter(entry=>entry.name.includes('-ebenen.svg')).length);
      assert.equal(await mediaCount(),0);
      assert(await player.locator('[data-stills]').isChecked());
      for (const [index,scene] of ['abendfahrt','takt','lageplan'].entries()) {
        await player.locator('[data-scene='+scene+']').click();
        await player.locator('img').evaluate(img=>img.decode());
        assert.equal(await mediaCount(),index);
        await play.click();
        await screen.waitFor();
        assert.equal(await slider.inputValue(),'1000');
        const prior = await screen.evaluate(canvas=>canvas.toDataURL());
        await slider.press('ArrowRight');
        assert.equal(await slider.inputValue(),'2000');
        assert.notEqual(await screen.evaluate(canvas=>canvas.toDataURL()),prior);
        assert.equal(await mediaCount(),index+1);
        if (process.env.KULINNA_GALLERY_SCREENSHOT) await player.screenshot({path:process.env.KULINNA_GALLERY_SCREENSHOT+scene+'.png'});
      }
      await page.emulateMedia({reducedMotion:'no-preference'});
      await player.locator('select').selectOption('2');
      await player.locator('[data-rewind]').click();
      await play.click();
      await page.waitForFunction(()=>+document.querySelector('.portal-timeline input').value>=100);
      await play.click();
      assert.equal(await play.getAttribute('data-playing'),'false');
      await slider.press('End');
      assert.equal(await slider.inputValue(),'6000');
      await play.click();
      await page.emulateMedia({reducedMotion:'reduce'});
      await player.getByRole('button',{name:'Nächstes Bild'}).waitFor();
      assert.equal(await play.getAttribute('data-playing'),'false');
      assert.equal(await mediaCount(),3);
    }
    if (research) {
      await openLesson(finderPage.page, '.portal-research');
      const guide = finderPage.page.locator('.portal-research');
      assert.equal(await guide.locator('.portal-papers li').count(),3);
      if (process.env.KULINNA_GUIDE_SCREENSHOT) await guide.screenshot({path:process.env.KULINNA_GUIDE_SCREENSHOT});
      const [download] = await Promise.all([finderPage.page.waitForEvent('download'),guide.locator('[data-library]').click()]);
      assert.equal(download.suggestedFilename(),'Lernforschung.ris');
      const ris = await readFile(await download.path(),'utf8');
      assert.equal((ris.match(/^TY  - JOUR/gm)??[]).length,3);
      await guide.locator('[data-study-next]').click();
      assert(await guide.locator('#paper-step-1').isVisible());
      await guide.locator('[data-study-next]').click();
      await guide.getByRole('combobox').selectOption('1');
      assert.match(await guide.locator('.portal-paraphrase:visible').innerText(),/Karpicke & Blunt, 2011/);
      await guide.locator('[data-study-next]').click();
      assert(await guide.locator('[data-study-next]').isDisabled());
      await guide.locator('[data-study-back]').click();
      assert.equal(await guide.getByRole('combobox').inputValue(),'1');
      await guide.locator('nav button').first().click();
      assert(await guide.locator('[data-study-back]').isDisabled());
    }
    await openLesson(finderPage.page, '.portal-chart');
    const chart = finderPage.page.locator('.portal-chart');
    const sold = chart.locator('[data-chart-total]');
    const state = chart.getByRole('combobox');
    const friday = chart.getByRole('spinbutton',{name:'Freitag',exact:true});
    const accept = chart.getByRole('button',{name:'Werte übernehmen'});
    assert.equal(await sold.innerText(),'390');
    await friday.fill('150');
    assert.equal(await sold.innerText(),'420');
    assert.equal(await chart.locator('li i').first().evaluate(bar=>bar.style.width),'75%');
    await state.selectOption('confirm');
    await friday.fill('300');
    assert.match(await chart.getByRole('status').innerText(),/0 bis 200/);
    assert(await accept.isDisabled());
    await friday.fill('100');
    assert.equal(await sold.innerText(),'420');
    await accept.click();
    assert.equal(await sold.innerText(),'370');
    await state.selectOption('frozen');
    await friday.fill('1');
    assert.equal(await sold.innerText(),'370');
    await state.selectOption('independent');
    await chart.getByRole('spinbutton',{name:'Kopie Freitag'}).fill('200');
    assert.equal(await sold.innerText(),'470');
    assert.equal(await friday.inputValue(),'1');
    await state.selectOption('live');
    assert.equal(await sold.innerText(),'271');
    await chart.getByRole('button',{name:'Zurücksetzen'}).click();
    assert.equal(await sold.innerText(),'390');
    if (process.env.KULINNA_CHART_SCREENSHOT) await chart.screenshot({path:process.env.KULINNA_CHART_SCREENSHOT});
    await openLesson(finderPage.page, '.portal-brand-lab');
    const lab = finderPage.page.locator('.portal-brand-lab');
    await lab.locator('[name=category]').selectOption('Büro');
    assert.equal(await lab.locator('[name=template] option').count(),1);
    assert.deepEqual(await lab.locator('.portal-print strong').allTextContents(),['Jahrestreffen','Jahrestreffen']);
    await lab.locator('[name=accent]').fill('#ff0088');
    await lab.locator('[name=font]').selectOption('Georgia');
    const beforeAfter = await lab.locator('.portal-print strong').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).color));
    assert.deepEqual(beforeAfter,['rgb(32, 70, 133)','rgb(255, 0, 136)']);
    const brandLink = await lab.locator('[data-brand-editor]').getAttribute('href');
    const profile = JSON.parse(new URLSearchParams(brandLink.split('#')[1]).get('brand'));
    assert.equal(profile.font,'Georgia');
    assert.equal(profile.accent,'#ff0088');
    if (process.env.KULINNA_BRAND_SCREENSHOT) await lab.screenshot({path:process.env.KULINNA_BRAND_SCREENSHOT});
    await lab.getByRole('button',{name:'Zurücksetzen'}).click();
    await lab.locator('[name=template] option').nth(3).waitFor({state:'attached'});
    assert.equal(await lab.locator('[name=template] option').count(),4);
    await finderPage.page.goto(origin+'/#werkzeuge');
    const finder = finderPage.page.locator('.portal-finder');
    const query = finder.getByRole('searchbox');
    const results = finder.locator('li:visible a');
    const screenshot = process.env.KULINNA_FINDER_SCREENSHOT;
    if (screenshot) await finderPage.page.screenshot({path:screenshot});
    assert.equal(await results.count(),forms ? 15 : flow ? 14 : planning ? 13 : 11);
    if (planning) {
      await openLesson(finderPage.page, '.portal-plan');
      const plan = finderPage.page.locator('.portal-plan');
      const cards = plan.locator('li');
      const entry = plan.getByRole('textbox',{name:'Neue Aufgabe'});
      assert.equal(await cards.count(),3);
      await entry.fill('Licht testen');
      await entry.press('Enter');
      const card = cards.filter({hasText:'Licht testen'});
      await card.locator('select').selectOption('1');
      assert.equal(await plan.locator('[data-stage="1"] li').count(),2);
      await plan.scrollIntoViewIfNeeded();
      const from = await card.locator('span').boundingBox();
      const to = await plan.locator('[data-stage="2"] h3').boundingBox();
      const mouse = finderPage.page.mouse;
      await mouse.move(from.x+10,from.y+10);
      await mouse.down();
      await mouse.move(to.x+20,to.y+10,{steps:20});
      await mouse.up();
      assert.equal(await plan.locator('[data-stage="2"] li').count(),2);
      await card.locator('button').click();
      assert.equal(await cards.count(),3);
      await plan.locator('textarea').fill('Heute um 14 Uhr die Kabel prüfen');
      await plan.locator('[data-plan-copy]').click();
      assert.equal(await plan.locator('[data-stage="0"] li').count(),2);
      assert.equal(await cards.filter({hasText:'die Kabel prüfen'}).count(),1);
      await plan.locator('[data-plan-reset]').click();
      assert.equal(await cards.count(),3);
      if (process.env.KULINNA_PLAN_SCREENSHOT) await plan.screenshot({path:process.env.KULINNA_PLAN_SCREENSHOT});
      await finderPage.page.goto(origin+'/#werkzeuge');
      for (const [term,app] of [['mindmap','boards'],['Schnellnotiz','notes'],...(flow ? [['Stapelverarbeitung','flow']] : []),...(forms ? [['Fragebogen','forms']] : [])]) {
        await query.fill(term);
        assert.equal(await results.count(),1);
        assert.equal(await results.first().getAttribute('href'),'/toolkit/studio/#app='+app);
        if (realPlanning && app !== 'forms') {
          await results.first().click();
          await finder.locator('dialog[open] img').evaluate(img=>img.decode());
          assert.ok((await finder.locator('dialog img').getAttribute('src')).includes('/apps/'+app+'.webp'));
          await finderPage.page.keyboard.press('Escape');
        } else assert(await finder.locator('[data-preview-project='+app+']').isVisible());
        await query.press('Escape');
      }
    }
    const picture = finder.locator('dialog img');
    const displayed = captures.filter(({area}) => area === 'flow' ? flow : ['boards','notes'].includes(area) ? planning : true);
    for (const [index, app] of displayed.entries()) {
      const item=results.nth(index);
      await item.click();
      await finder.getByRole('dialog').waitFor();
      assert.equal(await finder.locator('.shot-footer a').evaluate(a=>a.href),await item.evaluate(a=>a.href));
      assert.ok((await picture.getAttribute('src')).includes('/apps/'+app.asset+'.webp'));
      await picture.evaluate(img => img.decode());
      await finderPage.page.keyboard.press('Escape');
      await finder.getByRole('dialog').waitFor({state:'hidden'});
    }
    await query.focus();
    assert.equal(await query.evaluate(input => getComputedStyle(input).outlineStyle),'none');
    for (const term of ['writing','schreiben','schrieben']) {
      await query.fill(term);
      assert.deepEqual(await results.locator('strong').allTextContents(),['Write','Code','Rechnungen']);
    }
    await query.fill('präsentation');
    assert.equal(await results.count(),1);
    await query.press('ArrowDown');
    assert.equal(await finderPage.page.evaluate(() => document.activeElement.hash),'#app=slides&editor=1');
    await finderPage.page.keyboard.press('Escape');
    assert.equal(await query.inputValue(),'');
    await query.fill('zzzz');
    assert.match(await finder.getByRole('status').innerText(),/Kein Treffer/);
    await finder.getByRole('button',{name:'Suche zurücksetzen'}).click();
    assert.equal(await results.count(),forms ? 15 : flow ? 14 : planning ? 13 : 11);
    for(const [term,app] of [['Aktenvermerk schreiben','Write'],['Lernzettel','Write'],['Quellenangabe','References'],['Haushaltsplan','Data']]) {
      await query.fill(term);
      assert.deepEqual(await results.locator('strong').allTextContents(),[app]);
    }
    await query.fill('Brief schreiben');
    assert.equal(await results.count(),1);
    await query.press('Enter');
    await finderPage.page.waitForURL('**/studio/#app=writer&editor=1');
    await finderPage.context.close();

    const mobile = await open({viewport:{width:390,height:844},hasTouch:true,colorScheme:'dark',reducedMotion:'reduce'});
    if (team) {
      await mobile.page.goto(origin+'/#team');
      const section = mobile.page.locator('#team');
      await mobile.page.evaluate(value=>localStorage.setItem('kt-team74-status',JSON.stringify(value)),teamFixture);
      await section.locator('[data-team-read]').tap();
      assert(await section.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if(process.env.KULINNA_TEAM_SCREENSHOT) await section.screenshot({path:process.env.KULINNA_TEAM_SCREENSHOT+'mobile.png'});
      await section.locator('[data-team-hide]').tap();
    }
    if (flow) {
      await openLesson(mobile.page, '.portal-flow');
      const lab = mobile.page.locator('.portal-flow');
      await lab.locator('[data-flow-preview]').tap();
      await lab.locator('[data-flow-run]').tap();
      assert(await lab.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if(process.env.KULINNA_FLOW_SCREENSHOT) await lab.screenshot({path:process.env.KULINNA_FLOW_SCREENSHOT+'mobile.png'});
    }
    if (gallery) {
      await openLesson(mobile.page, '.portal-gallery');
      const player = mobile.page.locator('.portal-gallery');
      await player.locator('[data-scene=takt]').tap();
      await player.locator('[data-play]').tap();
      await player.locator('canvas').waitFor();
      assert(await player.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if (process.env.KULINNA_GALLERY_SCREENSHOT) await player.screenshot({path:process.env.KULINNA_GALLERY_SCREENSHOT+'mobile.png'});
    }
    if (planning) {
      await openLesson(mobile.page, '.portal-plan');
      const plan = mobile.page.locator('.portal-plan');
      await plan.locator('[data-plan-copy]').tap();
      assert.equal(await plan.locator('li').count(),4);
      assert(await plan.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if (process.env.KULINNA_PLAN_SCREENSHOT) await plan.screenshot({path:process.env.KULINNA_PLAN_SCREENSHOT+'.mobile.png'});
    }
    if (research) {
      await openLesson(mobile.page, '.portal-research');
      const guide = mobile.page.locator('.portal-research');
      await guide.locator('summary').first().tap();
      await guide.locator('summary').last().tap();
      assert(await guide.locator('table').isVisible());
      assert(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if (process.env.KULINNA_GUIDE_SCREENSHOT) await guide.screenshot({path:process.env.KULINNA_GUIDE_SCREENSHOT+'.mobile.png'});
    }
    await openLesson(mobile.page, '.portal-chart');
    const narrowChart = mobile.page.locator('.portal-chart');
    await narrowChart.getByRole('combobox').selectOption('independent');
    assert(await narrowChart.evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (process.env.KULINNA_CHART_SCREENSHOT) await narrowChart.screenshot({path:process.env.KULINNA_CHART_SCREENSHOT+'.mobile.png'});
    await mobile.page.goto(origin+'/#werkzeuge');
    if (screenshot) await mobile.page.screenshot({path:screenshot+'.mobile.png'});
    await mobile.page.locator('#finder-results [data-image*="/apps/write.webp"] a').tap();
    const modal = mobile.page.getByRole('dialog');
    await modal.waitFor();
    assert.match(await modal.locator('img').getAttribute('src'),/write.webp/);
    await modal.getByRole('button').tap();
    for (const {asset} of displayed.slice(portalApps.length)) {
      await mobile.page.locator('#planning-apps [data-image*="/apps/'+asset+'.webp"] a').tap();
      await modal.waitFor();
      assert.ok((await modal.locator('img').getAttribute('src')).includes('/apps/'+asset+'.webp'));
      await modal.locator('img').evaluate(img=>img.decode());
      await modal.getByRole('button').tap();
    }
    assert(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.context.close();

    const check = await open({viewport:{width:320,height:680},reducedMotion:'reduce'});
    for(const path of ['/','/toolkit/updates/']) {
      const page = check.page;
      if(path!=='/') await page.goto(origin+path);
      if(starterHelp) {
        const help=page.locator('#starthilfe summary');
        await help.press('Enter');
        assert(await page.locator('#starthilfe p').first().isVisible());
      }
      for(const width of [320,375,640,768,1024,1440]) {
        await page.setViewportSize({width,height:720});
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow at '+width);
      }
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[]);
    }
    await check.page.goto(origin+'/#diagramm');
    await check.page.locator('.portal-chart:visible').waitFor();
    await check.page.goto(origin+'/#hilfe');
    await check.page.locator('[data-brand-nav]').click();
    await check.page.locator('.portal-brand-lab:visible').waitFor();
    await check.context.close();
    const staticPage = await open({javaScriptEnabled:false,viewport:{width:320,height:844}});
    assert.equal(await staticPage.page.locator('#finder-results a').count(),11);
    if (gallery) await openLesson(staticPage.page,'.portal-gallery');
    if (research) await openLesson(staticPage.page,'.portal-research');
    if (gallery) assert.equal(await staticPage.page.locator('.portal-gallery nav a:visible').count(),3);
    if (research) assert.equal(await staticPage.page.locator('.portal-study section:visible').count(),4);
    await staticPage.context.close();
    assert.deepEqual(errors,[]);
    console.log('Checked '+displayed.length+' click previews, keyboard and touch, writing tags and static links.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
