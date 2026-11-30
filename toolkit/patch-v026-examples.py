from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent

    def replace(source, old, new):
        occurrences = source.count(old)
        if occurrences != 1:
            raise ValueError(f"Expected a single match, found {occurrences}: {old[:120]}")
        return source.replace(old, new, 1)

    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    header = replace(header, '</style>', (root / "toolkit-v026-examples.css").read_text() + '</style>')
    patch('var va=t=>document.getElementById(t),yct=',
          '\n' + (root / "toolkit-v026-examples.js").read_text() + '\nvar va=t=>document.getElementById(t),yct=')

    patch('yF.kinvoice="invoice";', 'yF.kinvoice="invoice";yF.krech="invoice";')
    patch('var VY=Iqe({catalog:_Y,',
          '''toolkitRegisterInvoiceTemplates();
toolkitInvoiceOpenControl();
toolkitExampleCards("invoice",document.getElementById("invoice-overview-features"));
var VY=Iqe({catalog:{..._Y,invoice:Ls.invoice},''')
    patch('for(let M of Object.keys(DV))r.add(new Option(t[M].name,M));',
          'toolkitRefreshTemplateAreas(r,t);')
    patch('for(let[I,B]of Object.entries(DV)){if(r.value&&r.value!==I)continue;',
          'for(let I of toolkitOrderedTemplateAreas(Object.keys(DV))){let B=DV[I];if(r.value&&r.value!==I)continue;')
    patch('function(P,I){if(n.open)return;r.value=P??vr("templates.area","")',
          'function(P,I){if(n.open)return;toolkitRefreshTemplateAreas(r,t);r.value=P??vr("templates.area","")')

    patch('p.append(m,g);let w=sr("div","","suite-tabs")',
          'p.append(m,g);const setMediaLayout=toolkitMediaView(f,g);let w=sr("div","","suite-tabs")')
    patch('function W0(Te){vm(),Ot=Te,', 'function W0(Te){setMediaLayout(Te);vm(),Ot=Te,')
    patch('lt.dataset.media=Te.id;let mt=Kn(Ot,Te)',
          'lt.dataset.media=Te.id;toolkitMediaListMetadata(lt,Te,Ot);let mt=Kn(Ot,Te)')
    return header, bundle
