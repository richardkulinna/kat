"""Avoid repeating selection and tab metrics when switching workspaces."""


def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Unexpected selection anchor {old[:80]}")
        bundle=bundle.replace(old,new,1)

    edit('''  const surface = document.createElement("canvas");
  surface.width = surface.height = 1;
  const colors = surface.getContext("2d", {willReadFrequently:true});
  if (!colors) return;
  const parsed = new Map();''','''  let colors;
  const parsed = new Map();''')
    edit('''    if (parsed.size > 200) parsed.clear();
    colors.clearRect''','''    if (!colors) {
      const surface = document.createElement("canvas");
      surface.width = surface.height = 1;
      colors = surface.getContext("2d", {willReadFrequently:true});
      if(!colors)return [0,0,0,0];
    }
    if (parsed.size > 200) parsed.clear();
    colors.clearRect''')
    edit('''  highContrast.addEventListener("change", updateContrast);
  updateContrast();''','''  highContrast.addEventListener("change", updateContrast);
  // There is no selection before the first focus or selection event.
  document.documentElement.dataset.selectionContrast = highContrast.matches ? "system" : "toolkit";''')
    edit('''  const rail = tabs.parentElement;
  let canvas;''','''  const rail = tabs.parentElement;
  let canvas;
  const widths=new Map();
  function invalidate(){widths.clear();update()}
  document.fonts?.addEventListener("loadingdone",invalidate);''')
    edit('''        const visible = toolkitShortenDocumentTab(text, available, value => canvas.measureText(value).width);''','''        const visible = toolkitShortenDocumentTab(text, available, value => {
          const key=canvas.font+"\\n"+value;
          if(widths.has(key))return widths.get(key);
          const pixels=canvas.measureText(value).width;
          if(widths.size>=400)widths.clear();
          widths.set(key,pixels);
          return pixels;
        });''')
    return header,bundle
