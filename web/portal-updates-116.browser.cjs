// Run after web/build.mjs and web/portal-build.mjs with playwright-core on NODE_PATH.
// To replay a staged release pass its local manifest as KULINNA_MANIFEST_116.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const origin='https://tools.kulinna.art';
const version='0.116.0';
const hash='b'.repeat(64);
const sources=['0.89.1',...Array.from({length:35},(_,i)=>'0.'+(81+i)+'.0')];
const fixture={version,bridge:5,htmlSize:8901001,fullSize:2236123,htmlSha:hash,fullSha:hash,
  patches:sources.map((from,i)=>({from,sha:hash,baseSha:hash,size:8730+i*1293}))};

async function run(){
  const {default:worker}=await import('./portal-worker.mjs');
  const out=process.argv[2];
  if(out) await fs.mkdir(out,{recursive:true});
  const release=process.env.KULINNA_MANIFEST_116?JSON.parse(await fs.readFile(process.env.KULINNA_MANIFEST_116,'utf8')):fixture;
  let manifest=release,lookups=0,channel=version,browserVersion='0.115.0';
  const env={
    TOOLS_ORIGIN:{fetch(request){
      const windows=new URL(request.url).pathname.endsWith('/windows.json');
      return Response.json({version:windows?channel:browserVersion});
    }},
    KT_COMPONENTS:{getWithMetadata(key){
      assert.equal(key,'component:v'+channel+':manifest.json');
      lookups++;
      return {value:manifest?new Blob([JSON.stringify(manifest)]).stream():null};
    }}
  };
  const pageUrl=origin+'/toolkit/updates/';
  const get=()=>worker.fetch(new Request(pageUrl),env,{});
  const html=await (await get()).text();
  assert.equal(lookups,1);
  assert.match(html,/v0\.116\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(html,/Signatur · Nicht signiert/);
  assert.match(html,/Bridge 5 · 36 Versionen ab 0.81/);
  assert.match(html,/Ersatzpaket/);
  assert.match(html,/0\.66\.0/);
  assert.match(html,/href="#updatewege116"/);
  for (const bad of [null,{...release,bridge:4},{...release,fullSha:'bad'},
    {...release,version:'0.115.0'},{...release,nativeSetup:{}},
    {...release,patches:release.patches.slice(1)},
    {...release,patches:[release.patches[1],...release.patches.slice(1)]}]) {
    manifest=bad;
    const fallback=await (await get()).text();
    assert.match(fallback,/nicht vollständig prüfbar/);
    assert.doesNotMatch(fallback,/data-from116|36 Versionen/);
    assert.match(fallback,/Setup\.exe/);
  }
  channel='0.115.0';
  browserVersion=version;
  manifest={...fixture,version:channel,patches:fixture.patches.filter(p=>p.from!==channel)};
  const staged=await (await get()).text();
  assert.match(staged,/Bridge 5.*35 Versionen ab 0\.81/);
  assert.doesNotMatch(staged,/data-from116|href="#updatewege116"|v0\.116\.0\/Kulinna/);
  channel=version;
  manifest=release;
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const [width,js] of [[320,true],[390,true],[768,true],[1440,true],[320,false]]) {
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:width<500,javaScriptEnabled:js});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await worker.fetch(new Request(url),env,{});
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      const reads=lookups;
      await page.goto(pageUrl+'#updatewege116');
      const demo=page.locator('#updatewege116');
      const source=demo.locator('[data-from116]');
      const host=demo.locator('[data-host116]');
      const result=demo.locator('[data-result116]');
      const rows=demo.locator('tbody tr');
      const checkLayout=async()=>assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      assert.equal(await rows.count(),sources.length);
      assert.equal(await rows.first().locator('th').textContent(),'0.115.0');
      await checkLayout();
      if (js) {
        await source.waitFor();
        assert.match(await result.innerText(),/Falls .*Bridge 5/);
        await host.selectOption('supported');
        for(const patch of width===1440?release.patches:[release.patches[0]]){
          await source.selectOption(patch.from);
          const shown=await result.innerText();
          assert(shown.includes('Von '+patch.from+' auf '+version));
          assert(shown.includes(patch.size.toLocaleString('de-DE')+' Byte'));
        }
        await source.selectOption('0.89.1');
        if(out) await demo.screenshot({path:path.join(out,'updates-'+width+'.png')});
        await host.selectOption('older');
        assert.match(await result.innerText(),/nicht freigegeben/);
        await source.selectOption('current');
        assert.match(await result.innerText(),/ist aktuell/);
        await source.selectOption('earlier');
        assert.match(await result.innerText(),/kein direkter Patch/);
      } else assert(await source.isHidden());
      await demo.locator('summary').first().click();
      assert(await rows.first().isVisible());
      await checkLayout();
      assert.equal(lookups,reads+1);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
