const toolkitDataGroupIsolation = new WeakMap();
const toolkitDataGroupFrames = new WeakMap();

function toolkitDataCaptionGeometry(raw) {
  if (!raw || typeof raw !== "object" || ![raw.x, raw.y, raw.width, raw.scale, raw.rotation].every(Number.isFinite)) return null;
  return {x:_p(raw.x), y:_p(raw.y), width:Math.max(24, Math.min(1200, raw.width)),
    scale:Math.max(.25, Math.min(4, raw.scale)), rotation:raw.rotation % 360};
}

function toolkitDataCaptionPlacement(item, key, width, height) {
  const saved = toolkitDataCaptionGeometry(item.captionGeometry);
  if (saved) return saved;
  const {row, col} = xC(key);
  if (item.captionRow != null || item.captionColumn != null) {
    const target = uA(item, row, col);
    return {x:(target.column - col) * width, y:(target.row - row) * height, width:300, scale:1, rotation:0};
  }
  return {x:item.dx || 0, y:(item.dy || 0) + Aw(item).h + 6, width:300, scale:1, rotation:0};
}

function toolkitDataGroupCells(sheet, layout) {
  if (layout) return {width:Mr.cellWidth,height:Mr.cellHeight};
  return {width:111,height:Math.round(Math.max(27,(sheet.standard?.bodySize || 0) * 96 / 72 + 10))};
}

function toolkitDataTransformCaption(item, next, caption) {
  const before = Aw(item);
  const after = Aw(next);
  const scaleX = after.w / before.w;
  const scaleY = after.h / before.h;
  const angle = (next.rotation || 0) - (item.rotation || 0);
  const radians = angle * Math.PI / 180;
  const relativeX = (caption.x - (item.dx || 0) - before.w / 2) * scaleX;
  const relativeY = (caption.y - (item.dy || 0) - before.h / 2) * scaleY;
  return toolkitDataCaptionGeometry({
    x:(next.dx || 0) + after.w / 2 + relativeX * Math.cos(radians) - relativeY * Math.sin(radians),
    y:(next.dy || 0) + after.h / 2 + relativeX * Math.sin(radians) + relativeY * Math.cos(radians),
    width:caption.width * scaleX,
    scale:caption.scale * Math.min(scaleX,scaleY),
    rotation:caption.rotation + angle,
  });
}

function toolkitDataGroupMember(layer, key, member) {
  const attribute = member === "caption" ? "data-caption-key" :
    layer.id === "data-media-layer" ? "data-media-cell" : "data-object-key";
  return layer.querySelector(`[${attribute}="${CSS.escape(String(key))}"]`);
}

