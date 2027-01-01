"""Animate selected captions and the shared Write alignment indicator."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Selection transition anchor changed: {old[:100]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    style = (ROOT / "toolkit-v060-selection-transitions.css").read_text(encoding="utf-8")
    script = (ROOT / "fall129.js").read_text(encoding="utf-8") + "\n" + (ROOT / "toolkit-v060-selection-transitions.js").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + style + "\n</style>\n</head>")
    bundle = replace(bundle, "function toolkitSetMenuTrigger(button, {icon, text, label, reserve}) {",
                     script + "\nfunction toolkitSetMenuTrigger(button, {icon, text, label, reserve}) {\n"
                     "  const previous = toolkitSelectionCaptionState(button.querySelector('.toolkit-menu-trigger-caption > span:not([aria-hidden])'));")
    bundle = replace(bundle, "button.replaceChildren(graphic.content, caption);\n  button.setAttribute(\"aria-label\", label);",
                     "button.replaceChildren(graphic.content, caption);\n"
                     "  button.setAttribute(\"aria-label\", label);\n  toolkitExchangeSelectionCaption(visible, previous, text);")
    bundle = replace(bundle, "if (control.firstElementChild.textContent !== format) control.firstElementChild.textContent = format;",
                     "if (control.firstElementChild.textContent !== format) toolkitExchangeSelectionCaption(\n"
                     "    control.firstElementChild, toolkitSelectionCaptionState(control.firstElementChild), format);")
    anchor = "installToolkitOverviewScenes();"
    bundle = replace(bundle, anchor, anchor + "\ninstallToolkitSelectionTransitions();")
    return header, bundle
