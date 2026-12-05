function toolkitWriterLatexLayout(source) {
  const layout = yZ(source);
  if (!layout.before) return layout;
  const head = /^\r?\n/u.exec(layout.body)?.[0] ?? "";
  const body = layout.body.slice(head.length);
  const tail = /\r?\n$/u.exec(body)?.[0] ?? "";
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

function toolkitWriterLatexStandardPreamble(settings) {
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
  return current.split("\n").map(line => {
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
  } catch {
    // The full draft stays available in Extended while document boundaries are repaired.
  }
  return saved;
}

function toolkitWriterMinimalPdfSource(source) {
  const {body} = yZ(source);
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
  return [...preamble, String.raw`\begin{document}`, body, String.raw`\end{document}`, ""].join("\n");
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

function toolkitWriterPrintMinimalLatex(source) {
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
