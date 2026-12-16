"""Portable settings test with isolated storage and synthetic data."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys,json
from urllib.parse import parse_qs
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    p.set_default_timeout(12000)
    p.on("dialog",lambda d:d.accept())
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(path=Path(sys.argv[1]),content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    p.goto(url,timeout=30000)
    p.locator('#kt-tour [data-tour=exit]').click()
    p.locator('#at-rail [data-go="toolkit-options"]').click()
    p.locator('#toolkit-pref-tab-account').click()
    p.evaluate("""()=>{
      localStorage.setItem('kulinna-keyboard-v1','{"save":"Mod+J"}');
      localStorage.setItem('kulinna.toolkit.personal-dictionary.v1.Kulinna','1');
      localStorage.setItem('kulinna.toolkit.editor-appearance','{"data":"dark"}');
      localStorage.setItem('toolkit.rulers86','{"writer":{"size":32,"snap":true,"show":true}}');
      localStorage.setItem('kulinna.toolkit.text-pairs.v1.text','["round","smartDouble"]');
      localStorage.setItem('kulinna.toolkit.status-bar.v1.writer.statistics','hide');
      localStorage.setItem('kulinna-toolkit.text.settings','{"wrap":false,"tabWidth":6,"mono":true}');
      localStorage.setItem('kulinna.account.session.1','synthetic-secret');
    }""")
    with p.expect_download() as save:
        p.locator('#settings88-export').click()
    data=save.value.path().read_bytes()
    obj=json.loads(data)
    assert obj['editors']['words']==['Kulinna'] and obj['editors']['keys']['save']=='Mod+J'
    assert b'synthetic-secret' not in data and b'folder86:' in data
    p.evaluate("localStorage.removeItem('kulinna-keyboard-v1')")
    def upload(data):
        p.locator('#settings88-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':data})
    upload(data)
    expect(p.locator('#settings88-status')).to_contain_text("Übernommen")
    assert p.evaluate("JSON.parse(localStorage.getItem('kulinna-keyboard-v1')).save")=="Mod+J"
    obj['settings']['apiKey']='attack'
    upload(json.dumps(obj).encode())
    expect(p.locator('#settings88-status')).to_contain_text("Ungültige")
    assert p.evaluate("localStorage.getItem('kulinna.account.session.1')")=='synthetic-secret'
    assert not errors,errors
    print('Portable settings, private dictionary, code, grid, folders, shortcut restore and invalid input OK')
    # Instrument account identity only. All network traffic stays mocked.
    html=Path(sys.argv[1]).read_text().replace('function toolkitCurrentAccountPolicy() {','function toolkitCurrentAccountPolicy() {if (window.myTestAccount)return {username:"A",toolkitApps:toolkitAccountAreas};')
    vals={}
    def api(r):
        if r.request.url==url:
            return r.fulfill(body=html,content_type='text/html; charset=utf-8')
        if r.request.url.endswith('account/preferences'):
            payload=json.loads(parse_qs(r.request.post_data)['changes'][0])
            print('requested',len(payload),list(payload))
            for key,entry in payload.items():vals[key]=dict(value=entry['value'],revision=1)
            return r.fulfill(json=dict(account='A',protocol=1,values=vals))
        return r.abort()
    p.unroute('**/*')
    p.route('**/*',api)
    p.goto(url,timeout=30000)
    if p.locator('#kt-tour [data-tour=exit]').is_visible(): p.locator('#kt-tour [data-tour=exit]').click()
    p.locator('#at-rail [data-go="toolkit-options"]').click()
    p.locator('#toolkit-pref-tab-account').click()
    p.evaluate("""()=>{
      localStorage.setItem('kulinna-keyboard-v1','{"save":"Mod+J"}');
      localStorage.setItem('kulinna.toolkit.personal-dictionary.v1.Kulinna','1');
      window.myTestAccount=true;
    }""")
    p.locator('#settings88-push').click()
    expect(p.locator('#settings88-status')).to_contain_text('im Konto gesichert')
    p.evaluate("localStorage.removeItem('kulinna-keyboard-v1')")
    p.locator('#settings88-pull').click()
    expect(p.locator('#settings88-status')).to_contain_text('Übernommen')
    assert p.evaluate("JSON.parse(localStorage.getItem('kulinna-keyboard-v1')).save")=="Mod+J"
    assert not errors,errors
    print("Mock signed-in push and pull OK")
