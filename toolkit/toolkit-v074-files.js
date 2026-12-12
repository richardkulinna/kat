// Canonical standard Base64 only. Check both padding bits and decoded byte
// length without expanding every attachment when the project is validated.
function teamValidFiles74(files) {
  try {
    if (!Array.isArray(files) || files.length > 10 || Reflect.ownKeys(files).length !== files.length + 1) return false;
    const names = new Set();
    let remaining = 2 * 1024 * 1024;
    for (let index = 0; index < files.length; index++) {
      const file = Object.getOwnPropertyDescriptor(files, index)?.value;
      if (!file || typeof file !== "object" || Array.isArray(file) ||
          ![Object.prototype, null].includes(Object.getPrototypeOf(file)) || Reflect.ownKeys(file).length !== 2) return false;
      const nameField = Object.getOwnPropertyDescriptor(file, "name");
      const dataField = Object.getOwnPropertyDescriptor(file, "data");
      if (!nameField?.enumerable || !dataField?.enumerable) return false;
      const name = nameField.value, data = dataField.value;
      if (typeof name !== "string" || !name || name.length > 255 || new TextEncoder().encode(name).length > 255) return false;
      const normalized = name.normalize("NFKC");
      const key = normalized.toUpperCase();
      if (normalized.trim() !== normalized || /[.]$/u.test(normalized) ||
          /[<>:"/\\|?*\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(normalized) ||
          /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|CLOCK\$|COM[0-9]|LPT[0-9])\s*(?:\.|$)/u.test(key) ||
          names.has(key)) return false;
      names.add(key);
      if (typeof data !== "string" || data.length % 4 || data.length > 4 * Math.ceil(remaining / 3)) return false;
      const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
      const base = data.slice(0, data.length - padding);
      if (/[^A-Za-z0-9+/]/u.test(base) || (padding === 2 && !/[AQgw]$/.test(base)) ||
          (padding === 1 && !/[AEIMQUYcgkosw048]$/.test(base))) return false;
      remaining -= data.length / 4 * 3 - padding;
      if (remaining < 0) return false;
    }
    return true;
  } catch { return false; }
}

