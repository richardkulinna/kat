"""Preserve file identity during renaming and keep trashed document versions out of editing."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Documents UI anchor differs: {old[:125]}")
        bundle = bundle.replace(old, new, 1)

    module = (ROOT / "toolkit-v052-docs-polish.js").read_text(encoding="utf-8")
    patch("function toolkitDocumentNameParts(filename) {",
          module + "\nfunction toolkitDocumentNameParts(filename) {")
    patch('locations=new Map();function S(){if(d)return;',
          'locations=new Map(),trashed=new Set();function S(){if(d)return;')
    patch('return sp(t).filter(V=>V.workspace===d).sort',
          'return sp(t).filter(V=>V.workspace===d&&!toolkitDocumentInTrash(V,trashed)).sort')
    patch('[Q,X,stored]=await Promise.allSettled([Br("documents"),Eet(V),',
          '[Q,X,stored,deleted]=await Promise.allSettled([Br("documents"),Eet(V),')
    patch('toolkitDocumentKey(V,record.id)).catch(()=>null)]))]);',
          'toolkitDocumentKey(V,record.id)).catch(()=>null)])),xwe(toolkitTrashPrefix)]);')
    patch('locations=new Map(stored.value??[]),p=Q.value??[],m=(X.value??[]).sort',
          'locations=new Map(stored.value??[]),trashed=toolkitTrashedDocumentKeys(deleted.value??[]),'
          'p=(Q.value??[]).filter(record=>!toolkitDocumentInTrash(record,trashed)),'
          'm=(X.value??[]).filter(record=>!toolkitDocumentInTrash(record,trashed)).sort')
    patch('async function P(L){await Tet(L.id)||',
          'async function P(L){if(toolkitDocumentInTrash(L,toolkitTrashedDocumentKeys(await xwe(toolkitTrashPrefix)))){'
          'b("Dieses Dokument liegt im Papierkorb.");await z();return}await Tet(L.id)||')
    patch('let T=async L=>{let file=await toolkitArchivedDocumentFile(L);',
          'let T=async L=>{const stored=await Br("documents",L.id);'
          'if(!stored||toolkitDocumentInTrash(stored,toolkitTrashedDocumentKeys(await xwe(toolkitTrashPrefix)))){'
          'b("Dieses Dokument kann aus der Ablage nicht mehr geöffnet werden.");await z();return false}'
          'L=stored;let file=await toolkitArchivedDocumentFile(L);')

    patch(r'g.maxLength=w>0?w:180,g.value=f.title,g.setAttribute("aria-label","Dokumenttitel \xE4ndern"),p.hidden=!0,m.prepend(g);',
          '''const parts=toolkitOpenDocumentNameParts(f.title,toolkitHomeName(f));
g.maxLength=w>0?w:180;g.value=parts.name;
g.setAttribute("aria-label",parts.extension?"Dateiname ohne Endung":"Dateiname");
const suffix=Po("span",parts.extension,"toolkit-fixed-file-extension");
suffix.hidden=!parts.extension;
if(parts.extension)g.setAttribute("aria-description","Feste Dateiendung "+parts.extension);
p.hidden=true;m.prepend(g,suffix);''')
    patch('let v=g.value.trim();s=void 0,g.remove(),p.hidden=!1,!b&&v&&v!==f.title&&s7e(f,t,v),c()',
          '''const v=g.value.trim();s=void 0;g.remove();suffix.remove();p.hidden=false;
if(!b&&v&&v!==parts.name)try{const title=toolkitTabDocumentRenameValue(f,v);if(title!==f.title)s7e(f,t,title)}catch(error){e4(error.message)}c()''')
    patch('function Tve(t,e){let n=wi.find(i=>i.id===t),r=n&&jve(n,e);return r?(Ent(n,r),yk(),sm(),!0):!1}',
          '''function Tve(t,e){const session=wi.find(i=>i.id===t);
if(!session)return false;
try {
  const filename=toolkitRenameFilename(e,toolkitDocumentNameParts(yK(session)).extension);
  if(filename!==session.name){Ent(session,filename);yk();sm()}
  else if(session===nt)toolkitRenderCodeName($w,session);
  return true;
} catch(error){e4(error.message);return false}}''')
    patch('$w.value=t.name,YS.hidden', 'toolkitRenderCodeName($w,t),YS.hidden')
    patch('($w.value="",YS.hidden', '(toolkitRenderCodeName($w,null),YS.hidden')
    patch('($w.value=e,zn.dispatch', '(toolkitRenderCodeName($w,t),zn.dispatch')
    patch('Tve(nt.id,$w.value)||($w.value=nt.name)', 'Tve(nt.id,$w.value)||toolkitRenderCodeName($w,nt)')

    title = '<input type="text" id="text-document-title" aria-label="Dokumenttitel" maxlength="180" autocomplete="off">'
    if header.count(title) != 1:
        raise ValueError("Code filename field anchor differs.")
    header = header.replace(title, title +
        '\n    <span id="toolkit-code-filename-extension" class="toolkit-fixed-file-extension" aria-hidden="true" hidden></span>', 1)
    header = header.replace("</head>", """<style>
.toolkit-fixed-file-extension { flex: 0 0 auto; align-self: center; color: var(--studio-muted); font: inherit; }
.toolkit-fixed-file-extension[hidden] { display: none; }
.global-document-tab:has(> input) { column-gap: .3rem; padding-inline: .35rem; }
.global-document-tab:has(> input) > input { min-inline-size: 0; }
</style>
</head>""", 1)
    return header, bundle
