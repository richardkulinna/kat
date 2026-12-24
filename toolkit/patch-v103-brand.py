"""Scope the visual identity to Toolkit controls, outside printable documents."""
from pathlib import Path


def apply(header,bundle):
    style = Path(__file__).with_name('brand-103.css').read_text(encoding='utf8')
    assert header.count('</head>') == 1
    return header.replace('</head>',f'<style id="brand103">{style}</style></head>'),bundle
