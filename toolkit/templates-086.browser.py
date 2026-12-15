"""Generate every catalogue entry, verify its metadata and inspect slide cues."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

html=Path(sys.argv[1]).read_text().replace('var VY=Iqe(', 'window.templates86=DV;var VY=Iqe(')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    page=browser.new_page()
    page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url=='https://tools.kulinna.art/' else r.abort())
    page.goto('https://tools.kulinna.art/')
    counts=page.evaluate("""async()=>{
      const ids=new Set();
      let slides=0,animated=0;
      for(const [k,v] of Object.entries(templates86))for(const rec of v){
        const file=await rec.create(null);
        if(!file.size||!rec.title.trim()||!rec.description.trim()||ids.has(rec.id))throw Error(rec.id);
        ids.add(rec.id);
        if(k!=='slides')continue;
        const {deck}=JSON.parse(await file.text());
        if(!deck.slides.length)throw Error(rec.id);
        for(const slide of deck.slides){
          slides++;
          if(slide.objects.some(o=>o.entrance.preset!=='none'))animated++;
        }
      }
      return {templates:ids.size,slides,animated};
    }""")
    print(counts)
    assert counts['templates']>=42 and counts['animated']>0
    browser.close()
