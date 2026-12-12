"""Uniform zoom, cached Write metrics and responsive editor backgrounds."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    css = (root / "toolkit-v068-speed.css").read_text(encoding="utf-8")
    helpers = (root / "toolkit-v068-speed.js").read_text(encoding="utf-8")
    header = header.replace("</head>", "<style>\n" + css + "\n</style>\n</head>", 1)
    def replace(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected zoom or editor anchor: {old[:100]}")
        bundle = bundle.replace(old, new, 1)
    for select in ("pdf-zoom", "refs-pdf-scale", "writer-zoom-select"):
        start = header.index('>',header.index('id="'+select+'"')) + 1
        end = header.index("</select>",start)
        lo, hi = ('<option value=".25">25 %</option>', '<option value="4">400 %</option>')
        if select == "writer-zoom-select":
            lo,hi = "<option>25</option><option>50</option>", "<option>200</option><option>300</option><option>400</option>"
        header = header[:start] + lo + header[start:end] + hi + header[end:]
    start = bundle.index("  const levels = {\n    writer:[35,200]")
    end = bundle.index("  const indicator =",start)
    bundle = bundle[:start] + '  field.min = 25;\n  field.max = 400;\n' + bundle[end:]
    for old,new in {
        'min="2" max="350" required':'min="25" max="400" required',
        'for (const percent of [75, 100, 125, 150])':'for (const percent of [25, 50, 100, 150, 200, 400])',
        'toolkitZoomPercent(kh,o,35,200)':'toolkitZoomPercent(kh,o,25,400)',
        'ra(t,100,35,200)':'ra(t,100,25,400)',
        'kh===35':'kh===25','kh===200':'kh===400',
        'gfe=30,wfe=300':'gfe=25,wfe=400',
        'for(let r=gfe;r<=wfe;r+=10)':'for(let r=gfe;r<=wfe;r+=r===25?5:10)',
        'toolkitZoomPercent(Oh,detail,60,180)':'toolkitZoomPercent(Oh,detail,25,400)',
        'Oh<=60':'Oh<=25','Oh>=180':'Oh>=400',
        'toolkitZoomPercent(bB,t.detail,50,250)':'toolkitZoomPercent(bB,t.detail,25,400)',
        'toolkitZoomPercent(Re.zoom??elt()*100,detail,2,300)':'toolkitZoomPercent(Re.zoom??elt()*100,detail,25,400)',
        '(Re.zoom??Math.round(e*100))<=2':'(Re.zoom??Math.round(e*100))<=25',
        'Re.zoom>=300':'Re.zoom>=400',
        'toolkitZoomPercent(yA,detail,30,250)':'toolkitZoomPercent(yA,detail,25,400)',
        'yA<=30':'yA<=25','yA>=250':'yA>=400',
        'toolkitZoomPercent(zoom, detail, 70, 160)':'toolkitZoomPercent(zoom, detail, 25, 400)',
        'zoom === 70;':'zoom === 25;', 'zoom === 160;':'zoom === 400;',
    }.items(): replace(old,new)

    replace('      page.style.zoom = zoom === 100 ? "" : String(zoom / 100);',
            """      if (area === "invoice") {
        page.style.setProperty("--toolkit-invoice-zoom", String(zoom / 100));
      } else {
        page.style.zoom = zoom === 100 ? "" : String(zoom / 100);
        page.toggleAttribute("data-toolkit-enlarged", zoom > 100);
      }""")
    # Keep existing editing focus and page state when a switch targets the
    # already active Write document. A workspace change has its own layout hook.
    replace('return n?(oA(n,e),!0):!1}function $be', 'return n?(n===De?(e&&L0()):oA(n,e),!0):!1}function $be')
    replace('av?.activate(t),TZ(),Kot(),MZ(),toolkitWriterQueueViewport(t)',
            'av?.activate(t),TZ(true),Kot(),MZ(),toolkitWriterQueueViewport(t)')
    replace('function TZ(){let{paper:t,settings:e,editor:n,style:r}=De', 'function TZ(switching=false){let{paper:t,settings:e,editor:n,style:r}=De')
    replace('UUe(n,e),cI(De.notes,B7(n)),ft("writer-paper")', 'UUe(n,e),switching===true||cI(De.notes,B7(n)),ft("writer-paper")')
    replace('t.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),toolkitCodeQueueViewport(t)',
            't.wrapper.offsetParent&&t.wrapper.scrollIntoView({block:"nearest",inline:"nearest"}),toolkitCodeQueueViewport(t)')
    # Draw directly on the scrollport instead of moving a viewport-sized layer
    # one frame behind each scroll or increasing the document's scroll extent.
    start = bundle.index('    // Code, References and Invoices scroll inside their own workspaces.')
    end = bundle.index('  function update() {',start)
    bundle = bundle[:start] + '    layers.set(viewport, null);\n  }\n\n' + bundle[end:]
    replace('function oA(t,e=!1){if(De!==t)',helpers + '\nfunction oA(t,e=!1){if(De!==t)')
    replace('for(let n of Ui)n.paper.hidden=n!==t,DZ(n);nA.value=t.title',
            'for(const n of Ui){const hide=n!==t;if(n.paper.hidden!==hide){n.paper.hidden=hide;DZ(n)}else if(!hide)DZ(n)}nA.value=t.title')
    replace('r.textContent=o5(e.paragraphStyles,"#"+t.id+" .writer-document");',
            'const css=o5(e.paragraphStyles,"#"+t.id+" .writer-document");if(r.textContent!==css)r.textContent=css;')
    replace('De.words=nye(De.editor.getText()),De.headings=lI(De.editor);', 'toolkitWriterRefreshMetrics(De);')
    replace('if (!paper || !paper.offsetWidth || !elements || elements.length < 2)', 'if (!elements || elements.length < 2 || !paper || !paper.offsetWidth)')
    replace('    if (gesture.frame) cancelAnimationFrame(gesture.frame);\n    gesture.frame = requestAnimationFrame(() => toolkitWriterDragSelection(gesture));',
            '    gesture.frame ??= requestAnimationFrame(() => toolkitWriterDragSelection(gesture));')
    replace('  function schedule() {\n    if (!frame) frame = requestAnimationFrame(refresh);\n  }\n\n  function updateContrast()',
            '''  let selectionTimer;
  function schedule() {
    clearTimeout(selectionTimer);
    if (toolkitWriterDrag) {
      selectionTimer = setTimeout(schedule, 65);
      return;
    }
    if (!frame) frame = requestAnimationFrame(refresh);
  }

  function updateContrast()''')
    replace('function toolkitWriterQueueToolbar(current) {\n  if (toolkitWriterToolbarFrame) return;',
            '''function toolkitWriterQueueToolbar(current) {
  if (toolkitWriterDrag) return;
  if (toolkitWriterToolbarFrame) return;''')
    replace('      toolkitEndWriterDrag();\n    }\n  }, {capture: true});\n  document.addEventListener("pointercancel"',
            '''      toolkitEndWriterDrag();
      if (De) toolkitWriterQueueToolbar(De);
    }
  }, {capture: true});
  document.addEventListener("pointercancel"''')
    return header, bundle
