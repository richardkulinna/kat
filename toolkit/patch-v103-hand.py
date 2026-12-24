"""Use Handstrich for UI actions only. Keep the document/media icon renderer intact."""
import json
from pathlib import Path
import re
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
ALIASES = {
    "x": "close", "trash-2": "trash", "printer": "print", "pencil": "edit",
    "undo-2": "undo", "redo-2": "redo", "rotate-ccw": "reset", "refresh-cw": "refresh",
    "settings-2": "sliders", "sliders-horizontal": "sliders", "filter": "sliders",
    "circle-help": "help", "circle-alert": "warning", "triangle-alert": "warning",
    "circle-check": "success", "circle-x": "error", "arrow-down-up": "sort",
    "image-plus": "image", "images": "image", "image-down": "download",
    "file-down": "download", "file-input": "upload", "file-text": "file",
    "folder-open": "folder", "folder-kanban": "folder", "folder-input": "folder",
    "book-open": "book", "book-open-text": "book", "user-round": "user",
    "grid-2x2": "grid", "layout-grid": "grid", "table-2": "table",
    "film": "video", "clapperboard": "video", "chart-column": "chart", "chart-pie": "pie",
    "ellipsis": "more", "ellipsis-vertical": "more", "maximize": "expand", "minimize": "collapse",
    "message-square": "chat", "messages-square": "chat", "message-square-plus": "chat",
    "volume-2": "sound", "volume-x": "mute", "skip-forward": "skip-next",
    "log-in": "login", "log-out": "logout", "lock-open": "unlock",
}

def catalog():
    icons = json.loads((ROOT / "handstrich/catalog.json").read_text(encoding="utf-8"))
    # Inline only plain paths, never executable markup or remote resources.
    for key, svg in icons.items():
        node = ElementTree.fromstring(svg)
        if not (re.fullmatch("[a-z0-9-]+", key) and svg.startswith("<svg ")
                and node.tag == "{http://www.w3.org/2000/svg}svg"
                and node.attrib == {"viewBox": "0 0 24 24", "width": "24", "height": "24"}
                and len(node) and all(
                    path.tag == "{http://www.w3.org/2000/svg}path" and len(path) == 0
                    and path.get("stroke") == "currentColor" and path.get("fill") == "none"
                    and set(path.attrib) <= {"d","stroke","stroke-linejoin","stroke-linecap","stroke-width","fill"}
                    for path in node)
                and "</script" not in svg.lower()):
            raise ValueError(f"Unexpected Handstrich markup in {key}")
    missing = set(ALIASES.values()) - icons.keys()
    if missing:
        raise ValueError(f"Missing Handstrich glyphs: {missing}")
    return icons

def once(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Handstrich integration anchor missing or ambiguous: {old[:80]}")
    return source.replace(old, new, 1)

def apply(header, bundle):
    factory = 'function _t(t,e="currentColor",n=1.8){'
    helper = (ROOT / "handstrich/actions.js").read_text(encoding="utf-8")
    helper = helper.replace("__CATALOG__", json.dumps(catalog(), separators=(",",":")))
    helper = helper.replace("__ALIASES__", json.dumps(ALIASES, separators=(",",":")))
    bundle = once(bundle, factory, helper + "\n" + factory)
    guard = 'if(rp.has(t))return ROe(rp.get(t));'
    bundle = once(bundle, guard, guard + 'if(arguments.length===1){const hand=handAction103(t);if(hand)return hand;}')
    # Resolve ambiguous legacy names once per prototype. Keep original action keys
    # on the controls because keyboard commands and focus restoration use them.
    anchor = 'const name = control.dataset.uiIcon;'
    bundle = once(bundle, anchor, 'const name = handControl103(control);')
    bundle = once(bundle, 'parser.innerHTML = _t(name);',
                  'parser.innerHTML = name==="pdf-turn-left" ? _t("rotate-ccw","currentColor") : _t(name);')
    bundle = once(bundle, 'o.innerHTML=_t(e[n]??"sparkles")',
                  'o.innerHTML=n==="turn"?_t("rotate-ccw","currentColor"):_t(e[n]??"sparkles")')
    bundle = once(bundle, 'setIcon(stop, "square", "Vorlesen stoppen")',
                  'setIcon(stop, "stop", "Vorlesen stoppen")')
    caption = 'function hct(t,e,n){t.setAttribute("aria-label",n),t.title=n,t.innerHTML='
    bundle = once(bundle, caption, caption + 'e==="close"?_t("x"):e==="minimize"?_t("minus"):')
    update = re.search(r"trigger.innerHTML = '<svg [^\n]*?</svg><span>Update</span>';",bundle)
    if not update:
        raise ValueError("Update trigger not found")
    bundle = once(bundle, update.group(), """trigger.innerHTML = _t("refresh") + '<span>Update</span>';""")
    for old, new in (
        ('[/rückgängig|wiederherstellen|zurücksetzen/iu, "rotate-ccw"]', '[/rückgängig/iu, "undo"], [/wiederherstellen|zurücksetzen/iu, "reset"]'),
        ('[/zurück|vorherige/iu, "chevron-left"]', '[/zurück/iu, "arrow-left"], [/vorherige/iu, "chevron-left"]'),
        ('[/suchen|filtern/iu, "search"]', '[/suchen/iu, "search"], [/filtern/iu, "sliders"]'),
    ):
        bundle = once(bundle, old, new)
    return header, bundle

def apply_tail(tail):
    # The independent home screen uses literal icon snippets, outside _t's scope.
    icons = catalog()
    def inline(action, size=20):
        prefix = f'<svg data-handstrich="{action}" aria-hidden="true" focusable="false" '
        return icons[action].replace("<svg ", prefix, 1).replace('="24"',f'="{size}"')
    for origin, action in (("settingsButton.innerHTML='", "settings"),
                           ("dots.innerHTML='","more"), ("trigger.innerHTML = '","grid")):
        old = re.search(re.escape(origin) + r"<svg [^\n]*?</svg>",tail)
        if not old:
            raise ValueError(f"Missing home icon {action}")
        tail = once(tail, old.group(), origin + inline(action))
    tail = once(tail, "commands.innerHTML=svg(11,20)+", "commands.innerHTML='" + inline("search") + "'+")
    tail = once(tail, "'+svg(16)+'Neu erstellen", inline("plus",21) + "Neu erstellen")
    return tail
