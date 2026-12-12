// Test a returning user's saved session. The first-run walkthrough is modal.
localStorage.setItem('kulinna-tour-v1', 'done');
window.addEventListener("DOMContentLoaded", () => {
    const route = new URLSearchParams(location.hash.slice(1));
    // Since 0.65 merely viewing a file must not create a recovery entry.
    // Use the ordinary Save controls for the temporary samples only.
    if (!route.has("documents-start")) {
        if (!window.toolkitSaveStartupSamples) return;
        const timer = setInterval(() => {
            const area = document.body.dataset.activeWorkspace;
            const selector = area === "writer" ? '#writer-file [data-cmd="save"]'
                : area === "text" ? "#save-document" : null;
            if (!selector) return;
            const tabs = document.querySelectorAll('#global-document-tabs [role=tab]');
            if (![...tabs].some(tab => /Kulinna-(Cold-Startup|Standalone-Code)/.test(tab.getAttribute('aria-label')))) return;
            const save = document.querySelector(selector);
            if (!save || save.disabled) return;
            clearInterval(timer);
            save.click();
        }, 150);
        setTimeout(() => clearInterval(timer), 12000);
        return;
    }
    let cancelled = window.toolkitFixtureApproveExit === true;
    const handled = new WeakSet();
    new MutationObserver(() => {
        const dialog = document.querySelector('dialog[open][aria-label="Toolkit beenden?"]');
        if (!dialog || handled.has(dialog)) return;
        handled.add(dialog);
        if (!cancelled) {
            cancelled = true;
            dialog.querySelector('button[type="button"]').click();
        } else {
            dialog.querySelector('button[type="submit"]').click();
        }
    }).observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ["open"]});
}, {once: true});