function toolkitDataRenderCaption(element, text, geometry, scale) {
  let content = element.firstElementChild;
  if (!content?.hasAttribute("data-linked-caption-text")) {
    content = document.createElement("span");
    content.dataset.linkedCaptionText = "";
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

function toolkitDataGroupFrame(layer, sheet, key) {
  const image = key != null && toolkitDataGroupMember(layer,key,"image");
  const caption = key != null && toolkitDataGroupMember(layer,key,"caption");
  const item = sheet?.media.get(key);
  let frame = toolkitDataGroupFrames.get(layer);
  const mode = toolkitDataGroupIsolation.get(layer);
  if (mode && (mode.key !== key || mode.sheet !== sheet)) toolkitDataGroupIsolation.delete(layer);
  if (!item?.caption || !image || !caption) {
    if (frame) frame.hidden = true;
    delete layer.dataset.linkedSelection;
    layer.querySelector('[data-linked-caption-active]')?.removeAttribute('data-linked-caption-active');
    return;
  }
  if (!frame) {
    frame = document.createElement("div");
    frame.className = "toolkit-data-linked-group-frame";
    frame.setAttribute("aria-hidden","true");
    toolkitDataGroupFrames.set(layer,frame);
  }
  if (frame.parentElement !== layer) layer.append(frame);
  frame.hidden = false;
  const single = mode?.key === key && mode.sheet === sheet && mode.member;
  layer.dataset.linkedSelection = single || "group";
  for (const other of layer.querySelectorAll('[data-linked-caption-active]')) {
    if (other !== caption || single !== "caption") other.removeAttribute("data-linked-caption-active");
  }
  caption.toggleAttribute("data-linked-caption-active",single === "caption");
  const a = image.getBoundingClientRect();
  const b = caption.getBoundingClientRect();
  const parent = layer.getBoundingClientRect();
  const scale = parent.width / Math.max(1,layer.offsetWidth) || 1;
  const left = Math.min(a.left,b.left), top = Math.min(a.top,b.top);
  Object.assign(frame.style,{
    left:(left - parent.left) / scale + "px", top:(top - parent.top) / scale + "px",
    width:(Math.max(a.right,b.right) - left) / scale + "px",
    height:(Math.max(a.bottom,b.bottom) - top) / scale + "px",
  });
}

function toolkitDataGroupContext(element, context) {
  const layer = element.closest("#data-media-layer,.data-layout-paper");
  const sheet = context.sheet;
  if (!layer || !sheet || !context.item.caption) return;
  const {key} = context;
  const mode = toolkitDataGroupIsolation.get(layer);
  const layout = layer.id !== "data-media-layer";
  const {width,height} = toolkitDataGroupCells(sheet,layout);
  const caption = toolkitDataGroupMember(layer,key,"caption");
  const base = toolkitDataCaptionPlacement(context.item,key,width,height);
  const original = caption && {translate:caption.style.translate,width:caption.style.width,fontSize:caption.style.fontSize,rotate:caption.style.rotate};
  return {layer,sheet,key,base,caption,original,layout,isolated:mode?.key === key && mode.sheet === sheet && mode.member === "image"};
}

function toolkitDataGroupImagePreview(context, item, next, scale) {
  if (!context?.caption) return;
  const {caption,base} = context;
  const geometry = context.isolated ? base : toolkitDataTransformCaption(item,next,base);
  if (!geometry) return;
  Object.assign(caption.style,{translate:`${(geometry.x-base.x)*scale}px ${(geometry.y-base.y)*scale}px`,
    rotate:geometry.rotation+"deg",width:geometry.width*scale+"px",fontSize:11*geometry.scale*scale+"px"});
  toolkitDataGroupFrame(context.layer,context.sheet,context.key);
}

function toolkitDataResetImagePreview(context) {
  if (!context?.caption) return;
  Object.assign(context.caption.style,context.original);
}

function toolkitDataBindLinkedGroups(layer, current, select) {
  const layout = layer.id !== "data-media-layer";
  const material = event => {
    const target = event.target.closest("[data-media-cell],[data-object-key],[data-caption-key]");
    const member = target?.hasAttribute("data-caption-key") ? "caption" : "image";
    const key = Number(target?.dataset.captionKey ?? target?.dataset.mediaCell ?? target?.dataset.objectKey);
    const sheet = current();
    const item = sheet?.media.get(key);
    return target && item?.caption && {target,member,key,sheet,item};
  };
  toolkitBindGroupClickGuard(layer,event=>{
    const hit = material(event);
    return hit && `${hit.key}:${hit.member}`;
  });
  layer.addEventListener("dblclick", event => {
    const hit = material(event);
    if (!hit || event.target.closest(".data-layout-resize,.toolkit-linked-chart-control") ||
        !toolkitConfirmGroupDoubleClick(layer,`${hit.key}:${hit.member}`)) return;
    event.preventDefault();
    event.stopPropagation();
    select(hit.key);
    toolkitDataGroupIsolation.set(layer,hit);
    toolkitDataGroupFrame(layer,hit.sheet,hit.key);
    if (layout) hit.target.focus({preventScroll:true});
  },true);
  layer.addEventListener("pointerdown", event => {
    const hit = material(event);
    const mode = toolkitDataGroupIsolation.get(layer);
    if (mode && (!hit || hit.key !== mode.key || hit.member !== mode.member)) {
      toolkitDataGroupIsolation.delete(layer);
      toolkitDataGroupFrame(layer,mode.sheet,hit?.key);
    }
    if (!hit || event.button || hit.member !== "caption") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const {target,sheet,item,key} = hit;
    const image = toolkitDataGroupMember(layer,key,"image");
    const cells = toolkitDataGroupCells(sheet,layout);
    const geometry = toolkitDataCaptionPlacement(item,key,cells.width,cells.height);
    const visual = target.getBoundingClientRect();
    const cssScale = layout ? 1 : Oh / 100;
    const interfaceScale = layer.getBoundingClientRect().width / Math.max(1,layer.offsetWidth);
    const inputScale = cssScale * interfaceScale || 1;
    const isolated = mode?.key === key && mode.sheet === sheet && mode.member === "caption";
    const grip = isolated && event.target.closest("[data-grip]")?.dataset.grip;
    const start = {x:event.clientX,y:event.clientY};
    const original = {translate:target.style.translate,width:target.style.width,fontSize:target.style.fontSize,rotate:target.style.rotate};
    const textHeight = target.offsetHeight / cssScale;
    const imageTranslate = image?.style.translate;
    let changed;
    target.setPointerCapture(event.pointerId);
    const move = next => {
      if (next.pointerId !== event.pointerId) return;
      const dx = (next.clientX-start.x)/inputScale;
      const dy = (next.clientY-start.y)/inputScale;
      if (!changed && Math.abs(dx) + Math.abs(dy) < 3) return;
      let caption;
      if (grip === "rotate") {
        const angle = Lp({x:visual.x,y:visual.y,width:visual.width,height:visual.height,rotation:geometry.rotation},
          start,{x:next.clientX,y:next.clientY},next.shiftKey);
        caption = toolkitDataCaptionGeometry({...geometry,rotation:angle});
      } else if (grip) {
        const sized = th({x:geometry.x,y:geometry.y,width:geometry.width,height:textHeight,rotation:geometry.rotation},
          grip,{x:dx,y:dy},{proportional:true,centered:next.ctrlKey||next.metaKey,min:24,max:1200});
        caption = toolkitDataCaptionGeometry({...geometry,x:sized.x,y:sized.y,width:sized.width,scale:geometry.scale*sized.width/geometry.width});
      } else caption = toolkitDataCaptionGeometry({...geometry,x:geometry.x+dx,y:geometry.y+dy});
      if (!caption) return;
      changed = {...item,captionGeometry:caption,...!isolated&&{dx:_p((item.dx||0)+dx),dy:_p((item.dy||0)+dy)}};
      Object.assign(target.style,{translate:`${(caption.x-geometry.x)*cssScale}px ${(caption.y-geometry.y)*cssScale}px`,
        width:caption.width*cssScale+"px",fontSize:caption.scale*11*cssScale+"px",rotate:caption.rotation+"deg"});
      if (!isolated && image) image.style.translate = `${dx*cssScale}px ${dy*cssScale}px`;
      toolkitDataGroupFrame(layer,sheet,key);
    };
    const cleanup = next => {
      if (next.pointerId !== event.pointerId) return;
      target.removeEventListener("pointermove",move);
      for (const type of ["pointerup","pointercancel","lostpointercapture"]) target.removeEventListener(type,cleanup);
      target.ownerDocument.removeEventListener("keydown", cancel);
      Object.assign(target.style,original);
      if (image) image.style.translate = imageTranslate;
      if (next.type === "pointerup" && current() === sheet && sheet.media.get(key) === item) {
        if (changed) Fu(sheet,{media:[{key,old:item,value:changed}]});
        select(key,Boolean(changed));
      }
      toolkitDataGroupFrame(layer,sheet,key);
    };
    const cancel = next => {
      if (next.key !== "Escape") return;
      next.preventDefault();
      cleanup({type:"pointercancel",pointerId:event.pointerId});
    };
    target.ownerDocument.addEventListener("keydown",cancel);
    target.addEventListener("pointermove",move);
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) target.addEventListener(type,cleanup);
  },true);
  const escape = event => {
    const active = toolkitDataGroupIsolation.get(layer);
    if (!active || active.sheet !== current() || event.key !== "Escape" || event.defaultPrevented) return;
    if (layout && !layer.closest("dialog")?.open || !layout && Me("workspace").hidden) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitDataGroupIsolation.delete(layer);
    toolkitDataGroupFrame(layer,active.sheet,active.key);
  };
  (layout ? layer.closest("dialog") : Me("workspace"))?.addEventListener("keydown",escape,true);
}
