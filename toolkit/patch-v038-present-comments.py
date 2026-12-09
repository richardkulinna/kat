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
    patch('let r=yt().background;n.style.backgroundColor=Xn(e.color,r)>=4.5?r:Xn(e.color,"#ffffff")>=4.5?"#ffffff":"#10131b",e.type',
          'n.style.setProperty("--slide-inline-ink",e.color);e.type')
    patch('r.value=t.rows[n.row][n.column],e.replaceChildren(r)',
          'r.value=t.rows[n.row][n.column],r.style.setProperty("--slide-inline-ink",getComputedStyle(e).color),e.replaceChildren(r)')
    patch('r.addEventListener("keydown",i=>{i.key!=="Escape"&&(i.key!=="Enter"||i.shiftKey)||',
          '''r.addEventListener("keydown",i=>{
      if (i.key === "Tab" && !JU && !i.defaultPrevented && !i.isComposing && !i.altKey && !i.ctrlKey && !i.metaKey) {
        const columns = t.rows[0].length;
        const index = n.row * columns + n.column + (i.shiftKey ? -1 : 1);
        if (index >= 0 && index < t.rows.length * columns) {
          i.preventDefault();
          i.stopPropagation();
          r.blur();
          const target = {row:Math.floor(index / columns), column:index % columns};
          const cell = N3(t.id,target);
          if (cell && yt().objects.includes(t)) {
            xw = {id:t.id, ...target};
            OD();
            zfe(t,cell);
          }
          return;
        }
      }
      i.key!=="Escape"&&(i.key!=="Enter"||i.shiftKey)||''')
    patch('function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose}){r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));JU?.(!1);',
          'function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose,presentSelection=toolkitPresentContextSelection()}){r=toolkitCommentMenuItems(toolkitSpeechMenuItems(r));JU?.(!1);const releaseSelection=toolkitHoldPresentContextSelection(presentSelection);if(releaseSelection)i=presentSelection.field;')
    patch('JU===u&&(JU=null),onClose?.(),h&&(typeof i=="function"?i():i)?.focus({preventScroll:!0})',
          'JU===u&&(JU=null),onClose?.(),releaseSelection?.(),h&&(typeof i=="function"?i():i)?.focus({preventScroll:!0})')
    patch('if(!a.length)return;if(document.body.append(o),n&&!t&&!e)',
          'if(!a.length){releaseSelection?.();return}if(document.body.append(o),n&&!t&&!e)')
    patch('JU=u,a[0].focus(),o.addEventListener("keydown",h=>{let f=a.indexOf(document.activeElement)',
          'JU=u,toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus(),o.addEventListener("keydown",h=>{let f=a.indexOf(document.activeElement)')
    return header, bundle
