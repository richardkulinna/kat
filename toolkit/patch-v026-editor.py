from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Expected one editor patch match for {old[:110]!r}, found {source.count(old)}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    boot = '''<div id="toolkit-boot" aria-hidden="true">
      <div class="toolkit-boot-bar"><span></span><span></span><span></span><span></span><span></span><span></span></div>
      <div class="toolkit-boot-tabs"><span></span><span></span><span></span></div>
      <div class="toolkit-boot-content">
        <div class="toolkit-boot-ribbon"><span></span><span></span><span></span><span></span></div>
        <div class="toolkit-boot-workspace">
          <div class="toolkit-boot-rail"><span></span><span></span><span></span><span></span></div>
          <div class="toolkit-boot-canvas"><div class="toolkit-boot-page"><span></span><span></span><span></span><span></span><span></span></div></div>
          <div class="toolkit-boot-inspector"><span></span><span></span><span></span><span></span></div>
        </div>
        <div class="toolkit-boot-footer"><span></span><span></span><span></span></div>
      </div>
    </div>'''
    early_theme = '''<script>
    (() => {
      const shell = document.documentElement;
      const route = new URLSearchParams(location.hash.slice(1));
      const areas = ['home','writer','slides','data','design','motion','pdf','text','references','invoice'];
      let previous;
      try {
        previous = localStorage.getItem('kulinna-toolkit-start-area');
        const theme = JSON.parse(localStorage.getItem('kulinna-toolkit-preferences-v1'))?.theme;
        if (theme === 'light' || theme === 'system' && !matchMedia('(prefers-color-scheme: dark)').matches) shell.dataset.theme = 'light';
      } catch {}
      shell.dataset.toolkitBootArea = [route.get('neu'), previous].find(area => areas.includes(area)) ?? 'home';
    })();
  </script>'''
    header = replace(header, '<html lang="de">', '<html lang="de" data-theme="dark" data-toolkit-booting>')
    header = replace(header, '<meta charset="utf-8">', '<meta charset="utf-8">\n  <meta name="color-scheme" content="dark light">\n  ' + early_theme)
    header = replace(header, '<body>', '<body>\n  ' + boot)
    for old_selection in (
        '.textLayer ::selection{background:#0c7ffb59}',
        '#writer-workspace .writer-document ::selection{background:#f6cfe0}',
        '::selection{background:#f6cadc;color:#202027}',
    ):
        header = replace(header, old_selection, '')
    header = replace(header, '</style>', (ROOT / 'toolkit-v026-editor.css').read_text() + '\n</style>')
    bundle = replace(bundle, 't.strokeStyle="#fb0c7f",t.lineWidth=Math.max(2,r/550),t.setLineDash([8,6])',
                     '["image","text"].includes(e.type)&&(t.fillStyle="rgba(251,165,41,.25)",t.fillRect(-e.w*i/2,-e.h*i/2,e.w*i,e.h*i)),t.strokeStyle="#fba529",t.lineWidth=Math.max(2,r/550),t.setLineDash([8,6])')
    header = replace(header, 'aria-controls="text-tools-view" tabindex="-1">Ansicht</button>', 'aria-controls="text-tools-view" tabindex="-1" data-ui-icon="type">Formatierung</button>')
    header = replace(header, '<label class="setting-toggle"><input type="checkbox" id="wrap-lines"> Zeilenumbruch</label>', '''<label class="setting-toggle"><input type="checkbox" id="wrap-lines" checked> Zeilenumbruch</label>
      <label class="setting-toggle"><input type="checkbox" id="code-monospace"> Festbreitenschrift</label>
      <label class="code-format-control">Tabweite <select id="code-tab-width">
        <option value="2">2 Zeichen</option><option value="4" selected>4 Zeichen</option>
        <option value="8">8 Zeichen</option><option value="custom">Manuell</option>
      </select></label>
      <label class="code-format-control" hidden>Zeichen <input id="code-custom-tab-width" type="number" min="1" max="32" value="4" step="1"></label>''')
    header = replace(header, 'data-ui-icon="search" title="Im Dokument suchen (Strg+F)">Suchen und ersetzen</button>', 'data-ui-icon="search" title="Suchen und ersetzen (Strg+F)" aria-expanded="false">Suchen &amp; ersetzen</button>')
    bundle = replace(bundle, 'theme:"system",motion:"system"', 'theme:"dark",motion:"system"')
    bundle = replace(bundle, 'wrap:t?.wrap===!0,numbers:t?.numbers!==!1', 'wrap:t?.wrap!==false,numbers:t?.numbers!==false,mono:t?.mono??true,tabMode:t?.tabMode,tabWidth:toolkitCodeTabWidth(t?.tabWidth)')
    bundle = replace(bundle, 'return{fontSize:12,wrap:!1,numbers:!0}', 'return {fontSize:12,wrap:true,numbers:true,mono:true,tabWidth:4}')
    bundle = replace(bundle, 'mnt=new n2,gnt="kulinna-toolkit.text.settings"', 'mnt=new n2,codeTabs=new n2,gnt="kulinna-toolkit.text.settings"')
    bundle = replace(bundle, 'mnt.of(jf.numbers?Oee():[]),Dt.contentAttributes', 'mnt.of(jf.numbers?Oee():[]),codeTabs.of([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")]),Dt.contentAttributes')
    bundle = replace(bundle, 'mnt.reconfigure(jf.numbers?Oee():[])]', 'mnt.reconfigure(jf.numbers?Oee():[]),codeTabs.reconfigure([Wi.tabSize.of(jf.tabWidth),Uv.of("\\t")])]')
    bundle = replace(bundle, 'a2.of([{key:"Mod-Alt-g",run:sK},...Vtt,...stt,...Itt])', 'a2.of([{key:"Tab",run:toolkitCodeIndent,shift:Xwe},{key:"Mod-Alt-g",run:sK},...Vtt,...stt,...Itt])')
    bundle = replace(bundle, 'function Cve(){let t=nt?.standard;', 'function Cve(){let t=nt?.standard;gk.dataset.codeMonospace=String(jf.mono);')
    bundle = replace(bundle, 't.bodyFont+\'", monospace\'', 't.bodyFont+\'", Inter, sans-serif\'')
    bundle = replace(bundle, 'function ynt(){nt&&rK(zn)}', 'function ynt(){if(nt&&!Utt(zn))rK(zn)}')
    bundle = replace(bundle, '$S.setAttribute("aria-label",wve.textContent);', '$S.setAttribute("aria-label","Suchen und ersetzen");')
    bundle = replace(bundle, 'function VZt(t){if(!nt)return;', 'function VZt(t){$S.setAttribute("aria-expanded",String(Boolean(t.state.field(mk,false)?.panel)));if(!nt)return;')
    bundle = replace(bundle, 'zn.setState(t.state),zn.dispatch({effects:wnt()})', 'zn.setState(t.state),$S.setAttribute("aria-expanded",String(Boolean(zn.state.field(mk,false)?.panel))),zn.dispatch({effects:wnt()})')
    bundle = replace(bundle, 'f:ynt};Object.hasOwn(n,e)', 'f:()=>nt&&rK(zn)};Object.hasOwn(n,e)')
    bundle = replace(bundle, 'i&&window.open("",i)?.focus()', 'if(i)try{window.open("",i)?.focus()}catch{}')
    bundle = replace(bundle, 'd.action==="select"&&(go||window.focus(),Fm(d,t,r))', 'd.action==="select"&&(go||window.focus(),Fm(d,t,r),toolkitFlashDocumentWindow())')
    bundle = replace(bundle, r'for(let[i,o]of[["Objekte kopieren","copy"],["Objekte einf\xFCgen","paste"]])', r'for(let[i,o]of[["Objekte kopieren","copy"],...(["writer","text"].includes(t)?[["Text ausschneiden","cut"]]:[]),["Objekte einf\xFCgen","paste"]])')
    bundle = replace(bundle, r'a.dataset.objectClipboard=o,a.onclick=()=>{JF(t,o)||ME("W\xE4hle zuerst ein Objekt oder einen Bereich aus.")}', r'a.dataset.objectClipboard=o,o==="cut"&&a.addEventListener("pointerdown",event=>event.preventDefault()),a.onclick=()=>{(o==="cut"?toolkitCutEditorText(t):JF(t,o))||ME("W\xE4hle zuerst ein Objekt oder einen Bereich aus.")}')
    bundle = replace(bundle, 'function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n})', 'function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose})')
    bundle = replace(bundle, 'o.remove(),JU===u&&(JU=null),h&&', 'o.remove(),JU===u&&(JU=null),onClose?.(),h&&')
    bundle = replace(bundle, 'c=m2(o,null,u),document.addEventListener("scroll"', 'c=m2(o,keepTrigger?n:null,u),document.addEventListener("scroll"')
    bundle = replace(bundle, 'window.addEventListener("resize",()=>u(!1),l)}var JU', 'window.addEventListener("resize",()=>u(!1),l);return o}var JU')
    bundle = replace(bundle, 'async function jet(t){',
                     (ROOT / 'toolkit-v029-startup.js').read_text() + '\nlet toolkitStartupWindows = [];\nasync function jet(t){')
    bundle = replace(bundle, 'let r=e?[e]:[];if(vh==="main"&&navigator.locks)',
                     'let r=e?[e]:[];if(toolkitIsNativeDocumentsStartup()){toolkitStartupWindows=await toolkitPrepareStartupWindows(e);e=await Br("decks",bwe(vh));r=e?[e]:[]}else if(toolkitIsNativeStandaloneStartup()){toolkitStartupWindows=await toolkitPrepareStandaloneWindows()}else if(vh==="main"&&navigator.locks)')
    bundle = replace(bundle, r'ywe("Ein lokaler Arbeitsstand konnte nicht wiederhergestellt werden. "+r.message)}return document.addEventListener',
                     r'ywe("Ein lokaler Arbeitsstand konnte nicht wiederhergestellt werden. "+r.message);if(toolkitIsNativeDocumentsStartup())return"home"}return document.addEventListener')
    bundle = replace(bundle, 'function p7e(){go&&bE({type:"kulinna.ready"})}',
                     'function p7e(){go&&bE({type:"kulinna.ready",startupRestore:toolkitIsNativeDocumentsStartup()||toolkitIsNativeStandaloneStartup()})}')
    bundle = replace(bundle, 'var bct=d7e();go&&new URLSearchParams(location.hash.slice(1)).has("boot")?us(vE,{focus:!1}):new URLSearchParams(location.hash.slice(1)).has("detached")?kL.then(t=>us(t||vE,{focus:!1})):bct?kL.then(()=>Act(bct)):(us("home",{focus:!1}),kL.then(t=>{t&&_u==="home"&&us(t,{focus:!1})}));', '''const startRoute = new URLSearchParams(location.hash.slice(1));
const opening = d7e();
let toolkitLaunchView;
if (toolkitIsNativeDocumentsStartup()) {
  us("home", {focus: false});
  const launch = () => bE({type: "kulinna.restore-windows", windows: toolkitStartupWindows});
  toolkitLaunchView = kL.then(launch, launch);
} else if (toolkitIsNativeStandaloneStartup()) {
  us(vE, {focus: false});
  const launch = () => {
    const empty = !Ls[vE].documents().length;
    if (empty && !toolkitStartupWindows.length) toolkitOpenWorkspaceOverview(vE);
    bE({type: "kulinna.restore-windows", windows: toolkitStartupWindows, empty});
  };
  toolkitLaunchView = kL.then(launch, launch);
} else if (go && startRoute.has("boot")) {
  us(vE, {focus: false});
  toolkitLaunchView = kL;
} else if (startRoute.has("detached")) {
  toolkitLaunchView = kL.then(area => us(area || vE, {focus: false}));
} else if (opening) {
  toolkitLaunchView = kL.then(() => Act(opening));
} else {
  us("home", {focus: false});
  toolkitLaunchView = kL.then(area => { if (area && _u === "home" && !toolkitNavigation77 && !document.querySelector("dialog:modal") && va("toolkit-preferences").hidden) us(area, {focus: false}); });
}''')
    bundle = replace(bundle, 'installToolkitPolish();', 'installToolkitPolish();installToolkitCodeFormatting();toolkitEditorControls=installToolkitEditorControls(Ls,us,()=>_u,toolkitLaunchView);')
    bundle = replace(bundle, 'function installToolkitPolish() {', (ROOT / 'toolkit-v026-editor.js').read_text() + '\nfunction installToolkitPolish() {')
    return header, bundle
