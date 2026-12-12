const toolkitInvoiceWriteFonts = {
  Helvetica: "Arial",
  TimesRoman: "Times New Roman",
  Courier: "Courier New",
};
const toolkitInvoiceCopyLabel = "Bearbeitungskopie";

function toolkitInvoiceWriteFont(font, layout) {
  return font === "Custom" ? da(layout.customFont?.name) || "Arial" : toolkitInvoiceWriteFonts[font] || toolkitInvoiceBundledFont(font)?.family || "Arial";
}

function toolkitInvoiceStandardFont(family, layout) {
  if (layout.customFont?.name?.toLowerCase() === family.toLowerCase()) return "Custom";
  const bundled = toolkitInvoiceBundledFont(family);
  if (bundled) return bundled.family;
  if (/mono|courier|consolas|workbench/iu.test(family)) return "Courier";
  if (!/sans/iu.test(family) && /serif|garamond|times|georgia|baskervill|caslon/iu.test(family)) return "TimesRoman";
  return "Helvetica";
}

function toolkitInvoiceWriteStandard(layout) {
  const saved = Xr(layout.standard);
  if (saved) return saved;
  const font = toolkitInvoiceWriteFont(layout.font, layout);
  return Xr({
    name: "Rechnung",
    basis: "neutral",
    colors: [layout.accent, null, null, null, null, null, "#0f1728", "#ffffff"],
    bodyFont: font,
    headingFont: font,
    subtitleFont: font,
    bodySize: 10,
    headingScale: 2.45,
    subtitleScale: 1.15,
    leading: layout.density === "compact" ? 1.15 : 1.3,
    gap: layout.density === "compact" ? .32 : .48,
  });
}

function toolkitInvoiceApplyStandard(layout, profile) {
  const standard = Xr(profile);
  if (!standard) return layout;
  const accent = standard.colors[0];
  const ink = standard.colors[6];
  const font = toolkitInvoiceStandardFont(standard.bodyFont, layout);
  const margins = standard.writerMargins;
  const result = {
    ...layout,
    standard,
    accent,
    font,
    density: standard.leading < 1.25 ? "compact" : "normal",
    margin: !margins ? layout.margin : Math.max(margins.left, margins.right) >= 24 ? "wide" : "normal",
  };
  if (layout.editorial?.blocks) {
    const blocks = Object.fromEntries(Object.entries(layout.editorial.blocks).map(([key, block]) => {
      if (key === "logo") return [key, block];
      const title = key === "title";
      const heading = title ? standard.headingFont : standard.bodyFont;
      return [key, {
        ...block,
        font: toolkitInvoiceStandardFont(heading, layout),
        fontSize: Math.min(42, standard.bodySize * (title ? standard.headingScale : 1)),
        color: title ? accent : ink,
        lineHeight: standard.leading,
      }];
    }));
    result.editorial = {...layout.editorial, blocks};
  }
  return toolkitInvoiceLayout(result);
}

function toolkitInvoiceWriteBlock(type, value, options = {}) {
  const {level, align, lineHeight, font, fontSize, color, bold, italic} = options;
  const attrs = {
    ...level && {level},
    ...align && {textAlign: align},
    ...lineHeight && {lineSpacing: lineHeight},
  };
  const style = {
    ...font && {fontFamily: font},
    ...fontSize && {fontSize: `${fontSize}pt`},
    ...color && {color},
  };
  const lines = [value].flat().flatMap(part => {
    const text = typeof part === "object" && part ? part.text : part;
    const colors = typeof part === "object" && part ? {...style, color: part.color} : style;
    const marks = [...bold ? [{type: "bold"}] : [], ...italic ? [{type: "italic"}] : [],
      ...Object.keys(colors).length ? [{type: "textStyle", attrs: colors}] : []];
    return String(text ?? "").split(/\r?\n/u).map(line => ({line, marks}));
  });
  const content = lines.flatMap(({line, marks}, index) => [
    ...index ? [{type: "hardBreak"}] : [],
    ...line ? [{type: "text", text: line, ...marks.length && {marks}}] : [],
  ]);
  return {type, ...Object.keys(attrs).length && {attrs}, ...content.length && {content}};
}

function toolkitInvoiceWriteStyle(block, layout, standardFont = layout.standard?.bodyFont) {
  if (!block) return {};
  const {font, fontSize, color, align, lineHeight, weight} = block;
  const inherits = standardFont && toolkitInvoiceStandardFont(standardFont, layout) === font;
  return {font: font && !inherits ? toolkitInvoiceWriteFont(font, layout) : null,
    fontSize, color, align, lineHeight, ...(weight && {bold: weight === "bold"})};
}

