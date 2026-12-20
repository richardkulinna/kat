"""Shared visual hierarchy for Notes, Boards and Flow, including their submenus."""
from pathlib import Path

def apply(header, bundle):
    style = Path(__file__).with_name("studio-098.css").read_text(encoding="utf-8")
    assert header.count("</head>") == 1
    # The automatic icon decorator was adding a second left-hand icon to these actions.
    for key in ("undo", "redo", "add", "branch", "note"):
        button = f'<button data-b="{key}"'
        assert bundle.count(button) == 1, button
        bundle = bundle.replace(button, button + ' data-toolkit-no-icon')
    return header.replace("</head>", f'<style media="screen">\n{style}\n</style>\n</head>'), bundle
