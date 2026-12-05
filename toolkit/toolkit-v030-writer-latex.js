function toolkitWriterLatexLayout(source, spacing = 1) {
  const layout = yZ(source);
  if (!layout.before) return layout;
  const line = new RegExp(`^(?:\\r?\\n){1,${spacing}}`, "u");
  const head = line.exec(layout.body)?.[0] ?? "";
  const body = layout.body.slice(head.length);
  const tail = new RegExp(`(?:\\r?\\n){1,${spacing}}$`, "u").exec(body)?.[0] ?? "";
  return {
    before: layout.before + head,
    body: body.slice(0, body.length - tail.length),
    after: tail + layout.after
  };
}

const toolkitLatexStandardStart = "% Toolkit-Standard (Anfang)";
const toolkitLatexStandardEnd = "% Toolkit-Standard (Ende)";
const toolkitLatexFontPackages = [
  String.raw`\ifXeTeX\usepackage{fontspec}\fi`,
  String.raw`\ifLuaTeX\IfFileExists{luaotfload.sty}{\usepackage{fontspec}}{}\fi`
];

function toolkitWriterLatexStandardPreamble(settings, editor) {
  const standard = ig(settings);
  const numeric = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const pt = value => String(Math.round(value * 100) / 100) + "pt";
  const color = (value, fallback) => /^#[0-9a-f]{6}$/iu.test(value) ? value.slice(1).toUpperCase() : fallback;
  const font = value => String(sE(value ?? "")).replace(/[^\p{L}\p{N} ()+_.-]/gu, "");
  const body = numeric(standard.size, 11);
  const leading = numeric(standard.leading, 1.45);
  const heading = body * numeric(standard.headingScale, 2.1);
  const subheading = body * numeric(standard.subtitleScale, 1.6);
  return [
    toolkitLatexStandardStart,
    String.raw`\definecolor{KulinnaPaper}{HTML}{${color(standard.paper, "FFFFFF")}}`,
    String.raw`\definecolor{KulinnaText}{HTML}{${color(standard.color, "0F1728")}}`,
    String.raw`\definecolor{KulinnaHeading}{HTML}{${color(standard.accent, "0F1728")}}`,
    String.raw`\definecolor{KulinnaSubheading}{HTML}{${color(standard.secondary ?? standard.accent, "0F1728")}}`,
    String.raw`\definecolor{KulinnaLink}{HTML}{${color(standard.link, "0F1728")}}`,
    String.raw`\newcommand{\KulinnaBodyFont}{${font(standard.font)}}`,
    String.raw`\newcommand{\KulinnaHeadingFont}{${font(standard.exportHeading ?? standard.heading)}}`,
    String.raw`\newcommand{\KulinnaSubheadingFont}{${font(standard.subtitle ?? standard.heading)}}`,
    String.raw`\newcommand{\KulinnaBodySize}{${pt(body)}}`,
    String.raw`\newcommand{\KulinnaBodyLeading}{${pt(body * leading)}}`,
    String.raw`\newcommand{\KulinnaParagraphGap}{${pt(body * numeric(standard.gap, 0.6))}}`,
    String.raw`\newcommand{\KulinnaHeadingSize}{${pt(heading)}}`,
    String.raw`\newcommand{\KulinnaHeadingLeading}{${pt(heading * 1.16)}}`,
    String.raw`\newcommand{\KulinnaSubheadingSize}{${pt(subheading)}}`,
    String.raw`\newcommand{\KulinnaSubheadingLeading}{${pt(subheading * 1.16)}}`,
    ...toolkitLatexFontPackages,
    String.raw`\providecommand{\KulinnaChooseFont}[1]{\ifdefined\IfFontExistsTF\IfFontExistsTF{#1}{\fontspec{#1}}{}\fi}`,
    String.raw`\ifdefined\IfFontExistsTF\IfFontExistsTF{\KulinnaBodyFont}{\setmainfont{\KulinnaBodyFont}}{}\fi`,
    String.raw`\hypersetup{colorlinks=true,urlcolor=KulinnaLink,linkcolor=KulinnaLink}`,
    String.raw`\AtBeginDocument{\pagecolor{KulinnaPaper}\color{KulinnaText}\fontsize{\KulinnaBodySize}{\KulinnaBodyLeading}\selectfont\setlength{\parskip}{\KulinnaParagraphGap}\setlength{\parindent}{0pt}}`,
    String.raw`\setcounter{secnumdepth}{0}`,
    String.raw`\makeatletter`,
    String.raw`\renewcommand{\section}{\@startsection{section}{1}{0pt}{1em}{.45em}{\normalfont\KulinnaChooseFont{\KulinnaHeadingFont}\bfseries\color{KulinnaHeading}\fontsize{\KulinnaHeadingSize}{\KulinnaHeadingLeading}\selectfont}}`,
    String.raw`\renewcommand{\subsection}{\@startsection{subsection}{2}{0pt}{.7em}{.45em}{\normalfont\KulinnaChooseFont{\KulinnaSubheadingFont}\bfseries\color{KulinnaSubheading}\fontsize{\KulinnaSubheadingSize}{\KulinnaSubheadingLeading}\selectfont}}`,
    String.raw`\makeatother`,
    ...toolkitWriterLatexTocPreamble(editor),
    toolkitLatexStandardEnd
  ];
}

