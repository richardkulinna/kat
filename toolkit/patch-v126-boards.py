"""Bound Board work to the visible card map and crossing branch paths."""
from pathlib import Path


def apply(header,bundle):
    start=bundle.index('root.className="boards70"')
    end=bundle.index('toolkitHub70.register("boards",mount);',start)
    src=bundle[start:end]
    def edit(key,replacement):
        nonlocal src
        if src.count(key)!=1: raise ValueError(f'Boards 126 hook {key!r}')
        src=src.replace(key,replacement,1)

    a=src.index('      dragEdges114=g=>')
    b=src.index('      function mountCard(c,x,y)',a)
    edit(src[a:b],Path(__file__).with_name('boards126.js').read_text(encoding="utf-8"))
    edit('surface105.append(node);cards.set(c.id,node);','pending126.append(node);cards.set(c.id,node);')
    edit('visible94=(prune=false)=>{','let pending126;\n      visible94=(prune=false)=>{')
    a=src.index('        const left=(area.left-box.left)')
    b=src.index('        const active=document.activeElement;',a)
    edit(src[a:b],'''        const x0=(area.left-box.left)/scale,y0=(area.top-box.top)/scale;
        const x1=(area.right-box.left)/scale,y1=(area.bottom-box.top)/scale;
        const inset=prune?12:128;
        const left=x0-inset,right=x1+inset,top=y0-inset,bottom=y1+inset;
        view126={left,right,top,bottom};
        // A recently painted region remains valid until nodes are pruned.
        // Never skip an offscreen keyboard target or a captured pointer.
        if(virtual&&!prune&&!gesture&&(!picked||cards.has(picked))&&
          cache126.some(box=>x0>=box.left+8&&x1<=box.right-8&&y0>=box.top+8&&y1<=box.bottom-8)){
          prune105=setTimeout(()=>visible94?.(true),220);
          return;
        }
        let idleCards=0,idleEdges=0,removed126=false;
        pending126=document.createDocumentFragment();
        const lines126=document.createDocumentFragment();
''')
    edit('node.remove();cards.delete(c.id);','node.remove();cards.delete(c.id);removed126=true;')
    edit('if(!p)continue;\n          // The cubic', '''if(!p||gesture?.moved&&gesture.node&&
             (c.id===gesture.node.dataset.card||c.parent===gesture.node.dataset.card))continue;
          // The cubic''')
    edit('if(!virtual||Math.min(p.x+105,x-60)<=right&&Math.max(p.x+275,x+105)>=left&&\n             Math.min(p.y,y)+64<=bottom&&Math.max(p.y,y)+64>=top){',
         'if(!virtual||linked126(view126,p,x,y)){')
    edit('layer.append(path);edges.set(c.id,path);','lines126.append(path);edges.set(c.id,path);')
    edit('edge.remove();edges.delete(c.id)}\n        }\n        if(gesture?.node', '''edge.remove();edges.delete(c.id);removed126=true}
        }
        if(lines126.firstChild)layer.append(lines126);
        if(pending126.firstChild)surface105.append(pending126);
        if(removed126||prune)cache126.length=0;
        if(virtual&&!prune){cache126.push(view126);if(cache126.length>3)cache126.shift()}
        if(gesture?.node''')
    edit('if(!prune&&(idleCards||idleEdges))prune105=setTimeout(()=>visible94?.(true),250);',
         'if(virtual&&!prune)prune105=setTimeout(()=>visible94?.(true),220);')
    edit('dragEdges114(g);g.node.style.transform=', '''if(g.last126X===g.toX&&g.last126Y===g.toY)return;
        g.last126X=g.toX;g.last126Y=g.toY;
        dragEdges114(g);g.node.style.transform=''')
    edit('const virtual=entries.length>80;', """const virtual=entries.length>80;
      root.closest("#kt-hub70")?.toggleAttribute("data-large126",virtual);""")
    edit('return ()=>{closed=true;size94.disconnect();', """const hub126=root.closest("#kt-hub70");
    return ()=>{closed=true;hub126?.removeAttribute("data-large126");size94.disconnect();""")
    header=header.replace('</head>','''<style data-kt-base>
      @media screen {
        #kt-hub70 .b70-plane,#kt-hub70 .b105-surface{contain:layout paint style}
        #kt-hub70 .b105-surface>svg{contain:paint}
        html:root body dialog#kt-hub70[open][data-large126]::backdrop{backdrop-filter:none!important;background-color:var(--at-bg,#191b20)!important}
        #kt-hub70[data-large126] #layout86{will-change:transform}
      }
    </style></head>''',1)
    return header,bundle[:start]+src+bundle[end:]
