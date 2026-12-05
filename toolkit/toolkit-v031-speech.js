const toolkitAdvancedPanels = new Map();
const toolkitAdvancedRibbons = {
  writer: ".writer-sections", slides: ".slides-ribbon-tabs", data: "#data-ribbon",
  design: "#design-ribbon", motion: "#motion-ribbon", pdf: "#pdf-ribbon",
  text: "#text-ribbon", references: "#refs-ribbon", invoice: "#invoice-workspace .toolkit-inline-actions",
};
let toolkitAdvancedOpen;
let toolkitSpeechMenuContext;

function registerToolkitAdvancedPanel(area, panel) {
  toolkitAdvancedPanels.set(area, panel);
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

function installToolkitSpeech() {
  const dialog = va("toolkit-advanced-dialog");
  const play = va("toolkit-speech-play");
  const stop = va("toolkit-speech-stop");
  const pause = va("toolkit-speech-pause");
  const download = va("toolkit-speech-download");
  const voice = va("toolkit-speech-language");
  const progress = va("toolkit-speech-progress");
  const status = va("toolkit-speech-status");
  const routes = new Map();
  let area = null;
  let scope = null;
  let returnFocus = null;
  let route = null;
  let task = null;

  function updateButtons() {
    const playing = task?.mode === "play" && task.started;
    play.disabled = download.disabled = !scope || Boolean(task);
    stop.disabled = !task;
    pause.disabled = !playing;
    pause.hidden = !playing;
    va("toolkit-speech-actions").setAttribute("aria-busy", String(Boolean(task && !playing)));
  }

  function setStatus(message, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
  }

  function stopWork() {
    const current = task;
    task = null;
    current?.controller.abort();
    if (current?.context && current.context.state !== "closed") void current.context.close().catch(() => {});
    progress.hidden = true;
    pause.replaceChildren();
    pause.insertAdjacentHTML("afterbegin", _t("pause"));
    pause.setAttribute("aria-label", "Wiedergabe pausieren");
    pause.title = pause.getAttribute("aria-label");
    updateButtons();
  }

  async function run(mode, bookmark) {
    if (task || !scope) return;
    const language = voice.value;
    let context = null;
    try {
      if (mode === "play") {
        const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        context = new Audio();
      }
    } catch {
      setStatus("Dieser Browser unterstützt die lokale Wiedergabe nicht.", true);
      return;
    }
    const request = {scope, mode, context, controller: new AbortController(), started: false};
    task = request;
    updateButtons();
    setStatus("Text wird gelesen …");
    try {
      // Resume during the originating click, before opening files or starting workers.
      const resume = context?.resume();
      const signal = request.controller.signal;
      const limit = mode === "download" ? toolkitSpeechMaxCharacters : Infinity;
      const extraction = toolkitSpeechContent(request.scope, signal, bookmark, limit);
      const [source] = await Promise.all([extraction, resume]);
      const content = source.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/gu, " ").trim();
      signal.throwIfAborted();
      if (!content) throw new Error(scope.area === "pdf" ? "Dieses PDF enthält keinen vorlesbaren Text. Gescannte Seiten brauchen zuerst eine Texterkennung." :
        scope.area === "references" && !scope.reference ? "Wähle zuerst eine Quelle aus." : "Dieses Dokument enthält keinen vorlesbaren Text.");
      if (content.length > limit) throw toolkitSpeechLengthError();
      setStatus("Audio wird lokal erstellt …");
      if (mode === "download") {
        const mp3 = await toolkitSpeechSynthesize(content, language, signal, value => {
          if (task === request) setStatus(`Audio wird lokal erstellt … ${Math.round(value * 100)} %`);
        });
        signal.throwIfAborted();
        const filename = ri(new Blob([mp3], {type: "audio/mpeg"}), request.scope.title, "mp3", "audio/mpeg");
        setStatus(`MP3 „${filename}“ an Downloads übergeben.`);
      } else {
        await toolkitSpeechPlayBuffered(context, content, language, signal, (value, total) => {
          request.started = true;
          progress.max = total;
          progress.value = value - 1;
          progress.hidden = false;
          updateButtons();
          setStatus(`Wiedergabe läuft. Abschnitt ${value} von ${total}.`);
        });
        setStatus("Wiedergabe beendet.");
      }
    } catch (error) {
      if (!request.controller.signal.aborted) setStatus(error.message || "Die Sprachausgabe ist gerade nicht verfügbar.", true);
    } finally {
      if (task === request) stopWork();
    }
  }

  toolkitAdvancedOpen = (nextArea, {startSpeech = false, focus, bookmark, speechOnlyScope} = {}) => {
    if (!routes.has(nextArea)) return false;
    const next = speechOnlyScope ?? toolkitSpeechScope();
    if (startSpeech && (!next || next.area !== nextArea)) return false;
    if (document.querySelector("dialog:modal") && !dialog.open) return false;
    stopWork();
    if (route) route.setAttribute("aria-expanded", "false");
    area = nextArea;
    scope = next?.area === area ? next : null;
    route = routes.get(area);
    returnFocus = focus || route;
    va("toolkit-speech-document").textContent = scope?.title ?? "Öffne ein Dokument zum Vorlesen.";
    const panel = toolkitAdvancedPanels.get(area);
    const options = va("toolkit-advanced-workspace-options");
    options.hidden = !panel;
    options.replaceChildren();
    if (panel) {
      const heading = Po("h3", panel.title);
      const container = Po("div");
      options.append(heading, container);
      panel.mount(container);
    }
    setStatus("");
    updateButtons();
    if (!dialog.open) dialog.showModal();
    route.setAttribute("aria-expanded", "true");
    (startSpeech || !panel ? (play.disabled ? va("toolkit-advanced-title") : play) : va("toolkit-advanced-title")).focus();
    if (startSpeech) void run("play", bookmark);
    return true;
  };

  for (const [workspace, selector] of Object.entries(toolkitAdvancedRibbons)) {
    const ribbon = document.querySelector(selector);
    if (!ribbon) continue;
    const button = Po("button", "", "toolkit-advanced-trigger");
    button.id = `toolkit-advanced-${workspace}-open`;
    button.type = "button";
    button.dataset.icon = "sliders-horizontal";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", dialog.id);
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = _t("sliders-horizontal");
    button.firstElementChild?.setAttribute("aria-hidden", "true");
    button.append("Erweitert");
    button.addEventListener("click", () => toolkitOpenAdvanced(workspace, {focus: button}));
    if (workspace === "invoice") ribbon.append(button);
    else {
      const row = Po("div", "", "toolkit-advanced-ribbon");
      ribbon.before(row);
      row.append(ribbon, button);
    }
    routes.set(workspace, button);
  }

  va("toolkit-speech-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    stopWork();
    route?.setAttribute("aria-expanded", "false");
    const anchor = returnFocus?.isConnected ? returnFocus : route;
    if (anchor?.getClientRects().length) anchor.focus({preventScroll: true});
    area = scope = returnFocus = route = null;
  });
  play.addEventListener("click", () => void run("play"));
  download.addEventListener("click", () => void run("download"));
  stop.addEventListener("click", () => {
    const playing = task?.started;
    stopWork();
    setStatus(playing ? "Wiedergabe gestoppt." : "Audioerstellung abgebrochen.");
  });
  pause.addEventListener("click", async () => {
    const request = task;
    if (!request?.started) return;
    const paused = request.context.state === "suspended";
    if (paused) await request.context.resume().catch(() => {});
    else await request.context.suspend().catch(() => {});
    if (task !== request) return;
    const nowPaused = request.context.state === "suspended";
    pause.replaceChildren();
    pause.insertAdjacentHTML("afterbegin", _t(nowPaused ? "play" : "pause"));
    pause.setAttribute("aria-label", nowPaused ? "Wiedergabe fortsetzen" : "Wiedergabe pausieren");
    pause.title = pause.getAttribute("aria-label");
    setStatus(nowPaused ? "Wiedergabe pausiert." : "Wiedergabe läuft.");
  });
  voice.addEventListener("change", () => {
    stopWork();
    setStatus("");
  });
  const refresh = () => {
    if (!dialog.open) return;
    const current = toolkitSpeechScope();
    if (document.body.dataset.activeWorkspace !== area || current?.key !== scope?.key) dialog.close();
  };
  for (const event of ["kulinna:workspace-changed", "kulinna:documents", "kulinna:overview"]) {
    document.addEventListener(event, () => queueMicrotask(refresh));
  }
  window.addEventListener("pagehide", stopWork);
  toolkitInstallSpeechContextMenu();
}
