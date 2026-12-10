const toolkitWriterFormatKeys = ["p", "1", "2", "3", "4", "5", "6", "quote"];

function toolkitWriterInstallStandardFormats() {
  const panel = document.getElementById("standards-formats-pane");
  if (!panel) return;
  const choices = [...panel.querySelectorAll("[data-writer-format-choice]")];
  const formats = [...panel.querySelectorAll("[data-writer-format-panel]")];
  function show(key) {
    for (const choice of choices) choice.setAttribute("aria-pressed", String(choice.dataset.writerFormatChoice === key));
    for (const format of formats) format.hidden = format.dataset.writerFormatPanel !== key;
  }
  for (const choice of choices) choice.addEventListener("click", () => show(choice.dataset.writerFormatChoice));
  // Browser constraint validation has to expose the selected format before focusing it.
  panel.addEventListener("invalid", event => {
    const format = event.target.closest("[data-writer-format-panel]");
    if (format?.hidden) show(format.dataset.writerFormatPanel);
  }, {capture:true});
}

function toolkitWriterStandardFormats(saved) {
  return Object.fromEntries(toolkitWriterFormatKeys.map(key => {
    const row = saved?.[key];
    return [key, {
      colorId: pOe(row?.colorId) ? row.colorId : "",
      after: toolkitWriterHeadingSpacing(row?.after),
      ...(Number(key) && {keepNext: row?.keepNext !== false, pageStart: row?.pageStart === true,
        next: row?.next === "same" ? "same" : "p"}),
    }];
  }));
}

function toolkitWriterRefreshStandardColors(fields, swatches) {
  for (const key of toolkitWriterFormatKeys) {
    const control = fields["writer-color-" + key];
    const current = control.value;
    control.replaceChildren(new Option("Automatisch", ""), ...swatches.map(swatch => new Option(swatch.name, swatch.id)));
    control.value = swatches.some(swatch => swatch.id === current) ? current : "";
  }
}

function toolkitWriterReadStandardFormats(fields) {
  return Object.fromEntries(toolkitWriterFormatKeys.map(key => [key, {
    colorId: fields["writer-color-" + key].value,
    after: fields["writer-after-" + key].value,
    ...(Number(key) && {keepNext: fields["writer-keep-" + key].checked,
      pageStart: fields["writer-start-" + key].checked, next: fields["writer-next-" + key].value}),
  }]));
}

function toolkitWriterWriteStandardFormats(fields, profile) {
  toolkitWriterRefreshStandardColors(fields, profile.swatches);
  for (const [key, row] of Object.entries(profile.writerFormats)) {
    const color = fields["writer-color-" + key];
    color.value = profile.swatches.some(swatch => swatch.id === row.colorId) ? row.colorId : "";
    fields["writer-after-" + key].value = row.after ?? "";
    if (!Number(key)) continue;
    fields["writer-keep-" + key].checked = row.keepNext;
    fields["writer-start-" + key].checked = row.pageStart;
    fields["writer-next-" + key].value = row.next;
  }
}

function toolkitWriterFormatRule(settings, key) {
  return !settings.useDocumentStyle && settings.standard?.writerFormats?.[key] || undefined;
}

function toolkitWriterFormatColor(settings, key, fallback) {
  const role = toolkitWriterFormatRule(settings, key)?.colorId;
  return settings.standard?.swatches.find(swatch => swatch.id === role)?.color ?? fallback;
}

function toolkitWriterFormatAfter(settings, key) {
  const after = toolkitWriterFormatRule(settings, key)?.after;
  return Number(key) ? settings.writerHeadingAfter ?? after ?? toolkitWriterHeadingSpacingResolved(settings) : after ?? null;
}

function toolkitWriterFormatVariables(settings) {
  const variables = {};
  for (const key of toolkitWriterFormatKeys) {
    const color = toolkitWriterFormatColor(settings, key, "");
    const after = toolkitWriterFormatAfter(settings, key);
    const rule = toolkitWriterFormatRule(settings, key);
    variables["--writer-format-" + key + "-color"] = color || "initial";
    variables["--writer-format-" + key + "-after"] = after === null ? "initial" : after + "pt";
    if (Number(key)) {
      variables["--writer-format-" + key + "-keep"] = rule?.keepNext ? "avoid-page" : "auto";
      variables["--writer-format-" + key + "-start"] = rule?.pageStart ? "page" : "auto";
    }
  }
  return variables;
}

