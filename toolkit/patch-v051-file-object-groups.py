"""Select and transform an image with its source caption in PDF."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"File object grouping anchor changed: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    source = (ROOT / 'toolkit-v051-file-object-groups.js').read_text(encoding='utf-8')
    styles = (ROOT / 'toolkit-v051-file-object-groups.css').read_text(encoding='utf-8')
    header = replace(header, '</head>', '<style>\n' + styles + '\n</style>\n</head>')
    marker = 'function r7(t,e,n=.72){'
    bundle = replace(bundle, marker, source + '\nfunction r7(t,e,n=.72,fontScale=1){')
    for old, new in (
        ('i=n*e.width,o=Math.min(10,e.width/50),a,s;do{',
         'i=n*e.width,o=Math.min(10,e.width/50)*toolkitPdfFontScale(fontScale),a,s;do{'),
        ('r7(e,n,t.width)', 'r7(e,n,t.width,t.fontScale)'),
        ('r7(n.text,i,n.width)', 'r7(n.text,i,n.width,n.fontScale)'),
        ('r7(o.text,n,o.width)', 'r7(o.text,n,o.width,o.fontScale)'),
        ('automatic:t.automatic===!0,width:s,height:l,x:r,y:i',
         'automatic:t.automatic===!0,...Number.isFinite(t.fontScale)&&{fontScale:toolkitPdfFontScale(t.fontScale)},width:s,height:l,x:r,y:i'),
        ('return zlt(s,o,qC,Kk,', 'return toolkitPdfBindLinkedMark(s,t,o),zlt(s,o,qC,Kk,'),
        ('if(EY(o.id),c.detail===0||c.detail===2)',
         'if(toolkitPdfLinkedClick(t,o,c))return;if(EY(o.id),c.detail===0||c.detail===2)'),
        ('else Dr.replaceChildren(...i);Ylt(),$lt(e)',
         'else Dr.replaceChildren(...i);toolkitPdfPaintLinkedGroup(t),Ylt(),$lt(e)'),
        ('String(n.dataset.markId===t));Yk()',
         'String(n.dataset.markId===t));toolkitPdfPaintLinkedGroup(Di()),Yk()'),
    ):
        bundle = replace(bundle, old, new)
    return header, bundle
