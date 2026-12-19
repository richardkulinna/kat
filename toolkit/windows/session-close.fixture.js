// Test a returning user's saved session. The first-run walkthrough is modal.
localStorage.setItem('kulinna-tour-v1', 'done');
window.addEventListener("DOMContentLoaded", () => {
    const route = new URLSearchParams(location.hash.slice(1));
    // Since 0.65 merely viewing a file must not create a recovery entry.
    // Use the ordinary Save controls for the temporary samples only.
    let cancelled = window.toolkitFixtureApproveExit === true;
    const handled = new WeakSet();
    new MutationObserver(() => {
        const dialog = document.querySelector('dialog[open][aria-label="Toolkit beenden?"]');
        if (!dialog || document.hidden || handled.has(dialog)) return;
        handled.add(dialog);
        if (!cancelled) {
            cancelled = true;
            dialog.querySelector('button[type="button"]').click();
        } else {
            dialog.querySelector('button[type="submit"]').click();
        }
    }).observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ["open"]});
    if (!route.has("documents-start")) {
        if (!window.toolkitSaveStartupSamples) return;
        const timer = setInterval(() => {
            const area = document.body.dataset.activeWorkspace;
            const selector = area === "writer" ? '#writer-file [data-cmd="save"]'
                : area === "text" ? "#save-document" : null;
            if (!selector) return;
            const name = area === "writer" ? "Kulinna-Cold-Startup-Write"
                : route.has("isolated") ? "Kulinna-Standalone-Code.md" : "Kulinna-Cold-Startup.md";
            const marker = "fixture-saved-" + name;
            if (localStorage.getItem(marker)) { clearInterval(timer); return; }
            const tabs = document.querySelectorAll('#global-document-tabs [role=tab]');
            if (![...tabs].some(tab => tab.getAttribute("aria-label")?.includes(name))) return;
            const save = document.querySelector(selector);
            if (!save || save.disabled) return;
            clearInterval(timer);
            // Do not save an opening placeholder or re-save on session restore.
            setTimeout(() => {
                if (document.body.dataset.activeWorkspace !== area) return;
                // Only these disposable, named test files may be overwritten.
                const approval = setInterval(() => {
                    const dialog = [...document.querySelectorAll('dialog[open]')].find(d =>
                        d.textContent.includes("Externe Datei speichern") && d.textContent.includes(name));
                    const field = dialog?.querySelector('select[name="action"]') || dialog?.querySelector('select');
                    if (!field?.querySelector('option[value="original"]')) return;
                    clearInterval(approval);
                    field.value = "original";
                    field.dispatchEvent(new Event("change",{bubbles:true}));
                    dialog.querySelector('button[type="submit"]').click();
                }, 75);
                setTimeout(()=>clearInterval(approval),4500);
                save.click();
                localStorage.setItem(marker, "done");
            }, area === "writer" ? 800 : 2000);
        }, 150);
        setTimeout(() => clearInterval(timer), 12000);
        return;
    }
}, {once: true});