function toolkitWriterMergeLatexPreamble(current, previous, fresh) {
  if (current === previous) return fresh;
  if (previous === fresh) return current;
  const original = previous.split("\n");
  const updates = new Map();
  const keyOf = line => {
    const declaration = /^\\(?:newcommand|definecolor)\{\\?(Kulinna\w+)\}/u.exec(line);
    if (declaration) return declaration[1];
    if (/^\\usepackage\[.*\]\{geometry\}$/u.test(line)) return "geometry";
    return null;
  };
  const generated = new Map(fresh.split("\n").map(line => [keyOf(line), line]));
  for (const line of original) {
    const key = keyOf(line);
    if (key && generated.has(key)) updates.set(line, generated.get(key));
  }
  let inStandard = false;
  return toolkitWriterMergeTocText(current, previous, fresh).split("\n").map(line => {
    if (line === toolkitLatexStandardStart) inStandard = true;
    if (line === toolkitLatexStandardEnd) inStandard = false;
    return inStandard || keyOf(line) === "geometry" ? updates.get(line) ?? line : line;
  }).join("\n");
}

function toolkitWriterUpgradeLatexSource(saved, generated) {
  const fresh = yZ(generated);
  const start = fresh.before.indexOf(toolkitLatexStandardStart);
  const end = fresh.before.indexOf(toolkitLatexStandardEnd);
  if (start === -1 || end === -1 || start >= end) return saved;
  try {
    const current = yZ(saved);
    const legacy = fresh.before.slice(0, start) + fresh.before.slice(end + toolkitLatexStandardEnd.length + 1);
    if (current.before === legacy) return fresh.before + current.body + current.after;
    if (!current.before.includes(toolkitLatexTocStart) && current.before.includes(toolkitLatexStandardEnd)) {
      const toc = fresh.before.slice(fresh.before.indexOf(toolkitLatexTocStart), end);
      return current.before.replace(toolkitLatexStandardEnd, () => toc + toolkitLatexStandardEnd) + current.body + current.after;
    }
  } catch {
    // The full draft stays available in Extended while document boundaries are repaired.
  }
  return saved;
}

function toolkitWriterMinimalPdfSource(source, format) {
  const {body} = toolkitWriterLatexLayout(source);
  if (format) return format.before + body + format.after;
  const preamble = [
    String.raw`\documentclass{article}`,
    String.raw`\usepackage{iftex,graphicx,xcolor,amsmath,amssymb}`,
    String.raw`\ifPDFTeX\usepackage[T1]{fontenc}\fi`,
    String.raw`\usepackage[hidelinks]{hyperref}`
  ];
  if (body.includes(String.raw`\kulinnaFont{`)) {
    preamble.push(...toolkitLatexFontPackages,
      String.raw`\providecommand{\kulinnaFont}[2]{\ifdefined\IfFontExistsTF\IfFontExistsTF{#1}{{\fontspec{#1}#2}}{#2}\else#2\fi}`);
  }
  if (body.includes(String.raw`\sout{`)) {
    preamble.push(String.raw`\IfFileExists{ulem.sty}{\usepackage[normalem]{ulem}}{}`,
      String.raw`\providecommand{\sout}[1]{\leavevmode\setbox0=\hbox{#1}\rlap{\raise.55ex\hbox{\rule{\wd0}{.45pt}}}\box0}`);
  }
  return preamble.join("\n") + "\n\n\\begin{document}\n\n\n" + body + "\n\n\n\\end{document}\n";
}

