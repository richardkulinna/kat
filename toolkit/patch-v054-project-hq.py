"""Add the Projects panel to the existing Documents archive and Explorer."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected one Projects anchor: {old[:120]}")
    return source.replace(old, new, 1)


def add_project_menu_scroll(bundle):
    bundle = replace(bundle, "keepTrigger=false,onClose,presentSelection",
                     "keepTrigger=false,followAnchorOnScroll=false,onClose,presentSelection")
    bundle = replace(bundle, "||a[0].focus():o.focus({preventScroll:true})",
                     "||a[0].focus({preventScroll:followAnchorOnScroll}):o.focus({preventScroll:true})")
    bundle = replace(bundle, "h.preventDefault(),a[p].focus()", "h.preventDefault(),a[p].focus({preventScroll:followAnchorOnScroll})")
    bundle = replace(bundle, 'document.addEventListener("scroll",h=>{o.contains(h.target)||u(!1)},{capture:!0,...l})',
                     """document.addEventListener("scroll",h=>{
      if (o.contains(h.target)) return;
      if (followAnchorOnScroll && n?.isConnected) {
        const bounds = n.getBoundingClientRect(), panel = n.closest('[role="tabpanel"]')?.getBoundingClientRect();
        if (!panel || bounds.bottom > panel.top && bounds.top < panel.bottom) {
          const left = bounds.left / scale, top = (bounds.bottom + 3) / scale;
          o.style.left = Math.max(edge, Math.min(left, innerWidth / scale - o.offsetWidth - edge)) + "px";
          o.style.top = Math.max(edge, Math.min(top, innerHeight / scale - o.offsetHeight - edge)) + "px";
          return;
        }
      }
      u(!1);
    },{capture:!0,...l})""")
    return bundle


def apply(header, bundle):
    bundle = add_project_menu_scroll(bundle)
    styles = (ROOT / "toolkit-v054-project-hq.css").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + styles + "\n</style>\n</head>")
    tab = '          <button type="button" role="tab" id="toolkit-export-history"'
    header = replace(header, tab, '''          <button type="button" role="tab" id="home-tab-projects" aria-controls="home-projects-pane"
            aria-selected="false" tabindex="-1" data-ui-icon="folder-kanban">Projekte</button>
''' + tab)
    panel = '        <div id="toolkit-export-history-pane"'
    header = replace(header, panel, '''        <section id="home-projects-pane" role="tabpanel" aria-labelledby="home-tab-projects" hidden></section>
''' + panel)
    code = (ROOT / "toolkit-v054-project-hq.js").read_text(encoding="utf-8")
    bundle = replace(bundle, "openFile:async record=>A(record.workspace,await y(record),record)\n    })",
                     """openFile:async record=>A(record.workspace,await y(record),record),
      openProjectFile:async record=>A(record.workspace,await y(record),record,undefined,true),reload:()=>le()
    })""")
    bundle = replace(bundle, "{render, status, clearSearch, openFile, activateLocal}) {",
                     "{render, status, clearSearch, openFile, activateLocal, openProjectFile, reload}) {")
    bundle = replace(bundle, "async function A(q,_,ne,searchHit){",
                     "async function A(q,_,ne,searchHit,fromProject=false){")
    bundle = replace(bundle, "s.hidden||n(q,{focus:!1});if(searchHit&&opened)",
                     "(!s.hidden||fromProject)&&n(q,{focus:!1});if(searchHit&&opened)")
    anchor = "function toolkitInstallDocumentsExplorer("
    bundle = replace(bundle, anchor, code + "\n" + anchor)
    bundle = replace(bundle, 'let ready = false;\n\n  function run(action)', 'let ready = false;\n  let projectHub;\n\n  function run(action)')
    bundle = replace(bundle, 'function select(id, focus = false, keepTree = false) {',
                     'function select(id, focus = false, keepTree = false, showProject = true) {')
    bundle = replace(bundle, '''    activateLocal();
    if (!keepTree) sidebarTree.reveal''',
                     '''    const project = showProject && folders.get(folder)?.project;
    if (project) projectHub.open(folder, focus);
    else activateLocal();
    if (!keepTree) sidebarTree.reveal''')
    bundle = replace(bundle, '    if (focus) {\n      breadcrumb.scrollLeft',
                     '    if (focus && !project) {\n      breadcrumb.scrollLeft')
    bundle = replace(bundle, 'async function create(project) {\n    const parent = folder;',
                     'async function create(project, parent = folder) {')
    bundle = replace(bundle, '''    status(project ? "Projekt angelegt." : "Ordner angelegt.");
  }''',
                     '''    status(project ? "Projekt angelegt." : "Ordner angelegt.");
    return id;
  }''')
    bundle = replace(bundle, '''    if (!entry || !await Kt("Ordner auflösen", [{message: "Dateien und Unterordner werden eine Ebene nach oben verschoben."}], "Auflösen")) return;''',
                     '''    if (entry?.project && (await toolkitProjectFiles.list(id)).length) {
      projectHub.open(id, true);
      projectHub.report("Entferne zuerst die Dateien aus der Projektablage. Bearbeitbare Dokumente bleiben beim Auflösen erhalten.");
      return;
    }
    if (!entry || !await Kt(entry.project ? "Projekt auflösen" : "Ordner auflösen",
      [{message: "Dateien und Unterordner werden eine Ebene nach oben verschoben."}], "Auflösen")) return;''')
    bundle = replace(bundle, '''      ready = true;
      drawTree();
    },
    records''', '''      ready = true;
      drawTree();
      projectHub.refresh();
    },
    records''')
    bundle = replace(bundle, '  return toolkitDocumentsExplorer;',
                     '''  projectHub = toolkitInstallProjectHq(toolkitDocumentsExplorer, {
    create: () => create(true, ""),
    openFolder: id => select(id, true, false, false),
    openFile: openProjectFile, reload,
  });
  return toolkitDocumentsExplorer;''')
    return header, bundle
