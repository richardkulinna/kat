"""Windows file commands and bridge additions for the existing Toolkit bundle."""

import re


def replace_one(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single Windows integration anchor: {old[:100]}")
    return source.replace(old, new, 1)


SAVE = '''async function ad({workspace,id,title,formats,defaultFormat,mode}) {
  const format = defaultFormat ?? Object.keys(formats)[0];
  const bytes = async chosen => {
    const data = await formats[chosen].write();
    return data instanceof Blob ? data : new Blob([data], {type: formats[chosen].type});
  };
  if (ghe) return null;
  ghe = true;
  try {
    if (mode === "copy") {
      const blob = await bytes(format);
      const filename = P8(title, format);
      const result = eh && toolkitDownloadsDirectory
        ? await xhe(blob, filename, "downloads")
        : {filename: Jf(blob, filename)};
      if (result) vhe("Kopie „" + result.filename + "“ gespeichert.");
      return null;
    }
    const key = SNe(workspace,id);
    const editorTitle = id ? Ls[workspace]?.documents().find(record=>record.id===id)?.title ?? title : title;
    let previous = id ? await Br("documents",key).catch(()=>null) : null;
    const location = id ? yhe.get(key) ?? await Br("fileLocations",key).catch(()=>null) ?? previous : null;
    if (location?.archiveId && location.archiveId !== key) {
      previous = await Br("documents",location.archiveId).catch(()=>null) ?? previous;
    }
    const fileId = location?.nativeFileId;
    const handle = !eh ? location?.browserFileHandle : null;
    const boundName = handle?.name ?? location?.filename;
    const extension = boundName ? whe(boundName) : "";
    const canonical = boundName && toolkitFileFormat(boundName)?.extension;
    const boundFormat = Object.hasOwn(formats,extension) ? extension : Object.hasOwn(formats,canonical) ? canonical : null;
    const sameFormat = mode !== "save-as" && boundFormat;
    const writable = handle?.createWritable && (!handle.queryPermission ||
      await handle.queryPermission({mode:"readwrite"}).then(value=>value==="granted",()=>false));
    const inPlace = Boolean(sameFormat && (eh ? fileId : writable));
    const localInPlace = !eh && !handle && sameFormat && previous?.blob instanceof Blob &&
      (location.destination === "library" || !location.destination && !location.nativeFileId && !location.path);
    const destinations = FU();
    const browserPicker = !eh && typeof window.showSaveFilePicker === "function" && window.top === window;
    if (browserPicker) destinations.splice(1, 0, {value:"browser-file",label:"Datei auf dem Computer…"});
    const external = eh ? "file" : browserPicker ? "browser-file" : "library";
    let choice = (inPlace || localInPlace) ? {format:boundFormat, destination:inPlace ? "existing" : "library"} : await Kt(
      mode === "save-as" ? "Speicherort ändern" : "Speichern unter",
      [{name:"title", label:"Dateiname", value:boundName ? toolkitDocumentNameParts(boundName).name : title, required:true, maxLength:180},
       {name:"format", label:"Format", value:mode === "save-as" && boundFormat ? boundFormat : format,
        options:Object.entries(formats).map(([key,value])=>({value:key,label:value.label+" (."+key+")"}))},
       {name:"destination", label:"Speicherort", value:mode === "save-as" || handle ? external : toolkitPreferredSaveDestination(destinations, eh ? "library" : external),
        options:destinations}],
      "Speichern", undefined, choice => toolkitRequestBrowserSaveHandle(choice, formats)
    );
    if (!choice || !Object.hasOwn(formats,choice.format)) return null;
    if (choice.pickerError) {
      // A blocked file picker must never redirect a save without consent.
      const alternative = await Kt("Dateiauswahl blockiert. Wo möchtest du stattdessen speichern?",
        [{name:"title", label:"Dateiname", value:choice.title, required:true, maxLength:180},
         {name:"destination", label:"Speicherort", value:"library",
          options:destinations.filter(item=>item.value!=="browser-file")}], "Speichern");
      if (!alternative) return null;
      choice = {...alternative,format:choice.format};
    }
    const chosen = choice.format;
    const blob = await bytes(chosen);
    const renamedInLibrary = localInPlace && location.editorTitle && location.editorTitle !== editorTitle;
    const name = inPlace || localInPlace && !renamedInLibrary ? boundName : toolkitSuggestedSaveFilename(choice.title ?? title, chosen);
    if (choice.destination === "browser") {
      Jf(blob,name);
      toolkitRememberSaveDestination(choice.destination);
      vhe("Download für „" + name + "“ gestartet. Den Speicherort verwaltet der Browser.");
      return null;
    }
    const target = choice.handle ?? (inPlace && handle);
    const saved = target ? await toolkitWriteBrowserSave(target, blob, name)
      : await xhe(blob, name, choice.destination, fileId);
    if (!saved) return null;
    if (!inPlace && !localInPlace) toolkitRememberSaveDestination(choice.destination);
    const detected = p2(saved.filename);
    const nativeFormat = chosen === format || formats[chosen].document === true || inPlace || localInPlace;
    const documentFile = id && (nativeFormat || mode === "save-as" && detected === workspace);
    const fileWorkspace = documentFile ? workspace : detected ?? "external";
    if (documentFile || choice.destination === "library") {
      const recovered = documentFile && !previous && saved.id && saved.id === location?.nativeFileId
        ? (await Br("documents").catch(() => [])).find(entry => entry.nativeFileId === saved.id && entry.workspace === workspace) : null;
      const stored = documentFile && (previous ?? recovered);
      const entryKey = documentFile ? stored?.id ?? key : $e();
      const entry = {
        id:entryKey, workspace:documentFile?workspace:fileWorkspace, blob, folder:stored?.folder??"",
        filename:saved.filename, title:toolkitDocumentNameParts(saved.filename).name, modified:saved.modified,
        nativeFileId:saved.id, path:saved.path, destination:inPlace ? location?.destination ?? (eh ? "file" : "browser-file") : choice.destination,
        documentId:documentFile?id:void 0, ...(target ? {browserFileHandle:target, browserArchivePreferred:false} : {})
      };
      const locationRecord = documentFile ? toolkitSavedFileLocation({...entry, archiveId:entryKey, editorTitle}) : null;
      try {
        await dr([{table:"documents",key:entryKey,value:entry},
          ...(documentFile?[{table:"fileLocations",key,value:locationRecord}]:[])]);
        document.dispatchEvent(new Event("kulinna:archive-changed"));
      } catch (error) {
        if (!eh && choice.destination === "library") throw error;
        vhe(eh ? "Datei gespeichert. Öffne sie bei Bedarf über Documents → Downloads." : "Datei gespeichert. Die Verknüpfung konnte nicht dauerhaft gespeichert werden.");
      }
      if (documentFile) {
        yhe.set(key,locationRecord);
        document.dispatchEvent(new Event("kulinna:documents"));
      }
    }
    return {format:chosen,filename:saved.filename,inPlace:!!(inPlace || localInPlace)};
  } catch (error) {
    vhe("Speichern fehlgeschlagen. " + error.message);
    return null;
  } finally { ghe = false; }
}
let toolkitDownloadsDirectory = false;
'''


COMMANDS = {
    'writer': ('#writer-file [data-cmd="save"]', 'utn'),
    'slides': ('#slides-save', 'toolkitSaveSlides'),
    'data': ('#data-save', 'cst'),
    'design': ('#design-save', '_st'),
    'motion': ('#motion-save', 'Ynn'),
    'pdf': ('#pdf-save', 'Prn'),
    'text': ('#save-document', '(mode)=>nt&&GZt(nt,false,mode)'),
}


def apply(header, bundle):
    begin = bundle.index('async function ad({workspace:')
    end = bundle.index('var ONe,HCt,eh,ghe,', begin)
    bundle = bundle[:begin] + SAVE + bundle[end:]
    bundle = replace_one(bundle, 't.files===!0&&(eh=!0,', 't.files===!0&&(eh=!0,toolkitDownloadsDirectory=t.downloads===true,')
    bundle = replace_one(bundle, 'async function GZt(t,e){', 'async function GZt(t,e,mode){')
    bundle = replace_one(bundle, 'if(WP()){GZt(t,n);return}', 'if(WP()||globalThis.indexedDB){GZt(t,n);return}')
    for workspace, (_, handler) in COMMANDS.items():
        if workspace not in {'slides', 'text'}:
            bundle = replace_one(bundle, f'async function {handler}(){{', f'async function {handler}(mode){{')
        if workspace != 'slides':
            bundle, count = re.subn(rf'ad\(\{{workspace:"{workspace}",id:', f'ad({{mode,workspace:"{workspace}",id:', bundle, count=1)
            if not count:
                raise ValueError(f'Missing {workspace} save command')

    anchors = {
        'writer': ('document.addEventListener("keydown",dtn)', 'utn'),
        'data': ('Me("save").addEventListener("click",cst)', 'cst'),
        'design': ('"design-save":_st', '_st'),
        'motion': ('e("save",Ynn)', 'Ynn'),
        'pdf': ('r("pdf-save",Prn)', 'Prn'),
        'text': ('ant.addEventListener("click",()=>Ove(nt))', 'mode=>nt&&GZt(nt,false,mode)'),
    }
    for workspace, (anchor, action) in anchors.items():
        register = f'toolkitSaveCommands.set("{workspace}",{action})'
        if workspace == 'design':
            replacement = anchor.replace('_st', f'({register},_st)')
        else:
            replacement = f'{register},{anchor}'
        bundle = replace_one(bundle, anchor, replacement)

    begin = bundle.index('t("slides-save",async()=>{')
    end = bundle.index(',t("slides-view-zoom-out",', begin)
    slides = bundle[begin+len('t("slides-save",async()=>'):end-1]
    slides = replace_one(slides, 'ad({workspace:"slides",', 'ad({mode,workspace:"slides",')
    command = 'async mode=>' + slides
    bundle = bundle[:begin] + f'toolkitSaveCommands.set("slides",{command}),t("slides-save",toolkitSaveCommands.get("slides"))' + bundle[end:]
    bundle = '\nconst toolkitSaveCommands = new Map();\n' + bundle
    bundle = replace_one(bundle, 'else await t[h.workspace].openFile(p)!==!1&&r(h.workspace,{focus:!1})', '''else if(await t[h.workspace].openFile(p)!==!1){
      const active=t[h.workspace].documents?.().find(record=>record.active);
      if(active?.id&&h.file?.id)await MNe(h.workspace,active.id,h.file).catch(()=>{});
      r(h.workspace,{focus:!1});
    }''')
    bundle = replace_one(bundle, 'document.documentElement.toggleAttribute("data-desktop-caption",!a.fullscreen)',
        'document.documentElement.toggleAttribute("data-desktop-caption",!a.fullscreen),document.documentElement.toggleAttribute("data-desktop-maximized",a.maximized&&!a.fullscreen)')
    header = replace_one(header, '<header class="workspace-header">',
        '<header class="workspace-header">\n    <div class="toolkit-caption-grip" aria-hidden="true"></div>')
    bundle = replace_one(bundle, 'i("close","close","Fenster schlie\\xDFen"),e.addEventListener("message",',
        '''i("close","close","Fenster schlie\xDFen");
// WebView2 fallback when native non-client hit testing is unavailable.
document.addEventListener("pointerdown", event => {
  if (!event.isTrusted || event.pointerType !== "mouse" || event.button !== 0 ||
      !document.documentElement.hasAttribute("data-desktop-caption")) return;
  const target = event.target;
  const emptyRail = target.closest("#at-rail") &&
    !target.closest("button,a,input,select,textarea,[role=button],[draggable=true],[popover],[contenteditable=true]");
  if (emptyRail || target.matches(".toolkit-caption-grip, .document-strip, #toolkit-document-rail, #global-document-tabs")) n("move");
}, true);
e.addEventListener("message",''')
    styles = """
      .toolkit-caption-grip { display: none; }
      :root[data-desktop-caption] .workspace-header {
        grid-template-rows: 12px auto;
        row-gap: 0;
        padding-block-start: 0;
        padding-inline-end: 0;
      }
      :root[data-desktop-caption] .workspace-header > :is(.kit-brand, .workspace-switch) { grid-row: 2; }
      :root[data-desktop-caption] .toolkit-caption-grip {
        display: block;
        grid-area: 1 / 1 / 2 / 3;
        align-self: stretch;
        -webkit-app-region: drag;
        app-region: drag;
      }
      :root[data-desktop-caption] .workspace-header .studio-utilities {
        grid-column: 3;
        grid-row: 1 / span 2;
        justify-self: end;
        -webkit-app-region: no-drag;
        app-region: no-drag;
      }
      :root[data-desktop-caption] .desktop-caption-buttons { padding-inline-start: 0; border: 0; }
      :root[data-desktop-caption] .desktop-caption-buttons button { border: 0; border-radius: 0; }
      :root[data-desktop-caption] .desktop-caption-buttons button:focus-visible {
        outline: none; background: var(--studio-selected); color: var(--studio-action);
      }
      :root[data-desktop-maximized] .workspace-header { padding-block: 0; }
      :root[data-desktop-maximized] .workspace-header .studio-utilities { align-self: stretch; }
      :root[data-desktop-maximized] .desktop-caption-buttons { align-self: stretch; align-items: stretch; }
      :root[data-desktop-maximized] .desktop-caption-buttons button {
        height: auto; min-height: var(--chrome-button-height);
        translate: none !important; transform: none !important;
      }
      .toolkit-native-focus-pulse {
        position: fixed; inset: 0; z-index: 9999; pointer-events: none;
        border: 5px solid var(--toolkit-focus-color, #fb0c7f); box-sizing: border-box;
        box-shadow: inset 0 0 18px 4px color-mix(in srgb, var(--toolkit-focus-color, #fb0c7f) 72%, transparent),
          inset 0 0 42px 8px color-mix(in srgb, var(--toolkit-focus-color, #fb0c7f) 26%, transparent);
      }
    """
    header = replace_one(header, '</head>', '<style>' + styles + '</style></head>')
    header = replace_one(header, 'id="save-document" type="button" data-ui-icon="download" title="Dokument herunterladen (Strg+S)"',
        'id="save-document" type="button" data-ui-icon="save" title="Speichern (Strg+S)"')
    header = replace_one(header, 'data-pdf-needs-document disabled>Bearbeitbares Projekt sichern</button>', 'data-pdf-needs-document disabled>Speichern</button>')
    for workspace, (selector, _) in COMMANDS.items():
        if workspace == 'writer':
            tag = re.compile(r'<button\b[^>]*\bdata-cmd="save"[^>]*>.*?</button>', re.DOTALL)
        else:
            identifier = selector[1:]
            tag = re.compile(rf'<button\b[^>]*\bid="{identifier}"[^>]*>.*?</button>', re.DOTALL)
        def add_buttons(match):
            return match.group() + (
                f'\n      <button type="button" data-toolkit-save="{workspace}" data-save-mode="save-as" data-ui-icon="folder-open">Speicherort ändern</button>'
                f'\n      <button type="button" data-toolkit-save="{workspace}" data-save-mode="copy" data-ui-icon="download">Kopie speichern</button>'
            )
        header, count = tag.subn(add_buttons, header)
        if count != 1:
            raise ValueError(f'Missing unique save buttons for {workspace}')
    mapping = ',\n'.join(f'{workspace}:{selector!r}' for workspace,(selector,_) in COMMANDS.items())
    bundle += '''\nfor (const [workspace,selector] of Object.entries({''' + mapping + '''})) {
  const original = document.querySelector(selector);
  const alternatives = document.querySelectorAll(`[data-toolkit-save="${workspace}"]`);
  for (const button of alternatives) button.addEventListener("click",()=>toolkitSaveCommands.get(workspace)?.(button.dataset.saveMode));
  if (original) {
    const update = () => { for (const button of alternatives) button.disabled = original.disabled; };
    new MutationObserver(update).observe(original,{attributes:true,attributeFilter:["disabled"]});
    update();
  }
}
'''
    bundle += """
function toolkitShowWindowFocus(workspace = document.body.dataset.overview || document.body.dataset.activeWorkspace) {
  document.querySelector(".toolkit-native-focus-pulse")?.remove();
  const pulse = document.createElement("div");
  pulse.className = "toolkit-native-focus-pulse";
  const accent = {
    home:"#fb0c7f", writer:"#0c7ffb", slides:"#fc4d4d", data:"#04dea6", pdf:"#fc4d4d",
    text:"#0c7ffb", references:"#7d67fc", design:"#7d67fc", motion:"#fba529", invoice:"var(--invoice-accent, #ffcf46)",
  }[workspace];
  if (accent) pulse.style.setProperty("--toolkit-focus-color", accent);
  pulse.setAttribute("aria-hidden", "true");
  document.body.append(pulse);
  if (document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setTimeout(() => pulse.remove(), 220);
  } else {
    pulse.animate([{opacity:1}, {opacity:1, offset:.16}, {opacity:0}], {duration:620,easing:"ease-out"})
      .finished.then(() => pulse.remove(), () => pulse.remove());
  }
}
document.addEventListener("kulinna:focus-window", ({detail}) => toolkitShowWindowFocus(detail?.workspace));
if (window.chrome?.webview && location.origin === "https://toolkit.kulinna.invalid") {
  window.chrome.webview.addEventListener("message", ({data}) => {
    if (data?.type === "kulinna.focus") toolkitShowWindowFocus(data.workspace);
  });
}
"""
    return header, bundle
