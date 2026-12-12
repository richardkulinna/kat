"""Smooth free zoom and keep subtle decoration behind editing surfaces."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    style = (ROOT / 'toolkit-v052-workspace.css').read_text(encoding='utf-8')
    source = (ROOT / 'toolkit-v052-workspace.js').read_text(encoding='utf-8')
    header = header.replace('</head>', '<style>\n' + style + '\n</style>\n</head>', 1)
    ambient_help = '<p class="toolkit-interface-help" id="toolkit-ambient-help">'
    start = header.index(ambient_help)
    end = header.index('</p>',start) + len('</p>')
    header = header[:end] + '''
      <label class="kit-setting-inline">
        <input role="switch" class="toolkit-setting-switch" name="workspaceLight" type="checkbox">
        Lichtverlauf außerhalb von Code anzeigen
      </label>''' + header[end:]
    anchors = {
        'ambientMotion:true,': 'ambientMotion:true,workspaceLight:true,',
        'document.documentElement.dataset.toolkitAmbientMotion=i.ambientMotion===false?"off":"on",':
            'document.documentElement.dataset.toolkitAmbientMotion=i.ambientMotion===false?"off":"on",document.documentElement.dataset.toolkitWorkspaceLight=i.workspaceLight===false?"off":"on",',

        'oct=["writer","text","slides","references","data","design","motion","pdf"]': 'oct=["writer","text","slides","references","data","design","motion","pdf","invoice"]',
        'let n={"+":1,"=":1,"-":-1,': 'if(e.shiftKey&&(e.code==="Digit0"||e.code==="Numpad0"))return;let n={"+":1,"=":1,"-":-1,',
        'function Wke(t,point){': source + '\nfunction Wke(t,point,deltaPercent,percent){',
        'detail:{direction:t,point},cancelable:!0}))}function sct': 'detail:{direction:t,point,deltaPercent,percent},cancelable:!0}))}function sct',
        'let t=0;document.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey||e.altKey||!e.deltaY||document.querySelector("dialog:modal")||!oct.includes(act()))return;let n=performance.now();if(n-t<75){e.preventDefault();return}Wke(e.deltaY<0?1:-1,{x:e.clientX,y:e.clientY})&&(e.preventDefault(),t=n)},{passive:!1,capture:!0})':
        'toolkitWheelZoomFunction=Wke;document.addEventListener("wheel",toolkitQueueWheelZoom,{passive:false,capture:true});document.addEventListener("keydown",event=>{if((event.ctrlKey||event.metaKey)&&event.shiftKey&&!event.altKey&&(event.code==="Digit0"||event.code==="Numpad0")&&toolkitOpenDirectZoom()){event.preventDefault();event.stopImmediatePropagation();}},{capture:true})',
        'iA(o.direction===0?100:kh+o.direction*10,o.point)': 'iA(toolkitZoomPercent(kh,o,35,200),o.point)',
        'ZO(r.detail.direction),r.preventDefault()': 'R3(toolkitZoomPercent(c0,r.detail,gfe,wfe),r.detail.point),r.detail.direction||Np(jc,Xt.hidden?Ol:Xt),r.preventDefault()',
        'function R3(t){let e=Yo(t,c0,gfe,wfe),n=jc.getBoundingClientRect(),r=n.left+jc.clientWidth/2,i=n.top+jc.clientHeight/2,': 'function R3(t,point){let e=Yo(t,c0,gfe,wfe),n=jc.getBoundingClientRect(),r=point&&point.x>=n.left&&point.x<=n.right?point.x:n.left+jc.clientWidth/2,i=point&&point.y>=n.top&&point.y<=n.bottom?point.y:n.top+jc.clientHeight/2,',
        'let{direction:e}=t.detail;bB=e?Math.max(50,Math.min(250,bB+e*10)):100,Cve()': 'bB=toolkitZoomPercent(bB,t.detail,50,250);Cve()',
        'function snn(t){let e=t===0?100:Math.max(60,Math.min(180,Oh+t*10));': 'function snn(t,detail={direction:t}){let e=toolkitZoomPercent(Oh,detail,60,180);',
        'e.preventDefault(),snn(n)': 'e.preventDefault(),snn(n,e.detail)',
        'function iY(t){Re&&(q1(),Re.zoom=t?vc(Math.round((Re.zoom??elt()*100)+t*10),100,2,300):null,': 'function iY(t,detail={direction:t}){Re&&(q1(),Re.zoom=t?toolkitZoomPercent(Re.zoom??elt()*100,detail,2,300):null,',
        'i.preventDefault(),iY(i.detail.direction)': 'i.preventDefault(),iY(i.detail.direction,i.detail)',
        'function hY(t){yA=t?Ka(yA+t*10,30,250,100):100,': 'function hY(t,detail={direction:t}){yA=toolkitZoomPercent(yA,detail,30,250),',
        'hY(o.detail.direction),o.preventDefault()': 'hY(o.detail.direction,o.detail),o.preventDefault()',
        'let u=Pe("pdf-zoom"),d=c.detail.direction,h=u.options[vu(u.selectedIndex+d,0,u.length-1)];s(d?h.value:"1"),c.preventDefault()':
        '''const u=Pe("pdf-zoom");
        const values=[...u.options].filter(option=>!option.hasAttribute("data-toolkit-fine-zoom")).map(option=>Number(option.value));
        const percent=toolkitZoomPercent(Number(Be.zoom)*100,c.detail,Math.min(...values)*100,Math.max(...values)*100);
        const value=String(percent/100);
        s(toolkitZoomSelectOption(u,value));c.preventDefault()''',
        'if(l.preventDefault(),!Lu.pageCount||hm!=="pdf")return;': 'if(!Lu.pageCount||hm!=="pdf")return;',
        'let c=Ne("refs-pdf-scale"),{direction:u}=l.detail;u?c.selectedIndex=Math.max(0,Math.min(c.options.length-1,c.selectedIndex+u)):c.value="1",sv(Bu)':
        '''l.preventDefault();
        const c=Ne("refs-pdf-scale");
        const values=[...c.options].filter(option=>!option.hasAttribute("data-toolkit-fine-zoom")).map(option=>Number(option.value));
        const percent=toolkitZoomPercent(Number(c.value)*100,l.detail,Math.min(...values)*100,Math.max(...values)*100);
        const value=String(percent/100);
        c.value=toolkitZoomSelectOption(c,value);sv(Bu)''',
        'installToolkitViewZoom();installToolkitGlobalKeys();': 'installToolkitViewZoom();toolkitInstallWorkspaceGround();installToolkitGlobalKeys();',
    }
    for old, new in anchors.items():
        if bundle.count(old) != 1:
            raise ValueError(f'Workspace patch expected one match for: {old[:125]}')
        bundle = bundle.replace(old, new, 1)
    return header, bundle
