"""Keep Present group geometry and source relationships in the selection model."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Present group anchor changed: {old[:120]!r}")
        bundle = bundle.replace(old, new, 1)

    script = (ROOT / 'toolkit-v051-present-groups.js').read_text(encoding='utf-8')
    styles = (ROOT / 'toolkit-v051-present-groups.css').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + styles + '</style>\n</head>', 1)
    patch('function Ho(){let t=$a(),e=new Set(yt().objects.filter(n=>n.group&&na.has(n.id)).map(n=>n.group));return t?.group&&e.add(t.group),yt().objects.filter(n=>n.id===La||na.has(n.id)||e.has(n.group))}',
          script + '\nfunction Ho(){return toolkitPresentSelectObjects()}')
    frame_start = bundle.index('function EV(t=Ho()){')
    frame_end = bundle.index('function yV(', frame_start)
    bundle = bundle[:frame_start] + 'function EV(t=Ho()){toolkitPresentGroupFrame(t)}' + bundle[frame_end:]
    patch('function $O(t,e=!1){let n=Ho();if(e&&t){let i=yt().objects.find(l=>l.id===t),o=i?.group?yt().objects.filter(l=>l.group===i.group):[i].filter(Boolean)',
          'function $O(t,e=!1){if(t!==La||e)toolkitPresentIsolation=undefined;let n=Ho();if(e&&t){let i=yt().objects.find(l=>l.id===t),o=i?toolkitPresentLinkedObjects([i]):[]')
    patch('function IEt(t){let e=t.target.closest(".slide-object"),n=e&&yt().objects.find(i=>i.id===e.dataset.id);if(e&&n?.dataLink)',
          'function IEt(t){let e=t.target.closest(".slide-object"),n=e&&yt().objects.find(i=>i.id===e.dataset.id);if(n&&!t.target.closest(".html-object-toolbar,.data-link-source,.slide-resize")&&toolkitPresentIsolatedMember()!==n&&toolkitPresentLinkedObjects([n]).length>1){if(!toolkitConfirmGroupDoubleClick(Xt,n.id))return;if(toolkitPresentIsolateMember(n)&&n.dataLink)return;}if(e&&n?.dataLink)')
    patch('function BEt(){let t=(e,n)=>', '''function BEt(){
      toolkitBindGroupClickGuard(Xt,event=>event.target.closest(".slide-object")?.dataset.id);
      Xt.addEventListener("keydown", event => {
        if(event.key!=="Escape"||event.defaultPrevented||qi||event.target.closest("input,textarea,select,[contenteditable]"))return;
        if(toolkitPresentExitIsolation()){event.preventDefault();event.stopPropagation()}
      });
      let t=(e,n)=>''')
    patch('function eqe(t,e,{x:n,y:r,restoreFocus:i}){let o=yt().objects.indexOf(t),a=[];',
          '''function eqe(t,e,{x:n,y:r,restoreFocus:i}){let o=yt().objects.indexOf(t),a=[];
      if(toolkitPresentIsolatedMember()===t)a.push({label:"Gruppe auswählen",icon:"group",action:toolkitPresentExitIsolation});''')
    patch('function Cy(t){t<0||t>=ze.slides.length||(Jr=t,na.clear()',
          'function Cy(t){t<0||t>=ze.slides.length||(toolkitPresentIsolation=undefined,Jr=t,na.clear()')
    patch('function TV(t,e=!1,n=$e()){Ey(),zi=n', 'function TV(t,e=!1,n=$e()){Ey(),toolkitPresentIsolation=undefined,zi=n')
    patch('e?.hasAttribute("data-group-corner")?Xt.querySelector(".slide-object.selected")',
          'e?.hasAttribute("data-group-corner")?Xt.querySelector(\'[data-id="\'+CSS.escape(La??"")+\'"]\')')
    patch('let o=$a(),a=Ho().filter(c=>!c.locked);if(!o||o.locked||!a.length)return;',
          'let o=$a(),a=toolkitPresentTransformableObjects();if(!o||!a.length)return;')
    patch('function CEt(){let t=Ho().filter(n=>!n.locked);',
          'function CEt(){let t=toolkitPresentTransformableObjects();')
    patch('document.querySelector("dialog:modal:not(#slides-presentation), .toolkit-context-menu")',
          'JU||document.querySelector("dialog:modal:not(#slides-presentation), .toolkit-context-menu:popover-open")')
    patch('let r=Ho().filter(u=>!u.locked),i=r.length&&Zg(Ab(r.map(CV)),1200,mr());',
          'let r=toolkitPresentTransformableObjects(),i=r.length&&Zg(Ab(r.map(CV)),1200,mr());')
    patch('d.type==="checkbox"?d.checked=n[u]:d.type==="number"?d.value=',
          'toolkitPresentGeometryProperties.has(u)&&(d.disabled=!r.length),d.type==="checkbox"?d.checked=n[u]:d.type==="number"?d.value=')
    patch('l=Ho().filter(c=>!c.locked);l.length&&en(()=>l.forEach',
          'l=toolkitPresentTransformableObjects();l.length&&en(()=>l.forEach')
    patch('qi.preview={rotation:Lp(qi.anchor,m,{x:m.x+f,y:m.y+p},t.shiftKey)},s[0].preview=qi.preview,a.style.transform="rotate("+qi.preview.rotation+"deg)"',
          '''const angle=Lp(qi.anchor,m,{x:m.x+f,y:m.y+p},t.shiftKey);
      for(const entry of s){
        entry.preview=s.length===1 ? {rotation:toolkitPresentGroupAngle(angle)} : toolkitPresentRotateMember(entry.item,qi.anchor,angle);
        yV(entry.element,{...entry.item,...entry.preview});
        entry.element.style.transform="rotate("+entry.preview.rotation+"deg)";
        if(entry.item===e)qi.preview=entry.preview;
      }''')
    patch('s.length>1&&EV(s.map(m=>({...m.item,...m.preview})))',
          '(s.length>1||toolkitPresentIsolatedMember())&&EV(s.map(m=>({...m.item,...m.preview})))')
    patch('s[r]!==e[r]&&en(()=>Object.assign(e,s),e.id+":"+r,r)',
          's[r]!==e[r]&&(!toolkitPresentGeometryProperties.has(r)||toolkitPresentTransformableObjects().length)&&en(()=>toolkitPresentTransformInspector(e,s,r),e.id+":"+r,r)')
    patch('let e=Ho(),n=WU(e.includes(t)?e:[t],yt(),mr());',
          'let e=Ho(),n=WU(toolkitPresentLinkedObjects(e.includes(t)?e:[t],false),yt(),mr());')
    return header, bundle
