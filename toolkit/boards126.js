      // The control hull is a conservative test. Subdivide only links with
      // both endpoints outside the viewport, so a curve crossing a corner is
      // retained without drawing hundreds of unrelated diagonal branches.
      function crossing126(v,x0,y0,x1,y1,x2,y2,x3,y3,depth=0){
        if(Math.max(x0,x1,x2,x3)<v.left||Math.min(x0,x1,x2,x3)>v.right||
           Math.max(y0,y3)<v.top||Math.min(y0,y3)>v.bottom)return false;
        if(depth===6||x0>=v.left&&x0<=v.right&&y0>=v.top&&y0<=v.bottom||
           x3>=v.left&&x3<=v.right&&y3>=v.top&&y3<=v.bottom)return true;
        const x01=(x0+x1)/2,y01=(y0+y1)/2,x12=(x1+x2)/2,y12=(y1+y2)/2;
        const x23=(x2+x3)/2,y23=(y2+y3)/2;
        const x012=(x01+x12)/2,y012=(y01+y12)/2,x123=(x12+x23)/2,y123=(y12+y23)/2;
        const x=(x012+x123)/2,y=(y012+y123)/2;
        return crossing126(v,x0,y0,x01,y01,x012,y012,x,y,depth+1)||
               crossing126(v,x,y,x123,y123,x23,y23,x3,y3,depth+1);
      }
      const linked126=(v,p,x,y)=>crossing126(v,p.x+105,p.y+64,p.x+275,p.y+64,x-60,y+64,x+105,y+64);
      const cache126=[];
      let view126;
      dragEdges114=g=>{
        const id=g.node.dataset.card;
        const to={x:g.toX,y:g.toY};
        for(const {c,x,y,parent:p} of incident114.get(id)||[]){
          const src=c.id===id?p:to,tx=c.id===id?to.x:x,ty=c.id===id?to.y:y;
          let edge=edges.get(c.id);
          if(virtual&&view126&&!linked126(view126,src,tx,ty)){
            if(edge){edge.remove();edges.delete(c.id)}
            continue;
          }
          if(!edge){edge=svg("path",{});layer.append(edge);edges.set(c.id,edge)}
          const d=curve114(src,tx,ty);
          if(edge.getAttribute("d")!==d)edge.setAttribute("d",d);
        }
      };