function teamFiles74(container, files, onChange) {
  const root = document.createElement("section");
  root.className = "team-files74";
  root.setAttribute("aria-label", "Dateianhänge");
  container.querySelector(":scope > .team-files74")?.remove();
  container.append(root);
  function node(parent, tag, text = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }
  function button(parent, text, action, icon) {
    const control = node(parent, "button", text);
    control.type = "button";
    if (icon && typeof kv === "function") control.prepend(kv(icon));
    control.onclick = action;
    return control;
  }
  node(root, "h3", "Dateianhänge");
  if (!teamValidFiles74(files)) {
    node(root, "p", "Die Anhänge sind ungültig und können nicht geladen werden.");
    return;
  }
  let items = files.map(({name,data}) => ({name,data}));
  const editable = typeof onChange === "function";
  const size = ({data}) => data.length / 4 * 3 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
  const total = () => items.reduce((sum, item) => sum + size(item), 0);
  const readable = n => n < 1024 ? n + " Byte" : (n / (n < 1048576 ? 1024 : 1048576))
    .toLocaleString("de-DE", {maximumFractionDigits:2}) + (n < 1048576 ? " KiB" : " MiB");
  const count = node(root, "small");
  const list = node(root, "ul");
  const status = node(root, "p");
  status.setAttribute("role", "status");
  const live = () => root.isConnected && root.parentNode === container;
  let choose, busy = false;

  function change(next, message) {
    if (!editable || !live() || !teamValidFiles74(next)) return;
    try {
      if (onChange(next.map(({name,data}) => ({name,data}))) === false) throw new Error();
    } catch {
      status.textContent = "Die Änderung konnte nicht übernommen werden.";
      return;
    }
    items = next;
    render();
    status.textContent = message;
  }

  async function attach(selection) {
    if (!editable || busy || !selection.length) return;
    if (selection.length + items.length > 10) {
      status.textContent = "Pro Projekt sind höchstens zehn Dateien möglich.";
      return;
    }
    if (selection.reduce((sum, file) => sum + file.size, total()) > 2097152) {
      status.textContent = "Die Dateien sind zusammen größer als 2 MiB. Wähle kleinere Dateien.";
      return;
    }
    if (!teamValidFiles74([...items, ...selection.map(file => ({name:file.name, data:""}))])) {
      status.textContent = "Verwende eindeutige Dateinamen, die unter Windows zulässig sind.";
      return;
    }
    busy = true;
    choose.disabled = true;
    root.setAttribute("aria-busy","true");
    status.textContent = "Dateien werden gelesen …";
    try {
      const next = [...items];
      for (const file of selection) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!live()) return;
        if (bytes.length !== file.size) throw new Error();
        const blocks = [];
        for (let i = 0; i < bytes.length; i += 24576)
          blocks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
        next.push({name:file.name, data:blocks.join("")});
      }
      change(next, selection.length === 1 ? "Datei hinzugefügt." : selection.length + " Dateien hinzugefügt.");
    } catch {
      status.textContent = "Auswahl nicht lesbar. Keine Dateien hinzugefügt.";
    } finally {
      busy = false;
      choose.disabled = items.length >= 10;
      root.removeAttribute("aria-busy");
    }
  }

  if (editable) {
    const drop = node(root, "div");
    drop.className = "team-drop74";
    list.before(drop);
    const input = node(drop, "input");
    input.type = "file";
    input.multiple = true;
    input.hidden = true;
    input.setAttribute("aria-label", "Anhänge auswählen");
    input.onchange = () => { const selected = [...input.files]; input.value = ""; void attach(selected); };
    choose = button(drop, "Dateien auswählen", () => input.click(), "plus");
    node(drop, "small", "oder hier ablegen");
  }
  function drag(event) {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = editable && !busy ? "copy" : "none";
    root.toggleAttribute("data-drag", editable && !busy);
  }
  root.ondragover = drag;
  root.ondragleave = event => {if (!root.contains(event.relatedTarget)) root.removeAttribute("data-drag");};
  root.ondrop = event => {
    event.preventDefault();
    event.stopPropagation();
    root.removeAttribute("data-drag");
    if (editable && event.dataTransfer) void attach([...event.dataTransfer.files]);
  };

  function decode(file) {
    const raw = atob(file.data);
    const bytes = new Uint8Array(raw.length);
    for (let i=0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  // Check raster dimensions before invoking a decoder. Never navigate to an
  // attachment or assign its bytes to an HTML document, script, or SVG image.
  function raster(bytes, png) {
    const view = new DataView(bytes.buffer);
    let width, height;
    if (png) {
      if (view.getUint32(0)!==0x89504e47 || view.getUint32(4)!==0x0d0a1a0a ||
          view.getUint32(8)!==13 || view.getUint32(12)!==0x49484452) return false;
      width=view.getUint32(16);
      height=view.getUint32(20);
    } else {
      if (view.getUint16(0)!==0xffd8) return false;
      for (let pos=2; pos+4 <= bytes.length;) {
        if (bytes[pos++]!==255) return false;
        while (bytes[pos]===255) pos++;
        const marker=bytes[pos++], length=view.getUint16(pos);
        if (length<2 || pos+length>bytes.length) return false;
        if ([192,193,194].includes(marker) && length>=8) {
          height=view.getUint16(pos+3);
          width=view.getUint16(pos+5);
          break;
        }
        pos+=length;
      }
    }
    return width>0 && height>0 && width<=8192 && height<=8192 && width*height<=16777216;
  }
  async function preview(file, area, image) {
    const bytes = decode(file);
    try {
      if (!image) {
        const sample = bytes.subarray(0,32768);
        const cut = sample.length < bytes.length;
        const text = new TextDecoder("utf-8",{fatal:true}).decode(sample,{stream:cut});
        if (text.includes("\0")) throw new Error();
        node(area,"pre",text || "Leere Datei");
        if (cut) node(area,"small","Vorschau der ersten 32 KiB");
        return;
      }
      const png = /\.png$/i.test(file.name);
      if (!raster(bytes,png)) throw new Error();
      const bitmap = await createImageBitmap(new Blob([bytes],{type:png?"image/png":"image/jpeg"}));
      try {
        if (!area.isConnected) return;
        const scale = Math.min(1,1024 / Math.max(bitmap.width,bitmap.height));
        const canvas = node(area,"canvas");
        canvas.setAttribute("role","img");
        canvas.setAttribute("aria-label",file.name);
        canvas.width = Math.max(1,Math.round(bitmap.width*scale));
        canvas.height = Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
      } finally { bitmap.close(); }
    } catch {
      area.textContent = "Für diese Datei ist keine sichere Vorschau verfügbar.";
    }
  }

  function render() {
    count.textContent = items.length + " von 10 Dateien · " + readable(total()) + " von 2 MiB";
    if (choose) choose.disabled = items.length >= 10;
    list.replaceChildren();
    for (const file of items) {
      const row = node(list, "li");
      const title = node(row,"div");
      const icon = typeof toolkitFileBadge === "function" && toolkitFileBadge(file.name);
      if (icon) title.append(icon);
      node(title,"strong",file.name);
      node(title,"small",readable(size(file)));
      const controls = node(row,"div");
      const image = /\.(?:png|jpe?g)$/i.test(file.name);
      if (image || /\.(?:txt|md|markdown|log|csv|tsv|json|xml|ya?ml|html?|css|js|ts|py|svg|ini|tex|ris|bib)$/i.test(file.name)) {
        const show=button(controls,"Vorschau",()=>{
          const visible=show.getAttribute("aria-expanded")==="true";
          show.setAttribute("aria-expanded",String(!visible));
          if (visible) row.querySelector(".team-preview74")?.remove();
          else {
            const area=node(row,"div");
            area.className="team-preview74";
            void preview(file,area,image);
          }
        },"eye");
        show.setAttribute("aria-expanded","false");
      }
      const download=button(controls,"Herunterladen",()=>{
        const current=row.querySelector(".team-warning74");
        if (current) { current.remove(); download.setAttribute("aria-expanded","false"); return; }
        const warning=node(row,"div");
        warning.className="team-warning74";
        download.setAttribute("aria-expanded","true");
        node(warning,"p","Fremde Dateien können Schadsoftware enthalten. Öffne „"+file.name+"“ nur, wenn du der Quelle vertraust.");
        const cancel=button(warning,"Abbrechen",()=>{download.click();download.focus();});
        button(warning,"Datei speichern",()=>{
          const link=document.createElement("a");
          link.href=URL.createObjectURL(new Blob([decode(file)],{type:"application/octet-stream"}));
          link.download=file.name;
          link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);
          cancel.click();
        },"download");
        cancel.focus();
      },"download");
      download.setAttribute("aria-expanded","false");
      if (editable) button(controls,"Entfernen",()=>{
        if (busy) return;
        change(items.filter(entry=>entry!==file),"„"+file.name+"“ entfernt.");
        choose.focus();
      },"trash-2");
    }
  }
  render();
}
