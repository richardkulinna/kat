const toolkitWebsiteSamples = {
  writer: {template:"writer-projektbrief", start:"writer-menu-home"},
  slides: {template:"present-portfolio", start:"slides-tab-object", play:"slides-editor-play"},
  data: {template:"project-budget", start:"data-tab-start"},
  design: {template:"jazzplakat", start:"design-tab-start"},
  motion: {template:"motion-opener", start:"motion-tab-start", play:"motion-play"},
  pdf: {template:"pdf-abnahme", start:"pdf-tab-start"},
  text: {template:"html-projekt", start:"text-tab-home"},
  references: {template:"refs-webstandards", start:"refs-ribbon-library"},
};

function toolkitIsWebsitePreview() {
  return document.documentElement.hasAttribute("data-toolkit-website-preview");
}

function toolkitWebsitePreviewAllows(area) {
  return !toolkitIsWebsitePreview() || area === "home" || area === "invoice" || Object.hasOwn(toolkitWebsiteSamples, area);
}

const toolkitWebsiteOpenedSamples = new Set();
let toolkitWebsiteSampleQueue = Promise.resolve();
let toolkitWebsiteSampleRequested;

async function toolkitWebsiteTemplateFile(area, sample) {
  const template = DV[area]?.find(record => record.id === sample.template);
  if (!template) throw new Error("Vorlage nicht verfügbar");
  const file = await template.create(null);
  if (area !== "slides") return file;

  // Present's portfolio opens as an editable presentation. The demo gives
  // its first slide an entrance sequence using the normal animation model.
  const source = JSON.parse(await file.text());
  const first = source.deck?.slides?.[0];
  if (!first?.objects?.length) return file;
  for (const [index,object] of first.objects.entries()) {
    if (index >= 9 || object.entrance?.preset && object.entrance.preset !== "none") continue;
    object.entrance = {preset:object.type === "text" ? "left" : "rise", duration:510, delay:index * 95};
  }
  return new File([JSON.stringify(source)],file.name,{type:file.type});
}

function toolkitWebsiteOpenSample(area) {
  const sample = toolkitWebsiteSamples[area];
  if (!sample || !Object.hasOwn(toolkitWebsiteSamples, area)) return;
  toolkitWebsiteSampleRequested = area;
  toolkitWebsiteSampleQueue = toolkitWebsiteSampleQueue.then(async () => {
    if (toolkitWebsiteSampleRequested !== area) return;
    const first = !toolkitWebsiteOpenedSamples.has(area);
    if (first) {
      await UY[area];
      const file = await toolkitWebsiteTemplateFile(area,sample);
      if (area === "references") await lA([file]);
      else if (await Ls[area].openFile(file) === false) throw new Error();
      toolkitWebsiteOpenedSamples.add(area);
    }
    if (toolkitWebsiteSampleRequested !== area) return;
    us(area, {focus:false});
    document.getElementById(sample.start)?.click();
    if (area === "text" && document.getElementById("code-preview")?.hidden)
      document.getElementById("code-preview-toggle")?.click();
    if (first && sample.play && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      requestAnimationFrame(() => {
        if (document.body.dataset.activeWorkspace === area) document.getElementById(sample.play)?.click();
      });
    }
  }).catch(() => {
    if (toolkitWebsiteSampleRequested === area) e4("Diese Vorlage konnte nicht geöffnet werden.");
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

// Only runs in the sandbox. Never accept arbitrary files, selectors, or code.
async function toolkitPortalDemo88() {
  const area = new URLSearchParams(location.hash.slice(1)).get("demo");
  if (!area) return toolkitWebsiteOpenSample("writer");
  const reply = state => parent.postMessage({type:"kulinna:demo", area, state}, "https://tools.kulinna.art");
  try {
    if (Object.hasOwn(toolkitWebsiteSamples,area)) {
      toolkitWebsiteOpenSample(area);
      await toolkitWebsiteSampleQueue;
      if (!toolkitWebsiteOpenedSamples.has(area)) throw Error();
    } else if (area === "invoice") {
      const form = toolkitInvoiceTemplateForm("service");
      Object.assign(form, {issuerName:"Studio Westkai", issuerAddress:"Hafenstraße 4\n20457 Hamburg",
        recipientName:"Kulturwerk am Kai", recipientAddress:"Werftweg 12\n20457 Hamburg",
        service:"Gestaltung und Reinzeichnung"});
      await UY.invoice;
      if (await Ls.invoice.openFile(toolkitInvoiceDraftFile("Kulturwerk · Gestaltung",form))===false) throw Error();
      us("invoice",{focus:false});
    } else if (area === "documents") {
      const rows = [];
      for (const workspace of ["writer","slides","data","text"]) {
        const file = await toolkitWebsiteTemplateFile(workspace,toolkitWebsiteSamples[workspace]);
        const id="demo-"+workspace;
        rows.push({table:"documents",key:id,value:{id,workspace,filename:file.name,title:file.name,
          destination:"library",folder:"",blob:file,modified:Date.now()-rows.length*60000}});
      }
      await dr(rows);
      toolkitOpenHub(true,true);
      document.dispatchEvent(new Event("kulinna:archive-changed"));
    } else if (area === "home") us("home",{focus:false});
    else if (["boards","notes","flow"].includes(area)) {
      toolkitHub70.open(area);
      const ready={boards:".boards70:not([inert]) [data-b=name]",notes:".kt-notes70 textarea",flow:".kt-flow73 [name=text]"}[area];
      for (let t=0;t<100 && !document.querySelector(ready);t++) await new Promise(done=>setTimeout(done,40));
      const fill=(selector,value)=>{
        const element=document.querySelector(selector);
        element.value=value;
        element.dispatchEvent(new Event("input",{bubbles:true}));
        element.dispatchEvent(new Event("change",{bubbles:true}));
      };
      if (area==="boards") {
        fill('.boards70 [data-b="name"]',"Sommerfest im Stadtgarten");
        fill('.boards70 [data-b="view"]',"plan");
        for (const [title,lane] of [["Licht testen",0],["Helfer einteilen",1],["Bühne reservieren",2]]) {
          document.querySelector('.boards70 [data-b="add"]').click();
          fill('.boards70 [data-b="title"]',title);
          fill('.boards70 [data-b="lane"]',String(lane));
          document.querySelector('.boards70 [data-b="done"]').click();
        }
      } else if (area==="notes") {
        fill('.kt-notes70 [name=title]',"Materialliste");
        fill('.kt-notes70 textarea',"Bühnenlicht, Kabeltrommeln und Wegweiser.\n\n#Sommerfest");
        document.querySelector('.kt-notes70 [data-nt=new]').click();
        fill('.kt-notes70 [name=title]',"Aufbau am Samstag");
        fill('.kt-notes70 textarea',"09.00  Pavillon aufstellen\n10.00  Licht testen\n11.00  Wegweiser anbringen\n\n#Sommerfest");
      } else {
        fill('.kt-flow73 [name=text]',"Lichterketten\nKabeltrommeln\n\nLichterketten\nWegweiser\nKabeltrommeln\nPavillon");
      }
    } else throw Error();
    reply("ready");
  } catch { reply("failed"); }
}
