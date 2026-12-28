"""Use the owning app over rendered pages and the file type on fallback tiles."""
from pathlib import Path


def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(key[:90])
        bundle=bundle.replace(key,replacement)
    edit('function toolkitRepaintThumbnail(main,holder,record,filename,readBlob) {','''function applyPreviewBadge109(holder,record,filename) {
  const app = !record.workspace || ["home","external","documents"].includes(record.workspace)
    ? toolkitFileFormat(filename)?.workspace : record.workspace;
  const previous = holder.querySelector(":scope > :is(.toolkit-file-badge,.toolkit-document-badge,svg)");
  if (!previous) return;
  const mark = app && app!=="home" && BF(app);
  if (!mark) { previous.remove(); return; }
  const temp=Po("span");
  temp.innerHTML=mark;
  const icon=temp.firstElementChild;
  icon.dataset.previewApp=app;
  if (previous.classList.contains("toolkit-document-badge")) icon.classList.add("toolkit-document-badge");
  previous.replaceWith(icon);
}
function toolkitRepaintThumbnail(main,holder,record,filename,readBlob) {''')
    edit('    holder.dataset.rendered=record.workspace;', '''    holder.dataset.rendered=record.workspace;
    applyPreviewBadge109(holder,record,filename);''')
    edit('if (available) frame.dataset.preview = "ready";','''if (available) {
      frame.dataset.preview = "ready";
      applyPreviewBadge109(frame,record,record.filename);
    }''')
    edit('logo.innerHTML = toolkitTabLogo(workspace || "home", "file");','''const fallback109=toolkitFileBadge(filename);
  if (fallback109) logo.append(fallback109);
  else if (workspace && workspace!=="home") logo.innerHTML=toolkitTabLogo(workspace,"file");
  else logo.append(kv("file"));''')
    root=Path(__file__).parent
    style=(root/'brand109.css').read_text()
    motion=(root/'fall109.js').read_text()
    return header.replace('</head>',f'<style id="brand109">{style}</style></head>',1),bundle+'\n;'+motion+'\n'
