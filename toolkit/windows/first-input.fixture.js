// Only injected into an ephemeral test copy, on a fresh WebView2 profile.
localStorage.setItem("kulinna-tour-v1", "done");
window.addEventListener("DOMContentLoaded", () => {
    const marker = "First input probe 084";
    const end = performance.now() + 45000;
    let sent = false;
    function frame() {
        if (sent || performance.now() > end) return;
        const editor = [...document.querySelectorAll(".writer-paper .ProseMirror")].find(element =>
            element.isContentEditable && element.getClientRects().length &&
            !element.closest("[inert]") && element.textContent.includes(marker));
        if (!editor || document.querySelector("dialog:modal")) {
            requestAnimationFrame(frame);
            return;
        }
        editor.focus({preventScroll:true});
        if (document.activeElement !== editor) {
            requestAnimationFrame(frame);
            return;
        }
        const selection = window.getSelection();
        selection.selectAllChildren(editor);
        selection.collapseToEnd();
        const t = performance.now();
        const before = editor.textContent;
        let inputEvent = false;
        editor.addEventListener("input", () => { inputEvent = true; }, {once:true});
        if (!document.execCommand("insertText", false, "x")) {
            requestAnimationFrame(frame);
            return;
        }
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!inputEvent || editor.textContent !== before + "x" || !editor.isConnected) return;
            sent = true;
            const elapsed = Math.round(performance.now() - t);
            // The test observes this title in the real WPF window. Re-send briefly
            // because the initial document state may arrive in the same frame.
            const report = () => window.chrome.webview.postMessage({
                type: "kulinna.window", workspace: "writer", title: "Input084-" + elapsed + "ms",
                module: "Write", documents: [], dirty: true, activeDirty: true
            });
            report();
            const ticker = setInterval(report, 200);
            setTimeout(() => clearInterval(ticker), 3000);
        }));
    }
    requestAnimationFrame(frame);
}, {once:true});
