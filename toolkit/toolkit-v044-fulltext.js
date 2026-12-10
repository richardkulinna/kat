function toolkitSearchMatches(value, patterns) {
  return patterns.map(pattern => pattern.exec(value));
}

function toolkitSearchFind(sections, patterns) {
  const covered = new Set();
  let first;
  for (const section of sections) {
    const matches = toolkitSearchMatches(section.text, patterns);
    matches.forEach((match, index) => { if (match) covered.add(index); });
    const hit = matches.filter(Boolean).sort((a, b) => a.index - b.index)[0];
    if (!hit) continue;
    if (matches.every(Boolean)) return {section, hit};
    first ??= {section, hit};
    if (covered.size === patterns.length) return first;
  }
  return null;
}

function toolkitSearchLocationLabel(location) {
  switch (location?.kind) {
    case "writer": return "Absatz " + (location.index + 1);
    case "line": return [location.path, "Zeile " + location.number].filter(Boolean).join(" · ");
    case "slide": return "Folie " + location.number;
    case "page": return "Seite " + location.number;
    case "cell": return [location.sheet, location.address].filter(Boolean).join(" · ");
    default: return "";
  }
}

function toolkitSearchSnippet({section, hit}) {
  const {text} = section;
  const start = Math.max(0, hit.index - 57);
  const finish = Math.min(text.length, hit.index + Math.max(hit[0].length, 65));
  const snippet = Po("span", "", "toolkit-fulltext-snippet");
  snippet.append((start ? "…" : "") + text.slice(start, hit.index), Po("mark", hit[0]), text.slice(hit.index + hit[0].length, finish) + (finish < text.length ? "…" : ""));
  return snippet;
}

function toolkitSearchQuote(text, quote, wanted) {
  if (!quote) return null;
  const hay = text.toLocaleLowerCase("de");
  const target = quote.toLocaleLowerCase("de");
  const preferred = Math.max(0, wanted ?? 0);
  if (hay.slice(preferred, preferred + target.length) === target) return {start:preferred, end:preferred + quote.length};
  const fallback = hay.indexOf(target);
  return fallback < 0 ? null : {start:fallback,end:fallback + quote.length};
}

function toolkitFullTextJump(workspace, id, hit) {
  if (!hit?.location) return;
  const {location, quote, offset} = hit;
  requestAnimationFrame(() => {
    if (workspace === "writer" && location.kind === "writer") {
      const editor = Ui.find(entry => entry.documentId === id)?.editor;
      if (!editor || !Ls.writer.documents().some(item => item.active && item.id === id)) return;
      const blocks = [];
      editor.state.doc.descendants((node, pos) => {
        if (!node.isTextblock) return;
        blocks.push({pos, text:node.textBetween(0, node.content.size, " ", " ")});
        return false;
      });
      const preferred = blocks[location.index];
      for (const block of [preferred, ...blocks]) {
        if (!block) continue;
        const found = toolkitSearchQuote(block.text, quote, offset);
        if (!found) continue;
        const {doc} = editor.state;
        editor.view.dispatch(editor.state.tr.setSelection(jt.create(doc, block.pos + 1 + found.start, block.pos + 1 + found.end)).scrollIntoView());
        editor.view.focus();
        break;
      }
    } else if (workspace === "text" && location.kind === "line" && nt?.id === id && zn) {
      if (location.path && nt.path !== location.path) {
        const peer = wi.find(item => item.project === nt.project && item.path === location.path);
        if (peer) { X5(peer, false); toolkitFullTextJump(workspace, peer.id, hit); return; }
      }
      const doc = zn.state.doc;
      const line = doc.line(Math.max(1, Math.min(doc.lines, location.number)));
      const found = toolkitSearchQuote(line.text, quote, offset);
      const from = line.from + (found?.start ?? 0);
      zn.dispatch({selection:{anchor:from,head:line.from + (found?.end ?? 0)},effects:zn.constructor.scrollIntoView(from, {y:"center"})});
      zn.focus();
    } else if (workspace === "slides" && location.kind === "slide" && zi === id) {
      if (location.number <= (ze?.slides?.length ?? 0)) Cy(location.number - 1);
    } else if (workspace === "data" && location.kind === "cell" && ve?.id === id) {
      if (location.sheet && ve.workbookId && ve.workbookSheet !== location.sheet && ve.title !== location.sheet) {
        const group = ei.filter(item => item.workbookId === ve.workbookId);
        const sheet = group.find(item => item.workbookSheet === location.sheet || item.title === location.sheet) ?? group[location.sheetIndex];
        if (sheet && sheet.id !== id) { Ls.data.openDocument(sheet.id); toolkitFullTextJump(workspace, sheet.id, hit); return; }
      }
      const address = zh(location.address);
      if (address && address.row < 1000 && address.column < 80) {
        ve.anchor = address;
        L1(address.row, address.column, true, false);
        document.getElementById("data-scroll")?.focus({preventScroll:true});
      }
    } else if (workspace === "pdf" && location.kind === "page" && Be?.id === id) {
      if (location.number <= z1()) gv(location.number - 1);
    }
  });
}

