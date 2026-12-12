const toolkitEditorAppearanceKey = "kulinna.toolkit.editor-appearance";
const toolkitEditorAppearanceDefaults = {text: "dark", data: "light"};

function toolkitReadEditorAppearance(value) {
  try {
    const saved = JSON.parse(value ?? localStorage.getItem(toolkitEditorAppearanceKey));
    return {
      text: saved?.text === "light" ? "light" : toolkitEditorAppearanceDefaults.text,
      data: saved?.data === "dark" ? "dark" : toolkitEditorAppearanceDefaults.data,
    };
  } catch {
    return {...toolkitEditorAppearanceDefaults};
  }
}

let toolkitEditorAppearance = toolkitReadEditorAppearance();

function installToolkitEditorAppearance() {
  const editors = [
    {app: "text", surface: document.querySelector("#editor"), toggle: document.querySelector("#code-dark-editor")},
    {app: "data", surface: document.querySelector("#data-workspace"), toggle: document.querySelector("#data-dark-editor")},
  ];

  function render(next) {
    const codeChanged = next.text !== toolkitEditorAppearance.text;
    toolkitEditorAppearance = next;
    for (const {app, surface, toggle} of editors) {
      surface.dataset.editorAppearance = next[app];
      toggle.setAttribute("aria-pressed", String(next[app] === "dark"));
    }
    if (codeChanged) zn.dispatch({effects: bve.reconfigure(yve())});
  }

  for (const {app, toggle} of editors) {
    toggle.addEventListener("click", () => {
      const updated = {...toolkitEditorAppearance, [app]: toolkitEditorAppearance[app] === "dark" ? "light" : "dark"};
      render(updated);
      try { localStorage.setItem(toolkitEditorAppearanceKey, JSON.stringify(updated)); } catch {}
    });
  }

  window.addEventListener("storage", event => {
    if (event.key === toolkitEditorAppearanceKey || event.key === null) render(toolkitReadEditorAppearance(event.newValue));
  });
  render(toolkitEditorAppearance);
}

// Authored colors stay in the document. These optional values protect only
// the contrast of imported cells while Data uses its dark screen palette.
function toolkitDataEditorColors(cell, format) {
  if (!format?.fill && !format?.color) return;
  const paper = /^#[\da-f]{6}$/iu.test(format.fill ?? "") ? format.fill : "#0f1728";
  const ink = /^#[\da-f]{6}$/iu.test(format.color ?? "") ? format.color : "#f8fafb";
  if (Xn(ink, paper) >= 4.5) return;
  const light = "#f8fafb";
  const dark = "#0f1728";
  cell.style.setProperty("--data-appearance-ink", Xn(light, paper) >= Xn(dark, paper) ? light : dark);
}
