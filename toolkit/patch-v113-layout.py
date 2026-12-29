"""Design 0.113. Make the snap overlay reflect the editable selection and check the rendered text."""
from pathlib import Path


def apply(header, bundle):
    def edit(anchor, replacement):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f"Design 113 expected unique hook {anchor!r}")
        bundle = bundle.replace(anchor, replacement, 1)

    anchor = 'function fv(){let t=Re'
    edit(anchor, Path(__file__).with_name('design-layout113.js').read_text(encoding="utf-8") + '\n' + anchor)
    anchor = 'guides103(ti,hv({...r,...c}),u,l.width,l.height,"design-smart-guide");'
    edit(anchor, anchor + 'dimensions113(ti,hv({...r,...c}),u,l,zoom103,ss,!o&&!t.altKey);')
    for anchor in ('function Tnn(t){if(!ss||ss.id!==t.pointerId)return;', 'function q1(){if(lY?.stop(),mA=null,!ss)return!1;'):
        edit(anchor, anchor + 'ss.ruler113?.remove();')

    # Use the same editable bounds as the pointer and keyboard gestures. A locked
    # subset still gets its own outline but never contributes a transform handle.
    anchor = 'function $st(t){\n  toolkitPaintDesignGroup(t);'
    edit(anchor, anchor + '''
      if(t.length>1&&t.some(layer=>layer.locked)){
        for(const layer of t)if(layer.locked)qst(layer,false);
        t=t.filter(layer=>!layer.locked);
      }''')
    edit('if(e.group&&q0().some(layer=>layer.group===e.group&&layer.locked))return;let a=rL(t)', 'let a=rL(t)')
    edit('function aL(t){let e=Re.document,n=new Map(t.map(', 'function aL(t){let e=Re.document,n=new Map(t.filter(item=>!item.layer.locked).map(')
    edit('function $ye(t){let e=q0();', 'function $ye(t){let e=q0().filter(layer=>!layer.locked);')
    edit('function oY(t){let e=t?.map(o=>o.layer)??q0();', 'function oY(t){t=t?.filter(item=>!item.layer.locked);let e=t?.map(o=>o.layer)??q0().filter(layer=>!layer.locked);')
    edit('Tt("design-layer-copy").disabled=!Re?.selected.length', 'Tt("design-layer-copy").disabled=!q0().some(layer=>!layer.locked)')
    edit('d.push(...TO(c,$ye),{label:"Duplizieren",icon:"copy",action:MC(oY)}', 'd.push(...TO(c.filter(layer=>!layer.locked),$ye),{label:"Duplizieren",icon:"copy",disabled:!c.some(layer=>!layer.locked),action:MC(oY)}')
    edit('function toolkitDuplicateDesignSelection() {\n  const selected = q0();', 'function toolkitDuplicateDesignSelection() {\n  const selected = q0().filter(layer=>!layer.locked);')
    edit('const items = vre(design.layers, selected);', 'const items = vre(design.layers, selected).filter(layer=>!layer.locked);')

    # Only flattened graphics are clipped. Saving a .kdesign remains lossless.
    edit('type:"image/svg+xml",write:()=>B2(n)},png:{label:"PNG-Bild",write:()=>eH(n)}',
         'type:"image/svg+xml",preflight113:()=>checkText113(n),write:()=>B2(n)},png:{label:"PNG-Bild",preflight113:()=>checkText113(n),write:()=>eH(n)}')
    anchor = 'const spec = formats[choice.format];\n    const deliverySource ='
    edit(anchor, 'const spec = formats[choice.format];\n    if(spec.preflight113&&!await spec.preflight113())return null;\n    const deliverySource =')
    return header, bundle
