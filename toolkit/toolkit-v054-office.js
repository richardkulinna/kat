const toolkitOfficeValidationAttributes = {
  type: 16, errorStyle: 16, imeMode: 24, operator: 24,
  allowBlank: 5, showDropDown: 5, showInputMessage: 5, showErrorMessage: 5,
  errorTitle: 255, error: 255, promptTitle: 255, prompt: 255,
};
const toolkitOfficeValidationRange = /^\$?[A-Z]{1,3}\$?[1-9]\d{0,6}(?::\$?[A-Z]{1,3}\$?[1-9]\d{0,6})?$/u;

function toolkitOfficeValidations(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 4096).flatMap(entry => {
    if (typeof entry?.sqref !== "string" || entry.sqref.length > 32767) return [];
    const ranges = entry.sqref.trim().split(/\s+/u);
    if (!ranges.every(range => toolkitOfficeValidationRange.test(range))) return [];
    const rule = {sqref: ranges.join(" ")};
    for (const [attribute, maxLength] of Object.entries(toolkitOfficeValidationAttributes)) {
      if (typeof entry[attribute] === "string" && entry[attribute].length <= maxLength) {
        rule[attribute] = entry[attribute];
      }
    }
    for (const key of ["formula1", "formula2"]) {
      if (typeof entry[key] === "string" && entry[key].length <= 8192) rule[key] = entry[key];
    }
    return [rule];
  });
}

function toolkitOfficeReadValidations(worksheet) {
  const validations = Ua(worksheet.documentElement, "dataValidations");
  return toolkitOfficeValidations(_4(validations, "dataValidation").slice(0, 4096).map(rule => {
    const entry = {};
    for (const key of ["sqref", ...Object.keys(toolkitOfficeValidationAttributes)]) {
      if (rule.hasAttribute(key)) entry[key] = rule.getAttribute(key);
    }
    for (const key of ["formula1", "formula2"]) {
      const formula = Ua(rule, key);
      if (formula) entry[key] = formula.textContent;
    }
    return entry;
  }));
}

function toolkitOfficeWriteValidations(entries) {
  if (!entries?.length) return "";
  const rules = entries.map(({formula1, formula2, ...attributes}) => {
    const xmlAttributes = Object.entries(attributes).map(([key, value]) => ` ${key}="${uv(value)}"`).join("");
    const formulas = [formula1, formula2].map((formula, index) => {
      const name = `formula${index + 1}`;
      return formula === undefined ? "" : `<${name}>${uv(formula)}</${name}>`;
    }).join("");
    return `<dataValidation${xmlAttributes}>${formulas}</dataValidation>`;
  }).join("");
  return `<dataValidations count="${entries.length}">${rules}</dataValidations>`;
}

function toolkitOfficeElapsedFormat(formatId, exactFormat) {
  const format = exactFormat.trim().toLowerCase();
  if (format === "[h]:mm") return "elapsedMinutes";
  if (format === "[h]:mm:ss" || !format && formatId === 46) return "elapsedSeconds";
  return "";
}

function toolkitOfficeDisplayElapsed(value, format) {
  const includesSeconds = format === "elapsedSeconds";
  const unitsPerHour = includesSeconds ? 3600 : 60;
  const total = Math.round(Math.abs(value) * 24 * unitsPerHour);
  if (!Number.isSafeInteger(total)) return null;
  const pad = number => String(number).padStart(2, "0");
  const hours = Math.floor(total / unitsPerHour);
  const minutes = includesSeconds ? Math.floor(total / 60) % 60 : total % 60;
  return `${value < 0 && total ? "−" : ""}${hours}:${pad(minutes)}${includesSeconds ? `:${pad(total % 60)}` : ""}`;
}

const toolkitOfficeDrawing = "http://schemas.openxmlformats.org/drawingml/2006/main";
const toolkitOfficeSides = ["left", "right", "top", "bottom"];
const toolkitOfficeShapePresets = {
  rectangle: "rect", ellipse: "ellipse", diamond: "diamond", hexagon: "hexagon", triangle: "triangle",
};

