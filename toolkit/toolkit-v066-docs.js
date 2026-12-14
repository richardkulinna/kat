const toolkitExplorerView = {
  smart:null,
  reset() { this.smart = null; },
};

function toolkitBindQuickLook(button, record, filename, readBlob) {
  button.setAttribute("aria-keyshortcuts","Space");
  button.addEventListener("keydown", async event => {
    if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey ||
        !button.closest("#home-workspace") || !document.getElementById("at-actions")) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    toolkitStopDocumentPeek(button);
    try {
      const source = toolkitDocumentPeekSource(record, filename);
      const current = source.remote ? await toolkitReadRemoteDocumentPreview(source.remote, AbortSignal.timeout(5000))
        : source.local ? await toolkitOpenDocumentPreviewFile(source.local) : null;
      const blob = current ?? record.blob ?? await readBlob?.();
      if (!(blob instanceof Blob)) throw new Error();
      if (!button.isConnected || document.activeElement !== button) return;
      const loading = toolkitPreview({...record, title:filename, filename:blob.name || filename, blob});
      const preview = document.querySelector("dialog.toolkit-preview[open]");
      preview?.setAttribute("data-quick-look","");
      preview?.addEventListener("keydown", key => {
        if (key.code !== "Space" || key.target === preview.querySelector(":scope > button:last-child")) return;
        key.preventDefault();
        if (!key.repeat) preview.close();
      });
      await loading;
    } catch { e4("Die Vorschau konnte nicht geladen werden."); }
  });
}

