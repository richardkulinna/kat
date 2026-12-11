const toolkitWebsiteSamples = {
  writer: 2, slides: 1, data: 1, design: 0, motion: 0, pdf: 1, text: 0, references: 0,
};

function toolkitIsWebsitePreview() {
  return document.documentElement.hasAttribute("data-toolkit-website-preview");
}

function toolkitWebsitePreviewAllows(area) {
  return !toolkitIsWebsitePreview() || area === "home" || Object.hasOwn(toolkitWebsiteSamples, area);
}

const toolkitWebsiteOpenedSamples = new Set();
let toolkitWebsiteSampleQueue = Promise.resolve();
let toolkitWebsiteSampleRequested;

function toolkitWebsiteOpenSample(area) {
  if (!Object.hasOwn(toolkitWebsiteSamples, area)) return;
  toolkitWebsiteSampleRequested = area;
  toolkitWebsiteSampleQueue = toolkitWebsiteSampleQueue.then(async () => {
    if (toolkitWebsiteSampleRequested !== area) return;
    if (toolkitWebsiteOpenedSamples.has(area)) {
      us(area, {focus:false});
      return;
    }
    if (area === "text") {
      const file = new File([`<!doctype html>
<html lang="de">
<meta charset="utf-8">
<title>Stadtlabor</title>
<style>
  body { margin: 0; padding: 3rem; background: #0f1728; color: #f8fafb; font: 1rem system-ui; }
  article { max-width: 34rem; padding: 1rem 2rem; border-inline-start: .25rem solid #0c7ffb; }
</style>
<article><h1>Unser Projekt</h1><p>Drei Quartiere, ein gemeinsames Stadtlabor.</p></article>
</html>`], "Stadtlabor.html", {type:"text/html"});
      await UY.text;
      if (await Ls.text.openFile(file) === false) throw new Error();
      us("text", {focus:false});
      if (document.getElementById("code-preview")?.hidden) document.getElementById("code-preview-toggle")?.click();
    } else {
      await toolkitOpenFeatureExample(area, toolkitFeatureExamples[area][toolkitWebsiteSamples[area]]);
    }
    toolkitWebsiteOpenedSamples.add(area);
  }).catch(() => {
    if (toolkitWebsiteSampleRequested === area) e4("Dieses Beispiel konnte nicht geöffnet werden.");
  });
}

function toolkitInstallWebsitePreview() {
  document.addEventListener("keydown", event => {
    if (!(event.metaKey || event.ctrlKey) || !["n","o","s","p","w","k",","].includes(event.key.toLowerCase())) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
  document.addEventListener("contextmenu", event => {
    if (!event.target.closest(".workspace-switch")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
  document.addEventListener("click", event => {
    if (!event.target.closest('input[type="file"], a[href]:not([href^="#"])')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
  for (const type of ["dragover","drop"]) {
    document.addEventListener(type, event => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, {capture:true});
  }
  window.addEventListener("message", async event => {
    const port = event.ports[0];
    const {type,nonce} = event.data || {};
    if (!port || event.source !== window.parent || event.origin !== location.origin ||
        type !== "kulinna:preview-continue" || typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce)) return;
    try {
      const area = document.body.dataset.activeWorkspace;
      if (!toolkitWebsiteOpenedSamples.has(area)) throw new Error();
      const id = area === "references" ? Ah()?.id : Ls[area].documents().find(item=>item.active)?.id;
      if (!id) throw new Error();
      const file = await toolkitDocumentVersions.current(area,id);
      const binary = area === "pdf";
      if (!file || file.size > (binary ? 490_000 : 1_250_000)) throw new Error();
      let content;
      if (binary) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let strings = "";
        for (let offset=0; offset<bytes.length; offset+=16384) {
          strings += String.fromCharCode(...bytes.subarray(offset,offset+16384));
        }
        content = btoa(strings);
      } else {
        content = await file.text();
      }
      port.postMessage({nonce,area,filename:file.name,encoding:binary ? "base64" : "text",content});
    } catch { port.postMessage({nonce,error:true}); }
    finally { port.close(); }
  });
}
