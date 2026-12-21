"""Separate startup recovery from first paint of expensive, hidden views."""


def apply(header, bundle):
    def edit(anchor, replacement):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f"Unexpected startup anchor: {anchor[:85]}")
        bundle = bundle.replace(anchor, replacement, 1)

    # Editor initialization and private recovery stores still run to completion.
    # A deferred view stores no document object. The first activation reads the
    # actual active model (including recovered drafts and pending edits).
    anchor = 'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={})'
    edit(anchor, '''var firstPaint99;
function deferView99(area, workspace) {
  if (!workspace.hidden) return false;
  firstPaint99 ??= new Map();
  if (firstPaint99.get(area) === "painted") return false;
  firstPaint99.set(area, "pending");
  return true;
}
function activateView99(area) {
  if (firstPaint99?.get(area) !== "pending") return;
  firstPaint99.set(area, "painted");
  if (area === "slides") { u0(); R3(c0); }
  if (area === "motion") kA();
  if (area === "data") Hk();
  if (area === "text") toolkitCodeSchedulePreview(0);
}
''' + anchor)
    edit('}let i=$k[t];document.title=', '}activateView99(t);let i=$k[t];document.title=')
    # Keep slide normalization and document IDs synchronous. Stage, inspector,
    # slide thumbnails and the zoom geometry only need a visible workspace.
    edit('jc.style.setProperty("--slide-editor-aspect",1200/mr()),t!=="table-cell"',
         'jc.style.setProperty("--slide-editor-aspect",1200/mr());if(deferView99("slides",ld))return;t!=="table-cell"')
    edit('function R3(t,point){let e=Yo(t,c0,gfe,wfe),n=jc.getBoundingClientRect()',
         'function R3(t,point){let e=Yo(t,c0,gfe,wfe);if(deferView99("slides",ld)){c0=e;return}let n=jc.getBoundingClientRect()')
    edit('function MV(){let e=(Xt.hidden?Ol:Xt).getBoundingClientRect().width;',
         'function MV(){if(ld.hidden)return;let e=(Xt.hidden?Ol:Xt).getBoundingClientRect().width;')
    edit('Ye("export-video").disabled=pY,wY(),vY(),zu(),Wm(e).then(',
         'Ye("export-video").disabled=pY;if(deferView99("motion",Ye("workspace")))return;wY(),vY(),zu(),Wm(e).then(')
    edit('function tnn(){qye=0;let t=Me("scroll")',
         'function tnn(){qye=0;if(deferView99("data",Me("workspace")))return;let t=Me("scroll")')
    edit('  const session = nt;\n  const doc = zn.state.doc;\n  const mode = zs(session);',
         '  if (deferView99("text",gk)) return;\n  const session = nt;\n  const doc = zn.state.doc;\n  const mode = zs(session);')
    # Yield through one real frame rather than stalling a fixed 90 ms even
    # on high-refresh displays. A background window may not receive frames.
    edit('if(offset<rows.length)await new Promise(r=>setTimeout(r,90));',
         '''if(offset<rows.length && !document.hidden)await new Promise(resolve=>{
            const timer=setTimeout(()=>{cancelAnimationFrame(frame);resolve()},90);
            const frame=requestAnimationFrame(()=>{clearTimeout(timer);setTimeout(resolve,0)});
          });''')
    return header, bundle
