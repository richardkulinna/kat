"""Non-destructive artboard crops. One high-resolution renderer for PNG and SVG."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    style = (root / "focal-113.css").read_text(encoding="utf-8")
    script = (root / "focal-113.js").read_text(encoding="utf-8")

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"Design focal hook changed: {key}")
        bundle = bundle.replace(key, replacement)

    for name, anchor in [
        ("board", '<label>Breite <input id="design-board-width"'),
        ("file", '<button id="design-svg" type="button"'),
    ]:
        if header.count(anchor) != 1:
            raise ValueError(f"Design ribbon changed: {anchor}")
        header = header.replace(anchor, f'<button type="button" id="design-focal113-{name}" '
                                'aria-haspopup="dialog" data-ui-icon="crop">Bildausschnitte</button>' + anchor)
    header = header.replace("</head>", "<style>" + style + "</style></head>", 1)
    edit("function jje(t){let e=new Set,n=", script + "\nfunction jje(t){let e=new Set,n=")
    edit("gridSize:Math.round(vc(t.gridSize,24,4,100)),layers:n,", "gridSize:Math.round(vc(t.gridSize,24,4,100)),layers:n,...readFocal113(t.focal113),")
    edit("gridSize:c,layers:u,guides101}){return{", "gridSize:c,layers:u,guides101,focal113}){return{focal113,")
    edit("return{...t,...e[n],artboardIndex:n,", "return{...t,focal113:undefined,...e[n],artboardIndex:n,")
    edit("e.push({...i,artboardId:$e(),artboardLabel:", "e.push({...i,focal113:undefined,artboardId:$e(),artboardLabel:")
    # Keep vector geometry in source coordinates. Scale once, inside the output
    # clip and before the stamp, so neither the margins nor the stamp are cropped.
    edit("function B2(t,{embedFonts:e=!0,watermark:n=!0}={})", "function B2(t,{embedFonts:e=!0,watermark:n=!0,focalPage113}={})")
    edit('HT(r,projectPrint103(t));let i=yr("clipPath",{id:"design-page-boundary"})', '''
      HT(r,projectPrint103(focalPage113||t));
      if(focalPage113){
        const scale=yr("g",{transform:"scale("+t.width/focalPage113.width+")"});
        scale.append(...r.children);r.append(scale);
        r.setAttribute("viewBox","0 0 "+t.width+" "+t.height);
      }
      let i=yr("clipPath",{id:"design-page-boundary"})''')
    edit("#csv93 [role=status],[contenteditable],textarea,pre,", "#focal113,#csv93 [role=status],[contenteditable],textarea,pre,")
    return header,bundle
