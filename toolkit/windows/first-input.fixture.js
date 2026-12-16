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
    let opened = false, activated = false;
    function frame() {
        if (document.body.dataset.activeWorkspace !== "writer") {
            if(performance.now()<end) setTimeout(frame,40);
            return;
        }
        if (!opened && !document.documentElement.hasAttribute("data-toolkit-booting")) {
            opened=true;
            const picker=document.getElementById("writer-open-file");
            const files=new DataTransfer();
            files.items.add(new File([marker],"Input084.txt",{type:"text/plain"}));
            picker.files=files.files;
            picker.dispatchEvent(new Event("change",{bubbles:true}));
        }
        if (sent || performance.now() > end) return;
        const editors = [...document.querySelectorAll(".writer-paper .ProseMirror")];
        const editor = editors.find(element => element.isContentEditable && element.getClientRects().length &&
            !element.closest("[inert]") && element.textContent.includes(marker));
        const modal = document.querySelector("dialog:modal");
        // The native launch can leave the overview in front of a loaded document.
        // Select the real tab as in taskbar-documents.fixture.js, then require a visible edit.
        if (!editor && !modal && !activated && editors.some(e=>e.textContent.includes(marker))) {
            const tab=[...document.querySelectorAll('#global-document-tabs button[role="tab"]')]
                .find(e=>e.getClientRects().length && e.getAttribute('aria-label')?.includes('Input084'));
            if (tab) {
                activated=true;
                tab.click();
            }
        }
        if (!editor || modal) {
            stage = modal ? "open modal " + modal.id : "editors " + editors.length + " " + editors.map(e=>[e.isContentEditable,e.getClientRects().length,e.textContent.includes(marker)]).join("/");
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
        const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
        let text;
        while ((text=walker.nextNode()) && !text.data.includes(marker)) {}
        if(!text)return;
        selection.collapse(text,text.length);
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
