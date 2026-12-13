interface Item {id:string;locked?:boolean}
interface Box {x:number;y:number;width:number;height:number}
export function paint(selection:Item[], Xt:HTMLElement, toolkitPresentIsolatedMember:()=>Item|undefined, toolkitPresentLinkedObjects:(items:Item[])=>Item[], Po:(tag:string,text:string,cls:string)=>HTMLElement, Gg:(cls:string)=>HTMLElement[], MO:(boxes:Box[])=>Box, Efe:(item:Item)=>Box, mr:()=>number) {
  let frame = Xt.querySelector<HTMLElement>(":scope > .slide-group-frame");
  const isolated = toolkitPresentIsolatedMember();
  const members = isolated ? toolkitPresentLinkedObjects([isolated]) : selection;
  const visibleMembers = isolated && selection[0]?.id === isolated.id
    ? members.map(item => item.id === isolated.id ? selection[0] : item) : members;
  Xt.toggleAttribute("data-toolkit-present-group-selected", visibleMembers.length > 1 && !isolated);
  if (visibleMembers.length < 2) { frame?.remove(); return; }
  if (!frame) {
    frame = Po("div", "", "slide-group-frame");
    frame.setAttribute("aria-hidden", "true");
    const grips = Gg("slide-resize");
    for (const grip of grips) grip.dataset.groupCorner = "";
    frame.append(...grips);
    Xt.append(frame);
  }
  const box = MO(visibleMembers.map(Efe));
  frame.style.left = box.x / 12 + "%";
  frame.style.top = box.y / mr() * 100 + "%";
  frame.style.width = box.width / 12 + "%";
  frame.style.height = box.height / mr() * 100 + "%";
  frame.toggleAttribute("data-present-isolated", Boolean(isolated));
  const locked = members.some(item => item.locked);
  for (const grip of frame.children) (grip as HTMLElement).hidden = Boolean(isolated) || locked;
}
