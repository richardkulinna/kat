function toolkitProjectWebsiteTemplate(standard) {
  const scheme = mhe(standard);
  const theme = standard ? `--paper:${scheme.paper};--ink:${scheme.ink};--accent:${scheme.accent};--title:${scheme.heading};--font:${yNe(scheme.bodyFont)};` : "";
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Signal · Stimmen vom Westkai</title>
  <style>
    :root {
      --paper:#101d29; --ink:#f7ecdb; --accent:#ffb36b; --title:#fff3dc;
      --font:system-ui,sans-serif; ${theme}
    }
    * { box-sizing:border-box }
    body { margin:0; color:var(--ink); background:var(--paper); font:1rem/1.5 var(--font); }
    main { padding:clamp(1rem,5vw,3rem); max-width:76rem; margin:auto }
    nav { display:flex; justify-content:space-between; gap:1rem; align-items:center; font-weight:750 }
    nav a { color:inherit; font-size:.9rem; text-decoration-color:var(--accent); text-underline-offset:.25em }
    .hero { display:grid; grid-template-columns:1fr .75fr; align-items:center; gap:1.75rem;
      border-top:1px solid color-mix(in srgb,var(--ink) 25%,transparent); margin-top:1rem; padding:2rem 0 1.65rem; }
    h1 { font-size:clamp(2.6rem,6.6vw,5.25rem); color:var(--title); line-height:.92; letter-spacing:-.06em; margin:.2rem 0 1rem }
    p { margin:.4rem 0 1rem; max-width:38ch }
    .hero a { color:var(--paper); background:var(--accent); border-radius:100px; display:inline-block;
      padding:.5rem .85rem; text-decoration:none; font-weight:750 }
    .signal { height:clamp(8rem,21vw,15rem); width:100%; min-width:0; color:var(--accent);
      background:repeating-linear-gradient(0deg,transparent 0 23px,color-mix(in srgb,var(--ink) 12%,transparent) 23px 24px);
      border-bottom:1px solid color-mix(in srgb,var(--ink) 35%,transparent); }
    h2 { font-size:1.35rem; margin:0 0 .45rem }
    details { border-top:1px solid color-mix(in srgb,var(--ink) 25%,transparent); padding:.62rem 0 }
    summary { cursor:pointer; font-weight:750; min-height:2rem; }
    summary::marker { color:var(--accent) }
    details p { margin:.3rem 0 .5rem; color:color-mix(in srgb,var(--ink) 82%,var(--paper)) }
    :focus-visible { outline:2px solid var(--accent); outline-offset:3px }
    @media(max-width:500px) { .hero { grid-template-columns:1fr; gap:.75rem; padding-block:1.45rem 1rem } .signal { height:6rem } }
  </style>
</head>
<body>
  <main>
    <nav aria-label="Projekt"><strong>Signal Westkai</strong><a href="#stationen">Die Stationen</a></nav>
    <header class="hero">
      <div>
        <h1>Stimmen vom Westkai</h1>
        <p>Ein Hörspaziergang zwischen Werfttor, Kranhalle und Südkai.</p>
        <a href="#stationen">Route entdecken</a>
      </div>
      <svg class="signal" viewBox="0 0 330 155" role="img" aria-label="Stilisierte Schallwelle">
        <path d="M2 80h20l12-21 19 43 23-58 17 42 17-11 20 24 24-70 22 107 19-87 14 46 20-16h16l12-28 23 54 22-38h26"
          stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    </header>
    <section id="stationen">
      <h2>Drei Stationen</h2>
      <details open><summary>Werfttor · Aufbruch</summary><p>Hier beginnt der Weg. Früher warteten die Lehrlinge an diesem Tor auf das Zeichen zum Schichtwechsel.</p></details>
      <details><summary>Kranhalle · Zwischen Stahl und Wasser</summary><p>In der Halle kamen die Teile vom Kai zusammen. Die Spannweite der Dachträger ist noch heute sichtbar.</p></details>
      <details><summary>Südkai · Nach der Schicht</summary><p>Vom letzten Anleger sieht man auf den Weg zurück. Abends legte hier ein kleines Boot Richtung Stadt ab.</p></details>
    </section>
  </main>
</body>
</html>`;
}

function toolkitOpenPortalAppLink() {
  if (toolkitIsWebsitePreview() || go || location.origin !== "https://tools.kulinna.art" ||
      location.pathname !== "/toolkit/studio/") return;
  const route = new URLSearchParams(location.hash.slice(1));
  const area = route.get("app");
  if (!(area === "home" || area === "invoice" || Object.hasOwn(toolkitWebsiteSamples,area)) ||
      route.has("vorschau-weiter")) return;
  if (area === "home") us("home", {focus:false});
  else if (route.get("editor") === "1") {
    if (Ls[area]?.documents().length || area === "references") us(area);
    else void AL(area);
  }
  else toolkitOpenWorkspaceOverview(area);
}

function toolkitInstallWindowsTip() {
  const platform = navigator.userAgentData?.platform || navigator.platform;
  if (go || toolkitIsWebsitePreview() || location.origin !== "https://tools.kulinna.art" ||
      location.pathname !== "/toolkit/studio/" || !/^win/i.test(platform)) return;
  const storageKey = "kulinna.toolkit.windows-tip.next";
  const preferenceKey = "kulinna-toolkit-preferences-v1";
  const hour = 3600_000;
  let nextLocal = Date.now() + hour;
  let hourlyTimer, closeTimer, tip;
  const enabled = () => {
    try { return JSON.parse(localStorage.getItem(preferenceKey))?.windowsTip !== false; }
    catch { return true; }
  };
  function dismiss() {
    clearTimeout(closeTimer);
    tip?.remove();
    tip = null;
  }
  function due() {
    try {
      const current = Number(localStorage.getItem(storageKey));
      if (current > 0) return current;
      localStorage.setItem(storageKey, String(nextLocal));
    } catch {}
    return nextLocal;
  }
  function show() {
    if (!enabled() || document.hidden || Date.now() < due() || document.querySelector("dialog:modal")) return;
    nextLocal = Date.now() + hour;
    try { localStorage.setItem(storageKey, String(nextLocal)); } catch {}
    dismiss();
    tip = document.createElement("aside");
    tip.className = "toolkit-windows-tip";
    tip.setAttribute("aria-label", "Kulinna Toolkit für Windows");
    const link = document.createElement("a");
    link.href = "https://tools.kulinna.art/toolkit/updates/";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Toolkit für Windows ausprobieren";
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Windows-Hinweis schließen");
    close.append(kv("x"));
    close.addEventListener("click", dismiss);
    link.addEventListener("click", dismiss);
    tip.append(link, close);
    document.body.append(tip);
    closeTimer = setTimeout(dismiss, 60_000);
  }
  function schedule() {
    clearTimeout(hourlyTimer);
    if (!enabled()) { dismiss(); return; }
    if (!document.hidden) {
      const delay = Math.min(hour, Math.max(1000, due() - Date.now()));
      hourlyTimer = setTimeout(async () => {
        if (navigator.locks) {
          try { await navigator.locks.request(storageKey, {ifAvailable:true}, lock => { if (lock) show(); }); }
          catch { show(); }
        } else show();
        // Keep a due notice pending while the user is in a modal.
        if (enabled() && !document.hidden && Date.now() >= due())
          hourlyTimer = setTimeout(schedule, 30_000);
        else schedule();
      }, delay);
    }
  }
  document.addEventListener("visibilitychange", schedule);
  document.addEventListener("kulinna:settings-saved", schedule);
  window.addEventListener("storage", event => {
    if (event.key === storageKey || event.key === preferenceKey) schedule();
  });
  schedule();
}

void toolkitLaunchView.then(() => {
  toolkitOpenPortalAppLink();
  toolkitInstallWindowsTip();
  if (!toolkitIsWebsitePreview()) window.addEventListener("hashchange", toolkitOpenPortalAppLink);
});
