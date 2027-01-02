const toolkitAdvancedPanels = new Map();
const toolkitAdvancedRibbons = {
  writer: ".writer-sections", slides: ".slides-ribbon-tabs", data: "#data-ribbon",
  design: "#design-ribbon", motion: "#motion-ribbon", pdf: "#pdf-ribbon",
  text: "#text-ribbon", references: "#refs-ribbon", invoice: ".invoice-workspace-tabs",
  home: "#home-library-tabs",
};
let toolkitAdvancedOpen;
let toolkitSpeechMenuContext;
let toolkitSpeechStart;

function registerToolkitAdvancedPanel(area, panel) {
  if (!toolkitAdvancedPanels.has(area)) toolkitAdvancedPanels.set(area, new Map());
  toolkitAdvancedPanels.get(area).set(panel.key ?? panel.title, panel);
}

function toolkitOpenAdvanced(area = document.body.dataset.activeWorkspace, options = {}) {
  return toolkitAdvancedOpen?.(area, options) ?? false;
}

function toolkitSpeechPlaybackChunks(text, language) {
  const segments = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter(language, {granularity: "sentence"}).segment(text)].map(part => part.segment)
    : text.split(/(?<=[.!?])\s+/u);
  const chunks = [];
  let pending = "";
  const flush = () => {
    if (pending) chunks.push(pending);
    pending = "";
  };
  for (const segment of segments) {
    const sentence = segment.trim();
    if (!sentence) continue;
    if (pending && pending.length + sentence.length > (chunks.length ? 300 : 180)) flush();
    if (sentence.length > 300) {
      // Break unusually long sentences at word boundaries without discarding any text.
      flush();
      const parts = sentence.match(/.{1,240}(?:\s|$)|.{1,240}/gsu) ?? [];
      chunks.push(...parts.map(part => part.trim()).filter(Boolean));
    } else {
      pending = pending ? `${pending} ${sentence}` : sentence;
    }
  }
  flush();
  return chunks;
}

function toolkitSpeechSchedule(context, pcm, signal, previousEnd = 0) {
  signal.throwIfAborted();
  const samples = new Int16Array(pcm);
  const buffer = context.createBuffer(1, samples.length, 16000);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  const start = Math.max(context.currentTime + 0.02, previousEnd);
  const end = start + buffer.duration;
  const done = new Promise(resolve => {
    const finish = () => {
      source.onended = null;
      signal.removeEventListener("abort", cancel);
      source.disconnect();
      resolve();
    };
    const cancel = () => {
      try { source.stop(); } catch { /* the audio context may already be closing */ }
      finish();
    };
    source.onended = finish;
    signal.addEventListener("abort", cancel, {once: true});
    source.start(start);
  });
  return {end, done};
}

async function toolkitSpeechPlayBuffered(context, text, language, signal, onChunk) {
  const parts = toolkitSpeechPlaybackChunks(text, language);
  const synthesize = part => toolkitSpeechSynthesize(part, language, signal, undefined, "pcm");
  let active = toolkitSpeechSchedule(context, await synthesize(parts[0]), signal);
  onChunk(1, parts.length);
  for (let index = 1; index < parts.length; index++) {
    // While the current audio plays, prepare and schedule only its immediate successor.
    const queued = toolkitSpeechSchedule(context, await synthesize(parts[index]), signal, active.end);
    await active.done;
    signal.throwIfAborted();
    active = queued;
    onChunk(index + 1, parts.length);
  }
  await active.done;
  signal.throwIfAborted();
}

function toolkitSpeechResume(context, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      if (error) reject(error);
      else resolve();
    };
    const cancel = () => finish(signal.reason);
    const timer = setTimeout(() => finish(new Error("Der Browser konnte die Audioausgabe nicht starten.")), 3000);
    signal.addEventListener("abort", cancel, {once: true});
    context.resume().then(() => finish(), finish);
  });
}

async function toolkitSpeechRead(scope, signal, bookmark, limit = Infinity) {
  const source = await toolkitSpeechContent(scope, signal, bookmark, limit);
  signal.throwIfAborted();
  const content = source.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/gu, " ").trim();
  if (!content) throw new Error(scope.area === "pdf" ? "Dieses PDF enthält keinen vorlesbaren Text. Gescannte Seiten brauchen zuerst eine Texterkennung." :
    scope.area === "references" && !scope.reference ? "Wähle zuerst eine Quelle aus." : "Dieses Dokument enthält keinen vorlesbaren Text.");
  if (content.length > limit) throw toolkitSpeechLengthError();
  return content;
}

