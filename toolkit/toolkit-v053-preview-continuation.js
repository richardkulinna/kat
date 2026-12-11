const toolkitPreviewTransferKey = "kulinna.toolkit.preview-continuation";
const toolkitPreviewImportFormats = {
  writer: "kwrite", slides: "kpresent", data: "kdata", design: "kdesign",
  motion: "kmotion", pdf: "kpdf", text: "html", references: "json",
};

async function toolkitContinueWebsitePreview() {
  if (location.origin !== "https://tools.kulinna.art" || location.pathname !== "/toolkit/studio/") return;
  const route = new URLSearchParams(location.hash.slice(1));
  const nonce = route.get("vorschau-weiter");
  if (!nonce || !/^[a-f0-9-]{36}$/.test(nonce)) return;
  let transfer;
  try {
    const raw = sessionStorage.getItem(toolkitPreviewTransferKey);
    if (!raw || raw.length > 750_000) return;
    transfer = JSON.parse(raw);
    if (transfer.nonce !== nonce) return;
    sessionStorage.removeItem(toolkitPreviewTransferKey);
    route.delete("vorschau-weiter");
    const remaining = route.toString();
    history.replaceState(null, "", location.pathname + location.search + (remaining ? "#" + remaining : ""));
  } catch { return; }
  const {area, filename, content, createdAt, encoding} = transfer;
  const age = Date.now() - createdAt;
  if (!Number.isFinite(age) || age < 0 || age > 120_000 ||
      !Object.hasOwn(toolkitPreviewImportFormats, area) || typeof filename !== "string" ||
      filename.length > 180 || /[\u0000-\u001f/\\]/.test(filename) ||
      !(filename.endsWith("." + toolkitPreviewImportFormats[area]) || area === "references" && filename.endsWith(".kref") || area === "pdf" && filename.endsWith(".pdf")) ||
      typeof content !== "string" || (area === "pdf" ? encoding !== "base64" : encoding !== "text")) return;
  try {
    const bytes = area === "pdf" ? Uint8Array.from(atob(content), character => character.charCodeAt(0)) : content;
    const type = area === "pdf" ? (filename.endsWith(".kpdf") ? "application/vnd.kulinna.pdf+zip" : "application/pdf") :
      area === "text" ? "text/html;charset=utf-8" : "application/json";
    const file = new File([bytes], filename, {type});
    await UY[area];
    if (area === "references") {
      us(area, {focus:false});
      await lA([file]);
    } else {
      if (await Ls[area].openFile(file, {recoveredDirty:true}) === false) throw new Error();
      us(area, {focus:false});
    }
  } catch { e4("Das Beispieldokument konnte nicht geöffnet werden."); }
}