function toolkitWriterNextBlock(view, position) {
  const node = view.state.doc.nodeAt(position);
  if (!node?.isTextblock) return null;
  const element = view.nodeDOM(position);
  if (!(element instanceof HTMLElement)) return null;
  const bounds = element.getBoundingClientRect();
  const scale = bounds.height / element.offsetHeight || 1;
  return {top: bounds.top, height:bounds.height, line: (parseFloat(getComputedStyle(element).lineHeight) || 16) * scale};
}

function toolkitWriterHeadingSpacing(value) {
  return FQ(value, 0, 72);
}

function toolkitWriterHeadingSpacingResolved(settings) {
  return settings.writerHeadingAfter ?? (!settings.useDocumentStyle ? settings.standard?.writerHeadingAfter : null) ?? null;
}

function toolkitWriterHeadingSpacingValue(settings) {
  const points = toolkitWriterHeadingSpacingResolved(settings);
  return points === null ? ".3em" : points + "pt";
}

function toolkitWriterHeadingDialog() {
  const settings = De.settings;
  const inherited = toolkitWriterHeadingSpacingResolved({...settings, writerHeadingAfter:null});
  B1("Überschriftenabstand", [
    {label:"Abstand nach Überschriften in pt", name:"spacing", kind:"number", min:0, max:72, step:.5, value:settings.writerHeadingAfter},
    {kind:"message", text:inherited === null ? "Ein leeres Feld verwendet den Abstand des aktuellen Stils." :
      "Ein leeres Feld übernimmt " + new Intl.NumberFormat("de-DE").format(inherited) + " pt aus dem Gestaltungsstandard."},
  ], ({spacing}) => Ek({writerHeadingAfter:toolkitWriterHeadingSpacing(spacing)}));
}

function toolkitWriterWordSpacing(node, settings, quote) {
  const spacing = {};
  if (node.attrs?.lineSpacing) spacing.line = Math.round(node.attrs.lineSpacing * 240);
  const key = node.type === "heading" ? String(node.attrs?.level ?? 1) : quote ? "quote" : "p";
  const after = toolkitWriterFormatAfter(settings, key);
  if (after !== null) spacing.after = Math.round(after * 20);
  const rule = toolkitWriterFormatRule(settings, key);
  return {...Object.keys(spacing).length && {spacing},
    ...Number(key) && rule && {keepNext:rule.keepNext},
    ...rule?.pageStart && {pageBreakBefore:true}};
}

function toolkitWriterTocSettings(saved = {}) {
  saved = saved && typeof saved === "object" ? saved : {};
  const levels = [1,2,3,4,5,6];
  return {
    levels:Array.isArray(saved.levels) ? levels.filter(level => saved.levels.includes(level)) : levels,
    titleStyle:["normal", "heading-1", "heading-2"].includes(saved.titleStyle) ? saved.titleStyle : "normal",
    titleSize:FQ(saved.titleSize, 8, 48), entrySize:FQ(saved.entrySize, 8, 36),
    pages:saved.pages !== false, links:saved.links !== false,
    numberFormat:["decimal", "roman", "roman-lower"].includes(saved.numberFormat) ? saved.numberFormat : "decimal",
    leader:["dots", "space", "line"].includes(saved.leader) ? saved.leader : "dots",
  };
}

function toolkitWriterTocNumber(page, format) {
  if (!Number.isInteger(page)) return "…";
  if (format === "decimal" || page > 3999) return String(page);
  let roman = "";
  for (const [amount, symbol] of [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]) {
    while (page >= amount) {
      page -= amount;
      roman += symbol;
    }
  }
  return format === "roman-lower" ? roman.toLowerCase() : roman;
}

const toolkitWriterTocTitle = "Inhaltsverzeichnis";
const toolkitWriterPageMaps = new WeakMap();
let toolkitWriterTocInspector;

function toolkitWriterTocData(headings, attrs) {
  const settings = toolkitWriterTocSettings(attrs?.settings);
  const {title, lines, keys} = Vp(toolkitWriterTocTitle, headings.map(heading => heading.text), attrs?.edits);
  const shown = headings.flatMap((heading, index) => settings.levels.includes(heading.level) ?
    [{...heading, index, text:lines[index], key:keys[index]}] : []);
  return {settings, title, shown};
}

