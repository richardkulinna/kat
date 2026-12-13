"""Reuse measured ribbon heights and keep previews and text indexes warm."""
def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError(f"Unexpected performance anchor {a[:90]}")
        bundle=bundle.replace(a,b,1)

    # Count and byte ceilings apply independently. Allocation remains lazy.
    edit('const limit = 16 * 1024 * 1024;\n  if (bytes > limit / 2) return;',
         'const limit = 64 * 1024 * 1024;\n  if (bytes > limit / 2) return;')
    edit('toolkitDocumentPeekCache.size > 128','toolkitDocumentPeekCache.size > 512')
    edit('cache.size > 96 || cacheLength > 4_000_000','cache.size > 384 || cacheLength > 16_000_000')
    edit('if(widths.size>=400)widths.clear();','if(widths.size>=1600)widths.delete(widths.keys().next().value);')

    # Preserve the last four measurements per panel. The font/theme listeners
    # invalidate all entries. DOM-only churn with identical controls reuses
    # the previous measurement instead of cloning every hidden toolbar.
    edit('return {workspace, stack, panels, size:undefined, needsMeasurement:true};',
         'return {workspace, stack, panels, heights:new WeakMap(), size:undefined, needsMeasurement:true};')
    start='const probes = panels.map(panel => {'
    end='for (const probe of probes) probe.remove();'
    edit(bundle[bundle.index(start):bundle.index(end)+len(end)],'''const probes = [];
        let maxHeight = 0;
        for (const panel of panels) {
          const key = [width,scale,viewportWidth,limit,panel.className,panel.innerHTML].join("|");
          let cache = group.heights.get(panel);
          if (!cache) group.heights.set(panel,cache=new Map());
          if (cache.has(key)) {
            maxHeight = Math.max(maxHeight,cache.get(key));
            continue;
          }
          const probe = panel.cloneNode(true);
          probe.removeAttribute("data-toolkit-ribbon-panel");
          probe.hidden = false;
          probe.inert = false;
          probe.setAttribute("aria-hidden", "true");
          probe.classList.add("toolkit-ribbon-probe");
          probe.style.width = width + "px";
          probes.push({probe,cache,key});
        }
        if (probes.length) stack.append(...probes.map(item=>item.probe));
        maxHeight = Math.max(maxHeight,visible.getBoundingClientRect().height);
        for (const {probe,cache,key} of probes) {
          const value=probe.getBoundingClientRect().height;
          maxHeight=Math.max(maxHeight,value);
          if (value && key.length<=100000) {
            if (cache.size>=4) cache.delete(cache.keys().next().value);
            cache.set(key,value);
          }
        }
        preferred = Math.ceil(maxHeight / scale);
        for (const {probe} of probes) probe.remove();''')
    edit('for (const group of groups) group.needsMeasurement = true;',
         'for (const group of groups) {group.heights=new WeakMap();group.needsMeasurement=true;}')

    # Read viewport geometry before inserting hundreds of cells. Reading it
    # afterwards forced a second synchronous grid layout on every return.
    edit('e.replaceChildren(a),Iye(Me("media-layer"),ve,t,{width:n,height:r,gutter:i,header:o},Oh/100)',
         'Iye(Me("media-layer"),ve,t,{width:n,height:r,gutter:i,header:o},Oh/100),e.replaceChildren(a)')
    # A CodeMirror Text is immutable, even when an undo restores a previous
    # state. A four-entry queue only retains the latest render per session.
    # HTML and plain text can depend on project assets outside this document.
    edit('let toolkitCodePreviewJob;', '''let toolkitCodePreviewJob;
const warmCode78 = new Map();
function codeMarkup78(session,doc,mode,theme){
  const reusable = doc.length<=1_000_000 && ["markdown","css","json"].includes(mode);
  const old=warmCode78.get(session);
  if(reusable && old?.doc===doc && old.mode===mode && old.theme===theme)return old.result;
  warmCode78.delete(session);
  const result=V_(toolkitCodeSourceText(session,doc),mode,path=>Mnt(session,path,"css"),theme);
  if(reusable && result.markup.length<=2_000_000){
    if(warmCode78.size>=4)warmCode78.delete(warmCode78.keys().next().value);
    warmCode78.set(session,{doc,mode,theme,result});
  }
  return result;
}''')
    edit('const {detail, markup} = V_(toolkitCodeSourceText(session, doc), mode, path => Mnt(session, path, "css"), theme);',
         'const {detail, markup} = codeMarkup78(session,doc,mode,theme);')
    edit('function tC(t){','function tC(t){warmCode78.delete(t);')
    return header,bundle