function installToolkitSpeech() {
  const parking = va("toolkit-advanced-parking");
  const options = va("toolkit-advanced-workspace-options");
  const speech = va("toolkit-advanced-speech");
  const play = va("toolkit-speech-play");
  const player = va("toolkit-speech-player");
  const playerStatus = va("toolkit-speech-player-status");
  const stop = va("toolkit-speech-stop");
  const pause = va("toolkit-speech-pause");
  const download = va("toolkit-speech-download");
  const cancelExport = va("toolkit-speech-cancel-export");
  const voice = va("toolkit-speech-language");
  const progress = va("toolkit-speech-progress");
  const status = va("toolkit-speech-status");
  const routes = new Map();
  const drawer = Po("aside", "", "toolkit-advanced-drawer");
  drawer.id = "toolkit-advanced-drawer";
  drawer.setAttribute("aria-labelledby", "toolkit-advanced-drawer-title");
  drawer.hidden = true;
  const drawerHeader = Po("header", "", "toolkit-advanced-drawer-heading");
  const drawerTitle = Po("h2", "Erweitert");
  drawerTitle.id = "toolkit-advanced-drawer-title";
  const drawerClose = Po("button", "", "toolkit-icon-only");
  drawerClose.type = "button";
  const drawerBody = Po("div", "", "toolkit-advanced-drawer-body");
  drawerHeader.append(drawerTitle, drawerClose);
  drawer.append(drawerHeader, drawerBody);
  parking.before(drawer);
  let area = null;
  let scope = null;
  let returnFocus = null;
  let route = null;
  let playback = null;
  let exportTask = null;
  let playerFocus = null;

  function updateExportButtons() {
    play.disabled = !scope;
    download.disabled = !scope || Boolean(exportTask);
    cancelExport.hidden = !exportTask;
    va("toolkit-speech-actions").setAttribute("aria-busy", String(Boolean(exportTask)));
  }

  function setStatus(element, message, error = false) {
    element.textContent = message;
    element.dataset.error = String(error);
  }

  function setIcon(button, icon, label) {
    button.innerHTML = _t(icon);
    button.firstElementChild?.setAttribute("aria-hidden", "true");
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function stopPlayback() {
    const current = playback;
    playback = null;
    current?.controller.abort();
    if (current?.context && current.context.state !== "closed") {
      void current.context.close().catch(() => {});
    }
    pause.disabled = true;
    progress.hidden = true;
    setIcon(stop, "x", "Vorlesen schließen");
  }

  function hidePlayer() {
    const focused = player.contains(document.activeElement);
    stopPlayback();
    player.hidden = true;
    if (focused && playerFocus?.isConnected && playerFocus.getClientRects().length) playerFocus.focus({preventScroll: true});
    playerFocus = null;
  }

  toolkitSpeechStart = async (documentScope, bookmark, focus) => {
    stopPlayback();
    playerFocus = focus;
    player.hidden = false;
    va("toolkit-speech-player-title").textContent = documentScope.title;
    setIcon(pause, "pause", "Wiedergabe pausieren");
    setIcon(stop, "square", "Vorlesen stoppen");
    setStatus(playerStatus, "Vorlesen wird vorbereitet …");
    const request = {scope:documentScope, controller: new AbortController(), started: false};
    playback = request;
    const {signal} = request.controller;
    const language = voice.value;
    try {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) throw new Error("Dieser Browser unterstützt die lokale Wiedergabe nicht.");
      const context = new Audio();
      request.context = context;
      // Request audio access during the menu or ribbon click, before reading or buffering.
      const [content] = await Promise.all([
        toolkitSpeechRead(documentScope, signal, bookmark),
        toolkitSpeechResume(context, signal),
      ]);
      await toolkitSpeechPlayBuffered(context, content, language, signal, (value, total) => {
        request.started = true;
        progress.max = total;
        progress.value = value - 1;
        progress.hidden = false;
        pause.disabled = false;
        if (context.state === "running") setStatus(playerStatus, `Wiedergabe läuft. Abschnitt ${value} von ${total}.`);
      });
      setStatus(playerStatus, "Wiedergabe beendet.");
    } catch (error) {
      if (!signal.aborted) setStatus(playerStatus, error.message || "Die Sprachausgabe ist gerade nicht verfügbar.", true);
    } finally {
      if (playback === request) stopPlayback();
    }
  };

  function stopExport() {
    const current = exportTask;
    exportTask = null;
    current?.controller.abort();
    updateExportButtons();
  }

  async function exportMp3() {
    if (exportTask || !scope) return;
    const request = {scope, language: voice.value, controller: new AbortController()};
    exportTask = request;
    const {signal} = request.controller;
    updateExportButtons();
    setStatus(status, "Audio wird lokal erstellt …");
    try {
      const content = await toolkitSpeechRead(request.scope, signal, null, toolkitSpeechMaxCharacters);
      const mp3 = await toolkitSpeechSynthesize(content, request.language, signal, value => {
        if (exportTask === request) setStatus(status, `Audio wird lokal erstellt … ${Math.round(value * 100)} %`);
      });
      signal.throwIfAborted();
      const filename = ri(new Blob([mp3], {type: "audio/mpeg"}), request.scope.title, "mp3", "audio/mpeg");
      setStatus(status, `MP3 „${filename}“ an Downloads übergeben.`);
    } catch (error) {
      if (!signal.aborted) setStatus(status, error.message || "Die Audioerstellung ist gerade nicht verfügbar.", true);
    } finally {
      if (exportTask === request) stopExport();
    }
  }

  function syncDrawerTop() {
    if (!route) return;
    drawer.style.setProperty("--toolkit-advanced-top", `${Math.max(0, toolkitInterfaceRect(route.workspace).top)}px`);
  }

  function setTrigger(button, expanded) {
    button.dataset.icon = expanded ? "x" : "sliders-horizontal";
    setIcon(button, button.dataset.icon, expanded ? "Erweitert schließen" : "Erweitert öffnen");
    button.append(Po("span", "Erweitert"));
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-selected", String(expanded));
  }

  setIcon(drawerClose, "x", "Erweitert schließen");
  drawerClose.addEventListener("click", () => closeAdvanced(true));
  const drawerLayout = new ResizeObserver(syncDrawerTop);
  const topBar = document.querySelector(".workspace-header");
  if (topBar) drawerLayout.observe(topBar);
  window.addEventListener("resize", syncDrawerTop);

  function closeAdvanced(restoreFocus = false) {
    if (!route) return;
    const {button, panel, selected, workspace} = route;
    panel.hidden = true;
    drawer.hidden = true;
    workspace.removeAttribute("data-toolkit-advanced-viewport");
    drawerLayout.unobserve(workspace);
    parking.append(options, speech);
    setTrigger(button, false);
    button.tabIndex = selected ? -1 : 0;
    if (selected) {
      selected.setAttribute("aria-selected", "true");
      selected.tabIndex = 0;
    }
    const anchor = returnFocus?.isConnected ? returnFocus : button;
    area = scope = returnFocus = route = null;
    stopExport();
    if (restoreFocus) (anchor.getClientRects().length ? anchor : button).focus({preventScroll: true});
  }

  toolkitAdvancedOpen = (nextArea, {focus, panel: focusPanel} = {}) => {
    const nextRoute = routes.get(nextArea);
    if (!nextRoute?.button.getClientRects().length || document.querySelector("dialog:modal")) return false;
    if (nextRoute !== route) {
      closeAdvanced();
      area = nextArea;
      route = nextRoute;
      const next = toolkitSpeechScope();
      scope = next?.area === area ? next : null;
      returnFocus = focus || route.button;
      const {ribbon, button, panel, workspace} = route;
      route.selected = ribbon.querySelector(':scope > [role="tab"][aria-selected="true"]');
      if (route.selected) {
        route.selected.setAttribute("aria-selected", "false");
        route.selected.tabIndex = -1;
      }
      setTrigger(button, true);
      button.tabIndex = 0;
      options.replaceChildren();
      for (const [key, config] of toolkitAdvancedPanels.get(area) ?? []) {
        const container = Po("section");
        container.dataset.toolkitAdvancedOption = key;
        const title = Po("h3", config.title);
        title.tabIndex = -1;
        container.append(title);
        const body = Po("div");
        container.append(body);
        options.append(container);
        config.mount(body);
      }
      options.hidden = !options.childElementCount;
      speech.hidden = area === "home";
      panel.append(options, speech);
      panel.hidden = false;
      drawer.hidden = false;
      drawerBody.scrollTop = 0;
      workspace.setAttribute("data-toolkit-advanced-viewport", "");
      drawerLayout.observe(workspace);
      syncDrawerTop();
      va("toolkit-speech-document").textContent = scope?.title ?? "Öffne ein Dokument zum Vorlesen.";
      if (!exportTask) setStatus(status, "");
      updateExportButtons();
    }
    if (focusPanel) {
      const target = [...options.children].find(child => child.dataset.toolkitAdvancedOption === focusPanel);
      const firstField = target?.querySelector("textarea:not([disabled]), input:not([disabled]), button:not([disabled])");
      (firstField?.getClientRects().length ? firstField : target?.querySelector("h3") ?? route.panel).focus({preventScroll: true});
      if (target) drawerBody.scrollTop += toolkitInterfaceRect(target).top - toolkitInterfaceRect(drawerBody).top;
    }
    return true;
  };

  for (const [workspace, selector] of Object.entries(toolkitAdvancedRibbons)) {
    const ribbon = document.querySelector(selector);
    const viewport = va(`${workspace}-workspace`);
    if (!ribbon || !viewport) continue;
    const button = Po("button", "", "toolkit-advanced-trigger");
    button.id = `toolkit-advanced-${workspace}-open`;
    button.type = "button";
    button.setAttribute("role", "tab");
    button.tabIndex = -1;
    setTrigger(button, false);
    const panel = Po("section", "", "toolkit-advanced-panel");
    panel.id = `toolkit-advanced-${workspace}-panel`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", button.id);
    panel.tabIndex = -1;
    panel.hidden = true;
    button.setAttribute("aria-controls", panel.id);

    button.addEventListener("click", () => {
      if (route?.button === button) closeAdvanced(true);
      else toolkitOpenAdvanced(workspace, {focus: button});
    });
    ribbon.addEventListener("click", event => {
      const tab = event.target.closest('[role="tab"]');
      if (route?.button === button && tab && tab !== button) closeAdvanced();
    }, {capture: true});
    ribbon.addEventListener("keydown", event => {
      if (event.defaultPrevented || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const tabs = [...ribbon.querySelectorAll(':scope > [role="tab"]:not([hidden]):not(:disabled)')];
      const index = tabs.indexOf(event.target);
      if (index < 0) return;
      const next = {ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1};
      event.preventDefault();
      event.stopPropagation();
      tabs[next[event.key]].focus();
    }, {capture: true});
    const search = Po("button", "", "toolkit-function-search toolkit-command130");
    search.type = "button";
    search.setAttribute("aria-haspopup", "dialog");
    search.setAttribute("aria-controls", "command-palette");
    setIcon(search, "search", "Funktionen suchen");
    search.addEventListener("click", () => va("toolkit-commands").click());
    if (workspace === "writer") {
      const check = Po("button", "", "toolkit-function-search");
      check.type = "button";
      setIcon(check, "spell-check", "Fehler prüfen (F7)");
      check.append(Po("span", "Fehler prüfen"));
      check.addEventListener("click", () => va("toolkit-writer-proofing-open").click());
      ribbon.append(check);
    }
    ribbon.append(button, search);
    drawerBody.append(panel);
    routes.set(workspace, {ribbon, button, panel, workspace: viewport});
  }

  play.addEventListener("click", () => {
    if (!scope) return;
    void toolkitSpeechStart(scope, null, returnFocus);
    closeAdvanced(true);
  });
  download.addEventListener("click", () => void exportMp3());
  cancelExport.addEventListener("click", () => {
    stopExport();
    setStatus(status, "MP3-Erstellung abgebrochen.");
    download.focus();
  });
  stop.addEventListener("click", hidePlayer);
  pause.addEventListener("click", async () => {
    const request = playback;
    if (!request?.started) return;
    const paused = request.context.state === "suspended";
    if (paused) await request.context.resume().catch(() => {});
    else await request.context.suspend().catch(() => {});
    if (playback !== request) return;
    const nowPaused = request.context.state === "suspended";
    setIcon(pause, nowPaused ? "play" : "pause", nowPaused ? "Wiedergabe fortsetzen" : "Wiedergabe pausieren");
    setStatus(playerStatus, nowPaused ? "Wiedergabe pausiert." : "Wiedergabe läuft.");
  });
  document.addEventListener("keydown", event => {
    if (!route || event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal") || JU) return;
    event.preventDefault();
    closeAdvanced(drawer.contains(document.activeElement) || document.activeElement === route.button);
  });
  const refresh = () => {
    if (!route) return;
    if (document.body.dataset.activeWorkspace !== area || !route.button.getClientRects().length) {
      closeAdvanced();
      return;
    }
    syncDrawerTop();
    const current = toolkitSpeechScope();
    const next = current?.area === area ? current : null;
    if (next?.key === scope?.key) return;
    scope = next;
    stopExport();
    va("toolkit-speech-document").textContent = scope?.title ?? "Öffne ein Dokument zum Vorlesen.";
    setStatus(status, "");
  };
  for (const event of ["kulinna:workspace-changed", "kulinna:documents", "kulinna:overview", "kulinna:reference-view"]) {
    document.addEventListener(event, () => queueMicrotask(refresh));
  }
  window.addEventListener("pagehide", () => {
    stopPlayback();
    stopExport();
  });
  document.addEventListener("kulinna:document-force-close", ({detail}) => {
    const key = detail.workspace + ":" + detail.id;
    if (playback?.scope.key === key) hidePlayer();
    if (exportTask?.scope.key === key) stopExport();
  });
  toolkitInstallSpeechContextMenu();
}