function toolkitWriterApplyTocStyles(dom, settings) {
  dom.dataset.titleStyle = settings.titleStyle;
  dom.dataset.leader = settings.leader;
  for (const [field, variable] of [["titleSize", "--writer-toc-title-size"], ["entrySize", "--writer-toc-entry-size"]]) {
    if (settings[field] === null) dom.style.removeProperty(variable);
    else dom.style.setProperty(variable, settings[field] + "pt");
  }
}

function toolkitWriterWritePageLabel(element, page) {
  const label = toolkitWriterTocNumber(page, element.dataset.writerTocFormat);
  if (element.textContent !== label) element.textContent = label;
  if (Number.isInteger(page) && element.dataset.writerTocLink === "true") {
    element.setAttribute("aria-label", "Zum Kapitel auf Seite " + label);
  }
}

function toolkitWriterTocRow(heading, settings, pages) {
  const row = Po("li", "", "writer-toc-row");
  row.style.setProperty("--writer-toc-level", String(heading.level - 1));
  const name = Po("span", heading.text, "writer-toc-name");
  row.append(name);
  if (settings.pages || settings.links) {
    const leader = Po("span", "", "writer-toc-leader");
    leader.setAttribute("aria-hidden", "true");
    if (!settings.pages) leader.style.border = "0";
    const target = Po(settings.links ? "a" : "span", "", "writer-toc-page");
    if (settings.links) target.href = "#kulinna-heading-" + (heading.index + 1);
    if (settings.pages) {
      target.dataset.writerTocPageIndex = heading.index;
      target.dataset.writerTocFormat = settings.numberFormat;
      target.dataset.writerTocLink = String(settings.links);
      if (settings.links) target.setAttribute("aria-label", "Zum Kapitel");
      toolkitWriterWritePageLabel(target, pages?.[heading.index]);
    } else {
      target.append(kv("arrow-up-right"));
      target.setAttribute("aria-label", "Zum Kapitel");
    }
    row.append(leader, target);
  }
  return {row, name};
}

