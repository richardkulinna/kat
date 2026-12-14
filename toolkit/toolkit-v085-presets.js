// Only measure on explicit application. Never reorder the slide's drawing layers.
function present85TextBounds(content, limit) {
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let top = Infinity, left = Infinity;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of node.data.matchAll(/\S+/gu)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      for (const rect of range.getClientRects()) {
        if (!rect.width || rect.right <= limit.left || rect.left >= limit.right ||
            rect.bottom <= limit.top || rect.top >= limit.bottom) continue;
        top = Math.min(top, Math.max(rect.top, limit.top));
        left = Math.min(left, Math.max(rect.left, limit.left));
      }
    }
  }
  return isFinite(top) ? {top, left} : null;
}

function present85ImageBounds(img, rotation, scale, limit) {
  const rect = img.getBoundingClientRect();
  if (!img.naturalWidth || !rect.width || !rect.height) return rect;
  const style = getComputedStyle(img);
  const w = parseFloat(style.width) * scale, h = parseFloat(style.height) * scale;
  const factor = (style.objectFit === "cover" ? Math.max : Math.min)(
    w / img.naturalWidth, h / img.naturalHeight);
  const dw = style.objectFit === "fill" ? w : factor * img.naturalWidth;
  const dh = style.objectFit === "fill" ? h : factor * img.naturalHeight;
  // Bound memory independently of the source file's resolution.
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1 / scale, 1200 / Math.max(rect.width, rect.height));
  canvas.width = Math.ceil(rect.width * ratio);
  canvas.height = Math.ceil(rect.height * ratio);
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  if (!ctx) return rect;
  ctx.scale(ratio, ratio);
  ctx.beginPath();
  ctx.rect(limit.left - rect.left, limit.top - rect.top, limit.width, limit.height);
  ctx.clip();
  ctx.translate(rect.width / 2, rect.height / 2);
  ctx.rotate(rotation * Math.PI / 180);
  ctx.beginPath();
  ctx.rect(-w/2, -h/2, w, h);
  ctx.clip();
  ctx.drawImage(img, -dw/2, -dh/2, dw, dh);
  let pixels;
  try {
    pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  } catch {
    // Cross-origin image. Account for letterboxing even without pixel access.
    return rotation ? rect : {left:rect.left + Math.max(0,(w-dw)/2), top:rect.top + Math.max(0,(h-dh)/2)};
  }
  let x = canvas.width, y = canvas.height;
  for (let row = 0; row < canvas.height && x > 0; ++row) {
    for (let col = 0; col < x; ++col) {
      if (pixels[4*(row*canvas.width + col)+3]) {
        x = col;
        y = Math.min(y, row);
        break;
      }
    }
  }
  return y < canvas.height ? {left:rect.left + x/ratio, top:rect.top + y/ratio} : null;
}

function present85ApplyPreset(mode) {
  My();
  const stage = Xt.getBoundingClientRect();
  const scale = stage.width / Xt.offsetWidth;
  if (!scale || !stage.width) return;
  const nodes = new Map([...Xt.querySelectorAll(":scope > .slide-object")].map(node => [node.dataset.id, node]));
  const ordered = [];
  for (const object of yt().objects) {
    const content = nodes.get(object.id)?.querySelector(".slide-content");
    if (!content || object.opacity === 0) continue;
    const rect = content.getBoundingClientRect();
    const limit = new DOMRect(Math.max(rect.left,stage.left), Math.max(rect.top,stage.top),
      Math.min(rect.right,stage.right) - Math.max(rect.left,stage.left),
      Math.min(rect.bottom,stage.bottom) - Math.max(rect.top,stage.top));
    if (limit.width <= 0 || limit.height <= 0) continue;
    let bounds = limit;
    if (L3(object) || ["citation","bibliography"].includes(object.type)) bounds = present85TextBounds(content, limit);
    if (object.type === "image" && content.querySelector("img")) {
      bounds = present85ImageBounds(content.querySelector("img"), object.rotation, scale, limit);
    }
    if (!bounds) continue;
    ordered.push({object, top:bounds.top, left:bounds.left});
  }
  if (!ordered.length && mode !== "none") return Yr("Auf dieser Folie ist kein Objekt sichtbar.");
  ordered.sort((a,b) => a.top - b.top || a.left - b.left);
  en(() => {
    for (const object of yt().objects) object.entrance = kb();
    if (mode === "none") return;
    ordered.forEach(({object}, order) => {
      const click = mode === "click" || order === 0;
      const preset = mode === "story" ? (L3(object) ? "letterRise" : object.type === "image" ? "zoom" : "fade")
        : mode === "click" ? "rise" : mode;
      object.entrance = kb({preset, order, start:click ? "click" : "with",
        duration:preset === "letterRise" ? 900 : 460, delay:click ? 0 : 160});
    });
  });
  Yr(mode === "none" ? "Eingänge entfernt." : "Vorlage angewendet. Der erste Klick startet die Animation.");
}

je("slides-whole-preset").addEventListener("change", event => {
  const mode = event.target.value;
  event.target.value = "";
  if (mode) present85ApplyPreset(mode);
});
