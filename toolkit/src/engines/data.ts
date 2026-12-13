interface Geometry {width:number;scale:number;rotation:number}
export function caption(element:HTMLElement,text:string,geometry:Geometry,scale:number,Gg:(kind:string)=>HTMLElement[]) {
  let content = element.firstElementChild;
  if (!content?.hasAttribute("data-linked-caption-text")) {
    content = document.createElement("span");
    content.setAttribute("data-linked-caption-text", "");
    element.replaceChildren(content);
    if (element.hasAttribute("data-caption-key")) element.append(...Gg("data-layout-resize"));
  }
  if (content.textContent !== text) content.textContent = text;
  Object.assign(element.style,{width:geometry.width * scale + "px",fontSize:11 * geometry.scale * scale + "px",
    rotate:geometry.rotation + "deg",transformOrigin:"top left"});
  if (element.hasAttribute("data-caption-key")) {
    element.title = "Doppelklick: Bildbeleg einzeln bearbeiten";
    element.tabIndex = -1;
  }
}