function toolkitOfficePictureGeometry(shape, radius, width, height, image, cover = false) {
  const size = Math.min(width, height);
  if (!(size > 0) || !(image.naturalWidth > 0) || !(image.naturalHeight > 0)) return null;
  const preset = shape && shape !== "rectangle" ? toolkitOfficeShapePresets[shape] : radius > 0 ? "roundRect" : "rect";
  if ((!preset || preset === "rect") && !cover) return null;
  const crop = cover ? {
    l: Math.round(Math.max(0, 1 - width * image.naturalHeight / (height * image.naturalWidth)) * 50000),
    t: Math.round(Math.max(0, 1 - height * image.naturalWidth / (width * image.naturalHeight)) * 50000),
  } : null;
  return {preset: preset || "rect", adjustment: Math.round(Math.min(.5, Math.max(0, radius / size || 0)) * 100000), crop};
}

function toolkitOfficeDrawingNode(document, tag, attributes = {}) {
  const node = document.createElementNS(toolkitOfficeDrawing, "a:" + tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function toolkitOfficeApplyPicture(picture, geometry) {
  if (!picture || !geometry) return;
  const preset = picture.getElementsByTagNameNS(toolkitOfficeDrawing, "prstGeom")[0];
  const blip = picture.getElementsByTagNameNS(toolkitOfficeDrawing, "blip")[0];
  if (!preset || !blip) return;
  const document = picture.ownerDocument;
  preset.setAttribute("prst", geometry.preset);
  const adjustments = toolkitOfficeDrawingNode(document, "avLst");
  if (geometry.preset === "roundRect") {
    adjustments.append(toolkitOfficeDrawingNode(document, "gd", {name:"adj", fmla:"val " + geometry.adjustment}));
  }
  preset.replaceChildren(adjustments);
  if (geometry.crop && (geometry.crop.l || geometry.crop.t)) {
    const {l, t} = geometry.crop;
    const rect = toolkitOfficeDrawingNode(document, "srcRect", {l, r:l, t, b:t});
    const old = blip.parentElement.getElementsByTagNameNS(toolkitOfficeDrawing, "srcRect")[0];
    if (old) old.replaceWith(rect);
    else blip.after(rect);
  }
}

function toolkitOfficeReadPicture(picture, width, height) {
  const presetNode = picture?.getElementsByTagNameNS(toolkitOfficeDrawing, "prstGeom")[0];
  const preset = presetNode?.getAttribute("prst");
  const frameShape = Object.keys(toolkitOfficeShapePresets).find(key => toolkitOfficeShapePresets[key] === preset);
  const crop = picture?.getElementsByTagNameNS(toolkitOfficeDrawing, "srcRect")[0];
  const cover = crop && ["l", "t", "r", "b"].some(side => Number(crop.getAttribute(side)) > 0);
  const radius = toolkitOfficeReadRadius(presetNode, width, height);
  return {...frameShape && (frameShape !== "rectangle" || cover) && {frameShape},
    ...cover && {imageFit:"cover"}, ...radius > 0 && {radius}};
}

function toolkitOfficeReadRadius(preset, width, height) {
  if (preset?.getAttribute("prst") !== "roundRect") return 0;
  const guide = [...preset.getElementsByTagNameNS(toolkitOfficeDrawing, "gd")].find(node => node.getAttribute("name") === "adj");
  const percent = guide?.getAttribute("fmla")?.match(/^val\s+(\d+)$/u)?.[1] ?? 16667;
  return Math.min(.5, Number(percent) / 100000) * Math.min(width, height);
}

async function toolkitOfficeWriteWordPictures(blob, pictures) {
  if (!pictures.length) return blob;
  const entries = Lm(new Uint8Array(await blob.arrayBuffer()));
  const uri = "word/document.xml";
  const xml = zS(entries[uri]);
  for (const drawing of dk(xml, "drawing")) {
    const properties = dk(drawing, "docPr")[0];
    const index = properties?.getAttribute("name")?.match(/^Kulinna-Office-Picture-(\d+)$/u)?.[1];
    if (index === undefined) continue;
    const item = pictures[Number(index)];
    if (!item) continue;
    properties.setAttribute("name", item.alt);
    toolkitOfficeApplyPicture(drawing, item.geometry);
  }
  entries[uri] = op(new XMLSerializer().serializeToString(xml));
  return new Blob([ap(entries, {level:4})], {type:blob.type});
}

function toolkitOfficeReadWordPicture(drawing, image, width, height) {
  const shape = toolkitOfficeReadPicture(drawing, width, height);
  if (shape.frameShape || shape.radius) image.dataset.frameShape = shape.frameShape || "rectangle";
  if (shape.radius) image.dataset.frameRadius = String(Math.min(96, shape.radius));
  if (shape.imageFit) image.dataset.imageFit = shape.imageFit;
}

function toolkitOfficeColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/iu.test(value) ? value : null;
}

function toolkitOfficeBorder(value) {
  const styles = ["none", "solid", "dashed", "dotted"];
  if (!value || !styles.includes(value.style)) return null;
  const color = toolkitOfficeColor(value.color) || "#000000";
  return {style:value.style, color, width:Math.max(0, Math.min(24, Number(value.width) || 0))};
}

function toolkitOfficeBorders(value) {
  const sides = toolkitOfficeSides.flatMap(side => {
    const border = toolkitOfficeBorder(value?.[side]);
    return border ? [[side, border]] : [];
  });
  return sides.length ? Object.fromEntries(sides) : null;
}

function toolkitOfficeWordCell(cell) {
  if (!cell) return {};
  const fill = toolkitOfficeColor(cell.fill);
  const borders = toolkitOfficeBorders(cell.borders);
  return {
    ...fill && {shading:{type:vW.CLEAR, fill:fill.slice(1)}},
    ...borders && {borders:Object.fromEntries(Object.entries(borders).map(([side, border]) => {
      const styles = {solid:"single", dashed:"dashed", dotted:"dotted", none:"nil"};
      return [side, {style:!border.width ? "nil" : styles[border.style],
        size:Math.max(2, Math.min(96, Math.round(border.width * 6))), color:border.color.slice(1)}];
    }))},
  };
}

function toolkitOfficeWordReadCells(word, html) {
  const tables = dk(word, "tbl");
  const parsed = [...html.querySelectorAll("table")];
  if (tables.length !== parsed.length) return;
  tables.forEach((table, tableIndex) => {
    const rows = [...table.children].filter(row => row.localName === "tr");
    const domRows = [...parsed[tableIndex].rows];
    if (rows.length !== domRows.length) return;
    rows.forEach((row, rowIndex) => {
      const cells = [...row.children].filter(cell => cell.localName === "tc");
      if (cells.length !== domRows[rowIndex].cells.length) return;
      cells.forEach((cell, cellIndex) => {
        const properties = Mf(cell, "tcPr");
        const fill = toolkitOfficeColor("#" + gh(Mf(properties, "shd"), "fill"));
        const borderNodes = Mf(properties, "tcBorders");
        const styles = {nil:"none", none:"none", single:"solid", dashed:"dashed", dotted:"dotted", double:"solid"};
        const borders = Object.fromEntries(toolkitOfficeSides.flatMap(side => {
          const line = Mf(borderNodes, side);
          const style = styles[gh(line, "val")];
          return style ? [[side, {style, width:style === "none" ? 0 : (Number(gh(line, "sz")) || 6) / 6,
            color:toolkitOfficeColor("#" + gh(line, "color")) || "#000000"}]] : [];
        }));
        if (fill || Object.keys(borders).length) {
          domRows[rowIndex].cells[cellIndex].dataset.kulinnaCell = JSON.stringify({fill, borders});
        }
      });
    });
  });
}

function toolkitOfficeSetPptCell(cell, format) {
  if (!cell || !format) return;
  const properties = cell.getElementsByTagNameNS(toolkitOfficeDrawing, "tcPr")[0];
  if (!properties) return;
  const document = cell.ownerDocument;
  const fill = toolkitOfficeColor(format.fill), text = toolkitOfficeColor(format.text);
  const solid = color => {
    const element = toolkitOfficeDrawingNode(document, "solidFill");
    element.append(toolkitOfficeDrawingNode(document, "srgbClr", {val:color.slice(1).toUpperCase()}));
    return element;
  };
  if (fill) {
    const old = [...properties.children].find(node => node.localName.endsWith("Fill"));
    if (old) old.replaceWith(solid(fill));
    else properties.insertBefore(solid(fill), [...properties.children].find(node => node.localName === "extLst") || null);
  }
  if (text) {
    for (const run of cell.getElementsByTagNameNS(toolkitOfficeDrawing, "rPr")) {
      const old = [...run.children].find(node => node.localName.endsWith("Fill"));
      if (old) old.replaceWith(solid(text));
      else run.prepend(solid(text));
    }
  }
  const lines = {left:"lnL", right:"lnR", top:"lnT", bottom:"lnB"};
  for (const [side, value] of Object.entries(toolkitOfficeBorders(format.borders) ?? {})) {
    const name = lines[side], old = [...properties.children].find(node => node.localName === name);
    const line = toolkitOfficeDrawingNode(document, name, {w:Math.round(value.width * 9525)});
    if (value.style === "none" || !value.width) line.append(toolkitOfficeDrawingNode(document, "noFill"));
    else line.append(solid(value.color), toolkitOfficeDrawingNode(document, "prstDash",
      {val:{solid:"solid", dashed:"dash", dotted:"dot"}[value.style]}));
    if (old) old.replaceWith(line);
    else properties.insertBefore(line, [...properties.children].find(node => {
      const order = Object.values(lines);
      return !order.includes(node.localName) || order.indexOf(node.localName) > order.indexOf(name);
    }) || null);
  }
}

function toolkitOfficeReadPptCells(table, color) {
  return Object.fromEntries(s0(table, "tr").flatMap((row, rowIndex) => s0(row, "tc").flatMap((cell, columnIndex) => {
    const properties = gn(cell, "tcPr");
    const fill = color(s0(properties, "solidFill")[0], null);
    const text = color(s0(gn(cell, "rPr"), "solidFill")[0], null);
    const lines = {left:"lnL", right:"lnR", top:"lnT", bottom:"lnB"};
    const borders = Object.fromEntries(Object.entries(lines).flatMap(([side, tag]) => {
      const line = s0(properties, tag)[0];
      if (!line) return [];
      const pattern = gn(line, "prstDash")?.getAttribute("val") || "";
      const style = gn(line, "noFill") ? "none" : /dot/iu.test(pattern) ? "dotted" : /dash/iu.test(pattern) ? "dashed" : "solid";
      return [[side, {style, width:style === "none" ? 0 : Number(line.getAttribute("w") || 9525) / 9525,
        color:color(s0(line, "solidFill")[0], "#000000")}]];
    }));
    return fill || text || Object.keys(borders).length ? [[rowIndex + ":" + columnIndex, {fill, text, borders}]] : [];
  })));
}

const toolkitOfficeExcelBorders = {
  hair:["solid", .5], thin:["solid", 1], medium:["solid", 2], thick:["solid", 3],
  dashed:["dashed", 1], mediumDashed:["dashed", 2], dotted:["dotted", 1],
  dashDot:["dashed", 1], mediumDashDot:["dashed", 2], dashDotDot:["dotted", 1],
  mediumDashDotDot:["dotted", 2], slantDashDot:["dashed", 2], double:["solid", 3],
};

function toolkitOfficeReadExcelBorders(border, palette) {
  return toolkitOfficeBorders(Object.fromEntries(toolkitOfficeSides.flatMap(side => {
    const element = Ua(border, side);
    const profile = toolkitOfficeExcelBorders[element?.getAttribute("style")];
    return profile ? [[side, {style:profile[0], width:profile[1], color:n7e(Ua(element, "color"), palette) || "#000000"}]] : [];
  })));
}

function toolkitOfficeWriteExcelBorder(value) {
  const borders = toolkitOfficeBorders(value);
  if (!borders || !Object.values(borders).some(border => border.style !== "none" && border.width > 0)) return 0;
  return "<border>" + toolkitOfficeSides.map(side => {
    const border = borders[side];
    if (!border || border.style === "none" || !border.width) return `<${side}/>`;
    const style = border.style === "solid" ? border.width <= .5 ? "hair" : border.width < 1.5 ? "thin" :
      border.width < 2.5 ? "medium" : "thick" : border.style === "dotted" ? "dotted" :
        border.width < 1.5 ? "dashed" : "mediumDashed";
    return `<${side} style="${style}"><color rgb="FF${border.color.slice(1).toUpperCase()}"/></${side}>`;
  }).join("") + "<diagonal/></border>";
}

function toolkitOfficeDataGridSize(sheet) {
  return {width:111, height:Math.round(Math.max(27, (sheet.standard?.bodySize ?? 11) * 96 / 72 + 10))};
}

function toolkitOfficeExcelAnchorPixels(anchor, size) {
  if (!anchor) return null;
  const column = Number(Ua(anchor, "col")?.textContent);
  const row = Number(Ua(anchor, "row")?.textContent);
  if (!Number.isInteger(column) || !Number.isInteger(row)) return null;
  const x = Number(Ua(anchor, "colOff")?.textContent || 0) / 9525;
  const y = Number(Ua(anchor, "rowOff")?.textContent || 0) / 9525;
  return {column, row, x:column * size.width + x, y:row * size.height + y};
}

function toolkitOfficeXlsxImages(parts, read, path, worksheet) {
  const media = new Map(), size = toolkitOfficeDataGridSize({});
  if (!Ua(worksheet.documentElement, "drawing")) return media;
  let bytes = 0;
  for (const drawing of zF(read, path).values()) {
    if (drawing.type !== "drawing") continue;
    const relationships = zF(read, drawing.path);
    for (const anchor of read(drawing.path)?.documentElement.children ?? []) {
      const picture = Ua(anchor, "pic");
      if (!picture) continue;
      const from = toolkitOfficeExcelAnchorPixels(Ua(anchor, "from"), size);
      if (!from || from.row < 0 || from.row >= 1000 || from.column < 0 || from.column >= 80) continue;
      const key = tr(from.row, from.column);
      if (media.has(key)) continue;
      const relationship = eEt(gn(picture, "blip")) || gn(picture, "blip")?.getAttributeNS(UZ, "embed");
      const source = relationships.get(relationship)?.path;
      const type = source?.match(/^xl\/media\/[^/]+\.(png|jpe?g|gif)$/iu)?.[1].toLowerCase();
      if (!type || !parts[source] || (bytes += parts[source].length) > 30 * 1024 * 1024) continue;
      const transform = gn(picture, "xfrm");
      const to = toolkitOfficeExcelAnchorPixels(Ua(anchor, "to"), size);
      const extent = Ua(anchor, "ext") || Ua(transform, "ext");
      const width = Number(extent?.getAttribute("cx")) / 9525 || to && to.x - from.x;
      const height = Number(extent?.getAttribute("cy")) / 9525 || to && to.y - from.y;
      if (!(width > 0) || !(height > 0)) continue;
      const geometry = toolkitOfficeReadPicture(picture,width,height);
      const item = CD({kind:"image", src:"data:image/" + (type === "jpg" ? "jpeg" : type) + ";base64," + xFe(parts[source]),
        alt:gn(picture, "cNvPr")?.getAttribute("descr"), size:Math.max(width,height), ratio:width / height,
        dx:from.x - from.column * size.width - 3, dy:from.y - from.row * size.height - 3,
        rotation:Number(transform?.getAttribute("rot") || 0) / 60000,
        frameShape:geometry.frameShape || (geometry.radius ? "rectangle" : undefined),
        frameRadius:geometry.radius, imageFit:geometry.imageFit});
      if (item) media.set(key,item);
    }
  }
  return media;
}

async function toolkitOfficeXlsxDrawings(files, sheet, index) {
  const media = [...(sheet.media ?? [])].filter(([, item]) => item.kind === "image" || item.kind === "icon");
  if (!media.length) return files;
  const grid = toolkitOfficeDataGridSize(sheet);
  const path = `xl/drawings/drawing${index}.xml`, relations = `xl/drawings/_rels/drawing${index}.xml.rels`;
  const packageFiles = files ?? {};
  const relationshipNodes = packageFiles[relations] ? [KB("rId1","chart",`../charts/chart${index}.xml`)] : [];
  const xml = new DOMParser().parseFromString(packageFiles[path] ??
    `<xdr:wsDr xmlns:xdr="${yC}/spreadsheetDrawing" xmlns:a="${yC}/main" xmlns:r="${UZ}"/>`, "application/xml");
  for (const [key, item] of media) {
    const data = item.kind === "icon" ? await $c(item.name, item.color, item.stroke) : await $Mt(item.src);
    const source = data.match(/^data:image\/(png|jpe?g|gif);base64,([a-z0-9+/=\r\n]+)$/iu);
    if (!source) continue;
    const {w, h} = Aw(item);
    const image = await mp(data);
    const geometry = toolkitOfficePictureGeometry(item.frameShape, item.frameRadius, w, h, image, item.imageFit === "cover");
    const x = Math.max(0, key % 80 * grid.width + 3 + (item.dx || 0));
    const y = Math.max(0, Math.floor(key / 80) * grid.height + 3 + (item.dy || 0));
    const column = Math.floor(x / grid.width), row = Math.floor(y / grid.height);
    const width = Math.round(w * 9525), height = Math.round(h * 9525);
    const rotation = Math.round((item.rotation || 0) * 60000);
    const identifier = relationshipNodes.length + 2;
    const name = `toolkit-${index}-${identifier}.${source[1] === "jpeg" ? "jpg" : source[1]}`;
    packageFiles["xl/media/" + name] = Uint8Array.from(atob(source[2]), char => char.charCodeAt(0));
    const rel = "rId" + identifier;
    relationshipNodes.push(KB(rel, "image", "../media/" + name));
    const anchorSource = `<xdr:oneCellAnchor xmlns:xdr="${yC}/spreadsheetDrawing" xmlns:a="${yC}/main" xmlns:r="${UZ}">
      <xdr:from><xdr:col>${column}</xdr:col><xdr:colOff>${Math.round((x - column * grid.width) * 9525)}</xdr:colOff>
      <xdr:row>${row}</xdr:row><xdr:rowOff>${Math.round((y - row * grid.height) * 9525)}</xdr:rowOff></xdr:from>
      <xdr:ext cx="${width}" cy="${height}"/><xdr:pic>
      <xdr:nvPicPr><xdr:cNvPr id="${identifier}" name="Bild ${identifier}" descr="${uv(item.alt)}"/><xdr:cNvPicPr/></xdr:nvPicPr>
      <xdr:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
      <xdr:spPr><a:xfrm rot="${rotation}"><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm>
      <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`;
    const anchor = xml.importNode(new DOMParser().parseFromString(anchorSource, "application/xml").documentElement,true);
    toolkitOfficeApplyPicture(Ua(anchor, "pic"), geometry);
    xml.documentElement.append(anchor);
  }
  if (!relationshipNodes.length) return files;
  packageFiles[path] = new XMLSerializer().serializeToString(xml);
  packageFiles[relations] = _Z(relationshipNodes);
  packageFiles[`xl/worksheets/_rels/sheet${index}.xml.rels`] = _Z([KB("rId1","drawing",`../drawings/drawing${index}.xml`)]);
  return packageFiles;
}

function toolkitOfficeDataCell(sheet, row, column, format) {
  const table = typeof toolkitDataTableCell === "function" ? toolkitDataTableCell(sheet, row, column) : null;
  if (!table) return format;
  return {...table.fill && {fill:table.fill}, ...table.text && {color:table.text}, ...format,
    borders:{...format?.borders, ...table.borders}};
}

function toolkitOfficeDataCells(sheet) {
  const cells = new Set([...sheet.cells.keys(), ...sheet.formats.keys()]);
  for (const range of sheet.tableStyles ?? []) {
    for (let row = range.top; row <= range.bottom; row++) {
      for (let column = range.left; column <= range.right; column++) cells.add(tr(row, column));
    }
  }
  return cells;
}

function toolkitOfficeChartPalette(profile) {
  const paper = profile?.colors[7] ?? "#ffffff";
  const ink = profile ? br(profile, paper) : "#0f1728";
  const colors = [];
  for (const hue of profile ? Im(profile) : ewt) {
    const color = profile ? hr(profile, paper, hue, 3, colors) : hue;
    if (!colors.includes(color) && Xn(color, paper) >= 2.9) colors.push(color);
  }
  return index => colors[index % colors.length] || ink;
}

function toolkitOfficeChartSeries(colorAt, type, chartType, index, length) {
  const fill = color => `<a:solidFill><a:srgbClr val="${color.slice(1).toUpperCase()}"/></a:solidFill>`;
  if (chartType === "pie" || chartType === "doughnut") {
    return Array.from({length}, (_, point) =>
      `<c:dPt><c:idx val="${point}"/><c:spPr>${fill(colorAt(point))}</c:spPr></c:dPt>`).join("");
  }
  const color = fill(colorAt(index));
  if (chartType === "bar" || chartType === "area") return `<c:spPr>${color}</c:spPr>`;
  const line = type === "points" || chartType === "scatter" ? "<a:noFill/>" : color;
  return `<c:spPr><a:ln>${line}</a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:spPr>${color}<a:ln>${color}</a:ln></c:spPr></c:marker>`;
}

function toolkitOfficeDataBorders(node, style) {
  for (const [side, border] of Object.entries(style?.borders ?? {})) {
    node.style.setProperty("border-" + side, border.style === "none" ? "0" : `${border.width}px ${border.style} ${border.color}`);
  }
}
