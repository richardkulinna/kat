"""Give Present a working filmstrip and sorter, and share editor controls."""

from pathlib import Path


ROOT = Path(__file__).parent


def change(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single editor interface anchor: {old[:100]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    start = bundle.index("function zNe({outline:")
    end = bundle.index("no();var S3=", start)
    sorter = (ROOT / "toolkit-v046-slide-sorter.js").read_text(encoding="utf-8")
    bundle = bundle[:start] + sorter + "\n" + bundle[end:]
    menu_anchor = (ROOT / "toolkit-v047-menu-anchor.js").read_text(encoding="utf-8")
    bundle = change(bundle, 'function XCt(t,e){', menu_anchor + '\nfunction XCt(t,e){')
    bundle = change(bundle, '"content"}function i(){let o=Object.entries($oe)',
                    '"content"}function i(event){let o=Object.entries($oe)')
    bundle = change(bundle, 'n.showModal(),o.find(a=>a.autofocus)?.focus()',
                    'n.showModal(),toolkitPositionLinkedMenu(n,event.currentTarget),o.find(a=>a.autofocus)?.focus({preventScroll:true})')
    bundle = change(bundle, 'if((spelling?.host??document.body).append(o),n&&!t&&!e){let h=n.getBoundingClientRect();t=h.left,e=h.bottom+3}',
                    '''const menuHost = spelling?.host ?? n?.closest?.("dialog[open]");
    (menuHost ?? document.body).append(o);
    if (menuHost && typeof o.showPopover === "function") {
      o.setAttribute("popover", "manual");
      o.showPopover();
    }
    const buttonAnchor = toolkitLinkedMenuAnchor(n);
    if (n && ((!t && !e) || buttonAnchor !== n)) {
      const bounds = buttonAnchor.getBoundingClientRect();
      t = bounds.left; e = bounds.bottom + 3;
    }''')
    bundle = change(bundle, 'if(!a.length){releaseSelection?.();return}',
                    'if(!a.length)toolkitEmptyContextMenu(o);')
    bundle = change(bundle, 'JU=u,toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus(),',
                    'JU=u,a.length?toolkitKeepPresentContextFocus(o,a,presentSelection,u,l)||a[0].focus():o.focus({preventScroll:true}),')
    bundle = change(bundle, 'let f=a.indexOf(document.activeElement),p={ArrowDown:(f+1)%a.length',
                    'let f=a.indexOf(document.activeElement),p=a.length?{ArrowDown:(f+1)%a.length')
    bundle = change(bundle, 'Home:0,End:a.length-1}[h.key];p!==void 0?',
                    'Home:0,End:a.length-1}[h.key]:void 0;p!==void 0?')
    styles = (ROOT / "toolkit-v046-present-interface.css").read_text(encoding="utf-8")
    header = change(header, "</head>", "<style>\n" + styles + "</style>\n</head>")
    header = change(header, 'Folien <span id="slides-nav-count"></span></h2>', '''<span>Folien</span> <span id="slides-nav-count"></span>
        <button type="button" class="present-navigation-sort toolkit-icon-only" id="slides-open-sorter" data-ui-icon="layout-grid" aria-label="Foliensortierung öffnen" aria-haspopup="dialog" title="Foliensortierung öffnen"></button></h2>''')
    bundle = change(bundle, 't("slides-fit-window",()=>R3(100));for', '''t("slides-fit-window",()=>R3(100));
t("slides-open-sorter",()=>je("slides-sorter").click());for''')
    bundle = change(bundle, 'ArrowUp:n-1,ArrowDown:n+1,Home:0,End:ze.slides.length-1',
                    'ArrowLeft:n-1,ArrowRight:n+1,ArrowUp:n-1,ArrowDown:n+1,Home:0,End:ze.slides.length-1')
    bundle = change(bundle, '})}),r}))}function Cy(t)', '})}),r}));toolkitPresentRevealActiveThumb()}function Cy(t)')
    bundle = change(bundle, '".data-grid-shell", ".motion-lane", "[data-color]", ".palette-pick", ".palette-tone",',
                    '".data-grid-shell", ".motion-lane", "[data-color]", ".palette-pick", ".palette-tone",\n'
                    '    ".slide-thumb", ".present-browser-card", ".palette-launch",')
    bundle = change(bundle, 'let r=document.createElement("span");r.className="palette-caret",r.setAttribute("aria-hidden","true"),e.append(n,r);',
                    'e.append(n);')
    header = change(header, 'title="Schriftfarbe">A<input type="color" id="writer-color"',
                    'title="Schriftfarbe"><input type="color" id="writer-color"')
    header = change(header, 'title="Textmarker">A<input type="color" id="writer-highlight"',
                    'title="Textmarker"><input type="color" id="writer-highlight"')
    header = change(header, '<span class="toolkit-color-letter" aria-hidden="true">A</span><input id="slides-quick-color"',
                    '<input id="slides-quick-color"')
    bundle = change(bundle, 'Math.min(rect.right - width, widthAvailable - width - padding)',
                    'Math.min(rect.left, widthAvailable - width - padding)')
    bundle = change(bundle, 'let{left:T,top:M,bottom:P}=e.getBoundingClientRect(),I=document.documentElement.clientWidth,B=document.documentElement.clientHeight,z=8,N=7,H=Math.max(z,Math.min(T,I-i.offsetWidth-z)),L=P+N+i.offsetHeight<=B-z?P+N:Math.max(z,Math.min(M-N-i.offsetHeight,B-z-i.offsetHeight));i.style.left=H+"px",i.style.top=L+"px"', '''
const {left, top, bottom} = toolkitInterfaceRect(toolkitLinkedMenuAnchor(e));
const scale = toolkitInterfaceScale();
const width = innerWidth / scale;
const height = innerHeight / scale;
const edge = 8;
const gap = 6;
const below = height - bottom - gap - edge;
const above = top - gap - edge;
const openBelow = i.scrollHeight <= below || below > above;
i.style.maxBlockSize = Math.max(40, openBelow ? below : above) + "px";
i.style.left = Math.max(edge, Math.min(left, width - i.offsetWidth - edge)) + "px";
i.style.top = (openBelow ? bottom + gap : Math.max(edge, top - gap - i.offsetHeight)) + "px";
''')
    return header, bundle
