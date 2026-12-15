"""Avoid repainting both canvas rulers when only one axis changes."""
def apply(header,bundle):
    anchor = ' function draw(canvas,w,offset,z,vertical,color){'
    if bundle.count(anchor)!=1:
        raise ValueError('Missing unique layout86 draw routine')
    return header,bundle.replace(anchor,''' const axisKeys87=new WeakMap();
 function draw(canvas,w,offset,z,vertical,color){
   const key=[w,offset,z,vertical,color,devicePixelRatio].join("|");
   if(axisKeys87.get(canvas)===key)return;
   if(!axisKeys87.has(canvas))canvas.addEventListener("contextrestored",()=>{
     axisKeys87.set(canvas,null);
     signature=null;
     queue();
   });
   axisKeys87.set(canvas,key);''')
