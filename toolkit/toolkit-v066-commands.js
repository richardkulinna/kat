// The command list is rebuilt on every open. Never retain DOM nodes or document content.
const toolkitRecentCommands = [];
function toolkitCommandKey(entry) {
  return entry.category + "\n" + entry.label;
}
function toolkitRememberCommand(entry) {
  if (entry.category.startsWith("Dokument")) return;
  const key = toolkitCommandKey(entry);
  const old = toolkitRecentCommands.indexOf(key);
  if (old >= 0) toolkitRecentCommands.splice(old, 1);
  toolkitRecentCommands.unshift(key);
  toolkitRecentCommands.length = Math.min(6, toolkitRecentCommands.length);
}
function toolkitCommandResults(commands, query) {
  const aliases = {save:"speichern", undo:"ruckgangig", redo:"wiederholen", print:"drucken",
    open:"offnen", settings:"einstellungen", clipboard:"zwischenablage", history:"verlauf",
    kopie:"kopieren", autosave:"automatisch", suchen:"such", suche:"such"};
  const normalized = Xke(query.trim());
  const mode = normalized[0];
  const text = ["@", ">", "#"].includes(mode) ? normalized.slice(1).trim() : normalized;
  const tokens = text.split(/\s+/u);
  const translated = tokens.map(token => Object.hasOwn(aliases, token) ? aliases[token] : token).join(" ");
  const matches = [];
  for (const entry of commands) {
    const doc = entry.category.startsWith("Dokument");
    const app = entry.category === "Arbeitsbereich";
    if (mode === "@" && !doc || mode === "#" && !app || mode === ">" && (doc || app)) continue;
    const label = Xke(entry.label);
    const all = Xke([entry.label, entry.category, entry.terms].join(" "));
    if (!tokens.every(token => all.includes(token) || Object.hasOwn(aliases, token) && all.includes(aliases[token]))) continue;
    const recent = toolkitRecentCommands.indexOf(toolkitCommandKey(entry));
    const rank = (text && label === text ? 40 : label.startsWith(text) || label.startsWith(translated) ? 30 :
      label.includes(text) || label.includes(translated) ? 20 : 10) +
      (recent < 0 ? 0 : 6 - recent);
    matches.push({entry, rank});
  }
  return matches.sort((a,b) => b.rank - a.rank).slice(0,60).map(match => match.entry);
}

function toolkitExtraCommands() {
  const button = document.querySelector(".kt-autosave");
  return [
    {label:"Zwischenablage · Verlauf und Favoriten", category:"Toolkit", icon:"clipboard",
      terms:"text übernehmen kopieren einfügen clipboard history pin", run:toolkitClipboardHistory},
    button && {label:"Automatisch speichern " + (button.getAttribute("aria-checked") === "true" ? "ausschalten" : "einschalten"),
      category:"Toolkit", icon:"save", terms:"autosave lokal sichern", run:() => button.click()},
  ];
}

// One explicit request per read. No polling, system listeners, local storage or sync.
const toolkitClipboardHistory = (() => {
  const entries = [];
  let favoritesOnly = false;
  const limit = 20;
  return function open() {
    const dialog = document.createElement("dialog");
    dialog.className = "toolkit-dialog kt-clipboard-history";
    dialog.setAttribute("aria-labelledby","kt-clipboard-title");
    dialog.innerHTML = '<h2 id="kt-clipboard-title">Zwischenablage</h2><p>„Text übernehmen“ liest die Zwischenablage einmal. Bis zu 20 Texte und ihre Favoriten bleiben nur in diesem Fenster.</p>';
    const controls = document.createElement("div");
    const status = document.createElement("p");
    status.setAttribute("role","status");
    const list = document.createElement("ul");
    function action(icon, label, handler) {
      const button = Frn(icon, label, handler);
      button.classList.remove("home-document-action");
      button.append(document.createTextNode(label));
      return button;
    }
    const add = action("clipboard", "Text übernehmen", async () => {
      add.disabled = true;
      try {
        const text = await navigator.clipboard.readText();
        if (!dialog.open) return;
        if (!text.trim()) { status.textContent = "Die Zwischenablage enthält keinen Text."; return; }
        if (text.length > 65536) { status.textContent = "Wähle einen kürzeren Text mit höchstens 65.536 Zeichen."; return; }
        const existing = entries.findIndex(item => item.text === text);
        if (entries.length >= limit && existing < 0) {
          const index = entries.findLastIndex(item => !item.favorite);
          if (index < 0) { status.textContent = "Entferne zuerst einen Favoriten, um Platz zu schaffen."; return; }
          entries.splice(index, 1);
        }
        entries.unshift(existing < 0 ? {text, favorite:false} : entries.splice(existing, 1)[0]);
        favoritesOnly = false;
        render();
        status.textContent = "Text übernommen.";
      } catch {
        status.textContent = "Zugriff nicht möglich. Erlaube das Lesen der Zwischenablage im Browser oder in den Systemeinstellungen.";
      } finally { add.disabled = false; if (dialog.open) add.focus(); }
    });
    add.classList.add("primary");
    const favorites = action("star", "Favoriten", () => { favoritesOnly = !favoritesOnly; render(); });
    const close = action("x", "Schließen", () => dialog.close());
    controls.append(add, favorites, close);
    function render() {
      favorites.setAttribute("aria-pressed", String(favoritesOnly));
      list.replaceChildren();
      for (const item of entries) {
        if (favoritesOnly && !item.favorite) continue;
        const row = document.createElement("li");
        const preview = document.createElement("p");
        preview.textContent = item.text;
        const copy = action("copy", "Kopieren", async () => {
          try { await navigator.clipboard.writeText(item.text); status.textContent = "In die Zwischenablage kopiert."; }
          catch { status.textContent = "Kopieren gesperrt. Markiere und kopiere den Text manuell."; }
        });
        const star = action("star", item.favorite ? "Favorit entfernen" : "Als Favorit merken", () => {
          const index = [...list.children].indexOf(row);
          item.favorite = !item.favorite;
          render();
          (list.children[index]?.querySelector('[aria-pressed]') ?? favorites).focus();
        });
        star.setAttribute("aria-pressed", String(item.favorite));
        const remove = action("trash-2", "Löschen", () => {
          entries.splice(entries.indexOf(item), 1);
          render();
          (list.querySelector("button") ?? add).focus();
        });
        row.append(preview, copy, star, remove);
        list.append(row);
      }
      status.textContent = list.childElementCount ? "" : favoritesOnly ? "Noch keine Favoriten." : "Der Verlauf ist leer.";
    }
    dialog.append(controls, status, list);
    dialog.addEventListener("close", () => dialog.remove(), {once:true});
    document.body.append(dialog);
    render();
    dialog.showModal();
  };
})();
