// Test a returning user's saved session. The first-run walkthrough is modal.
localStorage.setItem('kulinna-tour-v1', 'done');
window.addEventListener('DOMContentLoaded', () => {
    const launch = new URLSearchParams(location.hash.slice(1));
    if (launch.has('isolated')) return;
    if (launch.get('neu') === 'writer') {
        const wait = setInterval(() => {
            if (document.body.dataset.overview !== 'writer') return;
            clearInterval(wait);
            setTimeout(() => document.getElementById('overview-new').click(), 1600);
        }, 100);
        return;
    }
    if (launch.get('neu') !== 'text') return;

    const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
    async function waitFor(condition) {
        for (let attempt = 0; attempt < 120; attempt++) {
            if (condition()) return true;
            await pause(125);
        }
        return false;
    }

    const tabs = () => [...document.querySelectorAll('#global-document-tabs [role=tab]')];
    const codeTab = () => tabs().some(tab => tab.getAttribute('aria-label')?.includes('Kulinna-Cold-Startup'));
    const writeTab = () => document.querySelector('#global-document-tabs [data-app-appearance=writer][data-toolkit-remote]');
    const active = () => document.body.dataset.activeWorkspace;
    void (async () => {
        if (!await waitFor(() => active() === 'text' && codeTab())) return;
        await pause(1600);
        document.querySelector('.workspace-switch [data-workspace=writer]').click();
        if (!await waitFor(() => active() === 'text' && !document.body.dataset.overview && codeTab() && writeTab())) return;
        await pause(6500);
        document.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Q', code: 'KeyQ', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true,
        }));
    })();
}, {once:true});
