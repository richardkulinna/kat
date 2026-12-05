"""Share editable Windows file identity and expose the supported Default Apps control."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def replace(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f'Native file integration anchor changed: {old[:100]!r}')
        return source.replace(old, new, 1)

    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    start = header.index('<section id="toolkit-pref-panel-files"')
    end = header.index('</section>', start)
    header = header[:end] + '''
      <fieldset id="toolkit-native-file-types" hidden>
        <legend>Windows-Standard-Apps</legend>
        <label for="toolkit-native-file-extension">Dateityp</label>
        <select id="toolkit-native-file-extension"></select>
        <p id="toolkit-native-file-type-help"></p>
        <div class="kit-setting-links"><button type="button" id="toolkit-native-default-apps" data-ui-icon="external-link" aria-describedby="toolkit-native-file-type-help">Windows-Einstellungen öffnen</button></div>
      </fieldset>
    ''' + header[end:]
    definition = 'var va=t=>document.getElementById(t),yct='
    patch(definition, (ROOT / 'toolkit-v031-native.js').read_text(encoding='utf-8') + '\n' + definition)
    install = 'p7e();installToolkitViewZoom();'
    patch(install, 'installToolkitNativeFiles();' + install)
    patch('documents:h,activeDirty:!!p?.dirty,', 'documents:go?toolkitPublishNativeFileIds(h):h,activeDirty:!!p?.dirty,')
    patch('yhe.set(r,i),await dr([{table:"fileLocations",key:r,value:i}])}',
          'yhe.set(r,i),go&&document.dispatchEvent(new Event("kulinna:documents")),await dr([{table:"fileLocations",key:r,value:i}])}')
    patch('''await a();let p=await f.getFile();
    if (h.workspace === "home"''', '''let openedDocument;
    try {
    await a();
    const p = await f.getFile();
    if (h.workspace === "home"''')
    patch('''      if(active?.id&&h.file?.id)await MNe(h.workspace,active.id,h.file).catch(()=>{});
      r(h.workspace,{focus:!1});
    }}).catch''', '''      if (toolkitFileFormat(p)?.extension !== "krech-archive") {
        if(active?.id&&h.file?.id)await MNe(h.workspace,active.id,h.file).catch(()=>{});
        openedDocument = active?.id;
      }
      r(h.workspace,{focus:!1});
    }
    } finally {
      if(h.requestId) bE({type:"kulinna.file-opened", requestId:h.requestId, workspace:h.workspace, id:openedDocument, fileId:h.file?.id});
    }}).catch''')
    return header, bundle