function toolkitInvoiceWriteTable(rows, widths, hasHeader = false, style = null) {
  return {
    type: "table",
    content: rows.map((row, rowIndex) => ({
      type: "tableRow",
      content: row.map((content, column) => ({
        type: hasHeader && rowIndex === 0 ? "tableHeader" : "tableCell",
        attrs: {colwidth: [widths[column]], ...style && {kulinnaCell:toolkitResolveTableCell(style,"invoice-template",rowIndex,hasHeader)}},
        content,
      })),
    })),
  };
}

function toolkitInvoiceWriteContent(sections, form, total) {
  if (sections.content) return sections.content;
  const keys = new Map(Object.entries(toolkitInvoiceBlockTitles).map(([key, title]) => [title, key]));
  const blocks = Object.fromEntries(sections.map(([title, ...lines]) => [keys.get(title), lines]));
  const columns = [
    {key: "position", label: "Pos."}, {key: "description", label: "Leistung"},
    {key: "quantity", label: "Menge"}, {key: "price", label: "Einzelpreis"},
    ...form.smallBusiness ? [] : [{key: "rate", label: "USt."}],
    {key: "net", label: "Netto"},
  ];
  const rows = total.lines.map((line, index) => ({...line, position: String(index + 1),
    price: toolkitInvoiceMoney(toolkitInvoiceUnits(line.price)), rate: `${line.rate} %`,
    net: toolkitInvoiceMoney(line.net)}));
  return {blocks, columns, rows, gross: toolkitInvoiceMoney(total.gross)};
}

function toolkitInvoiceWriteServices(content, layout, width) {
  const {columns, rows} = content;
  const style = toolkitInvoiceWriteStyle(layout.editorial?.blocks?.services, layout);
  const tableStyle = toolkitTableDefaultStyle("invoice-template",layout.standard);
  const weight = {position: 7, description: 34, quantity: 13, price: 17, rate: 10, net: 17};
  const sum = columns.reduce((result, column) => result + (weight[column.key] ?? 12), 0);
  const widths = columns.map(column => Math.round(width * (weight[column.key] ?? 12) / sum));
  widths[widths.length - 1] += width - widths.reduce((totalWidth, cell) => totalWidth + cell, 0);
  const cell = (value, key, row) => [toolkitInvoiceWriteBlock("paragraph", value, {
    ...style, color:toolkitResolveTableCell(tableStyle,"invoice-template",row,true).text ?? style.color,
    bold:row === 0, align:["price","rate","net"].includes(key) ? "right" : "left",
  })];
  const header = columns.map(column => cell(column.label,column.key,0));
  const data = rows.map((row,index) => columns.map(({key}) => {
    const value = key === "quantity" ? toolkitInvoiceQuantity(row) : row[key];
    return cell(value,key,index + 1);
  }));
  return toolkitInvoiceWriteTable([header,...data],widths,true,tableStyle);
}

async function toolkitInvoiceWriteLogo(layout, issuer) {
  if (!layout.logo || layout.logoMode === "none") return null;
  const image = new Image();
  image.src = layout.logo;
  try { await image.decode(); } catch { return null; }
  const box = layout.editorial?.blocks?.logo;
  const width = Math.min(168, box?.width ? box.width * 4 / 3 : 132);
  const height = Math.min(84, box?.height ? box.height * 4 / 3 : 64);
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const wrap = box?.align === "center" ? "flow" : box?.align ?? (layout.heading === "right" ? "left" : "right");
  return {type: "image", attrs: {src: layout.logo, alt: `Logo von ${issuer}`, wrap,
    width: Math.max(10, Math.round(image.naturalWidth * scale)), height: Math.max(10, Math.round(image.naturalHeight * scale))}};
}