function toolkitWriterTocEditable(element, label, save) {
  element.contentEditable = "plaintext-only";
  element.spellcheck = false;
  element.setAttribute("role", "textbox");
  element.setAttribute("aria-label", label);
  let original;
  element.addEventListener("focus", () => { original = element.textContent; });
  element.addEventListener("blur", () => {
    const candidate = element.textContent.replace(/\s+/gu, " ").trim().slice(0, 8000);
    if (element.textContent !== (candidate || original)) element.textContent = candidate || original;
    if (candidate && candidate !== original) save(candidate);
  });
  element.addEventListener("keydown", event => {
    if (event.isComposing || !["Enter", "Escape"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") element.textContent = original;
    element.blur();
  });
}

function toolkitWriterTocView({editor, node, getPos}) {
  const dom = Po("div", "", "writer-toc");
  dom.contentEditable = "false";
  dom.dataset.writerToc = "";
  const titleRow = Po("div", "", "writer-toc-title-row");
  const titleText = Po("span", "", "writer-toc-title");
  const list = Po("ul", "", "writer-toc-list");
  const empty = Po("p", "Keine passenden Überschriften im Dokument.");
  let attrs = node.attrs;
  let previousShape;
  let rows = [];
  function updateAttrs(extra) {
    if (editor.isDestroyed) return;
    const position = getPos();
    if (typeof position !== "number") return;
    const current = editor.state.doc.nodeAt(position);
    if (current?.type.name !== "toc") return;
    editor.view.dispatch(editor.state.tr.setNodeMarkup(position, undefined, {...current.attrs, ...extra}));
  }
  function editTitle(value) {
    updateAttrs({edits:{title:value === toolkitWriterTocTitle ? "" : value.slice(0,300), entries:attrs.edits?.entries ?? []}});
  }
  function editEntry(key, value) {
    const entries = new Map(attrs.edits?.entries ?? []);
    const original = JSON.parse(key)[1];
    if (value === original) entries.delete(key);
    else entries.set(key, value);
    updateAttrs({edits:{title:attrs.edits?.title ?? "", entries:[...entries]}});
  }
  const gear = toolkitDocumentsControl("Inhaltsverzeichnis einstellen", "settings", () => {
    if (toolkitWriterTocInspector?.trigger === gear) toolkitWriterCloseTocOptions();
    else toolkitWriterOpenTocOptions(gear, () => toolkitWriterTocSettings(attrs.settings), settings => updateAttrs({settings}));
  }, true);
  gear.classList.add("writer-toc-options");
  gear.setAttribute("aria-expanded", "false");
  gear.setAttribute("aria-controls", "writer-toc-panel");
  toolkitWriterTocEditable(titleText, "Titel des Inhaltsverzeichnisses", editTitle);
  titleRow.append(titleText, gear);
  dom.append(titleRow, list, empty);
  function render() {
    const headings = lI(editor);
    const {settings, title, shown} = toolkitWriterTocData(headings, attrs);
    toolkitWriterApplyTocStyles(dom, settings);
    if (toolkitWriterTocInspector?.trigger === gear) toolkitWriterTocInspector.refresh(settings);
    if (document.activeElement !== titleText && titleText.textContent !== title) titleText.textContent = title;
    const shape = JSON.stringify([settings.pages, settings.links, settings.numberFormat, shown.map(({key, index, level}) => [key, index, level])]);
    if (shape !== previousShape) {
      previousShape = shape;
      rows = shown.map(heading => {
        const parts = toolkitWriterTocRow(heading, settings, toolkitWriterPageMaps.get(editor));
        toolkitWriterTocEditable(parts.name, "Eintrag im Inhaltsverzeichnis", value => editEntry(heading.key, value));
        const link = parts.row.querySelector("a");
        if (link) {
          link.href = "#";
          link.addEventListener("click", event => {
            event.preventDefault();
            const destination = lI(editor)[heading.index];
            if (destination) editor.chain().focus().setTextSelection(destination.pos).scrollIntoView().run();
          });
        }
        return parts;
      });
      list.replaceChildren(...rows.map(item => item.row));
      list.hidden = !rows.length;
      empty.hidden = !!rows.length;
    }
    rows.forEach(({name}, index) => {
      if (document.activeElement !== name && name.textContent !== shown[index].text) name.textContent = shown[index].text;
    });
  }
  editor.on("update", render);
  render();
  return {
    dom,
    stopEvent:event => !!event.target.closest?.("[contenteditable=plaintext-only], button, a"),
    ignoreMutation:() => true,
    update:next => {
      if (next.type !== node.type) return false;
      attrs = next.attrs;
      render();
      return true;
    },
    destroy:() => {
      if (toolkitWriterTocInspector?.trigger === gear) toolkitWriterCloseTocOptions(false);
      editor.off("update", render);
    },
  };
}

function toolkitWriterRenderTocExport(dom, editor, attrs, headings) {
  const {settings, title, shown} = toolkitWriterTocData(headings, attrs);
  toolkitWriterApplyTocStyles(dom, settings);
  const titleRow = Po("div", "", "writer-toc-title-row");
  titleRow.append(Po("span", title, "writer-toc-title"));
  const rows = Po("ul", "", "writer-toc-list");
  rows.append(...shown.map(heading => toolkitWriterTocRow(heading, settings, toolkitWriterPageMaps.get(editor)).row));
  dom.replaceChildren(titleRow, rows);
}

function toolkitWriterPaintTocPages({editor, paper, settings, sheets}) {
  const numbers = [...paper.querySelectorAll("[data-writer-toc-page-index]")];
  if (!numbers.length && !paper.querySelector("[data-writer-toc]")) return;
  const first = sheets.firstElementChild?.getBoundingClientRect();
  if (!first?.height) return;
  const step = sheets.children[1]?.getBoundingClientRect().top - first.top || first.height;
  const pages = lI(editor).map(heading => {
    const element = editor.view.nodeDOM(heading.pos - 1);
    const index = element instanceof HTMLElement ? Math.floor((element.getBoundingClientRect().top - first.top) / step) : 0;
    return settings.pageNumberStart + Math.max(0, Math.min(index, sheets.childElementCount - 1));
  });
  toolkitWriterPageMaps.set(editor, pages);
  for (const number of numbers) toolkitWriterWritePageLabel(number, pages[Number(number.dataset.writerTocPageIndex)]);
}

function toolkitWriterCloseTocOptions(focus = true) {
  if (!toolkitWriterTocInspector) return;
  const {panel, trigger} = toolkitWriterTocInspector;
  toolkitWriterTocInspector = undefined;
  panel.remove();
  trigger.setAttribute("aria-expanded", "false");
  if (focus && trigger.isConnected) trigger.focus({preventScroll:true});
}

function toolkitWriterOpenTocOptions(trigger, value, update) {
  toolkitWriterCloseTocOptions(false);
  const panel = Po("aside");
  panel.id = "writer-toc-panel";
  panel.setAttribute("aria-labelledby", "writer-toc-panel-heading");
  const head = Po("div", "", "writer-sidebar-title");
  const heading = Po("h2", "Inhaltsverzeichnis");
  heading.id = "writer-toc-panel-heading";
  heading.tabIndex = -1;
  head.append(heading, toolkitDocumentsControl("Verzeichniseinstellungen schließen", "x", () => toolkitWriterCloseTocOptions(), true));
  const fields = Po("div", "", "writer-toc-fields");
  const conditional = Po("div", "", "writer-toc-conditional");
  const observers = [settings => { conditional.hidden = !settings.pages; }];
  function refresh(settings) { for (const apply of observers) apply(settings); }
  function set(key, next) { update({...value(), [key]:next}); }
  function label(name, control, parent = fields) {
    const element = Po("label", name);
    element.append(control);
    parent.append(element);
    return element;
  }
  function select(name, key, choices, parent) {
    const field = Po("select");
    field.append(...choices.map(([id, title]) => new Option(title, id)));
    observers.push(settings => { field.value = settings[key]; });
    field.addEventListener("change", () => set(key, field.value));
    label(name, field, parent);
  }
  function numeric(name, key, max) {
    const field = Po("input");
    field.type = "number";
    field.min = 8;
    field.max = max;
    field.step = .5;
    observers.push(settings => {
      const points = settings[key] ?? "";
      if (field.value !== String(points)) field.value = points;
    });
    field.placeholder = "Nach Stil";
    field.addEventListener("change", () => {
      if (!field.reportValidity()) return;
      set(key, FQ(field.value, 8, max));
    });
    label(name, field);
  }
  function toggle(name, key) {
    const field = Po("input");
    field.type = "checkbox";
    observers.push(settings => { field.checked = settings[key]; });
    field.addEventListener("change", () => set(key, field.checked));
    label(name, field).classList.add("writer-toc-toggle");
  }
  select("Titelformat", "titleStyle", [["normal","Normaler Text"],["heading-1","Überschrift 1"],["heading-2","Überschrift 2"]]);
  numeric("Titelgröße in pt", "titleSize", 48);
  numeric("Eintragsgröße in pt", "entrySize", 36);
  const levels = Po("fieldset", "", "writer-toc-levels");
  levels.append(Po("legend", "Überschriftenebenen"));
  for (let level = 1; level <= 6; level++) {
    const button = Po("button", String(level));
    button.type = "button";
    button.dataset.toolkitNoIcon = "";
    button.setAttribute("aria-label", "Überschrift " + level);
    observers.push(settings => button.setAttribute("aria-pressed", String(settings.levels.includes(level))));
    button.addEventListener("click", () => {
      const enabled = new Set(value().levels);
      if (enabled.has(level)) enabled.delete(level);
      else enabled.add(level);
      set("levels", [...enabled]);
    });
    levels.append(button);
  }
  fields.append(levels);
  toggle("Seitenzahlen", "pages");
  select("Zahlenformat", "numberFormat", [["decimal","1, 2, 3"],["roman","I, II, III"],["roman-lower","i, ii, iii"]], conditional);
  select("Zwischen Eintrag und Seitenzahl", "leader", [["dots","Punkte"],["space","Abstand"],["line","Linie"]], conditional);
  fields.append(conditional);
  toggle("Zu Kapiteln verlinken", "links");
  panel.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitWriterCloseTocOptions();
  });
  panel.append(head, fields);
  const workbench = document.querySelector("#writer-workspace .writer-workbench");
  workbench.append(panel);
  toolkitWriterTocInspector = {panel, trigger, refresh};
  refresh(value());
  trigger.setAttribute("aria-expanded", "true");
  heading.focus({preventScroll:true});
}

