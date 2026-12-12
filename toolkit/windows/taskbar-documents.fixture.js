// Windows verifier opens two unsaved-free local text documents through the stock file input.
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    (async () => {
        const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
        const input = document.getElementById('file-input');
        const launch = new URLSearchParams(location.hash.slice(1));
        if (launch.has('documents-start')) {
            window.toolkitNativeHub?.('documents');
            window.chrome.webview.postMessage({type:'kulinna.open', workspace:'text', view:'overview', instance:crypto.randomUUID()});
            return;
        }
        if (launch.has('neu') && launch.get('neu') !== 'text') return;
        const detached = launch.has('detached');
        const files = detached ? [
            ['Taskbar-Second-Window.txt', 'The document in a detached Toolkit window.']
        ] : [
            ['Taskbar-Probe-First.txt', 'A visible first document.'],
            ['Taskbar-Probe-Second.txt', 'A distinctly different second document.']
        ];
        for (const [name,text] of files) {
            const source = new DataTransfer();
            source.items.add(new File([text], name, {type:'text/plain'}));
            input.files = source.files;
            input.dispatchEvent(new Event('change', {bubbles:true}));
            const list = document.getElementById('global-document-tabs');
            const findTab = () => [...list.querySelectorAll('button[role="tab"]')].find(item =>
                item.getAttribute('aria-label')?.split(' · ')[0] === name);
            let button = findTab();
            for (let attempt=0; attempt<50 && !button; attempt++) {
                await sleep(100);
                button = findTab();
            }
            if (!button) throw new Error('Editor tab did not open: ' + name);
            button.click();
            await sleep(650);
        }
        if (!detached) {
            window.chrome.webview.postMessage({type:'kulinna.open', workspace:'text', split:true, placement:'right', view:'overview', instance:crypto.randomUUID()});
        } else {
            window.chrome.webview.postMessage({type:'kulinna.open', workspace:'writer', view:'overview', instance:crypto.randomUUID()});
            await sleep(900);
            window.chrome.webview.postMessage({type:'kulinna.detach-window', workspace:'home', main:true});
            if (window.toolkitFixtureTaskbarIcons) {
                const key = 'kulinna-toolkit-preferences-v1';
                const settings = JSON.parse(localStorage.getItem(key)) || {};
                localStorage.setItem(key, JSON.stringify({...settings, appIconStyle:'glass'}));
                window.chrome.webview.postMessage({type:'kulinna.app-icon-style', style:'glass'});
            }
        }
    })().catch(error => { document.title = 'Toolkit taskbar fixture: ' + error.message; });
  }, 2400);
}, {once:true});
