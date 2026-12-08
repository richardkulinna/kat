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
    patch('function x7e(t,e){t.setData(A7e,JSON.stringify(e)),', module + '\n' +
          'function x7e(t,e,event,forced=false){t.setData(A7e,JSON.stringify(toolkitClipboardRichPayload(t,e,event,forced))),')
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
    return header, bundle
