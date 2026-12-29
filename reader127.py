"""Use only in a GitHub-hosted sandbox with dedicated NVDA, no user apps or profile."""
import sys,os,time,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted'
tmp=Path(os.environ['RUNNER_TEMP'])
nvda=tmp/'nvda'/'nvda.exe'
profile=tmp/'nvda'/'userConfig'
profile.mkdir(exist_ok=True)
(profile/'nvda.ini').write_text('[general]\nlanguage = de\nshowWelcomeDialogAtStartup = False\n[update]\nautoCheck = False\nstartupNotification = False\n',encoding='utf-8')
log=tmp/'synthetic-127.log'
proc=subprocess.Popen([str(nvda),'-m','--disable-addons','-l','10','-f',str(log)])
try:
    time.sleep(10)
    if proc.poll() is not None:raise RuntimeError('No NVDA process: '+str(proc.returncode))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=False,args=['--force-renderer-accessibility','--no-default-browser-check','--disable-features=Translate'])
        page=browser.new_page(viewport={'width':1340,'height':810})
        html=Path('release.html').read_text(encoding="utf-8")
        url='https://tools.kulinna.art/toolkit/studio/'
        page.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
        page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        page.goto(url,timeout=90000)
        page.wait_for_selector('#at-explorer')
        page.bring_to_front()
        page.wait_for_timeout(4800)
        start=log.stat().st_size
        page.keyboard.press('Control+Shift+P')
        page.wait_for_timeout(4200)
        page.keyboard.press('Alt+9')
        page.wait_for_timeout(3600)
        page.locator('#command-query').fill('Bedienung prüfen')
        page.wait_for_timeout(4000)
        page.keyboard.press('Enter')
        page.wait_for_timeout(4200)
        page.keyboard.press('F6')
        page.wait_for_timeout(3300)
        assert page.evaluate('document.activeElement.textContent.trim()')=='Erneut prüfen'
        with log.open('rb') as f:
            f.seek(start)
            spoken=[x for x in f.read().decode("utf-8","replace").splitlines() if 'Speaking ' in x]
        print('Speech messages',len(spoken))
        for token in ['Suchergebnisse','Einstellungen','Letzte Bearbeitungsstellen','Bedienung prüfen','Ein Treffer','Erneut prüfen','Bedienung prüfenDocuments']:
            print(token,sum(token in x for x in spoken))
        assert not any('Bedienung prüfenDocuments' in x for x in spoken)
        for token in ['Letzte Bearbeitungsstellen','Bedienung prüfen','Ein Treffer','Erneut prüfen']:
            assert any(token in x for x in spoken),token
        browser.close()
finally:
    if proc.poll() is None:proc.terminate()
