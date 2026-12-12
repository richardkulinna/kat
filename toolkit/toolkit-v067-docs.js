function toolkitLargeExplorer() {
  return document.getElementById("home-workspace")?.hasAttribute("data-docs-explorer");
}

function toolkitExplorerSingleClick(event) {
  // Native keyboard activation, assistive technology and touch stay accessible.
  return toolkitLargeExplorer() && event.detail===1 && event.pointerType!=="touch";
}

function toolkitExplorerFolders(listing, folder) {
  const virtual = [];
  if (!folder && !toolkitExplorerView.smart) {
    for (const [label,target] of [["Vorlagen","docs-template"],["Medien","docs-media"]]) {
      const item=Po("li");
      item.dataset.specialFolder=target;
      const button=toolkitDocumentsControl(label,null,()=>document.getElementById(target).click());
      button.setAttribute("aria-haspopup","dialog");
      item.append(button);
      virtual.push(item);
    }
  }
  listing.prepend(...virtual);
  listing.hidden=!listing.childElementCount;
  for (const item of listing.children) {
    const button=item.querySelector("button");
    const icon=Po("span","","docs-folder-art");
    icon.setAttribute("aria-hidden","true");
    const mark=item.dataset.project?"folder-kanban":item.dataset.specialFolder==="docs-template"?"layout-template":
      item.dataset.specialFolder?"images":"folder";
    icon.append(kv(mark));
    button.prepend(icon);
  }
  listing.closest("#home-archive-pane").toggleAttribute("data-has-folders", !listing.hidden && !toolkitExplorerView.smart);
}

const toolkitThumbnailQueue = new Map();
let toolkitThumbnailWorkers=0;
const toolkitThumbnailSources=new WeakMap();
const toolkitThumbnailObserver = new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    const job=toolkitThumbnailSources.get(target);
    if (!job) continue;
    if (isIntersecting) toolkitThumbnailQueue.set(target,job);
    else toolkitThumbnailQueue.delete(target);
  }
  toolkitRunThumbnailQueue();
},{rootMargin:"80px"});

function toolkitRunThumbnailQueue() {
  while (toolkitThumbnailWorkers<2 && toolkitThumbnailQueue.size) {
    const [main,job]=toolkitThumbnailQueue.entries().next().value;
    toolkitThumbnailQueue.delete(main);
    if (!main.isConnected || !toolkitLargeExplorer()) continue;
    toolkitThumbnailObserver.unobserve(main);
    toolkitThumbnailSources.delete(main);
    toolkitThumbnailWorkers++;
    job().catch(()=>{}).finally(()=>{
      toolkitThumbnailWorkers--;
      toolkitRunThumbnailQueue();
    });
  }
}

function toolkitExplorerThumbnail(main,record,filename,readBlob) {
  const holder = Po("span","","docs-thumbnail");
  holder.setAttribute("aria-hidden","true");
  holder.inert=true;
  const badge=toolkitFileBadge(filename) || kv("file");
  holder.append(badge);
  main.prepend(holder);
  main.title=filename;
  toolkitThumbnailSources.set(main,async()=>{
    const paper=Po("span","","toolkit-document-peek-content docs-paper");
    const signal=AbortSignal.timeout(6000);
    const available=await toolkitFillDocumentPeek(record,filename,paper,signal,readBlob);
    if (!available || !main.isConnected || !toolkitLargeExplorer()) return;
    holder.prepend(paper);
    holder.dataset.rendered=record.workspace;
  });
  toolkitThumbnailObserver.observe(main);
}

function toolkitProjectSummary(contents, project, files) {
  const block=contents.querySelector(".docs-project-summary") || Po("section","","docs-project-summary");
  if (!project) { block.remove();return; }
  const bytes=files.reduce((sum,file)=>sum+(file.blob?.size || 0),0);
  const recent=files.reduce((last,file)=>Math.max(last,Number(file.modified)||0),0);
  const values=[
    ["Projektdateien",String(files.length)],
    ["Speicherplatz",bytes<1048576?Math.ceil(bytes/1024)+" KB":(bytes/1048576).toLocaleString("de",{maximumFractionDigits:1})+" MB"],
    ["Zuletzt geändert",recent?new Date(recent).toLocaleDateString("de"):"–"]
  ];
  block.replaceChildren(...values.map(([label,value])=>{
    const item=Po("div");
    item.append(Po("span",label),Po("strong",value));
    return item;
  }));
  contents.prepend(block);
  const old=contents.querySelector(".docs-project-board");
  if (old?.dataset.projectId===project.id) return;
  old?.remove();
  block.after(toolkitBuildProjectBoard(project));
}

