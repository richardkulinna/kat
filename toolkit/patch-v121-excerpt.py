"""Write 0.121 · Export a detached, scoped selection through the real DOCX and print writers."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def before(source,anchor,code):
        if source.count(anchor)!=1:
            raise ValueError(f'Write excerpt anchor {anchor!r}')
        return source.replace(anchor,code+anchor,1)
    header=before(header,'</head>','<style>'+(root/'excerpt121.css').read_text()+'</style>')
    header=before(header,'<button type="button" data-cmd="docx"',
        '<button type="button" data-cmd="excerpt121" aria-haspopup="dialog" aria-expanded="false" data-ui-icon="file-text">Auszug exportieren</button>\n        ')
    bundle=before(bundle,'function ctn(){return utn("export","docx")}',(root/'excerpt121.js').read_text()+'\n')
    bundle=before(bundle,'case"docx":ctn();break;', 'case"excerpt121":openExcerpt121(De);break;')
    # The standard print mask duplicates the article twice. Chromium
    # exposes the clipped text to PDF readers. Use one fixed guest mark
    # in Write, adapting the SVG to the configured paper instead.
    bundle=before(bundle,'let s=i.createElement("div");s.className="kulinna-print-flow"', '''
    if(e==="writer"){
      const paper=t.style.getPropertyValue("--document-paper").trim()||r;
      if(/^#[a-f0-9]{6}$/i.test(paper)&&zz.reduce((v,k,index)=>v+k*g3t[parseInt(paper.slice(index*2+1,index*2+3),16)],0)<xje)
        a.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(Vz(e).replaceAll(qz,"#ffffff"));
      const style=i.createElement("style");
      style.textContent="@media screen{.kulinna-print-base{display:none!important}}@media print{.kulinna-guest-stamp{display:none!important}}";
      t.before(o);o.append(style,t,a);return;
    }
    ''')
    bundle=before(bundle,"""['#writer-file [data-cmd="print"]',"pdf ausgeben"]""",
        """['#writer-file [data-cmd="excerpt121"]',"absatz auswahl exportieren quelle fußnote docx pdf"],""")
    return header,bundle
