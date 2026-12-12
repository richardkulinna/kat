// Some browsers split a single multiline insertText into one DOM edit per
// line break. Let the active editor apply that input as one undoable change.
document.addEventListener("beforeinput", event => {
  if (!event.cancelable || event.defaultPrevented || event.isComposing ||
      event.inputType !== "insertText" || !event.data?.includes("\n")) return;
  if (nt && zn.contentDOM.contains(event.target) && !zn.state.readOnly && !zn.composing) {
    event.preventDefault();
    zn.dispatch({...zn.state.replaceSelection(event.data), scrollIntoView:true, userEvent:"input.paste"});
    return;
  }
  if (!event.target.closest?.(".writer-document")) return;
  const view = De?.editor?.view;
  if (view?.editable && view.dom.contains(event.target) && !view.composing &&
      view.state.selection.$from.parent.isTextblock && view.pasteText(event.data)) {
    event.preventDefault();
  }
}, true);

let toolkitCodeQueueTools = () => {};

function toolkitInstallCodeTools() {
  const root = document.getElementById("editor");
  const heading = root.querySelector(".code-source-heading");
  const toggle = Frn("panel-right", "Code-Werkzeuge", () => setOpen(panel.hidden));
  toggle.className = "kt-code-tools-toggle";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "kt-code-tools");
  heading.append(toggle);
  const panel = document.createElement("aside");
  panel.id = "kt-code-tools";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Code-Werkzeuge");
  panel.innerHTML = '<select aria-label="Code-Werkzeug"><option value="files">Explorer und Projektsuche</option><option value="split">Geteilte Ansicht</option><option value="map">Minimap</option><option value="snippets">Snippets und Mehrfachcursor</option><option value="compare">Versionsvergleich</option><option value="git">Git-Diff öffnen</option></select><div></div>';
  root.append(panel);
  const mode = panel.firstElementChild;
  const content = panel.lastElementChild;
  let timer, refresh = () => {}, current, query = "", second, patchText = "";
  function add(tag, text, parent = content) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    parent.append(element);
    return element;
  }
  function button(label, action, parent) {
    const button = add("button", label, parent);
    button.type = "button";
    button.addEventListener("click", action);
    return button;
  }
  const files = () => wi.filter(file => file.project === nt.project);
  const nameOf = file => file.path || file.name;
  function go(file, from, to = from) {
    if (!wi.includes(file)) return;
    X5(file, false);
    if (to <= zn.state.doc.length) zn.dispatch({selection:{anchor:from, head:to}, scrollIntoView:true});
    zn.focus();
  }
  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle("kt-code-split", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Code-Werkzeuge schließen" : "Code-Werkzeuge");
    toggle.title = toggle.getAttribute("aria-label");
    if (open) { render(); mode.focus(); }
    else { clearTimeout(timer); content.replaceChildren(); toggle.focus(); }
    zn.requestMeasure();
  }
  function render() {
    content.replaceChildren();
    refresh = () => {};
    current = nt;
    if (!nt) return;
    if (mode.value === "files") {
      add("small", nt.project?.title || "Offene Code-Dateien");
      const label = add("label");
      label.className = "kt-code-floating";
      const input = add("input", "", label);
      input.type = "search";
      input.placeholder = " ";
      add("span","Dateiname oder Text",label);
      input.value = query;
      const list = add("div");
      refresh = () => {
        list.replaceChildren();
        const key = query.toLowerCase();
        let hits = 0;
        for (const file of files().sort((a,b) => nameOf(a).localeCompare(nameOf(b),"de"))) {
          if (!key || nameOf(file).toLowerCase().includes(key)) {
            button(nameOf(file), () => go(file, file.state.selection.main.head), list);
            hits++;
          }
          if (!key) continue;
          const doc = file.state.doc;
          for (let i=1; i<=doc.lines; i++) {
            const line = doc.line(i);
            const offset = line.text.toLowerCase().indexOf(key);
            if (offset < 0) continue;
            const text = line.text.slice(Math.max(0,offset-20), offset+key.length+48);
            button(nameOf(file) + " · " + i + "  " + text, () => go(file,line.from+offset,line.from+offset+query.length), list);
            if (++hits >= 150) { add("small", "Erste 150 Treffer. Grenze die Suche ein.", list); return; }
          }
        }
        if (!hits) add("p","Keine Treffer.",list);
      };
      input.oninput = () => { query = input.value; toolkitCodeQueueTools(); };
      input.onkeydown = event => { if (event.key === "Enter") { refresh(); list.querySelector("button")?.click(); } };
    } else if (mode.value === "split" || mode.value === "compare") {
      const compare = mode.value === "compare";
      const choice = add("select");
      choice.setAttribute("aria-label","Vergleichsdatei");
      if (compare) choice.add(new Option("Zuletzt manuell gespeicherter Stand", ""));
      for (const file of wi) choice.add(new Option(nameOf(file),file.id));
      if (!compare) choice.value = wi.find(file => file.id === second)?.id ?? wi.find(file => file !== nt)?.id ?? nt.id;
      const view = add("pre");
      view.tabIndex = 0;
      refresh = () => {
        const file = wi.find(item => item.id === choice.value);
        const doc = file ? file.state.doc : nt.savedText;
        if (!compare) {
          const top = view.scrollTop;
          view.textContent = doc.toString();
          view.scrollTop = top;
          return;
        }
        const now = zn.state.doc;
        view.replaceChildren();
        let changes = 0;
        for (let n=1; n<=Math.max(doc.lines,now.lines); n++) {
          const before = n<=doc.lines ? doc.line(n).text : undefined;
          const after = n<=now.lines ? now.line(n).text : undefined;
          if (before === after) continue;
          if (before !== undefined) add("del", n+" − "+before,view);
          if (after !== undefined) add("ins", n+" + "+after,view);
          if (++changes === 500) { add("span","Erste 500 geänderte Zeilen",view); break; }
        }
        if (!changes) view.textContent = "Beide Texte sind gleich.";
      };
      choice.onchange = () => { second = choice.value; refresh(); };
    } else if (mode.value === "map") {
      const canvas = add("canvas");
      canvas.width = 300;
      canvas.height = 640;
      const slider = add("input");
      slider.type = "range";
      slider.min = "1";
      slider.setAttribute("aria-label","Zu Zeile");
      const seek = n => go(nt,zn.state.doc.line(n).from);
      slider.oninput = () => { seek(+slider.value); slider.focus(); };
      canvas.onclick = event => seek(Math.min(zn.state.doc.lines,1+Math.floor(event.offsetY / canvas.clientHeight * zn.state.doc.lines)));
      refresh = () => {
        const ctx = canvas.getContext("2d");
        const doc = zn.state.doc;
        slider.max = String(doc.lines);
        slider.value = String(doc.lineAt(zn.state.selection.main.head).number);
        ctx.clearRect(0,0,300,640);
        ctx.fillStyle = getComputedStyle(panel).color;
        for(let i=0; i<640; i+=Math.max(1,Math.floor(640/doc.lines))) {
          const text = doc.line(Math.min(doc.lines,1+Math.floor(i*doc.lines/640))).text;
          const left = text.search(/\S/u);
          if (left >= 0) ctx.fillRect(left*2,i,Math.min(295,(text.length-left)*2),Math.min(4,640/doc.lines+1));
        }
        ctx.fillStyle = "#2684ff77";
        ctx.fillRect(0,(+slider.value-1)*640/doc.lines,300,5);
      };
    } else if (mode.value === "snippets") {
      add("small", "Strg oder ⌘ gedrückt halten und weitere Stellen anklicken.");
      button("Alle Vorkommen auswählen", () => {
        const doc = zn.state.doc, range = zn.state.selection.main;
        if (range.empty) return e4("Markiere zuerst den gewünschten Text.");
        const needle = doc.sliceString(range.from,range.to), source = doc.toString(), ranges = [];
        for (let pos = source.indexOf(needle); pos >= 0; pos = source.indexOf(needle,pos+needle.length)) {
          if (ranges.length >= 1000) return e4("Mehr als 1.000 Treffer. Wähle einen längeren Text.");
          ranges.push(Ze.range(pos,pos+needle.length));
        }
        zn.dispatch({selection:Ze.create(ranges)});
        zn.focus();
      });
      const label = add("label");
      label.className = "kt-code-floating";
      const field = add("textarea", "", label);
      field.placeholder = " ";
      add("span","Snippet bearbeiten",label);
      field.rows = 6;
      const templates = add("select");
      templates.setAttribute("aria-label","Snippet wählen");
      for (const [label,text] of [["HTML · Link",'<a href="">Link</a>'],["CSS · Raster","display: grid;\ngap: 1rem;"],["JavaScript · Funktion","function run() {\n  \n}"],["Python · Funktion","def run():\n    pass"]]) templates.add(new Option(label,text));
      templates.onchange = () => { field.value = templates.value; };
      templates.onchange();
      button("Snippet einfügen", () => {
        if (!field.value || zn.state.readOnly) return;
        zn.dispatch({...zn.state.replaceSelection(field.value),userEvent:"input.paste",scrollIntoView:true});
        zn.focus();
      });
    } else {
      add("small","Lade eine von Git exportierte .diff- oder .patch-Datei.");
      const input = add("input");
      input.type="file";
      input.accept=".diff,.patch";
      input.setAttribute("aria-label","Git-Diff öffnen");
      const view = add("pre");
      refresh = () => {
        view.replaceChildren();
        for (const line of patchText.split("\n")) add(line.startsWith("+") ? "ins" : line.startsWith("-") ? "del" : "span",line,view);
      };
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 2_000_000) return e4("Wähle eine Diff-Datei unter 2 MB.");
        const text = await file.text();
        if (!input.isConnected) return;
        if (text.split("\n").length > 12000) return e4("Wähle einen Vergleich mit höchstens 12.000 Zeilen.");
        patchText = text;
        refresh();
      };
    }
    refresh();
  }
  toolkitCodeQueueTools = caretOnly => {
    if (caretOnly && mode.value !== "map") return;
    if (panel.hidden || root.hidden || mode.value === "git" || mode.value === "snippets") return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (!panel.hidden && nt) current === nt ? refresh() : render(); }, 180);
  };
  mode.onchange = render;
  panel.addEventListener("keydown",event => {
    if (event.key === "Escape") {event.stopPropagation();setOpen(false);}
  });
  document.addEventListener("kulinna:documents",() => {
    if (panel.hidden || root.hidden || !nt) return;
    if (current !== nt || mode.value === "split" && !wi.some(file => file.id === content.querySelector("select")?.value)) render();
  });
}
queueMicrotask(toolkitInstallCodeTools);
