// Load only when the panel opens. No profile values are interpolated as markup.
function toolkitCodeTokens({add, button, content, update}) {
  const keys = ["accent","ink","paper","second","font","weight"];
  const names = ["Akzent","Text","Papier","Zweiter Akzent","Schrift","Strichstärke"];
  let kits = [];
  try {
    const saved = JSON.parse(localStorage.getItem("kulinna.design.kits.v1"));
    if (Array.isArray(saved)) kits = saved.filter(item =>
      typeof item?.name === "string" && item.name.trim() &&
      keys.slice(0,4).every(key => typeof item[key] === "string" && /^#[\da-f]{6}$/i.test(item[key])) &&
      ["Inter","Montserrat","Georgia","Arial","Courier New"].includes(item.font) &&
      Number.isInteger(+item.weight) && +item.weight >= 100 && +item.weight <= 900
    ).slice(0,40);
  } catch {}
  if (!kits.length) {
    add("p","Speichere zuerst ein Markenprofil in Design unter „Marke & Layout“. Hier kannst du dann die Farben und Schriften in deinen Code übernehmen.");
    button("Profile neu laden", update);
    return;
  }
  const picker = add("select");
  picker.setAttribute("aria-label","Markenprofil");
  kits.forEach((kit,i) => picker.add(new Option(kit.name,String(i))));
  const format = add("select");
  format.setAttribute("aria-label","Tokenformat");
  format.add(new Option("CSS-Variablen","css"));
  format.add(new Option("JSON","json"));
  const grid = add("div");
  grid.className = "kt-token-grid";
  const preview = add("pre");
  preview.tabIndex = 0;
  preview.className = "kt-token-preview";
  const insert = text => {
    if (!nt || zn.state.readOnly || !content.isConnected) return;
    zn.dispatch({...zn.state.replaceSelection(text),scrollIntoView:true,userEvent:"input.paste"});
    zn.focus();
  };
  const submit = button("Alle Werte einfügen", () => insert(preview.textContent));
  submit.className = "kt-token-insert";
  button("Code kopieren", async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      e4("Markenwerte kopiert.");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(preview);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      e4("Kopiere den markierten Code mit Strg oder ⌘ und C.");
    }
  });
  const hint = add("small");
  function paint() {
    const kit = kits[picker.selectedIndex];
    const css = format.value === "css";
    const pairs = keys.map(key => [key, key === "weight" ? Number(kit[key]) : kit[key]]);
    const literal = (key,value) => key === "font" ? JSON.stringify(value) : value;
    preview.textContent = css
      ? ":root {\n" + pairs.map(([key,value]) => "  --brand-" + key + ": " + literal(key,value) + ";").join("\n") + "\n}\n"
      : JSON.stringify({brand:Object.fromEntries(pairs)},null,2);
    grid.replaceChildren();
    for (const [i,[key,value]] of pairs.entries()) {
      const text = css ? "var(--brand-" + key + ")" : JSON.stringify(value);
      const item = button("", () => insert(text), grid);
      item.dataset.toolkitNoIcon = "";
      item.title = text + " einfügen";
      item.setAttribute("aria-label", names[i] + " · " + item.title);
      const swatch = add("span", "", item);
      swatch.className = "kt-token-swatch";
      if (i < 4) swatch.style.backgroundColor = value;
      else {
        swatch.textContent = "Aa";
        swatch.style.fontFamily = kit.font;
        swatch.style.fontWeight = String(Number(kit.weight));
      }
      add("span",names[i],item);
      add("code",String(value),item);
    }
    hint.textContent = css ? "Einzelne Felder fügen einen Verweis ein. Definiere die Variablen einmal im Stylesheet." :
      "Einzelne Felder fügen einen JSON-Wert ein. Der komplette Block enthält alle sechs Werte.";
    submit.textContent = css ? "CSS-Block einfügen" : "JSON-Block einfügen";
  }
  picker.onchange = format.onchange = paint;
  paint();
  button("Profile neu laden", update);
}

// Use original string offsets even when Unicode case folding changes string length.
function toolkitCodeProjectSearch({input,list,button,add,files,nameOf,go,exact}) {
  list.replaceChildren();
  const query = input.value;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const pattern = query && new RegExp(escaped,exact ? "gu" : "giu");
  const status = add("small","",list);
  status.setAttribute("role","status");
  let hits = 0;
  outer: for (const file of files().sort((a,b) => nameOf(a).localeCompare(nameOf(b),"de"))) {
    if (!pattern || nameOf(file).search(pattern) >= 0) {
      button(nameOf(file),() => go(file,file.state.selection.main.head),list);
      if (++hits >= 150) break;
    }
    if (!pattern) continue;
    const doc = file.state.doc;
    let number = 0, start = 0;
    for (const line of doc.iterLines()) {
      number++;
      for (const match of line.matchAll(pattern)) {
        const pos = start + match.index, end = pos + match[0].length;
        const row = button("",() => {
          if (file.state.doc !== doc) { e4("Die Datei hat sich geändert. Suche erneut."); return; }
          go(file,pos,end);
        },list);
        add("small",nameOf(file) + " · Zeile " + number + ", Spalte " + (match.index+1),row);
        row.append(line.slice(Math.max(0,match.index-20),match.index));
        add("mark",match[0],row);
        row.append(line.slice(match.index+match[0].length,match.index+match[0].length+48));
        if (++hits >= 150) break outer;
      }
      start += line.length + 1;
    }
  }
  status.textContent = hits >= 150 ? "Erste 150 Treffer. Grenze die Suche ein." :
    !hits ? "Keine Treffer." : hits + (query ? " Treffer" : hits === 1 ? " Datei" : " Dateien");
}