let toolkitFullTextPeers;
function toolkitInstallFullTextPeers() {
  if (toolkitFullTextPeers || !globalThis.BroadcastChannel) return toolkitFullTextPeers;
  try {
    const channel = new BroadcastChannel("kulinna.fulltext-jump." + location.pathname + toolkitDocumentUiScope());
    channel.onmessage = ({data}) => {
      if (data?.owner !== nb || !data.id || !data.hit?.location || !Object.hasOwn(Ls, data.workspace)) return;
      if (!Ls[data.workspace].documents().some(item => item.id === data.id)) return;
      if (toolkitGuardWorkspaceChange(() => apply(data))) return;
      apply(data);
    };
    function apply({workspace, id, hit}) {
      Owe(workspace, {focus:false});
      Ls[workspace].openDocument(id, {focus:false});
      toolkitFullTextJump(workspace, id, hit);
    }
    toolkitFullTextPeers = channel;
  } catch {}
  return toolkitFullTextPeers;
}

function toolkitFullTextOpenLive(record, hit, apps, go) {
  Fm(record, apps, go);
  if (!hit?.location) return;
  if (record.nativeWindow) toolkitInstallFullTextPeers()?.postMessage({owner:record.owner,workspace:record.workspace,id:record.id,hit});
  else toolkitFullTextJump(record.workspace, record.id, hit);
}

function toolkitSearchCatalog(entries, apps, catalog) {
  const folders = toolkitDocumentsFolders(entries);
  const archive = toolkitHomeArchiveRecords(entries, apps);
  const byDocument = new Map(archive.filter(record => record.documentId).map(record => [record.workspace + ":" + record.documentId, record]));
  const localRecords = new Map(Object.entries(apps).flatMap(([workspace, app]) => app.documents().map(record => [workspace + ":" + record.id, record])));
  const projectOf = folder => {
    const chain = toolkitDocumentsFolderPath(folders, folder);
    return {path:chain.map(item => item.name).join(" / "), projects:chain.filter(item => item.project).map(item => item.id)};
  };
  const create = (record, archived) => {
    const filename = toolkitHomeName(record, archived);
    const key = record.workspace + ":" + record.id;
    const saved = archived ? record : byDocument.get(key);
    return {
      record, archived, filename, workspace:record.workspace, extension:toolkitDocumentNameParts(filename).extension.slice(1).toLowerCase(),
      ...projectOf(saved?.folder), label:catalog[record.workspace]?.name ?? "Datei",
      key: archived ? "archive:" + record.id : "open:" + record.documentKey,
      revision:archived ? JSON.stringify([record.modified,record.versionFingerprint,record.blob.size,filename]) : !record.nativeWindow ? localRecords.get(key)?.revision : undefined,
    };
  };
  const open = sp(apps).map(record => create(record, false));
  return {entries:[...open,...archive.map(record => create(record, true))], folders};
}

