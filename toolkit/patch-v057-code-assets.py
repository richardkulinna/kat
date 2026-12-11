"""Expose Code's image tooling in plain text and keep its PDF output unmarked."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Code asset anchor changed: {old[:120]}')
        bundle = bundle.replace(old, new, 1)

    code = (ROOT / 'toolkit-v057-code-assets.js').read_text(encoding='utf-8')
    patch('function ZZt(t,e){', code + '\nfunction ZZt(t,e){')
    patch('At("code-media").hidden=!nt||!["html","markdown"].includes(zs(nt));',
          'At("code-media").hidden=!nt||!toolkitCodeCanInsertAssets(zs(nt));')
    start = bundle.index('async function bK(t,e=null){')
    end = bundle.index('At("code-image-add").addEventListener', start)
    bundle = bundle[:start] + bundle[end:]
    patch('function Mve(){return!!(nt&&["html","markdown"].includes(zs(nt)))}',
          'function Mve(){return!!(nt&&toolkitCodeCanInsertAssets(zs(nt)))}')
    patch('i=U_("<pre>"+ESt(o)+"</pre>")}',
          'i=U_(e==="plain"?toolkitCodePlainMediaPreview(o):"<pre>"+ESt(o)+"</pre>")}')
    patch('if(e==="markdown"&&!r){let h="!["+LG(t.alt)',
          'if(e==="markdown"&&!r&&t.kind!=="icon"){let h="!["+LG(t.alt)')
    patch('let c=document.createElement("img");if(c.alt=t.alt??"",c.src=a,r){',
          'let c=document.createElement("img");if(t.kind==="icon"&&!r){c.width=48;c.height=48}if(c.alt=t.alt??"",c.src=a,r){')
    patch('f=n(o),p=["html","markdown"].includes(f);if(h.some',
          'f=n(o),p=toolkitCodeCanInsertAssets(f);if(h.some')
    patch('w=await NG({kind:"image",src:b,alt:g.alt,credit:h.some(v=>v.captionFor===g.id)?null:g.credit},f,o.citationStyle)',
          'w=await toolkitCodeAssetMarkup({kind:"image",src:b,alt:g.alt,credit:h.some(v=>v.captionFor===g.id)?null:g.credit},f,o.citationStyle);if(f==="plain")w="\\n\\n"+w+"\\n\\n"')
    patch('let i=await lKt(t,e,n,r);return ma()?i:ope(i,t)',
          'let i=await lKt(t,e,n,r);return t==="text"||ma()?i:ope(i,t)')
    return header, bundle
