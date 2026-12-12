// Test a returning user's saved session. The first-run walkthrough is modal.
localStorage.setItem('kulinna-tour-v1', 'done');
window.addEventListener("DOMContentLoaded", () => {
    const route = new URLSearchParams(location.hash.slice(1));
    if (!route.has("documents-start")) return;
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
