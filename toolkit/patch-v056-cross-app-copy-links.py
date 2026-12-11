"""Link values copied from a Data range to a normal Write table."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Cross-app table anchor changed: {old[:120]}")
        bundle = bundle.replace(old, new, 1)

    code = (ROOT / 'toolkit-v056-cross-app-copy-links.js').read_text(encoding='utf-8')
    style = (ROOT / 'toolkit-v056-cross-app-copy-links.css').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + style + '\n</style>\n</head>', 1)
    patch('function qm(t){let e=xE(t?.id);', code + '\nfunction qm(t){let e=xE(t?.id);')
    patch('return n?{id:e,kind:"table",...toolkitDataLinkMetadata(t,fc(n))}:null',
          'return n?{id:e,kind:"table",...toolkitDataLinkMetadata(t,fc(n)),...toolkitCopyLinkMetadata(t,n)}:null')
    patch('else s.some(h=>h.some(Boolean))&&a.push({type:"table",',
          'else (s.some(h=>h.some(Boolean))||!c.length&&toolkitCopyLinkRangeSize(o))&&a.push({type:"table",')
    patch('let d=fg("data",a);return s.some(h=>h.some(Boolean))',
          'let d=fg("data",a);toolkitOfferCopyLink(d,i,o,c);return s.some(h=>h.some(Boolean))')
    patch('await EE.get(t).paste(toolkitClipboardUntagPacket(e));',
          'if(t!=="writer"||!await toolkitPasteCopyLink(e,event))await EE.get(t).paste(toolkitClipboardUntagPacket(e));')
    patch('if(!c||e&&c.id!==e)return;\n         let u=toolkitRefreshLinkedData(c);',
          'if(!c||e&&c.id!==e)return;\n         if(c.copySync){toolkitUpdateCopyLinkTable(s,l,r,o);return false}\n         let u=toolkitRefreshLinkedData(c);')
    patch('node.attrs.dataLink?.kind !== "table") return;',
          'node.attrs.dataLink?.kind !== "table" || node.attrs.dataLink.copySync) return;')
    patch('a.editor.registerPlugin(Tot())',
          'a.editor.registerPlugin(toolkitWriterCopyLinkPlugin()),a.editor.registerPlugin(Tot())')
    patch('s.attrs={...s.attrs,...a,...o.dataLink&&{dataLink:o.dataLink}},i.push(hI(s))',
          's.attrs={...s.attrs,...a,...o.dataLink&&{dataLink:o.dataLink}};if(s.attrs.dataLink?.copySync)s.attrs.dataLink=null;i.push(hI(s))')
    patch('Git(t,this.colgroup,this.table,e),this.contentDOM=this.table.appendChild(document.createElement("tbody"))}update(t)',
          'Git(t,this.colgroup,this.table,e),this.contentDOM=this.table.appendChild(document.createElement("tbody"));toolkitPaintCopyLinkControl(this)}update(t)')
    patch('return t.sameMarkup(this.node)?(this.node=t,Git(t,this.colgroup,this.table,this.cellMinWidth),!0):!1}ignoreMutation(t)',
          'return t.sameMarkup(this.node)||t.type===this.node.type&&(t.attrs.dataLink?.copySync||this.node.attrs.dataLink?.copySync)&&t.sameMarkup(this.node.type.create({...this.node.attrs,dataLink:t.attrs.dataLink}))?(this.node=t,Git(t,this.colgroup,this.table,this.cellMinWidth),toolkitPaintCopyLinkControl(this),!0):!1}stopEvent(t){return !!this.copyLinkControl?.contains(t.target)}ignoreMutation(t)')
    patch('t.onclick=()=>{let i=n();if(i)i.link.kind==="table"?toolkitOpenLinkedTable(t,i.link):A2(i.link.id,i.link.chartId||toolkitLegacyChartId)},e.onclick=',
          't.onclick=()=>{let i=n();if(i)i.link.copySync?toolkitOpenCopyLinkOptions(De.editor.view,i.link.copySync.id,t):i.link.kind==="table"?toolkitOpenLinkedTable(t,i.link):A2(i.link.id,i.link.chartId||toolkitLegacyChartId)},e.onclick=')
    return header, bundle
