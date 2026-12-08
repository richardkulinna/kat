const toolkitQuoteGermanWords = new Set("aber alle als also auch auf aus beim bitte bis dabei dann darauf darin das dass dein dem den deren der des dich die doch dort durch ein eine einem einen einer endlich etwas fuer für gegen gewesen genauso gibt haben hallo hatte heute ihre ihnen im ins ist jeder kann kein keine welche mich mit möchten muss nach neben nicht nichts noch nun nur ob oder ohne schon sehr sein seine sich sie sind sodass sollen sonst über um und uns unserer vom von vor war waren was weder weil weiter wenn werden weshalb wie wieder wir wird wo wurde zusammen zum zur zwischen".split(" "));
const toolkitQuoteEnglishWords = new Set("about after again almost already although always and anybody anyone anything around because before being between both but can could does down during either enough even everything first from getting going had has have hello here however into just later might more most much must need never nothing once only other otherwise ought outside over own people please rather really should some something still such than that the their them then there therefore these they thing this those though through time together too toward under until upon used want was way were what whatever when where whether which while will within without would wrote yes you your".split(" "));
const toolkitQuoteMarkdownSyntax = /^(?:InlineCode|FencedCode|CodeBlock|HTMLBlock|HTMLTag|CommentBlock|URL|LinkTitle|LinkLabel|Autolink|Image|Frontmatter)$/u;
const toolkitQuoteDocumentLanguages = new WeakMap();

function toolkitQuoteLanguage(parts, fallback = "de-DE") {
  let german = 0;
  let english = 0;
  for (const part of parts) {
    if (typeof part !== "string") continue;
    for (const [raw] of part.matchAll(/[\p{L}\p{M}]{2,}/gu)) {
      const word = raw.toLowerCase();
      if (toolkitQuoteGermanWords.has(word)) german += 3;
      if (toolkitQuoteEnglishWords.has(word)) english += 3;
      if (/[äöüß]/u.test(word)) german += 2;
      else if (/(?:ung|keit|schaft|lich|heiten)$/u.test(word)) german++;
    }
  }
  // Avoid changing a document's style on very small or nearly balanced signals.
  const margin = Math.max(2, (german + english) * 0.08);
  return german - english >= margin ? "de-DE" : english - german >= margin ? "en-US" : fallback;
}

function toolkitQuoteSamples(length, slice) {
  if (length <= 22000) return [slice(0, length)];
  const span = 2000;
  return Array.from({length: 11}, (_, index) => {
    const offset = Math.floor(index * (length - span) / 10);
    return slice(offset, offset + span);
  });
}

function toolkitQuoteMarkdownText(text) {
  const withoutCode = [];
  let fence;
  for (const line of text.split("\n")) {
    const match = /^(?:\s{0,3}> ?)*\s{0,3}(`{3,}|~{3,})/u.exec(line);
    if (match) {
      if (!fence) fence = match[1];
      else if (fence[0] === match[1][0] && match[1].length >= fence.length) fence = null;
    } else if (!fence && !/^(?: {4}|\t)/u.test(line)) withoutCode.push(line);
  }
  return withoutCode.join("\n").replace(/(`+).*?\1|<[^>]*>|\]\([^)]*\)|https?:\/\/[^\s]+/gu, " ");
}

function toolkitQuoteCodeProse(state, from, to = from) {
  const mode = nt ? zs(nt) : "plain";
  if (mode === "plain") return true;
  if (mode !== "markdown") return false;
  const syntax = Rr(state);
  if (syntax.length < to) return false;
  for (const position of new Set([from, to])) {
    for (const side of [-1, 1]) {
      for (let node = syntax.resolveInner(position, side); node; node = node.parent) {
        if (toolkitQuoteMarkdownSyntax.test(node.name)) return false;
      }
    }
  }
  return true;
}

function toolkitQuoteLanguageHint(area) {
  const explicit = area === "writer" ? document.getElementById("writer-language")?.value : undefined;
  return /^(?:en)(?:-|$)/iu.test(explicit || document.documentElement.lang || navigator.language) ? "en-US" : "de-DE";
}

function toolkitQuoteCachedLanguage(model, key, samples, fallback) {
  const prior = toolkitQuoteDocumentLanguages.get(model);
  if (prior?.key === key && prior.fallback === fallback) return prior.language;
  const language = toolkitQuoteLanguage(samples(), fallback);
  toolkitQuoteDocumentLanguages.set(model, {key, fallback, language});
  return language;
}

function* toolkitQuoteWorkspaceProse(area) {
  if (area === "slides") {
    for (const slide of ze?.slides ?? []) {
      yield slide.notes;
      for (const object of slide.objects) {
        yield object.text;
        if (object.type === "table") for (const row of object.rows ?? []) yield* row;
      }
    }
  } else if (area === "data") {
    for (const cell of ve?.cells?.values() ?? []) if (typeof cell === "string" && !/^\s*=/u.test(cell)) yield cell;
  } else if (area === "design") {
    const design = Re?.document;
    for (const board of design ? [design, ...(design.otherArtboards ?? [])] : []) {
      for (const layer of board.layers) if (layer.type === "text") yield layer.text;
    }
  } else if (area === "motion") {
    for (const layer of Ue?.project.layers ?? []) if (layer.type === "text" || layer.kind === "text") yield layer.text;
  } else if (area === "pdf") {
    for (const page of Be?.project.pages ?? []) for (const mark of page.marks) yield mark.text;
  } else if (area === "references") {
    const record = Ah();
    const form = document.getElementById("refs-form");
    yield form?.elements.namedItem("title")?.value || record?.csl?.title;
    yield record?.csl?.abstract;
    yield document.getElementById("refs-notes-text")?.value || record?.notes;
    for (const note of record?.annotations ?? []) { yield note.quote; yield note.text; }
  } else if (area === "invoice") {
    for (const field of document.querySelectorAll('#invoice-editor [data-invoice-field="service"], #invoice-editor textarea, #invoice-editor [data-toolkit-comment-invoice-column="description"]')) yield field.value;
  }
}

function toolkitQuoteDocumentLanguage(area, editorState) {
  const fallback = toolkitQuoteLanguageHint(area);
  if (area === "writer") {
    const doc = editorState?.doc ?? De?.editor?.state.doc;
    if (!doc) return fallback;
    return toolkitQuoteCachedLanguage(doc, "writer", () => toolkitQuoteSamples(doc.content.size,
      (from, to) => doc.textBetween(from, to, "\n", " ")), fallback);
  }
  if (area === "text") {
    const doc = (editorState ?? zn.state).doc;
    const mode = nt ? zs(nt) : "plain";
    return toolkitQuoteCachedLanguage(doc, mode, () => {
      const samples = toolkitQuoteSamples(doc.length, (from, to) => doc.sliceString(from, to));
      return mode === "markdown" ? samples.map(toolkitQuoteMarkdownText) : samples;
    }, fallback);
  }
  return toolkitQuoteLanguage(toolkitQuoteWorkspaceProse(area), fallback);
}
