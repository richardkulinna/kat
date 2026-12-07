"""Preserve Present text selection around the shared context menu."""


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Present context anchor changed: {old[:120]!r}")
        bundle = bundle.replace(old, new, 1)

    patch('n.addEventListener("blur",()=>{let o=n.value;n.remove(),!i&&o!==e.text?en(()=>{e.text=o}):kV(t,e)},{once:!0})',
          'toolkitBindPresentTextCommit(n,()=>{let o=n.value;n.remove(),!i&&o!==e.text?en(()=>{e.text=o}):kV(t,e)})')
    patch('r.addEventListener("blur",()=>{xz(e,t.rows[n.row][n.column]),yt().objects.includes(t)&&kqe(t,n,r.value)},{once:!0})',
          'toolkitBindPresentTextCommit(r,()=>{xz(e,t.rows[n.row][n.column]),yt().objects.includes(t)&&kqe(t,n,r.value)})')
    patch('function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose}){r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));JU?.(!1);',
          'function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose,presentSelection=toolkitPresentContextSelection()}){r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));JU?.(!1);const releaseSelection=toolkitHoldPresentContextSelection(presentSelection);if(releaseSelection)i=presentSelection.field;')
    patch('JU===u&&(JU=null),onClose?.(),h&&(typeof i=="function"?i():i)?.focus({preventScroll:!0})',
          'JU===u&&(JU=null),onClose?.(),releaseSelection?.(),h&&(typeof i=="function"?i():i)?.focus({preventScroll:!0})')
    patch('if(!a.length)return;if(document.body.append(o),n&&!t&&!e)',
          'if(!a.length){releaseSelection?.();return}if(document.body.append(o),n&&!t&&!e)')
    patch('JU=u,a[0].focus(),o.addEventListener("keydown",h=>{let f=a.indexOf(document.activeElement)',
          'JU=u,toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus(),o.addEventListener("keydown",h=>{let f=a.indexOf(document.activeElement)')
    return header, bundle