function toolkitFeatureArt(tile, area) {
  const slides=area==="slides";
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  const arches=repeat(10,i=>{
    const x=18+i*24, y=81+i*6, w=198-i*16;
    return `<path fill="${["#421638","#803147","#bc382d","#ef522c","#ff884d","#ffb469","#ffe5a0","#ffcd79","#fb7b43","#85223c"][i]}"
      d="M${x} 263V${y+76}a${w/2} 76 0 0 1 ${w} 0V263Z"/>`;
  });
  const books=repeat(8,i=>{
    const x=12+i*42,y=[105,89,116,82,107,94,115,98][i],w=37;
    const c=["#142d52","#f1e4be","#5d6499","#35336d","#9f3852","#e9d8b0","#385688","#182d4e"][i];
    const fg=[1,5].includes(i)?"#372647":"#f0d7a4";
    return `<g transform="translate(${x} ${y})"><rect rx="4" width="${w}" height="191" fill="${c}"/>
      <path d="M4 3v176M33 3v176" stroke="#000" opacity=".22"/><g stroke="${fg}" fill="none">
      <path d="M3 9H34 M3 12H34 M3 25H34 M3 116H34 M3 120H34"/>
      <path d="M18 45L25 63L18 81L11 63Z"/><circle cx="18" cy="63" r="4"/></g>
      <text x="18" y="22" text-anchor="middle" fill="${fg}" font-family="Georgia,serif" font-size="8">${["I","II","III","IV","V","VI","VII","VIII"][i]}</text></g>`;
  });
  const title=slides?"Form":"Quellen", ink=slides?"#391329":"#182748";
  const svg=(content,bg)=>`<svg xmlns="http://www.w3.org/2000/svg" width="340" height="250" viewBox="0 0 340 250" aria-hidden="true" style="width:100%;height:auto">
    <rect width="340" height="250" fill="${bg}"/><g fill="${ink}" font-family="Arial,sans-serif">${content}</g></svg>`;
  const cover=svg(`<text x="14" y="57" font-size="${slides?61:56}" font-weight="${slides?700:400}" font-family="${slides?"Arial,sans-serif":"Georgia,serif"}" letter-spacing="-2.7">${title}</text>
    ${(slides?["Architektur","Objekt","Raum"]:["Literatur","Notizen","Zitate"]).map((line,i)=>`<text x="267" y="${20+i*11}" font-size="9">${line}</text>`).join("")}
    <rect x="267" y="52" width="17" height="1"/>
    ${slides?`<circle cx="281" cy="112" r="36" fill="#ffe2a3"/><g transform="translate(-32 1) scale(1.28 1)">${arches}</g><path d="M110 250L235 193H297L340 250Z" fill="#ffdd99"/>`:books}`,slides?"#ff8065":"#cbbff5");
  const detail=slides
    ? `<text x="19" y="31" font-size="10">FORM   /   02</text><text x="18" y="72" font-size="33" font-weight="700" letter-spacing="-1">Licht und Tiefe</text>
       <text x="19" y="96" font-size="10">Dieselbe Fassade wirkt morgens flach und abends plastisch.</text>
       ${repeat(6,i=>`<path fill="#ed6044" d="M${18+i*52} 235V${126+6*i}h45V235Z"/><path fill="#571d30" d="M${18+i*52} 235V${126+6*i}l${7+i*5} 15V235Z"/>`)}`
    : `<text x="19" y="32" font-size="10">QUELLEN   /   03</text><text x="18" y="71" font-size="33" font-family="Georgia,serif">Webstandards</text>
       ${["HTML Living Standard","Web Content Accessibility Guidelines 2.2","Declaring language in HTML"].map((item,i)=>`<g transform="translate(18 ${92+i*47})"><path d="M0 0H304" stroke="#78758e" stroke-width=".6"/><text y="20" font-size="12" font-weight="600">${item}</text><text y="35" font-size="10">${["WHATWG","World Wide Web Consortium","W3C Internationalization"][i]}</text></g>`).join("")}`;
  const art=tile.querySelector("div");
  art.innerHTML=cover+svg(detail,slides?"#fff1d9":"#f9f4e9");
  art.classList.add("docs-cover");
}

