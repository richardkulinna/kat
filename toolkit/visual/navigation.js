;(() => {
  const source = document.querySelector(".workspace-switch");
  const rail = document.querySelector("#at-rail nav");
  const isolated = document.documentElement.hasAttribute("data-toolkit-isolated");
  const logo = document.querySelector("#at-rail .at-logo");
  logo.title = "Kulinna Toolkit";
  logo.setAttribute("aria-label",logo.title);
  const buttons = new Map([...rail.querySelectorAll("[data-at]")].map(b => [b.dataset.at, b]));
  rail.setAttribute("aria-label", "Apps");
  // Icons retain their asset index even when users move the corresponding app.
  const ids = [...buttons.keys()];
  const filter = document.getElementById("home-format");
  const samples = document.getElementById("at-samples");
  const appId = value => value === "invoice-template" ? "invoice" : value;
  const chooser = document.createElement("div");
  const trigger = document.createElement("button");
  if (!isolated) {
    trigger.type = "button";
    trigger.setAttribute("aria-label", "Alle Apps");
    trigger.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg><span>Alle Apps</span>';
    chooser.id = "kt-all-apps";
    chooser.popover = "auto";
    chooser.setAttribute("role", "group");
    chooser.setAttribute("aria-label", "Alle Apps");
    trigger.popoverTargetElement = chooser;
    document.getElementById("at-search").before(trigger);
    document.body.append(chooser);
    chooser.addEventListener("beforetoggle", event => {
      const open = event.newState === "open";
      trigger.setAttribute("aria-expanded", String(open));
      if (!open) return;
      const active = rail.querySelector('[aria-current="true"]')?.dataset.at;
      chooser.replaceChildren(...source.toolkitMenuLayout().map(id => {
        if (id.startsWith("separator:")) return document.createElement("hr");
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.area = id;
        button.append(buttons.get(id).querySelector("img").cloneNode(), buttons.get(id).getAttribute("aria-label"));
        if (active === id) button.setAttribute("aria-current", "true");
        button.toggleAttribute("data-kt-open", buttons.get(id).hasAttribute("data-kt-open"));
        button.style.setProperty("--item", buttons.get(id).style.getPropertyValue("--item"));
        button.onclick = () => { chooser.hidePopover(); buttons.get(id).click(); };
        return button;
      }));
      chooser.append(...source.extra86.map(id=>member(id)));
    });
    chooser.addEventListener("toggle", () => {
      if (chooser.matches(":popover-open")) (chooser.querySelector('[aria-current=true]') || chooser.querySelector('button'))?.focus();
    });
    chooser.onkeydown = event => {
      const options = [...event.currentTarget.querySelectorAll("button")];
      const index = options.indexOf(document.activeElement);
      const next = {ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      options[(next + options.length) % options.length].focus();
    };
    // Keep the normal + action. Right-click or Alt+Down chooses an app first.
    const add = document.getElementById("toolkit-new-window");
    const menu = document.createElement("div");
    menu.id = "kt-new-document";
    menu.popover = "auto";
    menu.setAttribute("role","group");
    menu.setAttribute("aria-label","Neues Dokument erstellen");
    document.body.append(menu);
    add.setAttribute("aria-controls",menu.id);
    add.setAttribute("aria-keyshortcuts","Alt+ArrowDown Shift+F10");
    add.setAttribute("aria-description","Rechtsklick oder Alt und Pfeil nach unten öffnet die App-Auswahl");
    menu.addEventListener("toggle", () => add.setAttribute("aria-expanded",String(menu.matches(":popover-open"))));
    function createMenu(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (menu.matches(":popover-open")) menu.hidePopover();
      const items = [];
      for (const id of source.toolkitMenuLayout()) {
        if (id === "home") continue;
        if (id.startsWith("separator:")) {
          if (items.length) items.push(document.createElement("hr"));
          continue;
        }
        const item = document.createElement("button");
        item.type = "button";
        item.dataset.area = id;
        const app = buttons.get(id);
        item.append(app.querySelector("img").cloneNode(),app.getAttribute("aria-label"));
        item.onclick = () => {
          menu.hidePopover();
          add.toolkitCreateDocument(id);
        };
        items.push(item);
      }
      menu.replaceChildren(...items);
      menu.showPopover({source:add});
      const zoom = Number(getComputedStyle(document.documentElement).getPropertyValue("--toolkit-interface-scale")) || 1;
      const anchor = add.getBoundingClientRect();
      menu.style.left = Math.max(6,Math.min(anchor.left / zoom,innerWidth / zoom - menu.offsetWidth - 6)) + "px";
      menu.style.top = (anchor.bottom / zoom + 4) + "px";
      menu.style.maxHeight = Math.max(40,(innerHeight - anchor.bottom) / zoom - 10) + "px";
      menu.querySelector("button")?.focus({preventScroll:true});
    }
    menu.onkeydown = chooser.onkeydown;
    add.addEventListener("contextmenu",createMenu);
    add.addEventListener("keydown",event => {
      if (event.altKey && event.key === "ArrowDown" || event.shiftKey && event.key === "F10") createMenu(event);
    });
    window.addEventListener("resize",() => {if (menu.matches(":popover-open")) menu.hidePopover();});
  }
  function refreshIcons() {
    const assets = window.ktVisualIcons[document.body.dataset.appIconStyle] || window.ktVisualIcons.glass;
    for (const option of filter.options) {
      const index = ids.indexOf(option.value);
      if (index < 0) continue;
      const image = option.querySelector("img") || new Image(20, 20);
      image.alt = "";
      image.src = assets[index];
      if (!image.parentNode) option.prepend(image);
    }
    for (const button of samples.querySelectorAll("[data-example]")) {
      const image = new Image(20, 20);
      image.alt = "";
      image.src = assets[Number(button.dataset.example)];
      button.querySelector("span:nth-child(2) i")?.replaceChildren(image);
    }
  }
  refreshIcons();
  new MutationObserver(refreshIcons).observe(document.body, {attributeFilter: ["data-app-icon-style"]});

  function arrangeMenus(layout) {
    for (const select of document.querySelectorAll("#home-format, #template-area, #toolkit-text-pair-settings-scope, [data-table-app-picker]")) {
      const value = select.value;
      const options = new Map([...select.options].map(option => [appId(option.value), option]));
      const items = [options.get(""), options.get("all")].filter(Boolean);
      let divider = false;
      for (const id of layout) {
        if (id.startsWith("separator:")) {
          divider = true;
        } else if (options.has(id)) {
          if (divider && items.some(item => ids.includes(appId(item.value)))) items.push(document.createElement("hr"));
          items.push(options.get(id));
          divider = false;
        }
      }
      for (const option of select.options) if (!items.includes(option)) items.push(option);
      select.replaceChildren(...items);
      select.value = value;
    }
    const grid = document.getElementById("home-create-grid");
    const cards = new Map([...grid.querySelectorAll("[data-home-create]")].map(node => [node.dataset.homeCreate, node]));
    const examples = new Map([...samples.querySelectorAll("[data-example]")].map(node => [ids[node.dataset.example], node]));
    let divider = false;
    for (const id of layout) {
      if (id.startsWith("separator:")) { divider = true; continue; }
      if (cards.has(id)) {
        const card = cards.get(id);
        card.toggleAttribute("data-kt-group-start", divider);
        grid.append(card);
        divider = false;
      }
      if (examples.has(id)) samples.insertBefore(examples.get(id), samples.querySelector("[role=status]"));
    }
  }
  // Keep the original editor triggers mounted for previews and native window routing.
  const popup=document.createElement("div");
  popup.id="folder-menu86";
  popup.popover="auto";
  popup.setAttribute("role","group");
  document.body.append(popup);
  function member(id,railTile=false) {
    const button=document.createElement("button");
    button.type="button";
    const title=source.label86(id);
    button.setAttribute("aria-label",title);
    button.dataset.toolkitNoIcon="";
    const mark=source.mark86(id);
    if(railTile){
      const icon=document.createElement("i");
      icon.append(mark);button.append(icon);button.className="extra86";
      button.dataset.hub86=id;
    }else button.append(mark);
    const caption=document.createElement("span");
    caption.textContent=title;button.append(caption);
    button.onclick=()=>{
      if(popup.matches(":popover-open"))popup.hidePopover();
      if(chooser.matches(":popover-open"))chooser.hidePopover();
      document.body.classList.remove("at-show");
      (buttons.get(id)||document.getElementById("kt-open-"+id))?.click();
    };
    return button;
  }
  function folderTile(group){
    const button=document.createElement("button");
    button.type="button";button.className="folder86";
    button.dataset.toolkitNoIcon="";
    button.setAttribute("aria-label",group.name);
    button.setAttribute("aria-expanded","false");
    button.setAttribute("aria-controls",popup.id);
    button.title=group.name;
    const icon=document.createElement("i"),caption=document.createElement("span");
    caption.textContent=group.name;
    for(const id of group.apps.slice(0,4))icon.append(source.mark86(id));
    button.append(icon,caption);
    button.popoverTargetElement=popup;
    button.addEventListener("click",()=>{
      if(popup.matches(":popover-open"))return;
      popup.setAttribute("aria-label",group.name);
      popup.replaceChildren(...group.apps.map(id=>member(id)));
      const rect=button.getBoundingClientRect();
      popup.style.left=Math.max(4,Math.min(innerWidth-210,rect.right+8))+"px";
      popup.ontoggle=()=>{
        const open=popup.matches(":popover-open");
        button.setAttribute("aria-expanded",String(open));
        if(open){
          popup.style.top=Math.max(6,Math.min(innerHeight-popup.offsetHeight-8,rect.top))+"px";
          popup.firstElementChild?.focus({preventScroll:true});
        }
      };
    });
    return button;
  }
  function sync() {
    if(popup.matches(":popover-open"))popup.hidePopover();
    const layout = source.toolkitAppLayout?.();
    if (!layout) return;
    if (chooser.matches(":popover-open")) chooser.hidePopover();
    arrangeMenus(source.toolkitMenuLayout());
    if (isolated) return;
    const visible = new Set(["home", ...layout]);
    trigger.hidden = ids.concat(source.extra86).every(id => visible.has(id));
    const ordered = [buttons.get("home")];
    function divider() {
      const line = document.createElement("span");
      line.className = "kt-rail-divider";
      line.setAttribute("role", "separator");
      ordered.push(line);
    }
    if (layout.length) divider();
    for (const id of layout) {
      if (id.startsWith("separator:")) divider();
      else if (buttons.has(id)) ordered.push(buttons.get(id));
      else if(source.folder86(id))ordered.push(folderTile(source.folder86(id)));
      else if(source.extra86.includes(id))ordered.push(member(id,true));
    }
    for (const [id, button] of buttons) {
      button.hidden = !visible.has(id);
      if (button.hidden) ordered.push(button);
    }
    // Preserve button handlers, preview bindings and keyboard focus across sync.
    const focused = document.activeElement;
    rail.replaceChildren(...ordered);
    if (rail.contains(focused)) (focused.hidden ? buttons.get("home") : focused).focus({preventScroll: true});
  }
  // Tabs already include remote documents. Observe membership only, not edits.
  const tabs = document.getElementById("global-document-tabs");
  function markOpenApps() {
    const open = new Set([...tabs.children].map(tab => tab.dataset.appAppearance));
    for (const [id, button] of buttons) {
      button.toggleAttribute("data-kt-open", open.has(id));
      if (open.has(id)) button.setAttribute("aria-description", "Dokument geöffnet");
      else button.removeAttribute("aria-description");
    }
    for (const item of chooser.querySelectorAll("[data-area]")) item.toggleAttribute("data-kt-open", open.has(item.dataset.area));
  }
  new MutationObserver(markOpenApps).observe(tabs, {childList:true});
  markOpenApps();
  source.addEventListener("kulinna:app-layout", sync);
  sync();
})();
