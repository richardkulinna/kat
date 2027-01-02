"""Preserve PPTX layout placeholders and apply their geometry transactionally."""
from pathlib import Path

def apply(header,bundle):
    def edit(s,anchor,value):
        if s.count(anchor)!=1:
            raise ValueError(f'Present 131: {anchor} ({s.count(anchor)})')
        return s.replace(anchor,value)
    tag='<button type="button" id="slides-apply-standard"'
    header=edit(header,tag,'<button type="button" id="slides-master131" data-icon="layout-template" class="present-command-tall" aria-haspopup="dialog">Folienmaster</button>'+tag)
    script=Path(__file__).with_name('present131.js').read_text(encoding="utf-8")
    bundle=edit(bundle,'function Ife(t){',script+'\nfunction Ife(t){')
    bundle=edit(bundle,'...readRoute112(t.route112,i),slides:', '...readRoute112(t.route112,i),...cleanMasters131(t.masters131,n),slides:')
    bundle=edit(bundle,'...t.styleLock103===true&&{styleLock103:true},type:r', '...t.styleLock103===true&&{styleLock103:true},...objectMaster131(t),type:r')
    bundle=edit(bundle,'g=h.map(w=>{let b=n(w),v=', 'masters131=new Map,g=h.map(w=>{let b=n(w),v=')
    bundle=edit(bundle,'H=[],L={};for(let{shape:X,mapping:', 'H=[],L={};if(y&&!masters131.has(y))masters131.set(y,readMaster131(S,j,a,s,c,u));for(let{shape:X,mapping:')
    bundle=edit(bundle,'G.group=le}let Y=$n(gn(X,"cNvPr"),"name")','G.group=le}if(!_||oD(q))G.direct131=true;let Y=$n(gn(X,"cNvPr"),"name")')
    bundle=edit(bundle,'aspect:l,slides:g}),skipped:f','aspect:l,slides:g,masters131:[...masters131.values()]}),skipped:f')
    # Render hints belong to the common slide renderer, including detached audience windows.
    bundle=edit(bundle,'m.className="slide-content",m.style.transformOrigin=', 'm.className="slide-content",f.box131&&f.type==="text"&&Object.assign(m.style,{fontOpticalSizing:"none",overflowWrap:"anywhere",whiteSpace:"pre-wrap"}),m.style.transformOrigin=')
    return header,bundle