function toolkitWriterLatexSlashCommands(source, menu, isMinimal) {
  const commands = [
    ["section", "Abschnitt", String.raw`\section{}`, 9],
    ["subsection", "Unterabschnitt", String.raw`\subsection{}`, 12],
    ["textbf", "Fett", String.raw`\textbf{}`, 8],
    ["emph", "Betonung", String.raw`\emph{}`, 6],
    ["itemize", "Aufzählung", "\\begin{itemize}\n  \\item \n\\end{itemize}", 24],
    ["equation", "Gleichung", "\\[\n  \n\\]", 5]
  ];
  let matches = [], selected = 0, tokenStart = 0;
  function close() {
    menu.hidden = true;
    source.removeAttribute("aria-activedescendant");
  }
  function insert(index) {
    const [, , snippet, cursor] = matches[index];
    source.setRangeText(snippet, tokenStart, source.selectionStart, "end");
    source.setSelectionRange(tokenStart + cursor, tokenStart + cursor);
    close();
    source.focus();
    source.dispatchEvent(new Event("input", {bubbles: true}));
  }
  function paint() {
    menu.replaceChildren(...matches.map(([command, description], index) => {
      const option = document.createElement("div");
      const name = document.createElement("code");
      option.id = "writer-tex-command-" + command;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(index === selected));
      name.textContent = "/" + command;
      option.append(name, document.createTextNode(description));
      option.addEventListener("pointerdown", event => event.preventDefault());
      option.addEventListener("click", () => insert(index));
      return option;
    }));
    menu.hidden = false;
    const style = getComputedStyle(source);
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
    const line = source.value.slice(0, tokenStart).split("\n").length;
    const below = (parseFloat(style.paddingTop) || 0) + lineHeight * line - source.scrollTop;
    menu.style.insetBlockStart = `${Math.max(4, Math.min(below, source.clientHeight - menu.offsetHeight - 4))}px`;
    source.setAttribute("aria-activedescendant", menu.children[selected].id);
  }
  function update() {
    const token = /(?:^|\n)[ \t]*(\/[a-z]*)$/iu.exec(source.value.slice(0, source.selectionStart));
    if (!isMinimal() || !token || source.selectionStart !== source.selectionEnd) return close();
    tokenStart = source.selectionStart - token[1].length;
    matches = commands.filter(([command]) => command.startsWith(token[1].slice(1).toLowerCase()));
    selected = 0;
    if (matches.length) paint();
    else close();
  }
  source.addEventListener("input", update);
  source.addEventListener("click", update);
  source.addEventListener("blur", close);
  source.addEventListener("keydown", event => {
    if (event.isComposing || menu.hidden) return;
    if (!["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") return close();
    if (event.key === "Enter") return insert(selected);
    selected = (selected + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length;
    paint();
  });
  return close;
}

function toolkitWriterMinimalArticle(source) {
  const layout = kZ(source);
  const bodyTokens = Ien(layout.body, 0);
  const safeTokens = tokens => tokens.every(token =>
    !["opaque", "comment"].includes(token.kind) &&
    (!["symbol", "text"].includes(token.kind) || !/[#^_&]/u.test(token.raw)) &&
    (!token.children || safeTokens(token.children))
  );
  if (layout.notice || !safeTokens(bodyTokens)) return false;

  const elements = {
    paragraph: "p", blockquote: "blockquote", bulletList: "ul", orderedList: "ol",
    listItem: "li", hardBreak: "br", pageBreak: "div"
  };
  const marks = {
    bold: "strong", italic: "em", underline: "u", strike: "s", code: "code",
    superscript: "sup", subscript: "sub", link: "a"
  };
  const article = document.createElement("article");
  const counts = [0, 0, 0];
  function render(node, raw) {
    if (node.type === "text") {
      let text = document.createTextNode(node.text);
      for (const mark of node.marks ?? []) {
        if (!Object.hasOwn(marks, mark.type)) return null;
        const wrapper = document.createElement(marks[mark.type]);
        if (mark.type === "link") wrapper.href = mark.attrs.href;
        wrapper.append(text);
        text = wrapper;
      }
      return text;
    }
    let element;
    if (node.type === "heading") {
      const level = node.attrs.level;
      const heading = /^\\(?:section|subsection|subsubsection)(\*)?\{/u.exec(raw ?? "");
      if (!heading || level < 1 || level > 3) return null;
      element = document.createElement("h" + level);
      if (!heading[1]) {
        counts[level - 1]++;
        counts.fill(0, level);
        element.append(counts.slice(0, level).join(".") + " ");
      }
    } else {
      if (!Object.hasOwn(elements, node.type)) return null;
      element = document.createElement(elements[node.type]);
      if (node.type === "pageBreak") element.className = "writer-latex-minimal-break";
    }
    if (node.attrs?.textAlign) element.style.textAlign = node.attrs.textAlign;
    for (const child of node.content ?? []) {
      const output = render(child);
      if (!output) return null;
      element.append(output);
    }
    return element;
  }
  for (const entry of layout.entries) {
    const output = render(entry.node, entry.raw);
    if (!output) return false;
    article.append(output);
  }

  article.className = "writer-latex-minimal-print";
  return article;
}

function toolkitWriterPrintMinimalLatex(article) {
  const style = document.createElement("style");
  style.textContent = `
    @page { margin: 28mm; }
    .writer-latex-minimal-print { color: #000; background: #fff; font: 10pt/1.35 "Latin Modern Roman", "Times New Roman", serif; }
    .writer-latex-minimal-print p { margin: 0; text-indent: 1.5em; }
    .writer-latex-minimal-print :is(h1,h2,h3) { margin: 1.1em 0 .45em; break-after: avoid; line-height: 1.15; }
    .writer-latex-minimal-print :is(h1,h2,h3) + p,
    .writer-latex-minimal-print :is(li,blockquote) > p { text-indent: 0; }
    .writer-latex-minimal-print h1 { font-size: 15pt; }
    .writer-latex-minimal-print h2 { font-size: 12pt; }
    .writer-latex-minimal-print h3 { font-size: 10pt; }
    .writer-latex-minimal-print a { color: inherit; text-decoration: none; }
    .writer-latex-minimal-break { break-after: page; }
  `;
  document.getElementById("print-document").replaceChildren(style, article);
  bae(article, "writer", 241);
  window.print();
  return true;
}

const toolkitLatexTocStart = "% Toolkit-Inhaltsverzeichnisse (Anfang)";
const toolkitLatexTocEnd = "% Toolkit-Inhaltsverzeichnisse (Ende)";

function toolkitWriterLatexTocPreamble(editor) {
  const headings = lI(editor);
  const definitions = [];
  editor.state.doc.descendants(node => {
    if (node.type.name !== "toc") return;
    const table = Vp("Inhaltsverzeichnis", headings.map(heading => heading.text), node.attrs.edits);
    const title = String.raw`\KulinnaTocTitle{${B0(table.title)}}`;
    const items = headings.map(({level}, index) =>
      String.raw`\KulinnaTocItem{${level - 1}}{${index + 1}}{${B0(table.lines[index]).replace(/\s*\n\s*/gu, " ")}}`
    );
    definitions.push([String.raw`\expandafter\def\csname KulinnaToc${definitions.length + 1}\endcsname{%`, title, ...items, "}"].join("\n"));
  });
  return [
    toolkitLatexTocStart,
    ...definitions,
    toolkitLatexTocEnd,
    String.raw`\colorlet{KulinnaTocPaper}{KulinnaPaper!94!KulinnaLink}`,
    String.raw`\colorlet{KulinnaTocRule}{KulinnaPaper!55!KulinnaLink}`,
    String.raw`\newcounter{KulinnaTocCount}\newcounter{KulinnaTocHeading}`,
    String.raw`\newcommand{\KulinnaTocTarget}{\stepcounter{KulinnaTocHeading}\hypertarget{kulinna-heading-\theKulinnaTocHeading}{}}`,
    String.raw`\AddToHook{cmd/section/before}{\KulinnaTocTarget}`,
    String.raw`\AddToHook{cmd/subsection/before}{\KulinnaTocTarget}`,
    String.raw`\AddToHook{cmd/subsubsection/before}{\KulinnaTocTarget}`,
    String.raw`\AddToHook{cmd/paragraph/before}{\KulinnaTocTarget}`,
    String.raw`\AddToHook{cmd/subparagraph/before}{\KulinnaTocTarget}`,
    String.raw`\newcommand{\KulinnaTocRow}[1]{\par\noindent{\color{KulinnaTocRule}\vrule width .8pt}\colorbox{KulinnaTocPaper}{\parbox[t]{\dimexpr\linewidth-2\fboxsep-.8pt\relax}{\strut#1\strut}}\par}`,
    String.raw`\newcommand{\KulinnaTocTitle}[1]{\KulinnaTocRow{\textbf{#1}}}`,
    String.raw`\newcommand{\KulinnaTocItem}[3]{\KulinnaTocRow{\hspace*{#1em}\textbullet\enspace\hyperlink{kulinna-heading-#2}{\textcolor{KulinnaLink}{#3}}}}`,
    String.raw`\let\KulinnaDefaultToc\tableofcontents`,
    String.raw`\renewcommand{\tableofcontents}{\stepcounter{KulinnaTocCount}\ifcsname KulinnaToc\theKulinnaTocCount\endcsname\par\addvspace{.8em}\begingroup\setlength{\parskip}{0pt}\offinterlineskip\csname KulinnaToc\theKulinnaTocCount\endcsname\endgroup\addvspace{1.2em}\else\KulinnaDefaultToc\fi}`
  ];
}

function toolkitWriterMergeTocText(current, previous, fresh) {
  const table = /(^% Toolkit-Inhaltsverzeichnisse \(Anfang\)$\n)([\s\S]*?)(^% Toolkit-Inhaltsverzeichnisse \(Ende\)$)/mu;
  const canonical = table.exec(previous);
  const next = table.exec(fresh);
  if (!canonical || !next) return current;
  return current.replace(table, (_, start, text, end) => {
    if (text === canonical[2]) return start + next[2] + end;
    const definitions = content => new Map([...content.matchAll(/^\\expandafter\\def\\csname KulinnaToc(\d+)\\endcsname\{[\s\S]*?(?=^\\expandafter\\def\\csname KulinnaToc\d+\\endcsname|(?![\s\S]))/gmu)].map(match => [match[1], match[0]]));
    const oldDefinitions = definitions(canonical[2]);
    const newDefinitions = definitions(next[2]);
    const currentDefinitions = definitions(text);
    const lineKey = line => {
      if (line.startsWith(String.raw`\KulinnaTocTitle`)) return "title";
      return /^\\KulinnaTocItem\{\d+\}\{(\d+)\}/u.exec(line)?.[1];
    };
    for (const [id, before] of oldDefinitions) {
      const current = currentDefinitions.get(id);
      if (!current) continue;
      const next = newDefinitions.get(id);
      if (current === before) {
        text = text.replace(current, () => next ?? "");
        continue;
      }
      if (!next) continue;
      const beforeLines = new Map(before.split("\n").map(line => [lineKey(line), line]));
      const nextLines = new Map(next.split("\n").map(line => [lineKey(line), line]));
      const lines = current.split("\n").flatMap(line => {
        const key = lineKey(line);
        return key && line === beforeLines.get(key) ? [nextLines.get(key)].filter(Boolean) : [line];
      });
      for (const [key, line] of nextLines) {
        if (key && !beforeLines.has(key)) lines.splice(lines.findIndex(line => line === "}"), 0, line);
      }
      text = text.replace(current, () => lines.join("\n"));
    }
    for (const [id, declaration] of newDefinitions) {
      if (!oldDefinitions.has(id) && !currentDefinitions.has(id)) text += declaration;
    }
    return start + text + end;
  });
}

async function toolkitWriterMinimalPdf(article) {
  const {PDFDocument, StandardFonts, PDFHexString} = await Promise.resolve().then(() => (eP(), oBe));
  const pdf = await PDFDocument.create();
  const fonts = await Promise.all([
    StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic,
    StandardFonts.TimesRomanBoldItalic, StandardFonts.Courier
  ].map(font => pdf.embedFont(font)));
  const width = 612, height = 792, margin = 72;
  let page, y;
  function newPage() {
    page = pdf.addPage([width, height]);
    y = height - margin;
  }
  function hyperlink(url, x, bottom, right, top) {
    if (!url || url.startsWith("#")) return;
    const destination = Array.from(new TextEncoder().encode(url), byte => byte.toString(16).padStart(2, "0")).join("");
    const annotation = pdf.context.obj({
      Type: "Annot", Subtype: "Link", Rect: [x, bottom, right, top], Border: [0, 0, 0],
      A: {S: "URI", URI: PDFHexString.of(destination)}
    });
    page.node.addAnnot(pdf.context.register(annotation));
  }
  function inline(element, style = {}, parts = []) {
    if (element.nodeType === Node.TEXT_NODE) {
      for (const text of element.data.split(/( +)/u).filter(Boolean)) parts.push({...style, text});
      return parts;
    }
    const tag = element.tagName;
    if (tag === "BR") parts.push({text: "\n"});
    const props = {
      ...style, bold: style.bold || tag === "STRONG", italic: style.italic || tag === "EM",
      mono: style.mono || tag === "CODE", under: style.under || tag === "U",
      strike: style.strike || tag === "S", link: tag === "A" ? element.getAttribute("href") : style.link,
      shift: tag === "SUP" ? 1 : tag === "SUB" ? -1 : style.shift
    };
    for (const child of element.childNodes) inline(child, props, parts);
    return parts;
  }
  function paragraph(element, depth, marker, newParagraph = true) {
    const headingSizes = {H1: 15, H2: 12, H3: 10};
    const heading = Object.hasOwn(headingSizes, element.tagName);
    const size = headingSizes[element.tagName] ?? 10, leading = size * 1.4;
    const start = margin + depth * 16, right = width - margin - depth * 8;
    const indent = newParagraph && !heading && !marker && !depth ? size * 1.5 : 0;
    if (heading) y -= size * .85;
    let line = [], total = 0, firstLine = true;
    function drawLine() {
      while (line.at(-1)?.part.text.startsWith(" ")) total -= line.pop().advance;
      if (y < margin + leading && (line.length || firstLine)) newPage();
      const available = right - start - (firstLine ? indent : 0);
      let x = start + (firstLine ? indent : 0);
      if (element.style.textAlign === "center") x += (available - total) / 2;
      if (element.style.textAlign === "right") x += available - total;
      if (marker && firstLine) page.drawText(marker, {x: start - 12, y, font: fonts[0], size});
      for (const {part, font, fontSize, advance} of line) {
        const baseline = y + (part.shift ?? 0) * size * .25;
        page.drawText(part.text, {x, y: baseline, size: fontSize, font});
        if (part.under || part.strike) {
          const at = baseline + fontSize * (part.strike ? .3 : -.12);
          page.drawLine({start: {x, y: at}, end: {x: x + advance, y: at}, thickness: .4});
        }
        hyperlink(part.link, x, baseline - 2, x + advance, baseline + fontSize);
        x += advance;
      }
      y -= leading;
      firstLine = false;
      line = [];
      total = 0;
    }
    for (const part of inline(element, {bold: heading})) {
      if (part.text === "\n") { drawLine(); continue; }
      if (part.text.startsWith(" ") && !line.length) continue;
      const fontSize = part.shift ? size * .74 : size;
      const font = fonts[part.mono ? 4 : Number(part.bold) + 2 * Number(part.italic)];
      const advance = font.widthOfTextAtSize(part.text, fontSize);
      if (advance + total > right - start - (firstLine ? indent : 0) && line.length) drawLine();
      if (advance > right - start) return false;
      if (line.length || !part.text.startsWith(" ")) {
        line.push({part, font, fontSize, advance});
        total += advance;
      }
    }
    if (line.length || firstLine) drawLine();
    y -= heading ? size * .3 : 2;
    return true;
  }
  function blocks(container, depth = 0) {
    for (const element of container.children) {
      if (element.classList.contains("writer-latex-minimal-break")) { newPage(); continue; }
      if (element.tagName === "BLOCKQUOTE") { if (!blocks(element, depth + 1)) return false; continue; }
      if (element.matches("ul,ol")) {
        let count = 0;
        for (const item of element.children) {
          const [first, ...rest] = item.children;
          const marker = element.tagName === "OL" ? `${++count}.` : "•";
          if (first?.tagName !== "P" || !paragraph(first, depth + 1, marker)) return false;
          if (rest.length) {
            const restOfItem = document.createElement("div");
            restOfItem.append(...rest);
            if (!blocks(restOfItem, depth + 1)) return false;
          }
        }
        continue;
      }
      if (!paragraph(element, depth, null, !element.previousElementSibling?.matches("h1,h2,h3"))) return false;
    }
    return true;
  }
  newPage();
  if (!blocks(article.cloneNode(true))) return null;
  const bytes = await pdf.save();
  return ma() ? bytes : ope(bytes, "writer");
}

function toolkitWriterLatexRanges(entry, source) {
  const state = xot(entry);
  if (state.source !== source || !state.layout || state.doc !== entry.editor.state.doc) return [];
  let start = yZ(source).before.length;
  const ranges = [];
  entry.editor.state.doc.forEach((node, pos, index) => {
    const item = state.entries[index];
    if (!item) return;
    start += item.gap.length;
    const end = start + item.raw.length;
    ranges.push({start, end, pos, node});
    start = end;
  });
  return ranges;
}

function toolkitWriterLatexPdfMatch(sheet, event, ranges) {
  const normalize = value => String(value ?? "").normalize("NFKC").toLocaleLowerCase().replace(/\s+/gu, " ").trim();
  const selection = document.getSelection();
  let snippet = selection && sheet.contains(selection.anchorNode) && normalize(selection.toString());
  if (!snippet) {
    const span = event.target.closest?.(".textLayer span[role=presentation]") ?? [...sheet.querySelectorAll(".textLayer span")].find(candidate => {
      const bounds = candidate.getBoundingClientRect();
      return event.clientX >= bounds.left - 3 && event.clientX <= bounds.right + 3 &&
        event.clientY >= bounds.top - 3 && event.clientY <= bounds.bottom + 3;
    });
    snippet = normalize(span?.textContent);
  }
  if (snippet.length < 4) return null;
  const matches = ranges.filter(({node}) => {
    const text = normalize(node.textContent);
    const unnumbered = snippet.replace(/^\d+(?:\.\d+)*\s+/u, "");
    return text.includes(snippet) || node.type.name === "heading" && unnumbered.length >= 4 && text === unnumbered;
  });
  return matches.length === 1 ? matches[0] : null;
}

function toolkitWriterLatexContextMenu(event, anchor, label, icon, jump) {
  event.preventDefault();
  const items = [{label, icon, action: jump}];
  const selected = anchor instanceof HTMLTextAreaElement
    ? anchor.value.slice(anchor.selectionStart, anchor.selectionEnd) : document.getSelection()?.toString();
  if (selected && navigator.clipboard) {
    items.push({label: "Kopieren", icon: "copy", action: () => navigator.clipboard.writeText(selected).catch(() => {})});
  }
  sd({x: event.clientX, y: event.clientY, anchor, items});
}

function toolkitWriterLatexSelectSource(textarea, start, end) {
  const before = textarea.value.slice(0, start);
  textarea.focus({preventScroll: true});
  textarea.setSelectionRange(start, end);
  const style = getComputedStyle(textarea);
  const height = parseFloat(style.lineHeight) || 21;
  textarea.scrollTop = Math.max(0, (before.split("\n").length - 1) * height - textarea.clientHeight / 3);
  textarea.scrollLeft = 0;
  textarea.dispatchEvent(new Event("scroll"));
}
