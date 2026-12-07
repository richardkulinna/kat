function toolkitAvifBox(view, start, end) {
  if (start + 8 > end || start + 8 > view.byteLength) return null;
  const shortSize = view.getUint32(start);
  const type = view.getUint32(start + 4);
  const header = shortSize === 1 ? 16 : 8;
  if (start + header > end || start + header > view.byteLength) return null;
  const size = shortSize === 1 ? Number(view.getBigUint64(start + 8)) : shortSize || end - start;
  if (!Number.isSafeInteger(size) || size < header || start + size > end) return null;
  return {type, payload: start + header, end: start + size};
}

function toolkitAvifHeader(view, size = view.byteLength) {
  const box = toolkitAvifBox(view, 0, size);
  if (box?.type !== 0x66747970 || box.end > view.byteLength || box.end - box.payload < 8 ||
      (box.end - box.payload) % 4) return false;
  for (let offset = box.payload; offset < box.end; offset += offset === box.payload ? 8 : 4) {
    const brand = view.getUint32(offset);
    if (brand === 0x61766966 || brand === 0x61766973) return true;
  }
  return false;
}

async function toolkitAvifValidate(blob, validateSize = lx) {
  if (!blob.size || blob.size > 18 * 1024 * 1024) throw new Error("Wähle ein Bild mit höchstens 18 MB.");
  const view = new DataView(await blob.arrayBuffer());
  if (!toolkitAvifHeader(view)) throw new Error("Die Datei hat keinen gültigen AVIF-Kopf.");
  const ranges = [{start: 0, end: view.byteLength}];
  let boxes = 0;
  let hasDimensions = false;
  while (ranges.length) {
    const {start, end} = ranges.pop();
    for (let offset = start; offset < end;) {
      const box = toolkitAvifBox(view, offset, end);
      if (!box || ++boxes > 512) throw new Error("Die AVIF-Dateistruktur ist ungültig.");
      offset = box.end;
      if (box.type === 0x6d657461) { // meta FullBox
        if (box.end - box.payload < 4) throw new Error("Die AVIF-Metadaten sind ungültig.");
        ranges.push({start: box.payload + 4, end: box.end});
      } else if (box.type === 0x69707270 || box.type === 0x6970636f) { // iprp or ipco
        ranges.push({start: box.payload, end: box.end});
      } else if (box.type === 0x69737065) { // ispe
        if (box.end - box.payload < 12) throw new Error("Die AVIF-Größe ist ungültig.");
        validateSize(view.getUint32(box.payload + 4), view.getUint32(box.payload + 8));
        hasDimensions = true;
      }
    }
  }
  if (!hasDimensions) throw new Error("Die AVIF-Datei enthält keine lesbare Bildgröße.");
}

function toolkitAvifFileHint(file) {
  return file.type === "image/avif" || /\.avif$/iu.test(file.name);
}

async function toolkitAvifRasterData(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    lx(image.naturalWidth, image.naturalHeight);
    const png = Loe(image, 4096).toDataURL("image/png");
    if (png.length < 27 * 1024 * 1024) return png;
    return Loe(image, 2048).toDataURL("image/png");
  } finally { URL.revokeObjectURL(url); }
}
