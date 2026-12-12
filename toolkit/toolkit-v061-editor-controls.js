function toolkitSmoothScrollBehavior() {
  const root = document.documentElement;
  return root.hasAttribute("data-toolkit-smooth-scroll") && root.dataset.motion !== "reduce"
    ? "smooth" : "instant";
}

function toolkitRefreshPdfFooterZoom() {
  const select = document.getElementById("pdf-zoom");
  const button = document.getElementById("toolkit-pdf-footer-zoom");
  if (!select || !button) return;
  const percent = Math.round(Number(select.value) * 100);
  if (Number.isFinite(percent)) button.textContent = percent + " %";
  for (const control of button.parentElement.children) control.disabled = select.disabled;
}

function toolkitInstallEditorControls() {
  function markGroup(group) {
    group.classList.add("toolkit-footer-zoom");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Dokumentzoom");
    const buttons = [...group.querySelectorAll("button")];
    const first = buttons[0];
    const last = buttons.at(-1);
    for (const [button, sign] of [[first, "−"], [last, "+"]]) {
      button.dataset.toolkitSign = "";
      button.dataset.toolkitNoIcon = "";
      button.removeAttribute("data-icon");
      button.removeAttribute("data-ui-icon");
      button.replaceChildren(sign);
    }
    const level = buttons[1];
    level.title = "Zoom zurücksetzen · Rechtsklick für Stufen";
    level.setAttribute("aria-label", "Zoom zurücksetzen");
    for (const [type, match] of [["contextmenu", () => true], ["keydown", event => event.key === "ContextMenu" || event.shiftKey && event.key === "F10"]]) {
      level.addEventListener(type, event => {
        if (!match(event) || !toolkitOpenDirectZoom()) return;
        event.preventDefault();
        event.stopPropagation();
      });
    }
  }

  const data = document.querySelector(".data-zoom output");
  if (data) {
    const reset = document.createElement("button");
    reset.type = "button";
    reset.addEventListener("click", () => Wke(0));
    data.replaceWith(reset);
    reset.append(data);
  }
  for (const group of document.querySelectorAll(".code-status-zoom,.writer-zoom,.slides-zoom-status,.data-zoom")) markGroup(group);

  function addGroup(footer, levelId, adjust) {
    if (!footer) return null;
    const group = document.createElement("div");
    for (const [direction, name] of [[-1,"Verkleinern"],[0,"Zoom zurücksetzen"],[1,"Vergrößern"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", name);
      button.title = name;
      if (!direction) {
        button.textContent = "100 %";
        if (levelId) button.id = levelId;
      }
      button.addEventListener("click", () => adjust(direction));
      group.append(button);
    }
    footer.append(group);
    markGroup(group);
    return group.children[1];
  }

  for (const [area, statusId] of Object.entries({
    design:"design-zoom-fit", motion:"motion-zoom-reset", references:null, invoice:null,
  })) {
    const footer = document.querySelector(`#${area}-workspace footer`);
    const status = statusId ? document.getElementById(statusId) :
      document.querySelector(`[data-view-zoom="${area}"] [data-view-level]`);
    const level = addGroup(footer, null, direction => Wke(direction));
    if (!status || !level) continue;
    const minus = statusId && document.getElementById(area + "-zoom-out");
    const plus = statusId && document.getElementById(area + "-zoom-in");
    const update = () => {
      const visibleText = status.value || status.textContent;
      if (level.textContent !== visibleText) level.textContent = visibleText;
      level.previousElementSibling.disabled = minus?.disabled ?? false;
      level.nextElementSibling.disabled = plus?.disabled ?? false;
    };
    new MutationObserver(update).observe(status, {childList:true, characterData:true, subtree:true});
    for (const button of [minus, plus]) {
      if (button) new MutationObserver(update).observe(button, {attributes:true, attributeFilter:["disabled"]});
    }
    update();
  }

  addGroup(document.getElementById("pdf-feedback")?.closest("footer"), "toolkit-pdf-footer-zoom", direction => Wke(direction));
  const pdfSelect = document.getElementById("pdf-zoom");
  if (pdfSelect) {
    new MutationObserver(toolkitRefreshPdfFooterZoom).observe(pdfSelect, {attributes:true, attributeFilter:["disabled"]});
    toolkitRefreshPdfFooterZoom();
  }
}