function toolkitWriterEditPagePart(part) {
  const label = part === "header" ? "Kopfzeile" : "Fußzeile";
  const settings = De.settings;
  B1(label, [
    {label, name:"text", kind:"textarea", maxLength:280, value:settings[part]},
    {label:"Ausrichtung", name:"alignment", value:settings[part + "Alignment"], options:[
      {value:"left", label:"Links"}, {value:"center", label:"Mittig"}, {value:"right", label:"Rechts"},
    ]},
  ], ({text, alignment}) => Ek({[part]:text, [part + "Alignment"]:alignment}));
  const body = ft("writer-dialog-body");
  const field = body.querySelector('textarea[name="text"]');
  const actions = Po("div", "", "writer-page-tokens");
  actions.setAttribute("role", "group");
  actions.setAttribute("aria-label", "Automatische Felder einfügen");
  function add(text, icon, token) {
    actions.append(toolkitDocumentsControl(text, icon, () => {
      const {selectionStart, selectionEnd, value, maxLength} = field;
      if (value.length - (selectionEnd - selectionStart) + token.length > maxLength) {
        field.setCustomValidity("Für dieses Feld sind höchstens " + maxLength + " Zeichen verfügbar.");
        field.reportValidity();
        return;
      }
      field.setRangeText(token, selectionStart, selectionEnd, "end");
      field.dispatchEvent(new Event("input", {bubbles:true}));
      field.focus({preventScroll:true});
    }));
  }
  add("Seitenzahl", "hash", "{PAGE}");
  add("Seitenanzahl", "files", "{NUMPAGES}");
  field.closest("label").after(actions);
}