function toolkitInvoiceWriteFlow(content, layout, width) {
  const geometry = layout.editorial?.blocks;
  const positions = layout.order
    .filter(key => content.blocks[key]?.length || key === "services" && content.rows.length)
    .map(key => ({key, layout: geometry?.[key]}));
  if (geometry) {
    for (const decoration of layout.editorial.decorations ?? []) {
      positions.push({key: "decoration", layout: decoration});
    }
    positions.sort((a, b) => (a.layout?.y ?? Infinity) - (b.layout?.y ?? Infinity) || (a.layout?.x ?? 0) - (b.layout?.x ?? 0));
  }
  const section = ({key, layout: box}) => {
    const style = toolkitInvoiceWriteStyle(box, layout);
    if (key === "decoration") return box.type === "rule" ? [{type: "horizontalRule"}]
      : box.text ? [toolkitInvoiceWriteBlock("paragraph", box.text, style)] : [];
    const heading = box?.showHeading === false ? [] : [toolkitInvoiceWriteBlock("heading", toolkitInvoiceBlockTitles[key],
      {...style, fontSize: null, level: 2})];
    if (key === "services" && content.columns.length && content.rows.length) {
      return [...heading, toolkitInvoiceWriteServices(content, layout, width)];
    }
    return [...heading, ...(content.blocks[key] ?? []).map((line, index, lines) =>
      toolkitInvoiceWriteBlock("paragraph", line, {...style, bold: style.bold ?? ((key === "issuer" || key === "recipient") && index === 0 ||
        key === "totals" && index === lines.length - 1), align: key === "totals" ? style.align ?? "right" : style.align}))];
  };
  const nodes = [];
  for (let index = 0; index < positions.length; index++) {
    const current = positions[index];
    const next = positions[index + 1];
    const header = ["details", "issuer", "recipient"];
    const headerPair = next && (geometry ? header.includes(current.key) && header.includes(next.key)
      : [current.key, next.key].sort().join(":") === "issuer:recipient");
    const a = current.layout;
    const b = next?.layout;
    const sideBySide = !geometry || a && b && a.x + a.width <= b.x + 3 && a.y < b.y + b.height && b.y < a.y + a.height;
    if (headerPair && sideBySide && width >= 420) {
      const firstWidth = a && b ? Math.round(width * a.width / (a.width + b.width)) : Math.floor(width / 2);
      const pair = toolkitInvoiceWriteTable([[section(current), section(next)]], [firstWidth, width - firstWidth]);
      nodes.push(pair);
      index++;
    } else nodes.push(...section(current));
  }
  return nodes;
}

async function toolkitInvoiceWriteExport(form, issue, total, draftSections) {
  const snapshot = issue ?? {date: toolkitInvoiceDate(), number: null};
  const sections = draftSections ?? (issue?.number
    ? toolkitInvoiceSections(form, snapshot, total ?? toolkitInvoiceTotals(form))
    : toolkitInvoicePreviewInput(form, snapshot).sections);
  const layout = sections.layout;
  const standard = toolkitInvoiceWriteStandard(layout);
  const margin = layout.margin === "wide" ? 24 : 18;
  const margins = standard.writerMargins ?? {top: 17, right: margin, bottom: 17, left: margin};
  const presentation = Gp({paper: "A4", language: "de-DE", standard, margins,
    footer: toolkitInvoiceHasWatermark() ? "Rechnungen · kulinna.art" : "", footerAlignment: "right"});
  // Keep the table's outer borders inside Write's rounded page and ruler dimensions.
  const width = Math.floor((210 - presentation.margins.left - presentation.margins.right) * 96 / 25.4) - 5;
  const subtitle = snapshot.number ? "Bearbeitungskopie · ausgestellte Rechnung im Rechnungsarchiv" : "Bearbeitungskopie · Rechnungsentwurf";
  const title = snapshot.number ? `Rechnung ${snapshot.number}` : "Rechnungsentwurf";
  const titleStyle = toolkitInvoiceWriteStyle(layout.editorial?.blocks?.title, layout, standard.headingFont);
  const logo = await toolkitInvoiceWriteLogo(layout, form.issuerName);
  const content = {
    type: "doc",
    content: [
      ...logo ? [logo] : [],
      toolkitInvoiceWriteBlock("heading", title, {...titleStyle, level: 1, align: titleStyle.align ?? layout.heading}),
      toolkitInvoiceWriteBlock("paragraph", subtitle, {italic: true}),
      ...toolkitInvoiceWriteFlow(toolkitInvoiceWriteContent(sections, form, total), layout, width),
    ],
  };
  const filename = `${title} – ${toolkitInvoiceCopyLabel}`;
  const document = {format: "kulinna-writer", version: 1, title: filename, presentation, content};
  return new File([JSON.stringify(document)], P8(filename, "kwrite"), {type: "application/json"});
}

function installToolkitInvoiceStandards() {
  let editor;
  mOe.set("invoice-template", () => editor?.button.isConnected ? {
    id: editor.id,
    profile: toolkitInvoiceWriteStandard(editor.getLayout()),
    apply: profile => editor.setLayout(toolkitInvoiceApplyStandard(editor.getLayout(), profile)),
  } : null);
  document.addEventListener("kulinna:invoice-template-editor", ({detail}) => {
    const {container, getLayout, setLayout, templateId} = detail;
    const id = templateId ?? crypto.randomUUID();
    const button = Po("button", "", "invoice-standard-open");
    button.type = "button";
    button.dataset.editStandard = "type";
    button.dataset.documentStandard = "invoice-template";
    button.dataset.icon = "sliders-horizontal";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "team-standards");
    button.innerHTML = _t("sliders-horizontal");
    button.firstElementChild?.setAttribute("aria-hidden", "true");
    button.append("Standards");
    button.addEventListener("click", () => {
      editor = {button, getLayout, setLayout, id};
    });
    container.append(button);
  });
}

queueMicrotask(installToolkitInvoiceStandards);
