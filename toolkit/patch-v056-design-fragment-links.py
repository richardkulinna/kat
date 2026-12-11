"""Preserve local Design fragment links through normal Present copy and paste."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Design fragment anchor changed: {old[:120]}")
        bundle = bundle.replace(old, new, 1)

    code = (ROOT / 'toolkit-v056-design-fragment-links.js').read_text(encoding="utf-8")
    patch('function CO(t,e,n={}){', code + '\nfunction CO(t,e,n={}){')
    patch('icon:typeof l=="object"?l.name:l||', 'icon:l&&typeof l=="object"?l.name:l||')
    patch('return{...Er(t),title:Aae(t.title,"Unbenannter Entwurf"),',
          'return{...Er(t),fragmentSourceId:toolkitDesignFragmentId(t.fragmentSourceId)||e.artboardId,title:Aae(t.title,"Unbenannter Entwurf"),')
    patch('r==="citation"&&(s.reference=pc(t.reference)),s}function eae(',
          'r==="citation"&&(s.reference=pc(t.reference)),toolkitLoadDesignFragmentLink(s,t.designFragmentLink),s}function eae(')
    patch('return fg(t,vre(e.all(),e.selection()).filter(o=>n!=="cut"||!o.locked).map(o=>({...CO(t,o,e.page?.()),...i?.has(o.id)&&{timing:i.get(o.id)}})))',
          '''const packet=fg(t,vre(e.all(),e.selection()).filter(o=>n!=="cut"||!o.locked)
            .map(o=>({...CO(t,o,e.page?.()),...i?.has(o.id)&&{timing:i.get(o.id)}})));
          if(t==="design"&&n!=="cut")toolkitOfferDesignFragment(packet,e.target());
          return packet''')
    patch('let i=[],o=new Map(n.items.map(a=>[a.id,a.raw]));for(let a of ib(n,t)){let s;',
          '''const fragment=t==="slides"?await toolkitReadDesignFragmentOffer(n):null;
          if(r!==e.target())throw new Error("Das Zieldokument hat gewechselt.");
          let i=[],o=new Map(n.items.map(a=>[a.id,a.raw]));for(let a of ib(n,t)){let s;''')
    patch('let l=e.normalize(s);if(!l)throw new Error("Ein Element konnte nicht',
          '''if(t==="slides"){
            delete s.designFragmentLink;
            if(fragment)Object.assign(s,fragment.base,{designFragmentLink:fragment});
          }
          let l=e.normalize(s);if(!l)throw new Error("Ein Element konnte nicht''')
    patch('p.append(f.dataLink.kind==="chart"?toolkitPresentLinkedChart(f):b7e(f.dataLink))),p.setAttribute',
          'p.append(f.dataLink.kind==="chart"?toolkitPresentLinkedChart(f):b7e(f.dataLink))),f.designFragmentLink&&p.append(toolkitPresentDesignFragmentControl(f)),p.setAttribute')
    return header, bundle