function toolkitWriterTocIsDefault(attrs) {
  const settings = toolkitWriterTocSettings(attrs?.settings);
  return !attrs?.edits?.entries?.length && settings.levels.length === 6 && settings.titleStyle === "normal" &&
    settings.titleSize === null && settings.entrySize === null && settings.pages && settings.links &&
    settings.numberFormat === "decimal" && settings.leader === "dots";
}

function toolkitWriterWordTocTargets(content) {
  const headings = [], byNode = new WeakMap();
  let customized = false;
  function plain(node) { return node.text ?? (node.content ?? []).map(plain).join(""); }
  function walk(nodes, raster = false) {
    for (const node of nodes) {
      if (node.type === "toc" && !raster && !toolkitWriterTocIsDefault(node.attrs)) customized = true;
      if (node.type === "heading") {
        const text = plain(node);
        if (text.trim()) {
          const heading = {text, level:node.attrs?.level ?? 1, target:raster ? null : "KulinnaChapter" + (headings.length + 1)};
          headings.push(heading);
          byNode.set(node, heading);
        }
      }
      if (node.content) walk(node.content, raster || node.type === "positioned");
    }
  }
  walk(content);
  return {headings, byNode, customized};
}

function toolkitWriterWordHeadingRuns(node, runs, targets) {
  const heading = targets.customized && targets.byNode.get(node);
  return heading?.target ? [new zWe({id:heading.target, children:runs})] : runs;
}

function toolkitWriterWordToc(attrs, editor, targets, width) {
  if (toolkitWriterTocIsDefault(attrs)) {
    return [new FXe(attrs?.edits?.title || toolkitWriterTocTitle, {hyperlink:true, headingStyleRange:"1-6"})];
  }
  const {settings, title, shown} = toolkitWriterTocData(targets.headings, attrs);
  const headingStyle = {"heading-1":qw.HEADING_1, "heading-2":qw.HEADING_2}[settings.titleStyle];
  const size = value => value === null ? {} : {size:Math.round(value * 2)};
  const titleLine = new Fr({heading:headingStyle, children:[new pd({text:title, bold:true, ...size(settings.titleSize)})]});
  const pages = toolkitWriterPageMaps.get(editor);
  const rows = shown.map(row => {
    const format = size(settings.entrySize);
    const position = (row.level - 1) * 200;
    const children = [new pd({text:row.text, ...format})];
    const link = settings.links && row.target;
    if (settings.pages) {
      children.push(new pd({children:[new yW]}));
      const page = toolkitWriterTocNumber(pages?.[row.index], settings.numberFormat);
      if (row.target) {
        const instruction = new jFt(row.target, {hyperlink:!!link});
        const switchArgument = {"roman":"ROMAN", "roman-lower":"roman"}[settings.numberFormat];
        if (switchArgument) instruction.root[instruction.root.length - 1] += " \\* " + switchArgument;
        children.push(new bf({children:[WQe(), instruction, u5()]}), new pd({text:page, ...format}), new bf({children:[d5()]}));
      } else {
        children.push(new pd({text:page, ...format}));
      }
    }
    const leader = {dots:"dot", space:"none", line:"underscore"}[settings.leader];
    return new Fr({indent:{left:position},
      ...settings.pages && {tabStops:[{type:"right", position:width, leader}]},
      children:link ? [new qWe({anchor:row.target, children})] : children,
    });
  });
  return [titleLine, ...rows];
}
