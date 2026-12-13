type Layer={id:string;type:string;w:number;h:number;studio72?:{master?:string}};
type Project={layers:Layer[];fps:number;studio72?:{shutter?:number}};
type Pose={scale:number;opacity:number;blur:number};
type GetPose=(p:Project,l:Layer,time:number,draft:unknown)=>Pose;
type Draw=(ctx:CanvasRenderingContext2D,layer:Layer,pose:Pose,invalidate:unknown)=>void;
export function draw(ctx:CanvasRenderingContext2D,p:Project,l:Layer,time:number,draft:unknown,invalidate:unknown,pose:GetPose,paint:Draw){
  const master=l.studio72?.master&&p.layers.find(a=>a.id===l.studio72?.master&&a.type===l.type);
  const appearance=master?{...master,w:l.w,h:l.h}:l;
  const exposure=(p.studio72?.shutter||0)/360*1000/p.fps;
  const n=exposure?6:1;
  for(let i=0;i<n;i++){
    const sample=pose(p,l,i?Math.max(0,time-i*exposure/(n-1)):time,draft);
    if(sample.opacity<=0||sample.scale<=0)continue;
    const blur=sample.blur>.1;
    if(blur)ctx.save();
    try{
      if(blur){
        const {a,b}=ctx.getTransform();
        ctx.filter="blur("+(sample.blur*Math.hypot(a,b))+"px)";
      }
      const faded=n===1?sample:{...sample,opacity:sample.opacity/(n-(n-i-1)*sample.opacity/100)};
      paint(ctx,appearance,faded,invalidate);
    }finally{if(blur)ctx.restore();}
  }
}
