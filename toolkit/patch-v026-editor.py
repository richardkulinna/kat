from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f'Expected one editor patch match for {old[:110]!r}, found {source.count(old)}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    boot = '''<div id="toolkit-boot" aria-hidden="true">
      <div class="toolkit-boot-bar"><span></span><span></span><span></span><span></span><span></span><span></span></div>
      <div class="toolkit-boot-tabs"></div>
      <div class="toolkit-boot-content"><div class="toolkit-boot-title"></div><div class="toolkit-boot-line"></div><span></span><span></span><span></span></div>
    </div>'''
    early_theme = '''<script>
    try {
      const theme = JSON.parse(localStorage.getItem('kulinna-toolkit-preferences-v1'))?.theme;
      if (theme === 'light' || theme === 'system' && !matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.dataset.theme = 'light';
      }
    } catch {}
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
    bundle = replace(bundle, 'installToolkitPolish();', 'installToolkitPolish();installToolkitCodeFormatting();toolkitEditorControls=installToolkitEditorControls(Ls,us,()=>_u,kL);installToolkitSelectionColors();')
    bundle = replace(bundle, 'function installToolkitPolish() {', (ROOT / 'toolkit-v026-editor.js').read_text() + '\nfunction installToolkitPolish() {')
    return header, bundle
