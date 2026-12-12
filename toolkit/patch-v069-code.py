"""Extend Code's existing tools without starting a second editor instance."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    css=(root/"toolkit-v069-code.css").read_text(encoding="utf-8")
    header=header.replace("</head>","<style>"+css+"</style>\n</head>",1)
    original=(root/"toolkit-v067-code.js").read_text(encoding="utf-8")
    if bundle.count(original)!=1:
        raise ValueError("Unexpected Code tools in build")
    code=original.replace('<option value="snippets">','<option value="tokens">Design Tokens</option><option value="snippets">')
    code=code.replace('  let timer, refresh','  let exact = false, wrap = false;\n  let timer, refresh')
    start=code.index('      const list = add("div");')
    end=code.index('      input.oninput',start)
    code=code[:start]+'''      const matchCase = button("Groß- und Kleinschreibung beachten", () => {
        exact = !exact;
        matchCase.setAttribute("aria-pressed",String(exact));
        refresh();
      });
      matchCase.setAttribute("aria-pressed",String(exact));
      const list = add("div");
      refresh = () => toolkitCodeProjectSearch({input,list,button,add,files,nameOf,go,exact});
'''+code[end:]
    code=code.replace('    } else if (mode.value === "split" ||', '''    } else if (mode.value === "tokens") {
      toolkitCodeTokens({add,button,content,update:render});
    } else if (mode.value === "split" ||''')
    code=code.replace('      const view = add("pre");\n      view.tabIndex', '''      const wrapButton = button("Lange Zeilen umbrechen", () => {
        wrap = !wrap;
        view.classList.toggle("kt-code-wrap",wrap);
        wrapButton.setAttribute("aria-pressed",String(wrap));
      });
      wrapButton.setAttribute("aria-pressed",String(wrap));
      const view = add("pre");
      view.classList.toggle("kt-code-wrap",wrap);
      view.tabIndex''')
    code=code.replace('      const canvas = add("canvas");','''      const label = add("label");
      label.className = "kt-code-floating";
      const line = add("input","",label);
      line.type = "number";
      line.min = "1";
      line.required = true;
      line.placeholder = " ";
      add("span","Zeilennummer",label);
      function jump() {
        line.max = String(zn.state.doc.lines);
        if (line.reportValidity()) seek(line.valueAsNumber);
      }
      line.onkeydown = event => {
        if (event.key === "Enter") {event.preventDefault(); jump();}
      };
      button("Zu Zeile springen",jump);
      const canvas = add("canvas");''')
    code=code.replace('        ctx.clearRect(0,0,300,640);','''        line.max = slider.max;
        if (document.activeElement !== line) line.value = slider.value;
        ctx.clearRect(0,0,300,640);''')
    code=code.replace('      button("Snippet einfügen", () => {','''      button("Auswahl als Snippet übernehmen", () => {
        const selected = zn.state.selection.main;
        if (selected.empty) return e4("Markiere zuerst den gewünschten Code.");
        field.value = zn.state.doc.sliceString(selected.from,selected.to);
        field.focus();
      });
      button("Snippet einfügen", () => {''')
    code=code.replace('  mode.onchange = render;', '''  mode.onchange = render;
  window.addEventListener("storage", event => {
    if (event.key === "kulinna.design.kits.v1" && !panel.hidden && mode.value === "tokens") render();
  });''')
    extra=(root/"toolkit-v069-code.js").read_text(encoding="utf-8")
    return header,bundle.replace(original, extra+"\n"+code,1)