function toolkitDocumentsFeatured() {
  const tiles = document.querySelectorAll("#at-covers button");
  const apps = ["writer","slides","data","references"];
  const titles = ["Write","Present","Data","References"];
  tiles.forEach((tile, index) => {
    const label = tile.querySelector("span");
    const logo = label.querySelector("i");
    label.replaceChildren(logo, titles[index]);
    tile.setAttribute("aria-label", titles[index] + " · " + ["Bericht", "Präsentation", "Finanzplan", "Quellenbibliothek"][index]);
    tile.dataset.featuredApp = apps[index];
    if (index !== 3) return;
    const mark = new Image(20,20);
    mark.alt="";
    const refresh=()=>{mark.src=(window.ktVisualIcons[document.body.dataset.appIconStyle] || window.ktVisualIcons.glass)[8]};
    refresh();
    new MutationObserver(refresh).observe(document.body,{attributeFilter:["data-app-icon-style"]});
    logo.replaceChildren(mark);
    tile.querySelector("div").innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="250" viewBox="0 0 340 250" style="width:100%;height:auto" aria-hidden="true">
      <rect width="340" height="250" fill="#c6d9fc"/>
      <g fill="#151c39" font-family="Arial,sans-serif"><text x="14" y="54" font-size="46" font-weight="700" letter-spacing="-2.5">Quellen</text>
      <g font-size="9"><text x="267" y="20">Literatur</text><text x="267" y="31">Notizen</text><text x="267" y="42">Zitate</text><rect x="267" y="52" width="17" height="1"/></g>
      <g transform="translate(21 82) rotate(-12 135 100)">
      <path d="M-45 147L123 77L323 133L148 211Z" fill="#202c61"/>
      <path d="M-45 120L123 50L323 106L148 184Z" fill="#f3f5ff" stroke="#151c39"/>
      <path d="M-45 120L148 184L323 106V129L148 207L-45 143Z" fill="#97b1ea" stroke="#151c39"/>
      <path d="M-45 127L148 191L323 113M-45 135L148 199L323 121" fill="none" stroke="#202c61"/>
      <path d="M-45 117L123 47L323 103L148 181Z" fill="#33488c"/>
      <path d="M-38 112Q68 55 146 159Q192 60 313 98L152 51Q52 -22 -38 112Z" fill="#ffffec" stroke="#151c39"/>
      <path d="M130 58L146 159Q188 54 313 98L154 51Q141 52 130 58Z" fill="#e9efff" stroke="#151c39"/>
      <text x="5" y="112" font-family="Georgia,serif" font-size="114" font-weight="700">“</text></g></g></svg>`;
    tile.onclick = () => us("references",{focus:true});
  });
  document.querySelectorAll("#at-samples [data-example]").forEach(button => {
    const area = ["home","writer","slides","data","design","motion","pdf","text","references"][Number(button.dataset.example)];
    const filename = button.firstElementChild.textContent.trim();
    const record = {workspace:area, filename, title:filename};
    const read = async () => {
      await UY[area];
      return toolkitWebsiteTemplateFile(area,toolkitWebsiteSamples[area]);
    };
    toolkitBindQuickLook(button, record, filename, read);
    toolkitBindDocumentPeek(button, record, read);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const byId = id => document.getElementById(id);
  const actions = byId("at-actions");
  if (!actions) return;
  toolkitDocumentsFeatured();
  const home = byId("home-workspace"), columns = home.querySelector(".home-columns");
  const title = byId("home-title"), library = home.querySelector(".home-library");
  const tabs = byId("home-library-tabs"), filters = home.querySelector(".home-list-filter");
  const explorer = byId("at-explorer"), zip = byId("home-publish-zip");
  const pane = columns.querySelector(".toolkit-documents-explorer-pane");
  const delivery = byId("home-delivery-status");
  const open = actions.querySelector('[data-go="home-import"]');
  const template = toolkitDocumentsControl("Vorlage","layout-template",()=>byId("home-template-gallery").click());
  template.id="docs-template";
  template.setAttribute("aria-haspopup","dialog");
  open.before(template);
  // The visible proxy lives outside the original menu wrapper. A pointer
  // press can dismiss the menu before click, so remember that close intent.
  const create = actions.querySelector('[data-go="home-create-toggle"]');
  const grid = byId("home-create-grid");
  let closing = false;
  function reflectCreate(){
    create.setAttribute("aria-expanded", String(!grid.hidden));
    toolkitSetCreateMenuButton(create,!grid.hidden);
  }
  create.setAttribute("aria-controls",grid.id);
  new MutationObserver(reflectCreate).observe(grid,{attributeFilter:["hidden"]});
  reflectCreate();
  create.addEventListener("pointerdown",()=>{closing=!grid.hidden},true);
  create.addEventListener("pointercancel",()=>{closing=false});
  create.addEventListener("click",event=>{
    if(event.detail && closing && grid.hidden) event.stopImmediatePropagation();
    closing=false;
  },true);

  const standards = toolkitDocumentsControl("Standards","palette",()=>byId("team-standards-open").click());
  standards.id="docs-standards";
  standards.setAttribute("aria-haspopup","dialog");
  filters.append(standards);
  explorer.replaceChildren(kv("folder"),"Explorer");
  explorer.setAttribute("aria-controls","home-documents-explorer");
  actions.append(explorer,zip,delivery);
  byId("at-more").remove();
  byId("at-tools").hidden=true;
  const back = toolkitDocumentsControl("Documents","arrow-left",()=>showExplorer(false));
  back.id="docs-back";
  const heading = Po("div","","docs-breadcrumb");
  heading.append(back,kv("chevron-right"),Po("h1","Explorer"));
  title.parentElement.after(heading);
  const options = pane.querySelector('button[aria-label="Ablageoptionen"]');
  if (options) {
    options.classList.remove("toolkit-icon-only");
    options.replaceChildren("Ablageoptionen");
  }
  const shortcuts = Po("nav","","docs-shortcuts");
  shortcuts.setAttribute("aria-label","Schnellzugriff");
  pane.querySelector("header").after(shortcuts);
  const media = toolkitDocumentsControl("Medien","folder",()=>byId("home-media").click());
  media.id="docs-media";
  media.setAttribute("aria-haspopup","dialog");
  const recover = toolkitDocumentsControl("Wiederherstellen","rotate-ccw",()=>byId("home-tab-trash").click());
  shortcuts.append(media,recover);
  const smart = Po("div","","docs-smart");
  smart.append(Po("strong","Intelligente Ordner"));
  shortcuts.append(smart);
  const quick = Po("div","","docs-quick");
  const name = Po("strong");
  const stack = toolkitDocumentsControl("Stapel nach Dateityp","layers",()=>{
    const active = stack.getAttribute("aria-pressed") !== "true";
    stack.setAttribute("aria-pressed",String(active));
    Cr("documents.stack-types",active);
    toolkitDocumentsExplorer.refreshListing();
    groupFiles();
  });
  stack.setAttribute("aria-pressed",String(vr("documents.stack-types",false)===true));
  quick.append(name,stack,Po("span","Leertaste für Vorschau"));
  byId("home-archive-pane").prepend(quick);
  const list = byId("home-archived-documents");
  let previous, activeFolder;
  function reset() {
    activeFolder?.removeAttribute("aria-current");
    activeFolder=null;
    toolkitExplorerView.smart=null;
    delete home.dataset.smartFolder;
    name.textContent="";
  }
  toolkitExplorerView.reset=reset;
  function smartFolder(label,icon,test) {
    const button = toolkitDocumentsControl(label,icon,()=>{
      byId("home-tab-library").click();
      reset();
      const search=byId("home-filter");
      if (search.value) {
        search.value="";
        search.dispatchEvent(new Event("input",{bubbles:true}));
      }
      activeFolder=button;
      button.setAttribute("aria-current","location");
      toolkitExplorerView.smart=test;
      home.dataset.smartFolder=label;
      name.textContent=label;
      toolkitDocumentsExplorer.refreshListing();
    });
    smart.append(button);
  }
  smartFolder("Letzte 7 Tage","clock",record=>Number(record.modified ?? record.updated) >= Date.now()-7*86400000);
  smartFolder("Ohne Ordner","folder",record=>!record.folder || !toolkitDocumentsExplorer.folders.has(record.folder));
  smartFolder("Verknüpft","link",record=>Boolean(record.related?.length));
  const observer = new MutationObserver(groupFiles);
  function groupFiles() {
    if (!home.hasAttribute("data-docs-explorer") || stack.getAttribute("aria-pressed")!=="true") return;
    const groups = new Map();
    for (const row of list.querySelectorAll(":scope > li.home-document")) {
      const type = row.querySelector(".toolkit-file-extension")?.textContent?.toUpperCase() || "Andere";
      if (!groups.has(type)) groups.set(type,[]);
      groups.get(type).push(row);
    }
    if (!groups.size) return;
    observer.disconnect();
    const nodes=[];
    for (const [type,rows] of [...groups].sort(([a],[b])=>a.localeCompare(b,"de"))) {
      const header=Po("li","","docs-stack");
      const toggle=toolkitDocumentsControl(type+" ("+rows.length+")","chevron-down",()=>{
        const expanded=toggle.getAttribute("aria-expanded")==="true";
        toggle.setAttribute("aria-expanded",String(!expanded));
        for (const row of rows) row.hidden=expanded;
      });
      toggle.setAttribute("aria-expanded","true");
      header.append(toggle);
      nodes.push(header,...rows);
    }
    list.replaceChildren(...nodes);
    observer.observe(list,{childList:true});
  }
  observer.observe(list,{childList:true});
  tabs.addEventListener("click",event=>{
    if (event.target.closest("button") && activeFolder) {
      reset();
      toolkitDocumentsExplorer.refreshListing();
    }
  },true);
  function showExplorer(enabled) {
    if (home.hasAttribute("data-docs-explorer")===enabled) return;
    reset();
    home.toggleAttribute("data-docs-explorer",enabled);
    columns.classList.toggle("at-folder",enabled);
    if (enabled) {
      previous=library.classList.contains("at-demo")?byId("at-demo"):tabs.querySelector('[aria-selected="true"]');
      byId("home-tab-library").click();
      toolkitDocumentsExplorer.refreshListing();
      back.focus({preventScroll:true});
    } else {
      toolkitDocumentsExplorer.refreshListing();
      previous?.click();
      explorer.focus({preventScroll:true});
    }
    home.scrollTop=0;
  }
  explorer.onclick=()=>showExplorer(true);
  zip.addEventListener("click",()=>showExplorer(true),true);
  document.addEventListener("click",event=>{
    if (event.target.closest('[data-at="home"],.at-logo') && home.hasAttribute("data-docs-explorer")) showExplorer(false);
  },true);
  home.addEventListener("keydown",event=>{
    if (event.altKey && event.key==="ArrowLeft" && home.hasAttribute("data-docs-explorer")) {
      event.preventDefault();
      showExplorer(false);
    }
  });
});