document.addEventListener("DOMContentLoaded",()=>{
  const home=document.getElementById("home-workspace");
  if (!document.getElementById("docs-template")) return;
  for (const area of ["slides","references"]) {
    const tile=home.querySelector('[data-featured-app="'+area+'"]');
    if (tile) toolkitFeatureArt(tile,area);
  }
  for (const button of home.querySelectorAll("#at-samples [data-example]")) {
    const label=button.firstElementChild;
    const filename=label.textContent.trim();
    const badge=toolkitFileBadge(filename) || toolkitFileBadge(button.dataset.example==="8"?"json":"") || kv("file");
    const name=document.createElement("bdi");
    name.textContent=toolkitDocumentNameParts(filename).name;
    button.title=filename;
    label.replaceChildren(badge, name);
    button.setAttribute("aria-label",filename);
  }
  const select=Po("select","","docs-view");
  select.setAttribute("aria-label","Explorer-Ansicht");
  for (const view of toolkitDocumentsExplorerViews) select.add(new Option(view.label,view.id));
  const sidebar=document.getElementById("home-documents-explorer");
  document.getElementById("home-tools-title").textContent="Ordner und Schnellzugriff";
  select.value=sidebar.dataset.explorerView || "tree";
  select.onchange=()=>toolkitDocumentsExplorer.showView(select.value);
  document.getElementById("home-documents-view-cycle").before(select);
  const shortcut=toolkitDocumentsControl("Vorlagen","folder",()=>document.getElementById("docs-template").click());
  shortcut.setAttribute("aria-haspopup","dialog");
  document.getElementById("docs-media").after(shortcut);
  const heading=home.querySelector(".docs-quick>span");
  const touch=matchMedia("(pointer:coarse)");
  const hint=()=>{heading.textContent=touch.matches?"Zum Öffnen antippen":"Doppelklick zum Öffnen · Leertaste für Vorschau";};
  touch.addEventListener("change",hint);
  hint();
  const archive=document.getElementById("home-archived-documents");
  const opened=document.getElementById("home-active-documents");
  const cleanup = new MutationObserver(changes=>{
    for (const change of changes) for (const row of change.removedNodes) {
      if (row.isConnected) continue;
      const main=row.querySelector?.(".home-document-open");
      if (main) {
        toolkitThumbnailObserver.unobserve(main);
        toolkitThumbnailQueue.delete(main);
        toolkitThumbnailSources.delete(main);
      }
    }
  });
  for (const list of [archive,opened]) cleanup.observe(list,{childList:true});
});

// This is personal workspace state, independent of the file catalogue and
// exported project packages. Use separate keys so reordering never writes tasks.
function toolkitBuildProjectBoard(project) {
  const board=Po("div","","docs-project-board");
  board.dataset.projectId=project.id;
  for (const tasks of [true,false]) {
    const key="documents.board."+(tasks?"tasks.":"sources.")+project.id;
    const section=Po("section");
    const title=Po("h4");
    const list=Po("ul");
    const form=Po("form");
    const field=Po("input");
    field.type="text";
    field.placeholder=tasks?"Aufgabe":"Titel oder Link";
    field.setAttribute("aria-label",field.placeholder);
    field.maxLength=500;
    const add=toolkitDocumentsControl(tasks?"Aufgabe hinzufügen":"Quelle hinzufügen","plus",()=>{},true);
    add.type="submit";
    const floating=Po("label","","docs-floating");
    floating.append(field,Po("span",field.placeholder));
    form.append(floating,add);
    function records() {
      const values=vr(key,[]);
      return Array.isArray(values)?values.filter(row=>row && typeof row.title==="string" && typeof row.id==="string"):[];
    }
    function render() {
      const rows=records();
      title.textContent=tasks?"Aufgaben · "+rows.filter(row=>row.done).length+" von "+rows.length+" erledigt":"Quellen · "+rows.length;
      list.replaceChildren(...rows.map(item=>{
        const row=Po("li");
        if (tasks) {
          const label=Po("label");
          const check=Po("input");
          check.type="checkbox";
          check.checked=!!item.done;
          check.onchange=()=>{
            Cr(key,records().map(r=>r.id===item.id?{...r,done:check.checked}:r));
            const position=[...list.children].indexOf(row);
            render();
            list.children[position]?.querySelector("input")?.focus({preventScroll:true});
          };
          label.append(check,Po("span",item.title));
          row.append(label);
        } else {
          let link;
          try {
            const url=new URL(item.url || item.title);
            if (["https:","http:"].includes(url.protocol)) link=url.href;
          } catch {}
          const text=Po(link?"a":"span",item.title);
          if (link) {
            text.href=link;
            text.target="_blank";
            text.rel="noopener noreferrer";
          }
          row.append(text);
        }
        row.append(toolkitDocumentsControl("Aus Projektübersicht entfernen · "+item.title,"x",()=>{
          Cr(key,records().filter(r=>r.id!==item.id));
          render();
          field.focus();
        },true));
        return row;
      }));
    }
    function insert(item) {
      const current=records();
      if (current.some(r=>r.id===item.id)) return;
      Cr(key,[...current,item]);
      render();
    }
    form.onsubmit=event=>{
      event.preventDefault();
      const value=field.value.trim();
      if (value) {
        insert({id:$e(),title:value});
        field.value="";
      }
      field.focus();
    };
    section.append(title,form,list);
    if (!tasks) {
      const choose=toolkitDocumentsControl("Aus References","book-open",async()=>{
        try {
          const sources=await Br("sources");
          const options=sources.filter(r=>r?.csl?.title && r.id).map(r=>({value:r.id,label:r.csl.title}));
          if (!options.length) {e4("In References sind noch keine Quellen mit Titel vorhanden.");return;}
          const result=await Kt("Quelle verknüpfen",[{name:"source",label:"Quelle",options}],"Hinzufügen");
          const source=result && sources.find(r=>r.id===result.source);
          if (source) insert({id:"ref."+source.id,title:source.csl.title,url:source.csl.URL||""});
        } catch { e4("Die Quellenbibliothek konnte nicht gelesen werden."); }
      });
      section.append(choose);
    }
    render();
    board.append(section);
  }
  board.append(Po("small","Aufgaben, Quellen und Kartenreihenfolge bleiben lokal auf diesem Gerät."));
  return board;
}

