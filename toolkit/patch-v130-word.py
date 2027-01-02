"""Preserve tracked text runs in the Write schema and Word pipeline."""
from pathlib import Path


def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        assert bundle.count(key)==1, (key,bundle.count(key))
        bundle=bundle.replace(key,replacement)
    js=Path(__file__).with_name("word130.js").read_text()
    edit("function RGt(t,e){",js+"\nfunction RGt(t,e){")
    edit("let a=await mwe.default.convertToHtml({arrayBuffer:e}", "e=prepareRevisions130(o,e);let a=await mwe.default.convertToHtml({arrayBuffer:e}")
    edit("s.push({end:l.length,css:Object.keys(b).length?b:null})","s.push({end:l.length,revision:revisionRuns130.get(h),css:Object.keys(b).length?b:null})")
    edit("s.some(h=>h.css)&&RGt(c,s)", "s.some(h=>h.css||h.revision)&&RGt(c,s)")
    edit('if(u.css){let f=document.createElement("span");Object.assign(f.style,u.css)', 'if(u.css||u.revision){let f=document.createElement("span");if(u.revision)f.dataset.wordReview=JSON.stringify(u.revision);Object.assign(f.style,u.css)')
    edit('t.push(X$t.configure(this.options.textStyle))','t.push(X$t.configure(this.options.textStyle),reviewMark130())')
    edit('return s&&!s.startsWith("#")?new uge({link:s,children:[c]}):c}', 'if(r.wordReview)exportReview130(c,r.wordReview,n);return s&&!s.startsWith("#")?new uge({link:s,children:[c]}):c}')
    edit("let c=r.get(l)?.shift();if(!c)continue;",'let c=r.get(l)?.shift();if(!c){if(s.some(h=>h.revision))throw new Error("Die Word-Korrekturen konnten nicht sicher zugeordnet werden. Bitte prüfe die Änderungen in Word.");continue;}')
    return header,bundle
