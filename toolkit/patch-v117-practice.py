"""Use the tour's opaque frame with ordinary editors and disposable storage."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    script = (root / "practice-117.js").read_text(encoding="utf-8")
    css = (root / "practice-117.css").read_text(encoding="utf-8")

    def change(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Practice hook changed: {old}")
        bundle = bundle.replace(old,new,1)

    change('const toolkitTourKey = "kulinna-tour-v1";',script+'\nconst toolkitTourKey = "kulinna-tour-v1";')
    anchor='{label:"Zwischenablage · Verlauf und Favoriten", category:"Toolkit"'
    change(anchor,'''window===top && !toolkitIsWebsitePreview() && {label:"Übungsmodus starten",category:"Toolkit",icon:"graduation-cap",
      terms:"lernen training beispiel üben ausprobieren übungsdokumente",run:()=>openPractice117()},
    '''+anchor)
    change("function toolkitPracticeSource(area) {","function toolkitPracticeSource(area,personal=false) {")
    change('''data-kt-practice="'+area+'"><head>''','''data-kt-practice="'+area+'"'+(personal?' data-practice117':'')+'><head>''')
    change('''worker-src blob:; media-src blob: data:; font-src blob: data:; img-src blob: data:; base-uri 'none'; form-action 'none'">''',
           '''worker-src blob:; frame-src about: blob:; connect-src data: blob:; media-src blob: data:; font-src blob: data:; img-src blob: data:; base-uri 'none'; form-action 'none'">''')
    # Preserve the tour's blocked file handling, but keep editing tabs/formats available.
    change('''if(e.target.closest("a[href],input[type=file],.workspace-switch,#at-rail,#global-document-tabs,''',
           '''if(document.documentElement.hasAttribute("data-practice117")){
      if(e.target.closest("a[href],input[type=file],.workspace-switch,#at-rail,#global-document-tabs"))block(e);
      return;
    }
    if(e.target.closest("a[href],input[type=file],.workspace-switch,#at-rail,#global-document-tabs,''')
    change('''const file=await toolkitTourFile({area,value:event.data.value});''',
           '''const personal=document.documentElement.hasAttribute("data-practice117");
      if(personal){
        window.addEventListener("keydown",key=>{
          if(key.key==="F6"){
            key.preventDefault();key.stopImmediatePropagation();send("controls");
          }
        },true);
        if(["documents","boards","notes","flow"].includes(area)){
          await toolkitLaunchView;
          return toolkitPortalDemo88(area,state=>send(state));
        }
      }
      const file=await toolkitTourFile({area,value:event.data.value});''')
    anchor='''const id=area==="references"?Ah()?.id:(Ls[area].documents().find(item=>item.active)??Ls[area].documents().at(-1))?.id;'''
    change(anchor,'''if(personal){send("ready");return;}
      '''+anchor)
    change('''async function toolkitPortalDemo88() {
  const area = new URLSearchParams(location.hash.slice(1)).get("demo");''',
           '''async function toolkitPortalDemo88(example,report) {
  const practice=document.documentElement.hasAttribute("data-practice117") && typeof report==="function";
  const area = practice ? example : new URLSearchParams(location.hash.slice(1)).get("demo");''')
    change('''const reply = state => parent.postMessage({type:"kulinna:demo", area, state}''',
           '''const reply = practice ? report : state => parent.postMessage({type:"kulinna:demo", area, state}''')
    return header.replace("</head>", "<style>" + css + "</style></head>", 1),bundle
