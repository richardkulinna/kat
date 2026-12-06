"""Embed the local speech worker and integrate document extraction and controls."""

import base64
import gzip
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).parent
SPEECH = ROOT / "speech"
ASSET_HASHES = {
    "svoxpico.js": "2e2d565f390d1ef351553558813ef82d5da28ced69454ce8cf030e60f04447e5",
    "svoxpico.wasm": "276a4e171734647f5d5edcc2a635df9b367867dc00848a8dc58120dd7004b0c6",
    "lamejs.mjs": "1c5f944911ccf2f6e29ab36c2e568363210ab16f50c0d76077060f40ecf91d28",
    "de-DE_ta.bin": "df292826754713d5efb6c95d60582c17753e95856b4c735c3150db722b2c218a",
    "de-DE_gl0_sg.bin": "39147b816d08bbbe64b23797804cf691a761ab73a7689ca9e2b6f87ace722654",
    "en-US_ta.bin": "3a2a4d23de2a44dbbff50f69dcb9486be53b6d0a871d77cdc35f45c3e25e82aa",
    "en-US_lh0_sg.bin": "d6946526696d9eb085f7b23b1fbdf7a9986caca658b645e9eb73c6514fd4789d",
}


MARKUP = '''<dialog id="toolkit-advanced-dialog" class="toolkit-dialog toolkit-speech-dialog" aria-labelledby="toolkit-advanced-title">
  <header class="toolkit-speech-heading">
    <h2 id="toolkit-advanced-title" tabindex="-1">Erweitert</h2>
    <button id="toolkit-speech-close" type="button" class="toolkit-icon-only" data-ui-icon="x" aria-label="Erweitert schließen" title="Erweitert schließen"></button>
  </header>
  <section id="toolkit-advanced-workspace-options" hidden></section>
  <section id="toolkit-advanced-speech" aria-labelledby="toolkit-speech-title">
  <h3 id="toolkit-speech-title">Vorlesen</h3>
  <p id="toolkit-speech-document" class="toolkit-speech-document"></p>
  <label for="toolkit-speech-language">Stimme</label>
  <select id="toolkit-speech-language"><option value="de">Deutsch</option><option value="en">Englisch</option></select>
  <div id="toolkit-speech-actions" class="toolkit-speech-actions">
    <button type="button" id="toolkit-speech-play" class="primary" data-ui-icon="play">Vorlesen</button>
    <button type="button" id="toolkit-speech-download" data-ui-icon="download">MP3 herunterladen</button>
    <button type="button" id="toolkit-speech-cancel-export" class="toolkit-icon-only" data-ui-icon="x" aria-label="MP3-Erstellung abbrechen" title="MP3-Erstellung abbrechen" hidden></button>
  </div>
  <p id="toolkit-speech-status" role="status" aria-live="polite" aria-atomic="true"></p>
  <details class="toolkit-speech-credits">
    <summary>Audio-Komponenten</summary>
    <p>Lokale Sprachsynthese mit SVOX Pico. MP3-Kodierung mit LAME.</p>
    <p><a href="https://github.com/jpwhiting/svox-pico/tree/422a3bb69d5f49f9f791b73d72ea7d8aff78d150" target="_blank" rel="noopener">SVOX Pico und Stimmen</a> ·
      <a href="https://github.com/echogarden-project/svoxpico-wasm" target="_blank" rel="noopener">Pico WASM</a> ·
      <a href="https://github.com/shijinyu/lamejs/tree/1fb0ef5fa177413107e2e107d054a9b994e3f79c" target="_blank" rel="noopener">LAME JS</a> ·
      <a href="https://lame.sourceforge.io/" target="_blank" rel="noopener">LAME</a></p>
    __LICENSES__
  </details>
  </section>
</dialog>
<section id="toolkit-speech-player" class="toolkit-speech-player" aria-label="Vorlesen" hidden>
  <div class="toolkit-speech-player-text">
    <strong id="toolkit-speech-player-title"></strong>
    <p id="toolkit-speech-player-status" role="status" aria-live="polite" aria-atomic="true"></p>
  </div>
  <button type="button" id="toolkit-speech-pause" class="toolkit-icon-only" data-ui-icon="pause" aria-label="Wiedergabe pausieren" title="Wiedergabe pausieren" disabled></button>
  <button type="button" id="toolkit-speech-stop" class="toolkit-icon-only" data-ui-icon="square" aria-label="Vorlesen stoppen" title="Vorlesen stoppen"></button>
  <progress id="toolkit-speech-progress" aria-label="Wiedergabefortschritt" value="0" max="1" hidden></progress>
</section>
'''


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Speech patch expected a single occurrence of {old[:100]!r}.")
    return source.replace(old, new, 1)