function toolkitInstallFullText({apps, catalog, openArchive, go}) {
  const search = document.getElementById("home-filter");
  const library = search.closest(".home-library");
  const panel = document.getElementById("toolkit-fulltext");
  const project = panel.querySelector('[name="project"]');
  const app = document.getElementById("home-format");
  const extension = panel.querySelector('[name="extension"]');
  const results = panel.querySelector(".toolkit-fulltext-results");
  const namesList = results.querySelector("[data-fulltext-names]");
  const contentList = results.querySelector("[data-fulltext-content]");
  const status = panel.querySelector("[role=status]");
  const stop = panel.querySelector("[data-fulltext-stop]");
  const cache = new Map();
  let cacheLength = 0;
  let active;
  let timer;
  let opening = false;
  toolkitInstallFullTextPeers();

  function filterOptions(control, blank, choices) {
    const before = control.value;
    control.replaceChildren(new Option(blank, ""), ...choices.map(([value, name]) => new Option(name, value)));
    if (choices.some(([value]) => value === before)) control.value = before;
  }

  function cancel() {
    clearTimeout(timer);
    active?.abort();
    active = undefined;
    stop.hidden = true;
    results.removeAttribute("aria-busy");
  }

  function clearResults() {
    for (const list of [namesList, contentList]) {
      list.replaceChildren();
      list.parentElement.hidden = true;
    }
  }

  function schedule(reset = false) {
    cancel();
    const query = search.value.trim();
    panel.hidden = !query;
    library.toggleAttribute("data-toolkit-search-active", Boolean(query));
    if (!query) { toolkitHomeFitNames(); return; }
    if (opening || !search.getClientRects().length) return;
    if (reset) {
      clearResults();
      status.textContent = "Lokale Dokumente werden durchsucht …";
    }
    timer = setTimeout(run, 125);
  }

  async function index(entry, signal) {
    const before = cache.get(entry.key);
    if (before && Object.is(before.revision, entry.revision)) return before.data;
    const data = await toolkitSearchExtract(entry, signal);
    if (entry.revision !== undefined) {
      if (before) cacheLength -= before.data.length;
      cache.delete(entry.key);
      cache.set(entry.key, {revision:entry.revision,data});
      cacheLength += data.length;
      while (cache.size > 96 || cacheLength > 4_000_000) {
        const [key, dropped] = cache.entries().next().value;
        cache.delete(key);
        cacheLength -= dropped.data.length;
      }
    }
    return data;
  }

  async function activate(entry, match) {
    if (opening) return;
    opening = true;
    cancel();
    const hit = match?.section.location ? {location:match.section.location, quote:match.hit[0], offset:match.hit.index} : undefined;
    try {
      if (entry.archived) await openArchive(entry.record, hit);
      else toolkitFullTextOpenLive(entry.record, hit, apps, go);
    } catch (error) {
      status.textContent = "Datei konnte nicht geöffnet werden. " + error.message;
      search.focus({preventScroll:true});
    } finally { opening = false; }
  }

  function addResult(entry, match) {
    const item = Po("li", "", "toolkit-home-file-row toolkit-fulltext-row");
    const button = Po("button", "", "home-document-open toolkit-fulltext-result");
    button.type = "button";
    const icon = Po("span", "", "toolkit-file-app-icon");
    icon.innerHTML = toolkitTabLogo(entry.workspace, "file");
    icon.setAttribute("aria-hidden", "true");
    const {name, extension} = toolkitDocumentNameParts(entry.filename);
    const title = Po("strong", name, "toolkit-home-filename");
    title.dataset.filename = entry.filename;
    title.title = entry.filename;
    const type = Po("span", extension || "–", "toolkit-file-extension");
    type.title = extension;
    const state = Po("span", entry.archived ? "Lokal" : "Geöffnet", "toolkit-home-file-status");
    const path = entry.path || entry.record.path;
    const pathLabel = path ? toolkitPathControl(path, message => { status.textContent = message; }) :
      Po("span", entry.archived ? "Lokale Ablage" : "–", "toolkit-home-path");
    const location = toolkitSearchLocationLabel(match?.section.location);
    button.setAttribute("aria-label", [entry.filename, entry.label, state.textContent, location].filter(Boolean).join(" · "));
    button.append(icon, title, type, state);
    toolkitBindDocumentNameMotion(button, title);
    if (match) {
      const excerpt = Po("span", "", "toolkit-fulltext-excerpt");
      excerpt.id = "toolkit-search-excerpt-" + $e();
      button.setAttribute("aria-describedby", excerpt.id);
      if (location) excerpt.append(Po("span", location, "toolkit-fulltext-location"));
      excerpt.append(toolkitSearchSnippet(match));
      button.append(excerpt);
    }
    button.onclick = () => activate(entry, match);
    const forceClose = !entry.archived && toolkitForceDocumentItem(entry.record, button, apps);
    if (forceClose) {
      const menu = event => {
        event.preventDefault();
        const bounds = button.getBoundingClientRect();
        sd({x:event.clientX || bounds.left, y:event.clientY || bounds.bottom, anchor:button,
          items:[{icon:"folder-open", label:"Öffnen", action:button.onclick}, forceClose]});
      };
      button.setAttribute("aria-haspopup", "menu");
      item.addEventListener("contextmenu", menu);
      button.addEventListener("keydown", event => {
        if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") menu(event);
      });
    }
    item.append(button, pathLabel);
    const list = match ? contentList : namesList;
    list.parentElement.hidden = false;
    list.append(item);
    toolkitHomeFitNames();
  }

  async function run() {
    const controller = active = new AbortController();
    const {signal} = controller;
    const query = search.value.trim();
    const patterns = (query.match(/"[^"\n]+"|\S+/gu) ?? []).slice(0, 12).map(value =>
      new RegExp(value.replace(/^"(.+)"$/u,"$1").replace(/[.*+?^${}()|[\]\\]/gu,"\\$&"), "iu"));
    clearResults();
    if (!patterns.length) return;
    status.textContent = "Lokale Dokumente werden durchsucht …";
    results.setAttribute("aria-busy", "true");
    stop.hidden = false;
    try {
      const sources = toolkitSearchCatalog(await Br("documents"), apps, catalog);
      signal.throwIfAborted();
      const sorter = (left, right) => left[1].localeCompare(right[1], "de");
      filterOptions(project, "Alle Projekte", [...sources.folders.values()].filter(item => item.project).map(item => [item.id, toolkitDocumentsFolderPath(sources.folders,item.id).map(part => part.name).join(" / ")]).sort(sorter));
      filterOptions(extension, "Alle Dateitypen", [...new Set(sources.entries.map(entry => entry.extension).filter(Boolean))].sort().map(ext => [ext,"." + ext]));
      const candidates = sources.entries.filter(entry => (!project.value || entry.projects.includes(project.value)) &&
        (!app.value || app.value === entry.workspace) && (!extension.value || extension.value === entry.extension));
      const pending = [];
      const names = new Set();
      for (const entry of candidates) {
        if (toolkitSearchMatches(entry.filename + " " + (entry.record.title ?? ""), patterns).every(Boolean)) {
          const key = [entry.workspace, entry.record.documentId ?? entry.record.id, entry.filename].join(":");
          if (!names.has(key) && (namesList.children.length + contentList.children.length) < 80) addResult(entry);
          names.add(key);
        } else pending.push(entry);
      }
      let limited = false;
      const contentSeen = new Set();
      for (let cursor = 0; cursor < pending.length && (namesList.children.length + contentList.children.length) < 80; cursor++) {
        if (cursor && cursor % 4 === 0) {
          status.textContent = `Durchsuche ${cursor + 1} von ${pending.length} Dokumenten …`;
          await new Promise(resolve => setTimeout(resolve, 0));
        }
        signal.throwIfAborted();
        const entry = pending[cursor];
        const data = await index(entry, signal);
        limited ||= data.limited;
        const match = toolkitSearchFind(data.sections, patterns);
        if (!match) continue;
        const key = JSON.stringify([entry.workspace,entry.record.documentId ?? entry.record.id,match.section.location,match.section.text]);
        if (contentSeen.has(key)) continue;
        contentSeen.add(key);
        addResult(entry, match);
      }
      const count = (namesList.children.length + contentList.children.length);
      status.textContent = count >= 80 ? "80 Treffer angezeigt. Mit Filtern kannst du die Suche eingrenzen." :
        (count === 0 ? "Keine passenden Dokumente gefunden." : count === 1 ? "1 Treffer." : `${count} Treffer.`) +
        (limited ? " Einzelne Dateiinhalte konnten nur teilweise oder über den Namen durchsucht werden." : "");
    } catch (error) {
      if (!signal.aborted) status.textContent = "Die lokale Ablage konnte nicht durchsucht werden. " + error.message;
    } finally {
      if (active === controller) cancel();
    }
  }

  function clear(refocus = false) {
    search.value = "";
    search.dispatchEvent(new Event("input"));
    if (refocus) search.focus({preventScroll:true});
  }

  stop.addEventListener("click", () => {
    cancel();
    status.textContent = "Suche abgebrochen.";
    search.focus({preventScroll:true});
  });
  search.addEventListener("input", () => schedule(true));
  search.addEventListener("keydown", event => {
    if (panel.hidden || (event.key !== "ArrowDown" && event.key !== "Enter")) return;
    event.preventDefault();
    const first = results.querySelector("button");
    if (event.key === "ArrowDown") first?.focus();
    else if (first) first.click();
    else if (!active && !opening) { cancel(); void run(); }
  });
  library.addEventListener("keydown", event => {
    if (event.key !== "Escape" || panel.hidden) return;
    event.preventDefault();
    clear(true);
  });
  document.getElementById("home-library-tabs").addEventListener("click", event => {
    if (!event.target.closest('[role="tab"]')) return;
    if (!panel.hidden) clear();
    toolkitHomeFitNames();
  });
  for (const filter of [project, app, extension]) filter.addEventListener("change", () => schedule(true));
  for (const type of ["kulinna:archive-changed", "kulinna:documents", "kulinna:workspace-changed"]) document.addEventListener(type, () => schedule());
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === "f" && search.getClientRects().length &&
      !document.querySelector("dialog:modal") && document.getElementById("toolkit-preferences").hidden) {
      event.preventDefault();
      search.focus({preventScroll:true});
      search.select();
    }
  });
}
