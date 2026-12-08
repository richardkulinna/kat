function toolkitInstallDocumentsLayout(sidebar) {
  const explorerToggle = document.getElementById("home-explorer-toggle");
  const explorerPane = sidebar.closest(".toolkit-documents-explorer-pane");
  const explorerHeading = explorerPane.querySelector("h2");
  const documentsColumns = explorerPane.closest(".home-columns");
  const documentsWorkspace = explorerPane.closest("#home-workspace");
  const narrowWindow = matchMedia("(max-width: 760px)");
  let compactExplorerOpen = false;
  let workspaceWidth = Infinity;
  let workspaceHeight = Infinity;

  function syncExplorerLayout() {
    const compact = narrowWindow.matches || workspaceWidth <= 760;
    const expanded = !compact || compactExplorerOpen;
    const label = expanded ? "Explorer ausblenden" : "Explorer einblenden";
    const active = document.activeElement;
    documentsColumns.toggleAttribute("data-compact-documents", compact);
    documentsWorkspace.toggleAttribute("data-compact-documents-height", compact && workspaceHeight < 460);
    explorerToggle.hidden = !compact;
    explorerToggle.setAttribute("aria-expanded", String(expanded));
    explorerToggle.setAttribute("aria-label", label);
    explorerToggle.title = label;
    if (!expanded && explorerPane.contains(active)) explorerToggle.focus({preventScroll: true});
    if (!compact && active === explorerToggle) explorerHeading.focus({preventScroll: true});
    explorerPane.toggleAttribute("data-compact-explorer-closed", !expanded);
  }

  explorerHeading.tabIndex = -1;
  explorerToggle.addEventListener("click", () => {
    compactExplorerOpen = !compactExplorerOpen;
    syncExplorerLayout();
  });
  narrowWindow.addEventListener("change", syncExplorerLayout);
  const documentsResize = new ResizeObserver(([entry]) => {
    const {width, height} = entry.contentRect;
    if (!width || (width === workspaceWidth && height === workspaceHeight)) return;
    workspaceWidth = width;
    workspaceHeight = height;
    syncExplorerLayout();
  });
  documentsResize.observe(documentsWorkspace);
  syncExplorerLayout();
}