function toolkitArrangeProjectCards(list, project) {
  const key="documents.board.order."+project.id;
  const rows=[...list.querySelectorAll("[data-project-toolkit-id]")].map(button=>button.closest("li"));
  const id=row=>row.querySelector("[data-project-toolkit-id]").dataset.projectToolkitId;
  const initial=rows.map(id);
  const cardsById=new Map(rows.map(row=>[id(row),row]));
  const preferred=vr(key,[]);
  let order=Array.isArray(preferred)?[...new Set(preferred.filter(item=>initial.includes(item)))]:[];
  order.push(...initial.filter(item=>!order.includes(item)));
  const header=list.closest("section").querySelector(".toolkit-project-actions");
  header.querySelector(".docs-reset-order")?.remove();
  list.classList.add("docs-project-cards");
  if (!rows.length) return;
  let dragging;
  function paint() {
    order.forEach((value,i)=>{
      const row=cardsById.get(value);
      row.querySelector(".docs-move-left").disabled=i===0;
      row.querySelector(".docs-move-right").disabled=i===order.length-1;
      list.append(row);
    });
  }
  function move(value,index) {
    if (!order.includes(value) || index<0 || index>=order.length) return;
    order.splice(order.indexOf(value),1);
    order.splice(index,0,value);
    Cr(key,order);
    paint();
    list.children[index].querySelector("[data-project-toolkit-id]").focus({preventScroll:true});
  }
  const reset=toolkitDocumentsControl("Reihenfolge zurücksetzen","rotate-ccw",()=>{
    order=[...initial];
    Cr(key,undefined);
    paint();
  });
  reset.classList.add("docs-reset-order");
  if (rows.length>1) header.prepend(reset);
  for (const row of rows) {
    const value=id(row);
    const target=row.querySelector("[data-project-toolkit-id]");
    const badge=toolkitFileBadge(target.title);
    if (badge) {
      target.querySelector("svg")?.remove();
      target.prepend(badge);
    }
    const actions=Po("div","","docs-reorder");
    for (const direction of [-1,1]) {
      const button=toolkitDocumentsControl((direction<0?"Nach vorne":"Nach hinten")+" · "+target.title,
        direction<0?"arrow-left":"arrow-right",()=>move(value,order.indexOf(value)+direction),true);
      button.classList.add(direction<0?"docs-move-left":"docs-move-right");
      actions.append(button);
    }
    row.append(actions);
    target.addEventListener("click",event=>{
      if (toolkitExplorerSingleClick(event)) event.stopImmediatePropagation();
    },true);
    row.draggable=true;
    row.ondragstart=event=>{
      dragging=value;
      event.dataTransfer.setData("application/x-kulinna-dashboard-card",value);
      event.dataTransfer.effectAllowed="move";
    };
    row.ondragover=event=>{
      if (!dragging || dragging===value) return;
      event.preventDefault();
      row.dataset.dropTarget="";
    };
    row.ondragleave=()=>delete row.dataset.dropTarget;
    row.ondragend=()=>{
      dragging=null;
      rows.forEach(item=>delete item.dataset.dropTarget);
    };
    row.ondrop=event=>{
      if (!dragging) return;
      event.preventDefault();
      event.stopPropagation();
      move(dragging,order.indexOf(value));
      row.ondragend();
    };
  }
  paint();
}
