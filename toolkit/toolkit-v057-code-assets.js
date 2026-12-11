function toolkitCodeCanInsertAssets(mode) {
  return mode === "html" || mode === "markdown" || mode === "plain";
}

function toolkitCodeAssetSpacing(doc, position, direction) {
  const atEdge = direction < 0 ? position === 0 : position === doc.length;
  if (atEdge) return direction < 0 ? "" : "\n\n";
  const text = direction < 0 ? doc.sliceString(Math.max(0, position - 2), position) : doc.sliceString(position, Math.min(doc.length, position + 2));
  const lineBreaks = (direction < 0 ? /\n{1,2}$/u : /^\n{1,2}/u).exec(text)?.[0].length ?? 0;
  return "\n".repeat(2 - lineBreaks);
}

async function toolkitCodeAssetMarkup(asset, mode, style, replaced, standard, caption) {
  const snippet = await NG(asset, mode, style, replaced, standard, caption);
  if (mode !== "plain" || asset.placeholder) return snippet;
  return `<!-- kulinna-code-medium -->\n${snippet}\n<!-- /kulinna-code-medium -->`;
}

async function bK(pick, position = null) {
  const session = nt;
  const {doc, selection: {main: selection}} = zn.state;
  const mode = session && zs(session);
  if (!toolkitCodeCanInsertAssets(mode)) return;
  try {
    const result = await pick();
    const assets = Array.isArray(result) ? result : result ? [result] : [];
    if (!assets.length) return;
    const replaced = !assets[0].placeholder && ZZt(doc, position ?? selection.head);
    const original = replaced ? doc.sliceString(replaced.from, replaced.to) : "";
    const from = replaced?.from ?? position ?? selection.from;
    const to = replaced?.to ?? position ?? selection.to;
    const separateBlocks = !replaced && (mode === "markdown" || mode === "plain");
    let source = separateBlocks ? toolkitCodeAssetSpacing(doc, from, -1) : "";
    const effects = [];
    const citations = vK(session, assets);
    for (const [index, asset] of assets.entries()) {
      if (index) source += "\n\n";
      const start = from + source.length;
      const caption = citations.caption(asset);
      source += await toolkitCodeAssetMarkup(asset, mode, session.citationStyle, index ? "" : original, session.standard, caption || undefined);
      const credit = Qq(asset);
      if (credit) effects.push(_5.of({from: start, to: from + source.length, kind: asset.kind, credit, generatedCaption: caption}));
    }
    if (session !== nt || gk.hidden || zs(session) !== mode || doc !== zn.state.doc) {
      ME("Die Codedatei hat sich geändert. Öffne die Einfügefunktion erneut.");
      return;
    }
    if (separateBlocks) source += toolkitCodeAssetSpacing(doc, to, 1);
    zn.dispatch({changes: {from, to, insert: source}, selection: {anchor: from + source.length}, effects, userEvent: "input.paste"});
    zn.focus();
    if (assets[0].placeholder) Cl.textContent = "Platzhalter eingefügt. Ziehe eine Bilddatei auf die Platzhalterzeile.";
    else Cl.textContent = assets[0].kind === "icon" ? "Piktogramm eingebettet." : "Bild eingebettet.";
  } catch (error) {
    Cl.textContent = "Das Bild konnte nicht eingebettet werden. " + error.message;
  }
}

function toolkitCodePlainMediaPreview(source) {
  const marker = /(?:^|\n)<!-- (kulinna-code-medium|kulinna-bildplatzhalter) -->\n([\s\S]*?)\n<!-- \/\1 -->(?=\n|$)/gu;
  let offset = 0;
  let markup = "";
  for (const match of source.matchAll(marker)) {
    const part = uue(match[2]);
    const image = part.content.querySelector("img[src]");
    if (!image || !SSt.test(image.getAttribute("src") ?? "")) continue;
    if (match.index > offset) markup += "<pre>" + ESt(source.slice(offset, match.index)) + "</pre>";
    markup += vLe(part);
    offset = match.index + match[0].length;
  }
  return markup + "<pre>" + ESt(source.slice(offset)) + "</pre>";
}
