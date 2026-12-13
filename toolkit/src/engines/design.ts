interface Layer {id:string;opacity:number;x:number;y:number;width:number;height:number;locked:boolean;visible:boolean}
type Surface={width:number;height:number;transparent:boolean;background:string;layers:Layer[]};
type Create=(tag:string,attributes:Record<string,string|number>)=>SVGElement;
export function layer(item:Layer,editable:boolean,create:Create,transform:string,art:SVGElement){
  const node=create('g',{transform,opacity:item.opacity/100});
  if(editable) {
    node.dataset.layer=item.id;
    node.dataset.layerLocked=String(item.locked);
    node.append(create("rect",{x:item.x,y:item.y,width:item.width,height:item.height,fill:"transparent"}));
  }
  node.append(art);
  return node;
}
export function paint(target:SVGElement,board:Surface,editable:boolean,create:Create,render:(item:Layer,editable:boolean)=>SVGElement){
  const {width,height}=board;
  target.setAttribute("viewBox","0 0 "+width+" "+height);
  const staged=document.createDocumentFragment();
  if(!board.transparent)staged.append(create("rect",{width,height,fill:board.background,"aria-hidden":"true"}));
  for(const item of board.layers)if(item.visible)staged.append(render(item,editable));
  target.replaceChildren(staged);
}
