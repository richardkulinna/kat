"""Prioritize visible PDF sheets and retain transient comment anchors."""


def apply(header, bundle):
    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"PDF scheduler anchor {key[:90]}")
        bundle = bundle.replace(key, replacement, 1)

    start = bundle.index("  function choose92(){", bundle.index("  function glide100(){"))
    end = bundle.index("  let settle;", start)
    edit(bundle[start:end], '''  // Blank visible sheets first, before upgrading an existing preview or
  // speculatively rasterising the adjacent page. Ties follow the viewport.
  function choose92(){
    if(pending.size<=1)return nextPage(pending);
    const viewport=rc.getBoundingClientRect();
    const center=(viewport.top+viewport.bottom)/2;
    let best,cost=Infinity;
    for(const frame of pending){
      const {top,bottom}=frame.getBoundingClientRect();
      const above=bottom<=viewport.top,below=top>=viewport.bottom;
      const score=above||below?
        Math.max(0,top-viewport.bottom,viewport.top-bottom)+
          ((direction92>0?above:below)?5000:0):
        Math.max(0,top-center,center-bottom)-(frame.firstChild?.width?10000:20000);
      if(score<cost){best=frame;cost=score}
    }
    return best;
  }
''')
    edit('''  pdf77Comment?.remove();
  pdf77Outline?.remove();''','''  pdf77Comment?.remove();
  pdf77Comment=null;
  pdf77Outline?.remove();''')
    edit('near.delete(f);pending.delete(f);', 'if(!near.delete(f))continue;\n          pending.delete(f);')
    # Keep one observer in both directions. Rebuilding the observer previously
    # left the new leading edge uncovered during rapid reversals.
    edit('''    let observed92=1;
    function observe92(direction){
      pdf77Observer?.disconnect();
      observed92=direction;
      const ahead=Math.min(3200,Math.max(1100,rc.clientHeight*3.5));
      const behind=Math.min(1500,Math.round(ahead*.55));
      const margins=direction>0?[behind,ahead]:[ahead,behind];''',
         '''    function observe92(){
      const margin=Math.min(3200,Math.max(1100,rc.clientHeight*3.5));''')
    edit('''      },{root:rc,rootMargin:margins[0]+"px 0px "+margins[1]+"px 0px"});''',
         '''      },{root:rc,rootMargin:margin+"px 0px"});''')
    edit('    observe92(1);\n    let pivot92=last92=rc.scrollTop;',
         '    observe92();\n    last92=rc.scrollTop;')
    edit('''      // Ignore small trackpad reversals before changing the preload direction.
      if(direction92===observed92)pivot92=y;
      else if(Math.abs(y-pivot92)>80){pivot92=y;observe92(direction92)}
''', '')
    edit('''      if(pdf77Comment?.isConnected)pdf77Comment.remove();''',
         '''      if(pdf77Comment?.isConnected&&pdf77Comment.style.visibility!=="hidden")
        pdf77Comment.style.visibility="hidden";''')
    edit('''      if(token!==mL||Mh.hidden||Zk||Jlt()||!document.getSelection()?.isCollapsed)return;''',
         '''      if(token!==mL||Mh.hidden)return;
      if(pdf77Comment?.isConnected)pdf77Comment.reposition122?.();
      if(Zk||Jlt()||!document.getSelection()?.isCollapsed||
         document.getElementById("toolkit-inline-comment")?.hidden===false)return;''')
    # The selection's live range and its captured anchor must survive a scroll.
    # Reposition only when scrolling has stopped, without recomputing text boxes.
    edit('''  button.style.left=Math.max(6,Math.min(innerWidth-button.offsetWidth-6,bounds.right-button.offsetWidth))+"px";
  const top100=bounds.top>button.offsetHeight+12?bounds.top-button.offsetHeight-6:bounds.bottom+6;
  button.style.top=Math.max(6,Math.min(innerHeight-button.offsetHeight-6,top100))+"px";''',
         '''  button.reposition122=(box)=>{
    const bounds=box??frame100.querySelector(".pdf81-selection i")?.getBoundingClientRect()??range.getBoundingClientRect();
    const view=rc.getBoundingClientRect();
    if(!frame100.isConnected||bounds.right<=view.left||bounds.left>=view.right||
       bounds.bottom<=view.top||bounds.top>=view.bottom){
      button.style.visibility="hidden";return;
    }
    const width=button.offsetWidth,height=button.offsetHeight;
    button.style.left=Math.max(view.left+6,Math.min(view.right-width-6,bounds.right-width))+"px";
    const top=bounds.top>view.top+height+12?bounds.top-height-6:bounds.bottom+6;
    button.style.top=Math.max(view.top+6,Math.min(view.bottom-height-6,top))+"px";
    button.style.visibility="";
  };
  button.reposition122(bounds);''')
    return header, bundle