def apply(header, bundle):
    import html

    assets = {}
    modules = {}
    for name, digest in ASSET_HASHES.items():
        data = (SPEECH / "vendor" / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"The pinned speech component has changed: {name}")
        if name.endswith((".js", ".mjs")):
            modules[name] = data.decode("utf-8")
        else:
            assets[name] = base64.b64encode(gzip.compress(data, mtime=0)).decode("ascii")
    files = {
        "SVOX-NOTICE.txt": "SVOX Pico (Apache 2.0)",
        "LAME-NOTICE.txt": "LAME-Hinweise",
        "LGPL-3.0.txt": "GNU LGPL 3.0",
        "GPL-3.0.txt": "GNU GPL 3.0",
    }
    licenses = "\n".join(
        f"<details><summary>{label}</summary><pre>{html.escape((SPEECH / 'vendor' / name).read_text(encoding='utf-8'))}</pre></details>"
        for name, label in files.items()
    )
    header = replace(header, '<dialog id="account-dialog"', MARKUP.replace("__LICENSES__", licenses) + '<dialog id="account-dialog"')
    header = replace(header, "script-src 'unsafe-inline'; style-src 'unsafe-inline';",
        "script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; media-src blob:;")
    styles = (ROOT / "toolkit-v030-speech.css").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + styles + "</style>\n</head>")
    bundle = replace(bundle, 'async pageInfo(e,n=!1){let r=await this.#t.getPage(e)', '''async toolkitSpeechPageText(number, bookmark) {
      const page = await this.#t.getPage(number);
      try {
        const {items} = await page.getTextContent();
        const text = items.filter(item => typeof item.str === "string");
        const join = parts => parts.map(item => item.str + (item.hasEOL ? "\\n" : " ")).join("").trim();
        if (!bookmark) return join(text);
        const normalize = value => value.trim().replace(/\\s+/gu, " ");
        const quote = normalize(bookmark.quote ?? "");
        const matches = text.flatMap((item, index) => normalize(item.str) === quote && quote ? [index] : []);
        const start = matches[bookmark.occurrence];
        if (start === undefined) return bookmark.visibleSuffix.trim();
        const item = text[start];
        const offset = Math.max(0, item.str.length - item.str.trimStart().length +
          bookmark.offset - (bookmark.quote.length - bookmark.quote.trimStart().length));
        return join([{...item, str: item.str.slice(offset)}, ...text.slice(start + 1)]);
      } finally { page.cleanup(); }
    }
    async pageInfo(e,n=!1){let r=await this.#t.getPage(e)''')
    pico = replace(modules["svoxpico.js"], "export default SvoxPico;", "return SvoxPico;")
    lame = replace(modules["lamejs.mjs"], "export {\n  Sr as Mp3Encoder,\n  dr as WavHeader,\n  fa as default\n};", "return Sr;")
    source = f"const createPico = (() => {{\n{pico}\n}})();\nconst Mp3Encoder = (() => {{\n{lame}\n}})();\n"
    source += (SPEECH / "worker.mjs").read_text(encoding="utf-8")
    worker = json.dumps(source, ensure_ascii=False).replace("<", "\\u003c")
    extension = "\nconst toolkitSpeechWorkerSource = " + worker + ";\n"
    extension += "const toolkitSpeechAssets = " + json.dumps(assets, separators=(",", ":")) + ";\n"
    extension += "\n".join((ROOT / name).read_text(encoding="utf-8") for name in (
        "toolkit-v030-speech.js", "toolkit-v031-speech-selection.js", "toolkit-v031-speech.js",
    )) + "\nqueueMicrotask(installToolkitSpeech);\n"
    anchor = "var va=t=>document.getElementById(t),yct="
    bundle = replace(bundle, anchor, extension + anchor)
    settings_command = 'f(document.getElementById("toolkit-options"),"einstellungen darstellung bewegung","Toolkit"),'
    bundle = replace(bundle, settings_command, settings_command +
        '!overview&&f(document.getElementById("toolkit-advanced-"+v+"-open"),"erweitert vorlesen sprachausgabe audio mp3",k),')
    menu = 'function sd({x:t,y:e,anchor:n,items:r,restoreFocus:i=n,keepTrigger=false,onClose}){'
    bundle = replace(bundle, menu, menu + "r=toolkitSpeechMenuItems(r);")
    return header, bundle
