// Only injected into an ephemeral test copy, on a fresh WebView2 profile.
localStorage.setItem("kulinna-tour-v1", "done");
window.addEventListener("DOMContentLoaded", () => {
    const marker = "First input probe 084";
    const end = performance.now() + 45000;
    let sent = false;
    let stage = "waiting for writer";
    function report(title) {
        window.chrome.webview.postMessage({
            type: "kulinna.window", workspace: "writer", title,
            module: "Write", documents: [], dirty: true, activeDirty: true
        });
    }
    const timer = setInterval(() => {
        if (sent) return clearInterval(timer);
        if (performance.now() > end && document.body.dataset.activeWorkspace === "writer") {
            report("InputDebug-" + stage);
        }
    }, 500);
    function frame() {
        if (sent || performance.now() > end) return;
        const editors = [...document.querySelectorAll(".writer-paper .ProseMirror")];
        const editor = editors.find(element => element.isContentEditable && element.getClientRects().length &&
            !element.closest("[inert]") && element.textContent.includes(marker));
        const modal = document.querySelector("dialog:modal");
        if (!editor || modal) {
            stage = modal ? "open modal " + modal.id : "editor count " + editors.length;
            requestAnimationFrame(frame);
            return;
        }
        stage = "focus";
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
        stage = "insert text";
        if (!document.execCommand("insertText", false, "x")) {
            requestAnimationFrame(frame);
            return;
        }
        stage = "paint";
        requestAnimationFrame(() => requestAnimationFrame(() => {
            stage = "input=" + inputEvent + " connected=" + editor.isConnected + " matches=" + (editor.textContent === before + "x");
            if (!inputEvent || editor.textContent !== before + "x" || !editor.isConnected) return;
            sent = true;
            const elapsed = Math.round(performance.now() - t);
            const send = () => report("Input084-" + elapsed + "ms");
            send();
            const ticker = setInterval(send, 200);
            setTimeout(() => clearInterval(ticker), 3000);
        }));
    }
    requestAnimationFrame(frame);
}, {once:true});
