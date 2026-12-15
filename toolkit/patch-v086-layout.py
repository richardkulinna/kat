"""Use document-space coordinates at the point where each editor commits a drag."""
from pathlib import Path

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError('Layout anchor '+old[:60])
        bundle=bundle.replace(old,new)
    # Present and Design already have page-relative rulers, grids, guides and magnet controls.
    edit('rulers:t.rulers===!0','rulers:t.rulers!==!1')
    edit('f.imageX=h.x+d.x,f.imageY=h.y+d.y','f.imageX=layout86.snap("writer",h.x+d.x,u),f.imageY=layout86.snap("writer",h.y+d.y,u)')
    edit('let p=h({...s,x:s.x+u.x,y:s.y+u.y}),m=qt().alignSnap&&!i.altKey?', '''if(layout86.enabled("motion",i)){
        u.x=layout86.snap("motion",s.x+u.x,i)-s.x;
        u.y=layout86.snap("motion",s.y+u.y,i)-s.y;
      }let p=h({...s,x:s.x+u.x,y:s.y+u.y}),m=qt().alignSnap&&!i.altKey&&!layout86.enabled("motion",i)?''')
    edit('clamp(g.x+dx,plane.offsetWidth-216)','clamp(layout86.snap("boards",g.x+dx,e),plane.offsetWidth-216)')
    edit('clamp(g.y+dy,plane.offsetHeight-136)','clamp(layout86.snap("boards",g.y+dy,e),plane.offsetHeight-136)')
    edit('v=!0,h&&!k&&(k=o.cloneNode(!0),k.inert=!0,k.removeAttribute("data-object-key")','''v=!0;
      if(!c&&layout86.enabled("data",j)){
        O=layout86.snap("data",o.offsetLeft+O,j)-o.offsetLeft;
        T=layout86.snap("data",o.offsetTop+T,j)-o.offsetTop;
      }
      h&&!k&&(k=o.cloneNode(!0),k.inert=!0,k.removeAttribute("data-object-key")''')
    edit('return a7((t.clientX-e.left)/e.width,(t.clientY-e.top)/e.height,Di().rotation)', '''let z=layout86.zoom("pdf");
      const coord=(d,w)=>Math.max(0,Math.min(1,layout86.snap("pdf",d/z,t)*z/w));
      return a7(coord(t.clientX-e.left,e.width),coord(t.clientY-e.top,e.height),Di().rotation)''')
    js=Path(__file__).with_name("layout86.js").read_text()
    edit('const toolkitWebsiteOpenedSamples = new Set();',js+'\nconst toolkitWebsiteOpenedSamples = new Set();')
    return header,bundle
