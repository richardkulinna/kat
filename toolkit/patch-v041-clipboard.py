"""Split rich and match-destination paste, and transfer text notes inside Toolkit."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Clipboard anchor changed: {old[:120]}")
        bundle = bundle.replace(old, new, 1)

    module = (ROOT / "toolkit-v041-clipboard.js").read_text(encoding="utf-8")
    patch('function x7e(t,e){t.setData(A7e,JSON.stringify(e)),t.setData("text/plain",Twt(e)),e.html&&t.setData("text/html",e.html)}',
          module + '\n' + '''function x7e(t,e,event,forced=false){
    const {packet,text,html}=toolkitClipboardRichPayload(t,e,event,forced);
    t.setData(A7e,JSON.stringify(packet));
    t.setData("text/plain",text);
    if(html)t.setData("text/html",html);
}''')
    patch('function E7e(t){CE={time:Date.now(),packet:t}',
          'function E7e(t){CE={time:Date.now(),packet:toolkitClipboardStoredPacket(t)}')
    patch('x7e(t.clipboardData,YF),', 'x7e(t.clipboardData,YF,t,true),')
    patch('x7e(t.clipboardData,r),E7e(r),', 'x7e(t.clipboardData,r,t),E7e(r),')
    patch('if(!n||!r||document.querySelector("dialog:modal")||T7e(t)&&!n.editable?.(t))return;',
          'if(!n||!r||toolkitClipboardUsePlain(t)||document.querySelector("dialog:modal")||T7e(t)&&!n.editable?.(t))return;')
    patch('t.stopImmediatePropagation(),j7e(e,i))', 't.stopImmediatePropagation(),j7e(e,i,t))')
    patch('async function j7e(t,e){try{if(!W4(e))',
          '''async function j7e(t,e,event){try{if(!W4(e))''')
    patch('await EE.get(t).paste(e),ME("Objekte eingef\\xFCgt.")',
          '''const copyId = !event || event.isTrusted ? e[toolkitClipboardCopyKey] : null;
    const target = toolkitClipboardValidId(copyId) ? toolkitClipboardTextSnapshot(t,event?.target ?? document.activeElement,!event) : null;
    if(event) toolkitClipboardAdapterPastes.add(event);
    await EE.get(t).paste(toolkitClipboardUntagPacket(e));
    toolkitClipboardReportNotes(target,copyId);
    ME("Objekte eingef\\xFCgt.")''')
    patch('t.dispatch(s.scrollIntoView().setMeta("paste",!0).setMeta("uiEvent","paste"))',
          't.dispatch(jo(s).scrollIntoView().setMeta("paste",!0).setMeta("uiEvent","paste"))')
    patch('selection:{anchor:s+m.length},effects:c.map(g=>_5.of(g))}),e.focus()',
          'selection:{anchor:s+m.length},userEvent:"input.paste",effects:c.map(g=>_5.of(g))}),e.focus()')
    patch('function paste(event) {\n    if (!active(event) || !event.clipboardData) return;',
          'function paste(event) {\n    if (!active(event) || !event.clipboardData || toolkitClipboardUsePlain(event)) return;')
    patch('const copy = copyText && {label: "Kopieren", icon: "copy", action: async () => {\n        try { await navigator.clipboard.writeText(copyText); }',
          '''const copySnapshot = toolkitClipboardTextSnapshot(area, presentSelection?.field ?? event.target);
      const copy = copyText && {label: "Kopieren", icon: "copy", action: async () => {
        try { await toolkitClipboardMenuCopy(copyText, copySnapshot); }''')
    patch('const copy = bookmark.copy && {label: "Kopieren", icon: "copy", action: async () => {\n        try { await navigator.clipboard.writeText(bookmark.copy); }',
          '''const copySnapshot = toolkitClipboardTextSnapshot(scope.area, bookmark.focus ?? event.target);
      const copy = bookmark.copy && {label: "Kopieren", icon: "copy", action: async () => {
        try { await toolkitClipboardMenuCopy(bookmark.copy, copySnapshot); }''')
    patch('const copy = {label: "Kopieren", icon: "copy", action: async () => {\n    try { await navigator.clipboard.writeText(selection || target.token.word); }',
          '''const copySnapshot = toolkitClipboardTextSnapshot(bre(), field ?? target.focus);
  const copy = {label: "Kopieren", icon: "copy", action: async () => {
    try { await toolkitClipboardMenuCopy(selection || target.token.word, copySnapshot); }''')
    patch('const text = await navigator.clipboard.readText();\n      if (text && field === document.activeElement && target.valid()) document.execCommand("insertText", false, text);',
          'await toolkitClipboardMenuPaste(field, () => target.valid());')
    patch('items.push({label: "Kopieren", icon: "copy", action: () => navigator.clipboard.writeText(selected).catch(() => {})});',
          '''const copySnapshot = toolkitClipboardTextSnapshot("writer", anchor);
    items.push({label: "Kopieren", icon: "copy", action: () => toolkitClipboardMenuCopy(selected, copySnapshot).catch(() => {})});''')
    return header, bundle
