"""Keep large Board workspaces interactive while zooming and changing direction."""

def swap(source, before, after):
    if source.count(before)!=1:
        raise ValueError(before)
    return source.replace(before,after)

def apply_tail(tail):
    tail=swap(tail,'const old=Number(content.style.zoom)||1;',
              'const old=content.boardZoom105||Number(content.style.zoom)||1;')
    return swap(tail,'content.style.zoom=zoom;',
                'if(content.scaleBoard105)content.scaleBoard105(zoom);else content.style.zoom=zoom;')

def apply(header,bundle):
    a=bundle.index('root.className="boards70"')
    b=bundle.index('toolkitHub70.register("boards",mount);',a)
    src=bundle[a:b]
    # The outer plane sets the native scroll extents. Applying CSS zoom to the
    # whole subtree reflows and reshapes every title, excerpt and date per tick.
    src=swap(src,'const plane=ui.plane;', '''const plane=ui.plane;
    const surface105=document.createElement("div");
    surface105.className="b105-surface";
    plane.append(surface105);
    let extentX105=0,extentY105=0,prune105,settle105;
    plane.scaleBoard105=zoom=>{
      if(plane.boardZoom105 && plane.boardZoom105!==zoom){
        clearTimeout(settle105);
        surface105.style.willChange="transform";
        // Release the zoom layer at rest for full-resolution typography.
        settle105=setTimeout(()=>{surface105.style.willChange=""},180);
      }
      plane.boardZoom105=zoom;
      surface105.style.transform="scale("+zoom+")";
      plane.style.width=extentX105*zoom+"px";
      plane.style.height=extentY105*zoom+"px";
    };''')
    src=swap(src,'plane.replaceChildren(layer);','surface105.replaceChildren(layer);')
    for name in ('node','title','welcome'):
        src=swap(src,f'plane.append({name});',f'surface105.append({name});')
    dims='plane.style.width=width+"px";plane.style.height=height+"px";'
    assert src.count(dims)==2
    src=src.replace(dims,'''extentX105=width;extentY105=height;
      surface105.style.width=width+"px";surface105.style.height=height+"px";
      plane.scaleBoard105(plane.boardZoom105||1);''',1).replace(dims,'')
    src=src.replace('plane.getBoundingClientRect()', 'surface105.getBoundingClientRect()')
    src=src.replace('plane.offsetWidth', 'surface105.offsetWidth').replace('plane.offsetHeight', 'surface105.offsetHeight')
    src=src.replace('e.target!==plane','e.target!==surface105&&e.target!==plane')
    src=src.replace('e.target===plane','(e.target===surface105||e.target===plane)')
    # Allow a rapid direction reversal to reuse the preceding viewport.
    # Bound spare nodes and discard them on idle. Never recycle focus or a
    # captured pointer. Visibility for curves is independent of both endpoints.
    src=swap(src,'visible94=()=>{','''visible94=(prune=false)=>{
        clearTimeout(prune105);''')
    src=swap(src,'for(const {c,x,y,parent:p} of entries){','''let idleCards=0,idleEdges=0;
        const active=document.activeElement;
        for(const {c,x,y,parent:p} of entries){''')
    src=swap(src,'node!==document.activeElement&&node!==gesture?.node','node!==active&&node!==gesture?.node&&(prune||++idleCards>100)')
    src=swap(src,'else if(edge){edge.remove();edges.delete(c.id)}','else if(edge&&(prune||++idleEdges>130)){edge.remove();edges.delete(c.id)}')
    src=swap(src,'      };\n      visible94();','''        if(!prune&&(idleCards||idleEdges))prune105=setTimeout(()=>visible94?.(true),250);
      };
      visible94();''')
    src=swap(src,'cancelAnimationFrame(frame94);','cancelAnimationFrame(frame94);clearTimeout(prune105);clearTimeout(settle105);')
    # A full card editor used to walk each ancestor with a linear lookup,
    # becoming cubic for a long chain. Mark the invalid subtree just once.
    i=src.index('    function descendant(c,id){')
    j=src.index('    function fields()',i)
    src=src[:i]+'''    function descendants105(id){
      const children=new Map(),skip=new Set([id]);
      for(const row of board.cards){
        if(!children.has(row.parent))children.set(row.parent,[]);
        children.get(row.parent).push(row.id);
      }
      for(const next of skip)for(const child of children.get(next)||[])skip.add(child);
      return skip;
    }
'''+src[j:]
    src=swap(src,'options(ui.parent,[["","Kein übergeordnetes Thema"],...board.cards.filter(x=>!descendant(x,c.id))',
             'const blocked105=descendants105(c.id);\n      options(ui.parent,[["","Kein übergeordnetes Thema"],...board.cards.filter(x=>!blocked105.has(x.id))')
    src=swap(src,'plane.onpointercancel=()=>{gesture=null;paint();};',
             'plane.onpointercancel=()=>{if(!gesture)return;const refocus=!!gesture.node;gesture=null;paint();if(refocus)focusCard();};')
    bundle=bundle[:a]+src+bundle[b:]
    bundle=swap(bundle,'area==="boards"?b.width/p.offsetWidth:', 'area==="boards"?(p.boardZoom105||b.width/p.offsetWidth):')
    css="""<style data-kt-base>
    #kt-hub70 .b70-scroll {contain:layout paint style}
    #kt-hub70 .b70-plane {overflow:clip;overflow-anchor:none}
    #kt-hub70 .b105-surface {position:relative;transform-origin:0 0}
    #kt-hub70 .b105-surface > svg {position:absolute;inset:0;pointer-events:none;fill:none;stroke:#a18bea;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
    #kt-hub70 .b105-surface .b70-card {contain:layout style paint}
    @media screen and (forced-colors:none) and (prefers-reduced-transparency:no-preference) {
      /* Only the translucent header needs a backdrop. The editing pane is opaque. */
      html:root[data-theme] body dialog#kt-hub70[open]:is([data-area=boards],[data-area=notes],[data-area=flow]):not(#slides-presentation) {
        backdrop-filter:none!important;
      }
      html:root[data-theme] body dialog#kt-hub70[open]:is([data-area=boards],[data-area=notes],[data-area=flow]) > header {
        backdrop-filter:var(--kt-glass-blur);
      }
    }
    </style>"""
    return header.replace('</head>',css+'</head>'),bundle
